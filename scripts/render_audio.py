"""Add a soundtrack to the Ptolemy film: ElevenLabs narration over an original score.

Usage:
    python scripts/render_audio.py              # narrate (cached), compose, mix, mux
    python scripts/render_audio.py --music-only # no narration; score + chimes only

Narration
    Ten lines, one per six-second caption cue, generated with the ElevenLabs API.
    Set ELEVENLABS_API_KEY (or put it in ~/.elevenlabs_key). Clips are cached in
    scripts/audio/narration/ and keyed by their text, so re-renders never spend
    credits again unless a line changes. The whole script is ~650 characters.

Score
    Synthesised here with numpy — no samples, no downloads: a slow pad that moves
    through D major chords per chapter, a soft plucked arpeggio, and bell chimes on
    key moments (points appear, K is found, triangles match, rectangles join, Q.E.D.).
    The music ducks under the voice and the mix is normalised to −16 LUFS.

Requires numpy and ffmpeg (imageio-ffmpeg or PATH). The video stream is copied,
never re-encoded.
"""
from __future__ import annotations
import argparse, hashlib, json, math, os, shutil, subprocess, sys, urllib.request, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
AUDIO = Path(__file__).resolve().parent / 'audio'
NARR_DIR = AUDIO / 'narration'
VIDEO = ROOT / 'static/media/ptolemy-explainer.mp4'
SR, DUR = 48000, 60.0

VOICE_ID = os.environ.get('ELEVENLABS_VOICE_ID', 'JBFqnCBsd6RMkjVDRZzb')   # “George”: calm, warm narrator
MODEL_ID = os.environ.get('ELEVENLABS_MODEL_ID', 'eleven_multilingual_v2')

# Spoken versions of the on-screen captions (letters spaced so they are read as names).
SPOKEN = [
    'Four points on one circle, in the order A, B, C, D.',
    'Multiply the diagonals. Then add the products of the opposite sides.',
    'Copy the angle D B C at B. The copied ray meets A C at a point, K.',
    'Angles B A C and B D C stand on the same arc, so they are equal.',
    'Two equal angles: triangles A B K and D B C are similar.',
    'Subtract equal angles at B, and triangles A B D and K B C are similar too.',
    'Lift A K and K C off the diagonal, and give both the height B D.',
    'Their areas are A B times C D, and A D times B C.',
    'A K plus K C is A C. So the two products add up to the diagonal product.',
    'And for a rectangle? d squared equals a squared plus b squared. Hello, Pythagoras.',
]
CUE_START, CUE_LEN = 0.35, 6.0          # each line starts 0.35 s into its six-second cue
MAX_LINE = 5.8                          # longer clips are gently time-compressed to fit

# Moments in the film that get a chime (seconds, pitch in Hz, level).
CHIMES = [(1.3, 1174.7, .5), (1.52, 1318.5, .5), (1.74, 1480.0, .5), (1.96, 1760.0, .55),
          (17.15, 1760.0, .9), (20.3, 1318.5, .5), (28.2, 1480.0, .7), (34.2, 1318.5, .7),
          (39.8, 880.0, .5), (45.1, 1174.7, .8), (51.4, 1760.0, 1.0), (51.42, 2349.3, .6),
          (56.0, 1480.0, .7), (58.5, 1174.7, .6)]

def ffmpeg():
    try:
        import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        exe = shutil.which('ffmpeg')
        if not exe: sys.exit('Install imageio-ffmpeg or put ffmpeg on PATH.')
        return exe

def read_audio(path: Path) -> np.ndarray:
    """Decode any audio file to mono float32 at SR."""
    raw = subprocess.run([ffmpeg(), '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def write_wav(path: Path, x: np.ndarray):
    x = np.clip(x, -1, 1); stereo = x.ndim == 2
    data = (x * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2 if stereo else 1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(data.tobytes())

# ------------------------------------------------------------------ narration
def api_key():
    key = os.environ.get('ELEVENLABS_API_KEY')
    f = Path.home() / '.elevenlabs_key'
    if not key and f.exists(): key = f.read_text().strip()
    return key

def narration_clip(i: int, text: str) -> Path:
    NARR_DIR.mkdir(parents=True, exist_ok=True)
    tag = hashlib.sha1(f'{VOICE_ID}|{MODEL_ID}|{text}'.encode()).hexdigest()[:10]
    out = NARR_DIR / f'{i:02d}-{tag}.mp3'
    if out.exists(): return out
    key = api_key()
    if not key: sys.exit('Set ELEVENLABS_API_KEY or create ~/.elevenlabs_key (or use --music-only).')
    body = json.dumps({'text': text, 'model_id': MODEL_ID,
                       'voice_settings': {'stability': .55, 'similarity_boost': .75, 'style': .15, 'use_speaker_boost': True}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128',
                                 data=body, headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: out.write_bytes(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f'ElevenLabs error {e.code}: {e.read().decode(errors="replace")[:300]}')
    for old in NARR_DIR.glob(f'{i:02d}-*.mp3'):
        if old != out: old.unlink()
    print(f'  narrated line {i + 1}: {len(text)} characters')
    return out

def fit(clip: np.ndarray, limit: float) -> np.ndarray:
    """Trim silence; if still too long, time-compress without changing pitch (ffmpeg atempo)."""
    nz = np.where(np.abs(clip) > .01)[0]
    if len(nz): clip = clip[max(0, nz[0] - 800): nz[-1] + 2400]
    secs = len(clip) / SR
    if secs <= limit: return clip
    tmp_in, tmp_out = AUDIO / '_fit_in.wav', AUDIO / '_fit_out.wav'
    write_wav(tmp_in, clip)
    subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(tmp_in), '-filter:a', f'atempo={secs / limit:.4f}', str(tmp_out)], check=True)
    out = read_audio(tmp_out); tmp_in.unlink(); tmp_out.unlink()
    return out

def voice_track() -> np.ndarray:
    track = np.zeros(int(SR * DUR), np.float32)
    for i, text in enumerate(SPOKEN):
        clip = fit(read_audio(narration_clip(i, text)), MAX_LINE)
        clip *= .89 / max(1e-6, np.abs(clip).max())
        s = int(SR * (i * CUE_LEN + CUE_START)); track[s:s + len(clip)] += clip[:len(track) - s]
    return track

# ------------------------------------------------------------------ score
def note(n: str) -> float:
    names = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}
    semis = names[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0) + 12 * (int(n[-1]) - 4)
    return 440 * 2 ** (semis / 12)

# One chord per chapter, resolving home at Q.E.D.
CHORDS = [['D3', 'A3', 'E4', 'F#4', 'C#5'],      # Dmaj9   — balance
          ['B2', 'F#3', 'D4', 'A4', 'C#5'],      # Bm9     — the cut
          ['G2', 'D3', 'B3', 'F#4', 'C#5'],      # Gmaj7#11 — similar triangles
          ['E2', 'B2', 'G3', 'D4', 'F#4'],       # Em9     — rectangle bridge
          ['D3', 'A3', 'F#4', 'A4', 'E5']]       # D add9  — Q.E.D.


def pad(t: np.ndarray) -> np.ndarray:
    out = np.zeros_like(t)
    for ci, chord in enumerate(CHORDS):
        start = ci * 12 - (0 if ci == 0 else 1.5); end = (ci + 1) * 12 + 1.5 if ci < 4 else DUR + 1
        env = np.clip((t - start) / 2.5, 0, 1) * np.clip((end - t) / 2.5, 0, 1)
        env = env ** 1.5
        if ci == 0: env *= np.clip(t / 3.0, 0, 1)
        if ci == 4: env *= np.clip((DUR - t) / 2.2, 0, 1)
        for k, n in enumerate(chord):
            f = note(n)
            for det in (-0.12, 0.0, 0.11):     # three slightly detuned voices per note = slow shimmer
                ph = 2 * np.pi * f * (1 + det / 100) * t + k
                out += env * (np.sin(ph) + .22 * np.sin(2 * ph) + .08 * np.sin(3 * ph)) / (3 * len(chord))
    return out * (1 + .12 * np.sin(2 * np.pi * .11 * t))      # gentle breathing

def pluck(t0, f, dur=1.6, level=.5):
    n = int(SR * dur); tt = np.arange(n) / SR
    env = (1 - np.exp(-tt * 300)) * np.exp(-tt * 3.2)
    return t0, level * env * (np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt) * np.exp(-tt * 6))

def bell(t0, f, level=.8):
    n = int(SR * 4.0); tt = np.arange(n) / SR
    partials = [(1, 1, 1.4), (2.76, .45, 2.4), (5.40, .25, 3.6), (8.93, .12, 5.0), (.5, .3, .9)]
    sig = sum(a * np.exp(-tt * d) * np.sin(2 * np.pi * f * r * tt) for r, a, d in partials)
    return t0, level * sig * (1 - np.exp(-tt * 900))

def score() -> np.ndarray:
    t = np.arange(int(SR * DUR)) / SR
    left = right = pad(t) * .55
    left, right = left.copy(), right.copy()
    events = []
    beat = 60 / 76                                            # 76 bpm, eighth-note arpeggio
    for ci, chord in enumerate(CHORDS):
        tones = [note(n) * 2 for n in chord[1:]]
        pattern = [0, 2, 1, 3, 2, 1]
        k = 0; s = ci * 12 + (4.6 if ci == 0 else .4)
        while s < (ci + 1) * 12 - .3 and s < DUR - 2.0:
            events.append((pluck(s, tones[pattern[k % len(pattern)] % len(tones)], level=.16), (k % 2) * .5 - .25))
            s += beat / 2; k += 1
    for t0, f, lv in CHIMES: events.append((bell(t0, f, lv * .32), ((f % 7) / 7 - .5) * .6))
    for (t0, sig), pan in events:
        s = int(t0 * SR); e = min(len(t), s + len(sig)); seg = sig[:e - s]
        left[s:e] += seg * (1 - pan) * .7; right[s:e] += seg * (1 + pan) * .7
    # short stereo slap for space
    d = int(.083 * SR)
    left[d:] += .22 * right[:-d]; right[d:] += .22 * left[:-d]
    return np.stack([left, right], 1)

# ------------------------------------------------------------------ mix + mux
def moving_average(x: np.ndarray, n: int) -> np.ndarray:
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.zeros(n)]))
    return ((c[n:n + len(x)] - c[:len(x)]) / n).astype(np.float32)

def duck_envelope(voice: np.ndarray, depth=.42) -> np.ndarray:
    """Music level: 1 when silent, dipping smoothly while the narrator speaks."""
    e = np.sqrt(moving_average(voice ** 2, int(.05 * SR)))
    gate = (e > .02).astype(np.float32)
    return 1 - depth * np.clip(moving_average(gate, int(.35 * SR)) * 1.6, 0, 1)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--music-only', action='store_true'); args = ap.parse_args()
    AUDIO.mkdir(parents=True, exist_ok=True)
    print('composing score…')
    music = score(); music /= np.abs(music).max()
    if args.music_only:
        mix = music * .8
    else:
        print('narration…')
        voice = voice_track()
        duck = duck_envelope(voice)
        mix = music * (.30 * duck)[:, None] + voice[:, None] * .95
    mix_path = AUDIO / 'soundtrack.wav'
    write_wav(mix_path, mix / max(1e-6, np.abs(mix).max()) * .9)
    tmp = VIDEO.with_suffix('.tmp.mp4')
    subprocess.run([ffmpeg(), '-v', 'error', '-y', '-i', str(VIDEO), '-i', str(mix_path), '-map', '0:v:0', '-map', '1:a:0',
                    '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000',
                    '-shortest', '-movflags', '+faststart', str(tmp)], check=True)
    tmp.replace(VIDEO)
    print(f'muxed soundtrack into {VIDEO.relative_to(ROOT)} ({VIDEO.stat().st_size:,} bytes)')

if __name__ == '__main__':
    main()
