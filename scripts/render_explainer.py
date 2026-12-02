"""Render the one-minute Ptolemy film (1920×1080, 30 fps, silent, H.264).

Usage:  python scripts/render_explainer.py [--preview SECONDS] [--workers N]

Requires Pillow. Encoding uses imageio-ffmpeg when installed, otherwise an
`ffmpeg` executable on PATH. Every frame is drawn at 2× and downsampled, so
lines and type are anti-aliased. All numbers come from the exact coordinates;
the rectangles model products as areas — they are not a dissection of ABCD.

Chapters (12 s each): balance · the cut · similar triangles ·
the Rectangle Bridge · Q.E.D. and Pythagoras.
"""
from __future__ import annotations
import argparse, math, os, shutil, subprocess, sys
from multiprocessing import Pool
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'static/media'
FONTS = Path(os.environ.get('PTOLEMY_FONT_DIR', Path(__file__).resolve().parent / 'fonts'))
W, H, FPS, DURATION, SS = 1920, 1080, 30, 60, 2

# Site palette (dark observatory theme).
BG = (10, 13, 20); SURFACE = (16, 21, 30); SURFACE2 = (21, 27, 38)
INK = (239, 233, 220); MUTED = (170, 163, 149); SUBTLE = (120, 116, 106); LINE = (36, 41, 52)
BRASS = (226, 186, 116); TEAL = (95, 214, 185); AMBER = (244, 166, 92)
BLUE = (128, 181, 255); PURPLE = (188, 158, 255); ROSE = (242, 140, 166)

CHAPTERS = ['Four points. One circle.', 'One clever cut.', 'Two pairs of similar triangles.',
            'The Rectangle Bridge.', 'Add the pieces. Q.E.D.']
CAPTIONS = [
    'Four points move around one circle, always in the order A, B, C, D.',
    'Multiply the diagonals. Add the opposite-side products. The totals stay equal.',
    'Copy angle DBC at B. The new ray meets the diagonal AC at a point K.',
    'Angles BAC and BDC stand on the same arc BC, so they are equal.',
    'Triangles ABK and DBC are similar, so AK · BD = AB · CD.',
    'Subtract equal angles at B: triangles KBC and ABD are similar, so KC · BD = AD · BC.',
    'Picture each opposite-side product as a rectangle’s area.',
    'Reshape both to height BD. Their widths become AK and KC, and they fit along AC.',
    'Add the two pieces: AK + KC = AC, so AC · BD = AB · CD + AD · BC.',
    'For a rectangle the diagonals are equal: d² = a² + b². Hello again, Pythagoras.',
]

SYMBOLS = set('∠△∼↔')
_font_cache: dict = {}
def font(name: str, size: float) -> ImageFont.FreeTypeFont:
    key = (name, round(size * SS))
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(str(FONTS / f'{name}.ttf'), round(size * SS))
    return _font_cache[key]

# ---------- maths ----------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def ease_out(t): t = clamp(t); return 1 - (1 - t) ** 3
def span(t, a, b): return ease((t - a) / (b - a))
def mix(a, b, t): return a + (b - a) * t
def mixc(c1, c2, t): return tuple(round(mix(x, y, t)) for x, y in zip(c1, c2))
def fade(c, a): return mixc(BG, c, clamp(a))
def dist(p, q): return math.hypot(p[0] - q[0], p[1] - q[1])
def lerp(p, q, t): return (mix(p[0], q[0], t), mix(p[1], q[1], t))
def on_circle(a): return (math.cos(a), math.sin(a))

BASE = [-2.28, -0.45, 0.9, 2.6]                       # the site's initial shape
RECT = [math.atan2(y, x) for x, y in [(-.6, -.8), (.6, -.8), (.6, .8), (-.6, .8)]]
DRIFT = [(.30, .37, 0.0), (.26, .31, 1.7), (.28, .41, 3.1), (.24, .29, 4.4)]

def angles_at(t: float):
    if t < 12:
        env = 1 - span(t, 7.5, 11.5)
        return [b + amp * math.sin(t * w + ph) * env for b, (amp, w, ph) in zip(BASE, DRIFT)]
    if t >= 53:
        u = span(t, 53, 56)
        return [mix(b, r, u) for b, r in zip(BASE, RECT)]
    return list(BASE)

def metrics(pts):
    A, B, C, D = pts
    L = dict(AB=dist(A, B), BC=dist(B, C), CD=dist(C, D), AD=dist(A, D), AC=dist(A, C), BD=dist(B, D))
    first, second = L['AB'] * L['CD'], L['AD'] * L['BC']
    k = first / (L['BD'] * L['AC'])                     # AK / AC from the similarity
    K = lerp(A, C, k)
    return L, first, second, L['AC'] * L['BD'], K, k

# ---------- drawing helpers (all coordinates in 1920×1080 units) ----------
class Canvas:
    def __init__(self):
        self.im = Image.new('RGB', (W * SS, H * SS), BG)
        self.d = ImageDraw.Draw(self.im)
    def s(self, p): return (p[0] * SS, p[1] * SS)
    def line(self, a, b, col, w=2):
        self.d.line([self.s(a), self.s(b)], fill=col, width=max(1, round(w * SS)))
        r = w * SS / 2
        for p in (a, b):
            x, y = self.s(p); self.d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    def dashed(self, a, b, col, w=2, dash=14, gap=11):
        L = dist(a, b)
        if L < 1e-6: return
        pos = 0.0
        while pos < L:
            e = min(L, pos + dash)
            self.line(lerp(a, b, pos / L), lerp(a, b, e / L), col, w)
            pos += dash + gap
    def circle(self, c, r, outline=None, fill=None, w=2):
        x, y = self.s(c); R = r * SS
        self.d.ellipse((x - R, y - R, x + R, y + R), outline=outline, fill=fill, width=max(1, round(w * SS)))
    def poly(self, pts, fill=None, outline=None, w=2):
        self.d.polygon([self.s(p) for p in pts], fill=fill)
        if outline:
            for i in range(len(pts)): self.line(pts[i], pts[(i + 1) % len(pts)], outline, w)
    def rect(self, x0, y0, x1, y1, fill=None, outline=None, w=2, r=0):
        box = (x0 * SS, y0 * SS, x1 * SS, y1 * SS)
        if r: self.d.rounded_rectangle(box, radius=r * SS, fill=fill, outline=outline, width=max(1, round(w * SS)))
        else: self.d.rectangle(box, fill=fill, outline=outline, width=max(1, round(w * SS)))
    def arc(self, c, r, a0, a1, col, w=2):
        x, y = self.s(c); R = r * SS
        self.d.arc((x - R, y - R, x + R, y + R), a0, a1, fill=col, width=max(1, round(w * SS)))
    def segments(self, s, f):
        # Fraunces/Inter/JetBrains lack ∠ △ ∼ ↔: draw those glyphs with DejaVu at the same size.
        fb = ImageFont.truetype(str(FONTS / 'DejaVuSans-Symbols.ttf'), f.size)
        out = []
        for ch in s:
            use = fb if ch in SYMBOLS else f
            if out and out[-1][1] is use: out[-1][0] += ch
            else: out.append([ch, use])
        return out
    def text(self, xy, s, f, col, anchor='la'):
        if not any(ch in SYMBOLS for ch in s):
            self.d.text(self.s(xy), s, font=f, fill=col, anchor=anchor); return
        segs = self.segments(s, f); total = sum(self.d.textlength(t, font=g) for t, g in segs)
        x, y = self.s(xy); x -= total / 2 if anchor[0] == 'm' else total if anchor[0] == 'r' else 0
        for t, g in segs:
            self.d.text((x, y), t, font=g, fill=col, anchor='l' + anchor[1]); x += self.d.textlength(t, font=g)
    def width(self, s, f): return sum(self.d.textlength(t, font=g) for t, g in self.segments(s, f)) / SS
    def rich(self, xy, runs, f, anchor='l'):
        """Draw coloured runs on one baseline. anchor: l / m / r."""
        total = sum(self.width(s, f) for s, _ in runs)
        x = xy[0] - (total / 2 if anchor == 'm' else total if anchor == 'r' else 0)
        for s, col in runs:
            self.text((x, xy[1]), s, f, col, 'ls'); x += self.width(s, f)
        return total

def angle_arc(cv, V, P, Q, r, col, w=3, double=False):
    a1 = math.degrees(math.atan2(P[1] - V[1], P[0] - V[0]))
    a2 = math.degrees(math.atan2(Q[1] - V[1], Q[0] - V[0]))
    diff = ((a2 - a1 + 540) % 360) - 180
    start, end = (a1, a1 + diff) if diff > 0 else (a2, a2 - diff)
    cv.arc(V, r, start, end, col, w)
    if double: cv.arc(V, r + 8, start, end, col, w)

# ---------- scene ----------
CX, CY, R = 520, 585, 318
def scr(p): return (CX + R * p[0], CY + R * p[1])

def draw_backdrop(cv: Canvas, t: float):
    # Astrolabe ring: faint ticks, brass majors, slow rotation of the inner cross.
    for i in range(120):
        a = math.radians(i * 3 - 90)
        r0 = R + 44; r1 = r0 + (16 if i % 10 == 0 else 9 if i % 5 == 0 else 5)
        col = fade(BRASS, .8) if i % 10 == 0 else fade(SUBTLE, .55)
        cv.line((CX + r0 * math.cos(a), CY + r0 * math.sin(a)), (CX + r1 * math.cos(a), CY + r1 * math.sin(a)), col, 1.4 if i % 10 else 2)
    cv.circle((CX, CY), R + 44, outline=fade(BRASS, .35), w=1.4)
    cv.circle((CX, CY), R + 72, outline=fade(LINE, 1), w=1.2)
    rot = t * 0.05
    for k in range(2):
        a = rot + k * math.pi / 2
        cv.line((CX - (R + 30) * math.cos(a), CY - (R + 30) * math.sin(a)), (CX + (R + 30) * math.cos(a), CY + (R + 30) * math.sin(a)), fade(LINE, .9), 1.2)
    # dotted orbit
    for i in range(110):
        a = i * math.tau / 110
        cv.circle((CX + R * math.cos(a), CY + R * math.sin(a)), 1.6, fill=fade(INK, .38))

def draw_quad(cv: Canvas, t: float, pts, m):
    L, first, second, total, K, k = m
    A, B, C, D = [scr(p) for p in pts]; Ks = scr(K)
    # chapter-dependent emphasis
    tri1 = span(t, 24.4, 25.6) * (1 - span(t, 29.6, 30.4))
    tri2 = span(t, 30.4, 31.6) * (1 - span(t, 35.4, 36.4))
    cv.poly([A, B, C, D], fill=fade(BRASS, .06))
    if tri1 > 0:
        cv.poly([A, B, Ks], fill=fade(TEAL, .22 * tri1)); cv.poly([D, B, C], fill=fade(TEAL, .13 * tri1))
    if tri2 > 0:
        cv.poly([Ks, B, C], fill=fade(AMBER, .22 * tri2)); cv.poly([A, B, D], fill=fade(AMBER, .13 * tri2))
    # arc BC on the rim (same-arc angles)
    arcglow = span(t, 19, 20) * (1 - span(t, 23.5, 24.5))
    if arcglow > 0:
        b, c = math.degrees(math.atan2(B[1] - CY, B[0] - CX)), math.degrees(math.atan2(C[1] - CY, C[0] - CX))
        if c < b: c += 360
        cv.arc((CX, CY), R, b, c, fade(ROSE, arcglow), 6)
    dim = 1 - .55 * max(tri1, tri2)
    cv.dashed(A, C, fade(BLUE, dim), 2.6); cv.dashed(B, D, fade(PURPLE, dim), 2.6)
    for P, Q, col in [(A, B, TEAL), (C, D, TEAL), (A, D, AMBER), (B, C, AMBER)]:
        cv.line(P, Q, fade(col, dim if not (tri1 or tri2) else .9), 4)
    # triangle outlines on top while highlighted
    if tri1 > 0:
        for tri in ([A, B, Ks], [D, B, C]):
            for i in range(3): cv.line(tri[i], tri[(i + 1) % 3], fade(TEAL, tri1), 3.4)
    if tri2 > 0:
        for tri in ([Ks, B, C], [A, B, D]):
            for i in range(3): cv.line(tri[i], tri[(i + 1) % 3], fade(AMBER, tri2), 3.4)
    # ray BK and K
    ray = span(t, 15, 18) * (1 - span(t, 52, 53.5))
    if ray > 0:
        end = lerp(B, Ks, ray)
        cv.dashed(B, end, fade(INK, .9), 2.2, 8, 8)
        if ray > .98:
            cv.circle(Ks, 7, fill=BRASS, outline=BG, w=2)
            off = (Ks[0] - CX, Ks[1] - CY); n = math.hypot(*off) or 1
            cv.text((Ks[0] - 18, Ks[1] + 30), 'K', font('Fraunces-DisplayItalic', 34), INK, 'mm')
    # copied angle arcs (single brass), same-arc angles (double rose)
    a_cut = span(t, 13, 14) * (1 - span(t, 29.5, 30.5))
    if a_cut > 0:
        angle_arc(cv, B, D, C, 54, fade(BRASS, a_cut), 3.2)
        if ray > .98: angle_arc(cv, B, A, Ks, 42, fade(BRASS, a_cut), 3.2)
    a_same = span(t, 19.5, 20.5) * (1 - span(t, 29.5, 30.5))
    if a_same > 0:
        angle_arc(cv, A, B, C, 40, fade(ROSE, a_same), 3, True)
        angle_arc(cv, D, B, C, 40, fade(ROSE, a_same), 3, True)
    a_two = span(t, 30.5, 31.5) * (1 - span(t, 35.5, 36.5))
    if a_two > 0:
        angle_arc(cv, B, A, D, 56, fade(BRASS, a_two), 3.2); angle_arc(cv, B, Ks, C, 42, fade(BRASS, a_two), 3.2)
        angle_arc(cv, D, B, A, 40, fade(ROSE, a_two), 3, True); angle_arc(cv, C, B, Ks, 40, fade(ROSE, a_two), 3, True)
    # AK / KC split of the diagonal
    split = span(t, 44, 45.5) * (1 - span(t, 52, 53.5))
    if split > 0:
        cv.line(A, Ks, fade(TEAL, split), 8); cv.line(Ks, C, fade(AMBER, split), 8)
        cv.circle(Ks, 7, fill=BRASS, outline=BG, w=2)
    # vertices
    fl = font('Fraunces-DisplayItalic', 36)
    for name, P, u in zip('ABCD', (A, B, C, D), pts):
        cv.circle(P, 9, fill=BG, outline=INK, w=3)
        cv.text((P[0] + u[0] * 40, P[1] + u[1] * 40), name, fl, INK, 'mm')

def header(cv: Canvas, t: float, ch: int):
    mono = font('JetBrainsMono-Medium', 17)
    cv.text((90, 70), 'PTOLEMY’S THEOREM', mono, BRASS)
    cv.text((1830, 70), f'{ch + 1:02d} / 05  ·  {["BALANCE", "THE CUT", "SIMILAR TRIANGLES", "RECTANGLE BRIDGE", "Q.E.D."][ch]}', mono, MUTED, 'ra')
    for i in range(5):
        x0 = 90 + i * 352; x1 = x0 + 330
        cv.rect(x0, 112, x1, 116, fill=LINE, r=2)
        f = clamp((t - i * 12) / 12)
        if f > 0: cv.rect(x0, 112, x0 + (x1 - x0) * f, 116, fill=BRASS if f < 1 else mixc(BRASS, SUBTLE, .35), r=2)

def title(cv: Canvas, t: float, ch: int):
    local = t - ch * 12
    a = span(local, 0, .8) if ch else 1
    words = CHAPTERS[ch]
    f = font('Fraunces-Display', 66)
    # last sentence/word in brass italic for the site's “em” style
    head, _, tail = words.rpartition(' ')
    y = 232 + 18 * (1 - a)
    x = 1060
    if ch == 4:
        cv.text((x, y), 'Add the pieces.', f, fade(INK, a), 'ls')
        cv.text((x + cv.width('Add the pieces. ', f), y), 'Q.E.D.', font('Fraunces-DisplayItalic', 66), fade(BRASS, a), 'ls')
    else:
        cv.text((x, y), head + ' ', f, fade(INK, a), 'ls')
        cv.text((x + cv.width(head + ' ', f), y), tail, font('Fraunces-DisplayItalic', 66), fade(BRASS, a), 'ls')

def eq_runs(kind):
    if kind == 'main':
        return [('AC', BLUE), (' · ', MUTED), ('BD', PURPLE), ('  =  ', MUTED), ('AB · CD', TEAL), ('  +  ', MUTED), ('AD · BC', AMBER)]
    if kind == 'first': return [('AK · BD', TEAL), ('  =  ', MUTED), ('AB · CD', TEAL)]
    if kind == 'second': return [('KC · BD', AMBER), ('  =  ', MUTED), ('AD · BC', AMBER)]

def faded(runs, a): return [(s, fade(c, a)) for s, c in runs]

def panel_balance(cv, t, m):
    L, first, second, total, K, k = m
    a = 1 - span(t, 11.2, 12)
    lab = font('JetBrainsMono-Medium', 18); num = font('JetBrainsMono-Medium', 58)
    cv.rich((1060, 330), faded([('AC', BLUE), (' × ', MUTED), ('BD', PURPLE)], a), lab)
    cv.text((1060, 405), f'{total:.4f}', num, fade(INK, a), 'ls')
    cv.rich((1460, 330), faded([('AB × CD', TEAL), ('  +  ', MUTED), ('AD × BC', AMBER)], a), lab)
    cv.text((1460, 405), f'{first + second:.4f}', num, fade(INK, a), 'ls')
    # balance bars: one diagonal bar vs the two stacked side products
    u = 150; x0 = 1060; y = 470
    cv.text((x0, y), 'DIAGONAL PRODUCT', font('JetBrainsMono-Medium', 14), fade(SUBTLE, a))
    cv.rect(x0, y + 18, x0 + total * u, y + 58, fill=fade(mixc(BG, BLUE, .25), a), outline=fade(BLUE, a), r=6)
    cv.text((x0, y + 100), 'OPPOSITE-SIDE PRODUCTS', font('JetBrainsMono-Medium', 14), fade(SUBTLE, a))
    cv.rect(x0, y + 118, x0 + first * u, y + 158, fill=fade(mixc(BG, TEAL, .25), a), outline=fade(TEAL, a), r=6)
    cv.rect(x0 + first * u, y + 118, x0 + (first + second) * u, y + 158, fill=fade(mixc(BG, AMBER, .25), a), outline=fade(AMBER, a), r=6)
    gl = span(t, 3, 4.5)
    if gl > 0:
        x = x0 + total * u
        cv.dashed((x, y + 4), (x, y + 172), fade(BRASS, a * gl), 2, 6, 6)
        cv.text((x + 14, y + 92), 'same length', font('Inter-Medium', 20), fade(BRASS, a * gl), 'lm')
    cv.text((1060, 790), 'Move the points. The balance never breaks.', font('Fraunces-Text', 36), fade(INK, a * span(t, 1.5, 3)), 'ls')
    cv.text((1060, 840), 'A cyclic quadrilateral: four distinct corners on one circle.', font('Inter-Regular', 24), fade(MUTED, a * span(t, 2.5, 4)), 'ls')

def bullet(cv, y, a, label, runs, note=None):
    if a <= 0: return
    cv.circle((1072, y - 12), 6, fill=fade(BRASS, a))
    cv.text((1096, y - 62), label, font('JetBrainsMono-Medium', 15), fade(SUBTLE, a))
    cv.rich((1096, y + 6), faded(runs, a), font('Fraunces-Text', 40))
    if note: cv.text((1096, y + 46), note, font('Inter-Regular', 22), fade(MUTED, a), 'ls')

def panel_cut(cv, t):
    a = span(t, 12.3, 13.2) * (1 - span(t, 23.4, 24.2))
    bullet(cv, 360, a * span(t, 13, 14), 'COPY AN ANGLE AT B', [('∠ABK', BRASS), ('  =  ', MUTED), ('∠DBC', BRASS)], 'The copied ray stays inside ∠ABC.')
    bullet(cv, 510, a * span(t, 17.5, 18.5), 'IT MEETS THE DIAGONAL', [('K', INK), (' lies inside ', MUTED), ('AC', BLUE)], 'So AK + KC = AC — remember this.')
    bullet(cv, 660, a * span(t, 20, 21), 'SAME ARC, SAME ANGLE', [('∠BAK', ROSE), ('  =  ', MUTED), ('∠BDC', ROSE)], 'Both stand on arc BC.')

def norm_tri(P, Q, Rr, box):
    ux, uy = Q[0] - P[0], Q[1] - P[1]; l = math.hypot(ux, uy); ux, uy = ux / l, uy / l
    raw = [(0, 0), (l, 0), ((Rr[0] - P[0]) * ux + (Rr[1] - P[1]) * uy, -abs((Rr[0] - P[0]) * uy - (Rr[1] - P[1]) * ux))]
    mnx = min(p[0] for p in raw); mxx = max(p[0] for p in raw); h = max(.01, -raw[2][1])
    x0, y0, bw, bh = box; s = min(bw / max(.01, mxx - mnx), bh / h)
    return [(x0 + (p[0] - mnx) * s, y0 + bh + p[1] * s) for p in raw]

def panel_similar(cv, t, pts, m):
    L, first, second, total, K, k = m
    A, B, C, D = pts
    lab = font('Fraunces-DisplayItalic', 26); mono = font('JetBrainsMono-Medium', 15)
    def pair(y, a, tris, names, col, label):
        if a <= 0: return
        cv.text((1060, y - 30), label, mono, fade(SUBTLE, a))
        for i, (tri, nm) in enumerate(zip(tris, names)):
            x = 1060 + i * 330 + (1 - ease_out(a)) * (-30 if i == 0 else 30)
            q = norm_tri(*tri, (x, y + 34, 230, 110))
            cv.poly(q, fill=fade(mixc(BG, col, .2), a), outline=fade(col, a), w=3)
            for p, n, j in zip(q, nm, range(3)):
                cv.text((p[0], p[1] + (26 if j < 2 else -22)), n, lab, fade(INK, a), 'mm')
        cv.text((1335, y + 100), '∼', font('Fraunces-Display', 64), fade(MUTED, a), 'mm')
    a1 = span(t, 24.6, 25.8) * (1 - span(t, 35.4, 36.2))
    pair(330, a1, [(A, B, K), (D, B, C)], ['ABK', 'DBC'], TEAL, '△ABK ∼ △DBC   (A↔D, B↔B, K↔C)')
    e1 = span(t, 27, 28) * (1 - span(t, 35.4, 36.2))
    if e1 > 0: cv.rich((1060, 556), faded(eq_runs('first'), e1), font('Fraunces-Text', 46))
    a2 = span(t, 30.6, 31.8) * (1 - span(t, 35.4, 36.2))
    pair(640, a2, [(A, B, D), (K, B, C)], ['ABD', 'KBC'], AMBER, '△ABD ∼ △KBC   (A↔K, B↔B, D↔C)')
    e2 = span(t, 33, 34) * (1 - span(t, 35.4, 36.2))
    if e2 > 0: cv.rich((1060, 872), faded(eq_runs('second'), e2), font('Fraunces-Text', 46))

def panel_bridge(cv, t, m):
    L, first, second, total, K, k = m
    a = span(t, 36.3, 37.2) * (1 - span(t, 47.4, 48.2))
    if a <= 0: return
    u = 168; x0 = 1080; base = 760
    shape = span(t, 39.5, 43); join = span(t, 45, 47)
    h1 = mix(L['CD'], L['BD'], shape) * u; h2 = mix(L['BC'], L['BD'], shape) * u
    w1 = first * u * u / h1; w2 = second * u * u / h2
    gap = 46 * (1 - join)
    mono = font('JetBrainsMono-Medium', 16); num = font('JetBrainsMono-Medium', 30)
    cv.text((x0, 296), 'RESHAPE WITHOUT CHANGING AREA' if shape > .02 else 'MULTIPLICATION MAKES AN AREA', mono, fade(SUBTLE, a))
    for x, w, h, col, labl, val in [(x0, w1, h1, TEAL, 'AB × CD', first), (x0 + w1 + gap, w2, h2, AMBER, 'AD × BC', second)]:
        cv.rect(x, base - h, x + w, base, fill=fade(mixc(BG, col, .2), a), outline=fade(col, a), w=2.5, r=8 * (1 - join))
        cv.text((x + w / 2, base - h / 2 - 20), labl, mono, fade(col, a), 'mm')
        cv.text((x + w / 2, base - h / 2 + 20), f'{val:.4f}', num, fade(INK, a), 'mm')
    if shape > .02:
        hb = L['BD'] * u; sa = a * shape
        cv.line((x0 - 26, base - hb), (x0 - 26, base), fade(PURPLE, sa), 2.5)
        cv.text((x0 - 40, base - hb / 2), 'BD', font('Inter-SemiBold', 22), fade(PURPLE, sa), 'rm')
        cv.text((x0, 360), f'Shared height BD = {L["BD"]:.4f}', font('Inter-Medium', 24), fade(PURPLE, sa), 'ls')
    wa = a * span(t, 42.5, 44)
    if wa > 0:
        cv.text((x0 + w1 / 2, base + 34), f'AK = {k * L["AC"]:.4f}', font('Inter-SemiBold', 21), fade(TEAL, wa), 'mm')
        cv.text((x0 + w1 + gap + w2 / 2, base + 34), f'KC = {(1 - k) * L["AC"]:.4f}', font('Inter-SemiBold', 21), fade(AMBER, wa), 'mm')
    ja = a * join
    if ja > 0:
        cv.line((x0, base + 70), (x0 + w1 + w2, base + 70), fade(BLUE, ja), 3)
        cv.text((x0 + (w1 + w2) / 2, base + 102), f'AK + KC = AC = {L["AC"]:.4f}', font('Inter-SemiBold', 22), fade(BLUE, ja), 'mm')
    cv.text((x0, 905), 'An area picture of the algebra — not a cut-up of ABCD.', font('Inter-Regular', 21), fade(SUBTLE, a), 'ls')

def panel_qed(cv, t, pts, m):
    L, first, second, total, K, k = m
    a = span(t, 48.3, 49.2)
    big = font('Fraunces-Text', 46); mono = font('JetBrainsMono-Medium', 15)
    rows = [
        (48.6, 'ADD THE TWO RESULTS', [('AK · BD', TEAL), ('  +  ', MUTED), ('KC · BD', AMBER), ('  =  ', MUTED), ('AB · CD', TEAL), ('  +  ', MUTED), ('AD · BC', AMBER)]),
        (49.8, 'FACTOR OUT BD', [('(AK + KC)', INK), (' · ', MUTED), ('BD', PURPLE), ('  =  ', MUTED), ('AB · CD', TEAL), ('  +  ', MUTED), ('AD · BC', AMBER)]),
    ]
    out = 1 - span(t, 52.6, 53.4)
    for i, (t0, lab, runs) in enumerate(rows):
        r = span(t, t0, t0 + .8) * out
        if r > 0:
            y = 350 + i * 120
            cv.text((1060, y - 44), lab, mono, fade(SUBTLE, r))
            cv.rich((1060, y + 8), faded(runs, r), font('Fraunces-Text', 38))
    r = span(t, 51, 52) * out
    if r > 0:
        cv.text((1060, 556), 'AK + KC = AC, SO', mono, fade(SUBTLE, r))
        cv.rect(1040, 580, 1840, 690, fill=fade(SURFACE2, r), outline=fade(mixc(BG, BRASS, .6), r), w=2, r=16)
        cv.rich((1440, 652), faded(eq_runs('main'), r), big, 'm')
    # Pythagoras coda
    p = span(t, 54, 55)
    if p > 0:
        cv.text((1060, 330), 'A RECTANGLE IS CYCLIC', mono, fade(SUBTLE, p))
        cv.rich((1060, 400), faded([('d', BLUE), (' · ', MUTED), ('d', PURPLE), ('  =  ', MUTED), ('a · a', TEAL), ('  +  ', MUTED), ('b · b', AMBER)], p), font('Fraunces-Text', 44))
        q = span(t, 55.4, 56.4)
        if q > 0:
            cv.rect(1040, 450, 1700, 560, fill=fade(SURFACE2, q), outline=fade(mixc(BG, BRASS, .6), q), w=2, r=16)
            cv.rich((1370, 522), faded([('d²  =  a²  +  b²', INK)], q), font('Fraunces-Display', 54), 'm')
            cv.text((1060, 640), 'Hello again,', font('Fraunces-Text', 40), fade(INK, q), 'ls')
            cv.text((1060 + cv.width('Hello again, ', font('Fraunces-Text', 40)), 640), 'Pythagoras.', font('Fraunces-DisplayItalic', 44), fade(BRASS, q), 'ls')
        e = span(t, 57.2, 58.2)
        if e > 0:
            cv.line((1060, 740), (1500, 740), fade(LINE, e), 1.5)
            cv.text((1060, 790), 'Claudius Ptolemy · Almagest · c. 150 CE', font('Inter-Medium', 24), fade(MUTED, e), 'ls')
            cv.text((1060, 830), 'One clever cut, two similarities, one theorem.', font('Inter-Regular', 22), fade(SUBTLE, e), 'ls')
        # labels on the rectangle sides in the diagram
        A, B, C, D = [scr(x) for x in pts]
        fa = font('Fraunces-DisplayItalic', 30)
        cv.text(((A[0] + B[0]) / 2, A[1] - 26), 'a', fa, fade(TEAL, p), 'mm')
        cv.text((B[0] + 36, (B[1] + C[1]) / 2), 'b', fa, fade(AMBER, p), 'mm')

def caption(cv, t):
    i = min(9, int(t // 6)); local = t - i * 6
    a = span(local, 0, .45) * (1 - span(local, 5.6, 6)) if i < 9 else span(local, 0, .45)
    cv.rect(0, 990, W, H, fill=mixc(BG, SURFACE, .9))
    cv.line((0, 990), (W, 990), LINE, 1.2)
    cv.text((W / 2, 1035), CAPTIONS[i], font('Inter-Medium', 29), fade(INK, a), 'mm')
    cv.text((1830, 1035), f'{int(t) // 60:02d}:{int(t) % 60:02d}', font('JetBrainsMono-Medium', 16), SUBTLE, 'rm')

def frame(t: float) -> Image.Image:
    cv = Canvas()
    ch = min(4, int(t // 12))
    pts = [on_circle(a) for a in angles_at(t)]
    m = metrics(pts)
    draw_backdrop(cv, t)
    draw_quad(cv, t, pts, m)
    header(cv, t, ch)
    title(cv, t, ch)
    if t < 12: panel_balance(cv, t, m)
    elif t < 24: panel_cut(cv, t)
    elif t < 36: panel_similar(cv, t, pts, m)
    elif t < 48: panel_bridge(cv, t, m)
    else: panel_qed(cv, t, pts, m)
    caption(cv, t)
    return cv.im.resize((W, H), Image.LANCZOS)

def render_bytes(i: int) -> bytes: return frame(i / FPS).tobytes()

def ffmpeg_exe() -> str:
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        exe = shutil.which('ffmpeg')
        if not exe: sys.exit('Install imageio-ffmpeg or put ffmpeg on PATH.')
        return exe

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview', type=float, nargs='*', help='write PNG stills at these times and exit')
    ap.add_argument('--workers', type=int, default=min(4, os.cpu_count() or 1))
    args = ap.parse_args()
    if args.preview:
        for s in args.preview:
            frame(s).save(OUT / f'preview-{s:05.1f}.png'); print('preview', s)
        return
    frame(46.5).convert('RGB').save(OUT / 'ptolemy-poster.jpg', quality=90, optimize=True, progressive=True)
    out = OUT / 'ptolemy-explainer.mp4'
    cmd = [ffmpeg_exe(), '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = FPS * DURATION
    try:
        with Pool(args.workers) as pool:
            for n, data in enumerate(pool.imap(render_bytes, range(total), chunksize=6)):
                proc.stdin.write(data)
                if n % (FPS * 5) == 0: print(f'{n / FPS:4.0f}s / {DURATION}s', flush=True)
    finally:
        proc.stdin.close()
    if proc.wait(): raise RuntimeError('ffmpeg encoding failed')
    print(f'Rendered {DURATION}s at {W}×{H}, {FPS} fps: {out.stat().st_size:,} bytes')

if __name__ == '__main__':
    main()
