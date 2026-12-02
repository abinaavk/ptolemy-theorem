"""Render the one-minute Ptolemy film (1920×1080, 30 fps, silent, H.264 High@4.0).

Usage:  python scripts/render_explainer.py [--preview SECONDS ...] [--workers N]

Requires Pillow. Encoding uses imageio-ffmpeg when installed, otherwise an
`ffmpeg` executable on PATH. Frames are drawn at 2× and downsampled, so lines
and type are anti-aliased. Every length, product and the point K come from
exact coordinates.

The film is animated, not a slideshow: the figure draws itself, the copied
angle rotates into place to create K, similar triangles lift out of the
diagram and scale onto each other, and AK / KC peel off the diagonal to
become the widths of the two product rectangles.

All on-screen text stays above y = 940 so native video controls never cover
it. Chapters start at 0, 12, 24, 36 and 48 s (the page's chapter buttons).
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

BG = (10, 13, 20); PANEL = (17, 22, 32)
INK = (239, 233, 220); MUTED = (170, 163, 149); SUBTLE = (128, 123, 112); LINE = (38, 44, 56)
BRASS = (226, 186, 116); TEAL = (95, 214, 185); AMBER = (244, 166, 92)
BLUE = (128, 181, 255); PURPLE = (188, 158, 255); ROSE = (242, 140, 166)

CHAPTERS = [('Four points.', 'One circle.'), ('One clever', 'cut.'), ('Two similar', 'pairs.'),
            ('The Rectangle', 'Bridge.'), ('Add the pieces.', 'Q.E.D.')]
NARRATION = [
    'Four points on one circle, in the order A, B, C, D.',
    'Multiply the diagonals. Add the products of opposite sides.',
    'Copy the angle DBC at B. The copied ray meets AC at K.',
    'Angles BAC and BDC stand on the same arc BC, so they are equal.',
    'Two equal angles: triangles ABK and DBC are similar.',
    'Subtract equal angles at B: triangles ABD and KBC are similar too.',
    'Lift AK and KC off the diagonal. Give both the height BD.',
    'Their areas are AB · CD and AD · BC. Together they make AC · BD.',
    'AK + KC = AC, so the two products add up to the diagonal product.',
    'For a rectangle the diagonals are equal: d² = a² + b².',
]
CHAPTER_TAGS = ['BALANCE', 'THE CUT', 'SIMILAR TRIANGLES', 'RECTANGLE BRIDGE', 'Q.E.D.']
SYMBOLS = set('∠△∼↔∎')

_fonts: dict = {}
def font(name, size):
    key = (name, round(size * SS))
    if key not in _fonts: _fonts[key] = ImageFont.truetype(str(FONTS / f'{name}.ttf'), round(size * SS))
    return _fonts[key]
def symfont(size): return font('DejaVuSans-Symbols', size / SS)

# ---------------------------------------------------------------- maths
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def ease_io(t): t = clamp(t); return 4 * t ** 3 if t < .5 else 1 - (-2 * t + 2) ** 3 / 2
def ease_out(t): t = clamp(t); return 1 - (1 - t) ** 3
def back(t):
    t = clamp(t); c = 1.9; u = t - 1
    return 1 + u * u * ((c + 1) * u + c)
def span(t, a, b, f=ease): return f((t - a) / (b - a))
def window(t, a, b, fin=.6, fout=.6): return span(t, a, a + fin) * (1 - span(t, b - fout, b))
def mix(a, b, t): return a + (b - a) * t
def mixc(c1, c2, t): return tuple(round(mix(x, y, clamp(t))) for x, y in zip(c1, c2))
def fade(c, a, under=BG): return mixc(under, c, a)
def dist(p, q): return math.hypot(p[0] - q[0], p[1] - q[1])
def lerp(p, q, t): return (mix(p[0], q[0], t), mix(p[1], q[1], t))
def on_circle(a): return (math.cos(a), math.sin(a))
def ang(p, q): return math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))
def sdiff(a, b): return ((b - a + 540) % 360) - 180

BASE = [-2.28, -0.45, 0.9, 2.6]
RECT = [math.atan2(y, x) for x, y in [(-.6, -.8), (.6, -.8), (.6, .8), (-.6, .8)]]
DRIFT = [(.34, .55, 0.0), (.30, .47, 1.7), (.32, .61, 3.1), (.28, .43, 4.4)]

def angles_at(t):
    if t < 12:
        env = span(t, 4.4, 5.6) * (1 - span(t, 9.4, 11.4))
        return [b + amp * math.sin((t - 4.4) * w + ph) * env for b, (amp, w, ph) in zip(BASE, DRIFT)]
    if t >= 54: return [mix(b, r, span(t, 54, 56.2, ease_io)) for b, r in zip(BASE, RECT)]
    return list(BASE)

def metrics(pts):
    A, B, C, D = pts
    L = dict(AB=dist(A, B), BC=dist(B, C), CD=dist(C, D), AD=dist(A, D), AC=dist(A, C), BD=dist(B, D))
    first, second = L['AB'] * L['CD'], L['AD'] * L['BC']
    k = first / (L['BD'] * L['AC'])
    return L, first, second, L['AC'] * L['BD'], lerp(A, C, k), k

CX, CY, R = 540, 560, 300
def scr(p): return (CX + R * p[0], CY + R * p[1])

# ---------------------------------------------------------------- canvas
class Canvas:
    def __init__(self):
        self.im = Image.new('RGB', (W * SS, H * SS), BG); self.d = ImageDraw.Draw(self.im)
    def s(self, p): return (p[0] * SS, p[1] * SS)
    def line(self, a, b, col, w=3, cap=True):
        self.d.line([self.s(a), self.s(b)], fill=col, width=max(1, round(w * SS)))
        if cap:
            r = w * SS / 2
            for p in (a, b):
                x, y = self.s(p); self.d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    def grow(self, a, b, p, col, w=3):
        if p > 0: self.line(a, lerp(a, b, clamp(p)), col, w)
    def dashed(self, a, b, col, w=2.5, dash=16, gap=12, p=1.0):
        L = dist(a, b) * clamp(p); total = dist(a, b)
        if L < 1e-6: return
        pos = 0.0
        while pos < L:
            e = min(L, pos + dash); self.line(lerp(a, b, pos / total), lerp(a, b, e / total), col, w); pos += dash + gap
    def circle(self, c, r, outline=None, fill=None, w=2):
        if r <= 0: return
        x, y = self.s(c); Rr = r * SS
        self.d.ellipse((x - Rr, y - Rr, x + Rr, y + Rr), outline=outline, fill=fill, width=max(1, round(w * SS)) if outline else 0)
    def poly(self, pts, fill=None, outline=None, w=3):
        if fill: self.d.polygon([self.s(p) for p in pts], fill=fill)
        if outline:
            for i in range(len(pts)): self.line(pts[i], pts[(i + 1) % len(pts)], outline, w)
    def rect(self, x0, y0, x1, y1, fill=None, outline=None, w=2, r=0):
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        self.d.rounded_rectangle((x0 * SS, y0 * SS, x1 * SS, y1 * SS), radius=r * SS, fill=fill, outline=outline, width=max(1, round(w * SS)) if outline else 0)
    def arc(self, c, r, a0, a1, col, w=3):
        if abs(a1 - a0) < .05: return
        if a1 < a0: a0, a1 = a1, a0
        x, y = self.s(c); Rr = r * SS
        self.d.arc((x - Rr, y - Rr, x + Rr, y + Rr), a0, a1, fill=col, width=max(1, round(w * SS)))
    def wedge(self, c, r, a0, a1, fill):
        if a1 < a0: a0, a1 = a1, a0
        n = max(4, int((a1 - a0) / 3))
        pts = [c] + [(c[0] + r * math.cos(math.radians(mix(a0, a1, i / n))), c[1] + r * math.sin(math.radians(mix(a0, a1, i / n)))) for i in range(n + 1)]
        self.d.polygon([self.s(p) for p in pts], fill=fill)
    def segs(self, s, f):
        out = []
        for ch in s:
            g = symfont(f.size) if ch in SYMBOLS else f
            if out and out[-1][1] is g: out[-1][0] += ch
            else: out.append([ch, g])
        return out
    def width(self, s, f): return sum(self.d.textlength(t, font=g) for t, g in self.segs(s, f)) / SS
    def text(self, xy, s, f, col, anchor='ls'):
        segs = self.segs(s, f); total = sum(self.d.textlength(t, font=g) for t, g in segs)
        x, y = self.s(xy); x -= total / 2 if anchor[0] == 'm' else total if anchor[0] == 'r' else 0
        for t, g in segs:
            self.d.text((x, y), t, font=g, fill=col, anchor='l' + anchor[1]); x += self.d.textlength(t, font=g)
    def rich(self, xy, runs, f, anchor='l', alpha=1.0, under=BG):
        total = sum(self.width(s, f) for s, _ in runs)
        x = xy[0] - (total / 2 if anchor == 'm' else total if anchor == 'r' else 0)
        for s, col in runs:
            self.text((x, xy[1]), s, f, fade(col, alpha, under)); x += self.width(s, f)
        return total

def angle_arc(cv, V, P, Q, r, col, w=3.5, p=1.0, double=False):
    a1, a2 = ang(V, P), ang(V, Q); d = sdiff(a1, a2)
    cv.arc(V, r, a1, a1 + d * clamp(p), col, w)
    if double: cv.arc(V, r + 9, a1, a1 + d * clamp(p), col, w)

# ---------------------------------------------------------------- layers
def backdrop(cv, t):
    ring = span(t, .2, 1.8, ease_out)
    for i in range(120):
        if i / 120 > ring: break
        a = math.radians(i * 3 - 90); r0 = R + 46; r1 = r0 + (18 if i % 10 == 0 else 10 if i % 5 == 0 else 5)
        col = fade(BRASS, .75) if i % 10 == 0 else fade(SUBTLE, .5)
        cv.line((CX + r0 * math.cos(a), CY + r0 * math.sin(a)), (CX + r1 * math.cos(a), CY + r1 * math.sin(a)), col, 2 if i % 10 == 0 else 1.3)
    cv.arc((CX, CY), R + 46, -90, -90 + 360 * ring, fade(BRASS, .35), 1.6)
    cv.arc((CX, CY), R + 76, -90, -90 + 360 * ring, LINE, 1.3)
    orbit = span(t, .1, 1.6, ease_out)
    for i in range(120):
        if i / 120 > orbit: break
        a = math.radians(i * 3 - 90); cv.circle((CX + R * math.cos(a), CY + R * math.sin(a)), 1.8, fill=fade(INK, .4))

def header(cv, t):
    a = span(t, .3, 1.2); ch = min(4, int(t // 12))
    mono = font('JetBrainsMono-Medium', 20)
    cv.text((84, 72), 'PTOLEMY’S THEOREM', mono, fade(BRASS, a))
    cv.text((1836, 72), f'{ch + 1:02d} / 05 · {CHAPTER_TAGS[ch]}', mono, fade(MUTED, a), 'rs')
    for i in range(5):
        x0 = 84 + i * 354; x1 = x0 + 334
        cv.rect(x0, 98, x1, 102, fill=fade(LINE, a), r=2)
        f = clamp((t - i * 12) / 12)
        if f > 0: cv.rect(x0, 98, x0 + (x1 - x0) * f, 102, fill=fade(BRASS, a), r=2)

PX = 1060
def title_block(cv, t):
    ch = min(4, int(t // 12)); local = t - ch * 12
    a = span(local, .1 if ch else .5, (.1 if ch else .5) + .7) * (1 - span(local, 11.35, 11.95)) if ch < 4 else span(local, .1, .8) * (1 - span(t, 58.2, 58.8))
    if a <= 0: return
    head, tail = CHAPTERS[ch]; y = 228 + 22 * (1 - a)
    f1 = font('Fraunces-Display', 82); f2 = font('Fraunces-DisplayItalic', 82)
    cv.text((PX, y), head + ' ', f1, fade(INK, a))
    cv.text((PX + cv.width(head + ' ', f1), y), tail, f2, fade(BRASS, a))
    i = min(9, int(t // 6)); l6 = t - i * 6
    na = span(l6, .15, .7) * (1 - span(l6, 5.55, 5.95)) if i < 9 else span(l6, .15, .7) * (1 - span(t, 58.2, 58.8))
    wrap_text(cv, (PX, 296), NARRATION[i], font('Inter-Regular', 31), fade(MUTED, na), 780)

def wrap_text(cv, xy, s, f, col, maxw, lh=44):
    words, line, y = s.split(), '', xy[1]
    for wd in words:
        trial = (line + ' ' + wd).strip()
        if cv.width(trial, f) > maxw and line:
            cv.text((xy[0], y), line, f, col); y += lh; line = wd
        else: line = trial
    if line: cv.text((xy[0], y), line, f, col)

def figure(cv, t, pts, m):
    L, first, second, total, K, k = m
    A, B, C, D = [scr(p) for p in pts]; Ks = scr(K)
    # draw-on of the quadrilateral
    pop = [span(t, 1.3 + .22 * i, 1.75 + .22 * i, back) for i in range(4)]
    sides = [span(t, 2.4 + .3 * i, 2.75 + .3 * i, ease_out) for i in range(4)]
    diag = span(t, 3.6, 4.4, ease_out)
    fillA = span(t, 4.2, 5)
    p1 = window(t, 24.4, 30.4, .8, .5); p2 = window(t, 30.4, 36.2, .8, .6)
    p1ghost = .35 * span(t, 30.0, 30.6) * (1 - span(t, 35.6, 36.2)); p2keep = 0
    if fillA: cv.poly([A, B, C, D], fill=fade(BRASS, .06 * fillA))
    if p1: cv.poly([A, B, Ks], fill=fade(TEAL, .26 * p1)); cv.poly([D, B, C], fill=fade(TEAL, .14 * p1))
    if p2: cv.poly([A, B, D], fill=fade(AMBER, .14 * p2)); cv.poly([Ks, B, C], fill=fade(AMBER, .26 * p2))
    # same-arc glow on the rim
    rim = window(t, 18.4, 23.8, 1.0, .6)
    if rim: cv.arc((CX, CY), R, ang((CX, CY), B), ang((CX, CY), B) + (sdiff(ang((CX, CY), B), ang((CX, CY), C)) % 360) * span(t, 18.4, 19.4, ease_out), fade(ROSE, rim), 7)
    focus = max(p1, p2)
    dimd = 1 - .5 * focus
    if diag:
        cv.dashed(A, C, fade(BLUE, dimd), 3, p=diag); cv.dashed(B, D, fade(PURPLE, dimd), 3, p=diag)
    for (P, Q, col), g in zip([(A, B, TEAL), (B, C, AMBER), (C, D, TEAL), (D, A, AMBER)], sides):
        cv.grow(P, Q, g, fade(col, 1 - .35 * focus), 4.5)
    for tri, col, a in (((A, B, Ks), TEAL, p1), ((D, B, C), TEAL, p1), ((A, B, D), AMBER, p2), ((Ks, B, C), AMBER, p2)):
        if a:
            for i in range(3): cv.line(tri[i], tri[(i + 1) % 3], fade(col, a), 4)
    # --- the cut: open angle DBC, rotate a copy onto BA, extend to K
    wedge_in = window(t, 12.4, 30.2, .9, .6)
    tD, tC, tA = ang(B, D), ang(B, C), ang(B, A); dDC = sdiff(tD, tC); rot = sdiff(tD, tA)
    if wedge_in:
        open_p = span(t, 12.4, 13.6, ease_out)
        cv.wedge(B, 92, tD, tD + dDC * open_p, fade(BRASS, .18 * wedge_in))
        cv.arc(B, 92, tD, tD + dDC * open_p, fade(BRASS, wedge_in), 3.5)
    rp = span(t, 13.9, 16.0, ease_io)
    copy_in = window(t, 13.7, 30.2, .4, .6)
    if copy_in and rp > 0:
        a0 = tD + rot * rp; a1 = a0 + dDC
        cv.wedge(B, 130, a0, a1, fade(BRASS, .22 * copy_in))
        for a_ in (a0, a1):
            cv.line(B, (B[0] + 150 * math.cos(math.radians(a_)), B[1] + 150 * math.sin(math.radians(a_))), fade(BRASS, copy_in), 2.5)
        cv.arc(B, 130, a0, a1, fade(BRASS, copy_in), 3.5)
    ray = span(t, 16.0, 17.2, ease_out) * (1 - span(t, 53.4, 54))
    if ray:
        cv.dashed(B, Ks, fade(INK, .95), 2.6, 10, 9, p=ray)
    kpop = span(t, 17.1, 17.6, back) * (1 - span(t, 53.4, 54))
    if kpop:
        ring = span(t, 17.1, 18.3, ease_out)
        if ring < 1: cv.circle(Ks, 10 + 50 * ring, outline=fade(BRASS, 1 - ring), w=3)
        cv.circle(Ks, 9 * kpop, fill=BRASS, outline=BG, w=3)
        cv.text((Ks[0] - 26, Ks[1] + 36), 'K', font('Fraunces-DisplayItalic', 42), fade(INK, clamp(kpop)), 'mm')
    # same-arc angles (double rose arcs) grow
    sa = window(t, 19.4, 30.2, .5, .6)
    if sa:
        g = span(t, 19.4, 20.4, ease_out)
        angle_arc(cv, A, B, C, 50, fade(ROSE, sa), 3.5, g, True); angle_arc(cv, D, B, C, 50, fade(ROSE, sa), 3.5, g, True)
    # second pair angles
    s2 = window(t, 30.6, 36.2, .6, .6)
    if s2:
        g = span(t, 30.6, 31.6, ease_out)
        angle_arc(cv, B, A, D, 70, fade(BRASS, s2), 3.5, g); angle_arc(cv, B, Ks, C, 56, fade(BRASS, s2), 3.5, g)
        angle_arc(cv, D, B, A, 50, fade(ROSE, s2), 3.5, g, True); angle_arc(cv, C, B, Ks, 50, fade(ROSE, s2), 3.5, g, True)
    # AK / KC split (bridge + QED)
    split = window(t, 36.4, 53.6, .8, .6)
    if split:
        cv.line(A, Ks, fade(TEAL, split), 10); cv.line(Ks, C, fade(AMBER, split), 10); cv.circle(Ks, 9, fill=BRASS, outline=BG, w=3)
    whole = window(t, 48.6, 53.6, .8, .6) * (.5 + .5 * math.sin((t - 48.6) * 4)) if 48.6 < t < 53.6 else 0
    if whole > 0: cv.line(A, C, fade(BLUE, .55 * whole, AMBER), 4)
    # vertices with pop
    fl = font('Fraunces-DisplayItalic', 44)
    for (name, P, u), pp in zip(zip('ABCD', (A, B, C, D), pts), pop):
        if pp <= 0: continue
        cv.circle(P, 11 * pp, fill=BG, outline=INK, w=3.5)
        cv.text((P[0] + u[0] * 46, P[1] + u[1] * 46), name, fl, fade(INK, clamp(pp)), 'mm')
    # Pythagoras labels on the rectangle
    py = span(t, 56, 56.8)
    if py:
        fa = font('Fraunces-DisplayItalic', 40)
        cv.text(((A[0] + B[0]) / 2, A[1] - 34), 'a', fa, fade(TEAL, py), 'mm')
        cv.text((B[0] + 40, (B[1] + C[1]) / 2), 'b', fa, fade(AMBER, py), 'mm')
        cv.text(((A[0] + C[0]) / 2 + 30, (A[1] + C[1]) / 2 - 10), 'd', fa, fade(BLUE, py), 'mm')

# ---------------------------------------------------------------- panels
def panel_balance(cv, t, m):
    L, first, second, total, K, k = m
    a = span(t, 4.6, 5.6) * (1 - span(t, 11.3, 11.9))
    if a <= 0: return
    lab = font('JetBrainsMono-Medium', 24); num = font('JetBrainsMono-Medium', 64)
    y0 = 430
    cv.rich((PX, y0), [('AC', BLUE), (' × ', MUTED), ('BD', PURPLE)], lab, alpha=a)
    cv.text((PX, y0 + 76), f'{total:.4f}', num, fade(INK, a))
    cv.text((PX + 382, y0 + 70), '=', font('Fraunces-Display', 70), fade(TEAL, a), 'ms')
    cv.rich((PX + 450, y0), [('AB × CD', TEAL), (' + ', MUTED), ('AD × BC', AMBER)], lab, alpha=a)
    cv.text((PX + 450, y0 + 76), f'{first + second:.4f}', num, fade(INK, a))
    u = 150; by = 600; g = span(t, 5.2, 6.6, ease_out)   # longest bar (≈4.0) keeps its label inside the frame
    cv.rect(PX, by, PX + total * u * g, by + 46, fill=fade(mixc(BG, BLUE, .28), a), outline=fade(BLUE, a), r=8)
    cv.rect(PX, by + 70, PX + first * u * g, by + 116, fill=fade(mixc(BG, TEAL, .28), a), outline=fade(TEAL, a), r=8)
    cv.rect(PX + first * u * g, by + 70, PX + (first + second) * u * g, by + 116, fill=fade(mixc(BG, AMBER, .28), a), outline=fade(AMBER, a), r=8)
    eq = span(t, 6.6, 7.4) * a
    if eq:
        x = PX + total * u
        cv.dashed((x, by - 16), (x, by + 132), fade(BRASS, eq), 2.5, 8, 7)
        cv.text((x + 18, by + 92), 'same length', font('Inter-Medium', 26), fade(BRASS, eq), 'lm')
    cv.text((PX, 820), 'The points move. The balance never breaks.', font('Fraunces-Text', 38), fade(INK, span(t, 7, 7.8) * a))

def big_eq(cv, xy, runs, a, size=60, anchor='l'):
    if a > 0: cv.rich((xy[0], xy[1] + 16 * (1 - a)), runs, font('Fraunces-Text', size), anchor, a)

def panel_cut(cv, t):
    out = 1 - span(t, 23.3, 23.9)
    big_eq(cv, (PX, 470), [('∠ABK', BRASS), ('  =  ', MUTED), ('∠DBC', BRASS)], span(t, 14.6, 15.4) * out, 64)
    k = span(t, 17.6, 18.3) * out
    if k: cv.rich((PX, 545), [('K', INK), (' lies inside ', MUTED), ('AC', BLUE), ('  →  AK + KC = AC', MUTED)], font('Inter-Medium', 32), alpha=k)
    big_eq(cv, (PX, 690), [('∠BAK', ROSE), ('  =  ', MUTED), ('∠BDC', ROSE)], span(t, 20.2, 21) * out, 64)
    s = span(t, 20.8, 21.6) * out
    if s: cv.text((PX, 750), 'Same arc BC → same angle.', font('Inter-Regular', 30), fade(MUTED, s))

def norm_shape(P, Q, Rr, scale):
    ux, uy = Q[0] - P[0], Q[1] - P[1]; l = math.hypot(ux, uy); ux, uy = ux / l, uy / l
    rx, ry = Rr[0] - P[0], Rr[1] - P[1]
    return [(0, 0), (l * scale, 0), ((rx * ux + ry * uy) * scale, -abs(rx * uy - ry * ux) * scale)]

def flying_pair(cv, t, t0, src, names, col, row_y, pts_u, t_out):
    """Lift two similar triangles out of the figure, park them in the panel, then scale the first onto the second."""
    S = 175
    shapes = [norm_shape(*tri_u, S) for tri_u in pts_u]
    anchors = [(PX + 10, row_y), (PX + 400, row_y)]
    out = 1 - span(t, t_out, t_out + .6)
    if out <= 0: return
    lab = font('Fraunces-DisplayItalic', 34)
    for i, (shape, anchor, srcpts, nm) in enumerate(zip(shapes, anchors, src, names)):
        f = span(t, t0 + .25 * i, t0 + 1.4 + .25 * i, ease_io)
        if f <= 0: continue
        tgt = [(anchor[0] + x, anchor[1] + y) for x, y in shape]
        lift = math.sin(math.pi * f) * 60
        cur = [(mix(s[0], g[0], f), mix(s[1], g[1], f) - lift) for s, g in zip(srcpts, tgt)]
        a = clamp(f * 3) * out
        cv.poly(cur, fill=fade(mixc(BG, col, .26), a), outline=fade(col, a), w=3.5)
        if f > .85:
            la = span(f, .85, 1) * out
            for j, (p, n) in enumerate(zip(cur, nm)):
                off = (0, 34) if j < 2 else (0, -26)
                cv.text((p[0] + off[0], p[1] + off[1]), n, lab, fade(INK, la), 'mm')
    # scale the first copy onto the second: a perfect fit means “same shape”
    g = span(t, t0 + 2.0, t0 + 3.1, ease_io) * (1 - span(t, t0 + 3.6, t0 + 4.2))
    if g > 0:
        s0 = shapes[0]; ratio = dist(shapes[1][0], shapes[1][1]) / dist(s0[0], s0[1])
        ax = mix(anchors[0][0], anchors[1][0], g); sc = mix(1, ratio, g)
        ghost = [(ax + x * sc, row_y + y * sc) for x, y in s0]
        cv.poly(ghost, outline=fade(INK, .9 * out), w=2.5)
    sim = span(t, t0 + 3.2, t0 + 3.8) * out
    if sim:
        cv.text((PX + 345, row_y - 40), '∼', font('Fraunces-Display', 70), fade(MUTED, sim), 'mm')

def panel_similar(cv, t, pts, m):
    L, first, second, total, K, k = m
    A, B, C, D = pts
    As, Bs, Cs, Ds, Ks = [scr(p) for p in (A, B, C, D, K)]
    row, eq_y = 660, 770
    flying_pair(cv, t, 25.0, [(As, Bs, Ks), (Ds, Bs, Cs)], ['ABK', 'DBC'], TEAL, row, [(A, B, K), (D, B, C)], 30.0)
    big_eq(cv, (PX, eq_y), [('AK · BD', TEAL), ('  =  ', MUTED), ('AB · CD', TEAL)], span(t, 28.4, 29.2) * (1 - span(t, 30.0, 30.6)), 60)
    # the first result shrinks to a summary line while the second pair takes the stage
    keep = span(t, 30.3, 31.0) * (1 - span(t, 35.4, 36.0))
    if keep: cv.rich((PX, 846), [('Already shown:  ', SUBTLE), ('AK · BD = AB · CD', TEAL)], font('Inter-SemiBold', 28), alpha=keep)
    flying_pair(cv, t, 31.0, [(As, Bs, Ds), (Ks, Bs, Cs)], ['ABD', 'KBC'], AMBER, row, [(A, B, D), (K, B, C)], 35.4)
    big_eq(cv, (PX, eq_y), [('KC · BD', AMBER), ('  =  ', MUTED), ('AD · BC', AMBER)], span(t, 34.2, 35.0) * (1 - span(t, 35.4, 36.0)), 60)

def panel_bridge(cv, t, pts, m):
    L, first, second, total, K, k = m
    A, B, C, D = [scr(p) for p in pts]; Ks = scr(K)
    out = 1 - span(t, 47.3, 47.9)
    u = 222; x0 = 1150; base = 904
    AK, KC, BD = k * L['AC'], (1 - k) * L['AC'], L['BD']
    gap = 40 * (1 - span(t, 43.4, 45.0, ease_io))
    # segments fly from the diagram to the baseline
    f = span(t, 37.4, 39.4, ease_io)
    tA = (x0, base); tK1 = (x0 + AK * u, base); tK2 = (x0 + AK * u + gap, base); tC = (x0 + AK * u + gap + KC * u, base)
    lift = math.sin(math.pi * f) * 80
    def fly(p, q):
        return (mix(p[0], q[0], f), mix(p[1], q[1], f) - lift)
    if f > 0 and out > 0:
        cv.line(fly(A, tA), fly(Ks, tK1), fade(TEAL, out), 9)
        cv.line(fly(Ks, tK2), fly(C, tC), fade(AMBER, out), 9)
    fb = span(t, 37.8, 39.8, ease_io)
    hx = x0 - 46
    if fb > 0 and out > 0:
        p = (mix(B[0], hx, fb), mix(B[1], base - BD * u, fb) - math.sin(math.pi * fb) * 60)
        q = (mix(D[0], hx, fb), mix(D[1], base, fb) - math.sin(math.pi * fb) * 60)
        cv.line(p, q, fade(PURPLE, out), 6)
        if fb > .95: cv.text((hx - 22, base - BD * u / 2), 'BD', font('Inter-SemiBold', 30), fade(PURPLE, out), 'rm')
    # rectangles grow upward
    gr = span(t, 39.8, 41.6, ease_out)
    if gr > 0 and out > 0:
        h = BD * u * gr
        for xa, xb, col, top, val in [(tA[0], tK1[0], TEAL, 'AB · CD', first), (tK2[0], tC[0], AMBER, 'AD · BC', second)]:
            cv.rect(xa, base - h, xb, base, fill=fade(mixc(BG, col, .22), out), outline=fade(col, out), w=3, r=6 * (1 - span(t, 43.4, 45)))
            la = span(t, 41.4, 42.2) * out
            if la:
                cx = (xa + xb) / 2; cy = base - BD * u / 2
                cv.text((cx, cy - 34), {TEAL: 'AK · BD', AMBER: 'KC · BD'}[col], font('Inter-Medium', 26), fade(col, la), 'mm')
                cv.text((cx, cy + 6), '= ' + top, font('Fraunces-Text', 32), fade(INK, span(t, 42.2, 43) * out), 'mm')
                cv.text((cx, cy + 50), f'{val:.4f}', font('JetBrainsMono-Medium', 28), fade(INK, span(t, 42.2, 43) * out), 'mm')
        wl = span(t, 40.6, 41.4) * out
        if wl:
            cv.text(((tA[0] + tK1[0]) / 2, base + 36), 'AK', font('Inter-SemiBold', 28), fade(TEAL, wl), 'mm')
            cv.text(((tK2[0] + tC[0]) / 2, base + 36), 'KC', font('Inter-SemiBold', 28), fade(AMBER, wl), 'mm')
    jn = span(t, 45.0, 45.8) * out
    if jn:
        top = base - BD * u - 30
        cv.line((tA[0], top), (tC[0], top), fade(BLUE, jn), 3)
        cv.line((tA[0], top - 10), (tA[0], top + 10), fade(BLUE, jn), 3); cv.line((tC[0], top - 10), (tC[0], top + 10), fade(BLUE, jn), 3)
        cv.text(((tA[0] + tC[0]) / 2, top - 22), f'AC = AK + KC   ·   area AC · BD = {total:.4f}', font('Inter-SemiBold', 26), fade(BLUE, jn), 'ms')

def panel_qed(cv, t, m):
    L, first, second, total, K, k = m
    out = 1 - span(t, 53.3, 53.9)
    f = font('Fraunces-Text', 54)
    terms = [('AC · BD', BLUE, -120), ('  =  ', MUTED, 0), ('AB · CD', TEAL, 90), ('  +  ', MUTED, 0), ('AD · BC', AMBER, 90)]
    x = PX + 20; y = 560
    for i, (s, col, dy) in enumerate(terms):
        a = span(t, 48.6 + .35 * i, 49.4 + .35 * i, ease_out) * out
        if a > 0: cv.text((x, y + dy * (1 - a)), s, f, fade(col, a))
        x += cv.width(s, f)
    box = span(t, 50.6, 51.6, ease_out) * out
    if box:
        x0, y0, x1, y1 = PX - 10, y - 74, x + 30, y + 34
        per = 2 * ((x1 - x0) + (y1 - y0)); L_ = per * box
        edges = [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]
        for p, q in edges:
            l = dist(p, q)
            if L_ <= 0: break
            cv.grow(p, q, min(1, L_ / l), fade(BRASS, out), 2.5); L_ -= l
    q = span(t, 51.4, 52) * out
    if q:
        cv.text((x + 60, y - 6), '∎', font('Fraunces-Display', 60), fade(BRASS, q))
        cv.text((PX, 680), 'One clever cut. Two similar pairs. One theorem.', font('Inter-Regular', 30), fade(MUTED, q))
    # Pythagoras coda
    p = span(t, 54.2, 55) * (1 - span(t, 58.2, 58.8))
    if p:
        cv.rich((PX, 480), [('d', BLUE), (' · ', MUTED), ('d', PURPLE), ('  =  ', MUTED), ('a · a', TEAL), ('  +  ', MUTED), ('b · b', AMBER)], font('Fraunces-Text', 54), alpha=p)
        g = span(t, 55.6, 56.4)
        if g:
            cv.rect(PX - 10, 540, PX + 520, 650, fill=fade(PANEL, g), outline=fade(mixc(BG, BRASS, .6), g), w=2, r=18)
            cv.text((PX + 255, 616), 'd² = a² + b²', font('Fraunces-Display', 64), fade(INK, g, PANEL), 'ms')
            cv.text((PX, 740), 'Hello again,', font('Fraunces-Text', 46), fade(INK, g))
            cv.text((PX + cv.width('Hello again, ', font('Fraunces-Text', 46)), 740), 'Pythagoras.', font('Fraunces-DisplayItalic', 50), fade(BRASS, g))

def end_card(cv, t):
    e = span(t, 58.4, 59.2)
    if not e: return
    cv.text((PX, 520), 'ptolemy', font('Fraunces-Display', 120), fade(INK, e))
    cv.text((PX + cv.width('ptolemy', font('Fraunces-Display', 120)), 520), '.', font('Fraunces-Display', 120), fade(BRASS, e))
    cv.text((PX, 590), 'Claudius Ptolemy · Almagest · c. 150 CE', font('Inter-Medium', 30), fade(MUTED, e))
    cv.rich((PX, 680), [('AC·BD', BLUE), (' = ', MUTED), ('AB·CD', TEAL), (' + ', MUTED), ('AD·BC', AMBER)], font('Fraunces-Text', 44), alpha=e)

def frame(t):
    cv = Canvas()
    pts = [on_circle(a) for a in angles_at(t)]
    m = metrics(pts)
    backdrop(cv, t); figure(cv, t, pts, m); header(cv, t); title_block(cv, t)
    if t < 12: panel_balance(cv, t, m)
    elif t < 24: panel_cut(cv, t)
    elif t < 36: panel_similar(cv, t, pts, m)
    elif t < 48: panel_bridge(cv, t, pts, m)
    else: panel_qed(cv, t, m); end_card(cv, t)
    return cv.im.resize((W, H), Image.LANCZOS)

def render_bytes(i): return frame(i / FPS).tobytes()

def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        exe = shutil.which('ffmpeg')
        if not exe: sys.exit('Install imageio-ffmpeg or put ffmpeg on PATH.')
        return exe

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview', type=float, nargs='*')
    ap.add_argument('--workers', type=int, default=min(4, os.cpu_count() or 1))
    args = ap.parse_args()
    if args.preview:
        for s in args.preview: frame(s).save(OUT / f'preview-{s:05.1f}.png')
        return
    frame(46.6).save(OUT / 'ptolemy-poster.jpg', quality=90, optimize=True, progressive=True)
    out = OUT / 'ptolemy-explainer.mp4'
    # High@4.0 plays everywhere (phones, hardware decoders); 2 s keyframes keep chapter seeks snappy.
    cmd = [ffmpeg_exe(), '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-tune', 'animation', '-profile:v', 'high', '-level:v', '4.0',
           '-g', str(FPS * 2), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        with Pool(args.workers) as pool:
            for n, data in enumerate(pool.imap(render_bytes, range(FPS * DURATION), chunksize=6)):
                proc.stdin.write(data)
                if n % (FPS * 10) == 0: print(f'{n / FPS:4.0f}s / {DURATION}s', flush=True)
    finally:
        proc.stdin.close()
    if proc.wait(): raise RuntimeError('ffmpeg encoding failed')
    print(f'Rendered {DURATION}s at {W}×{H}, {FPS} fps: {out.stat().st_size:,} bytes')

if __name__ == '__main__':
    main()
