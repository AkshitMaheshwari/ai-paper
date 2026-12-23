"""Draws the original topic illustrations (SVG, halftone, ink + vermilion) and renders them to compressed PNG.
Also cuts the evergreen brand artwork out of the approved reference pages.  Dev-time only: python tools/make_art.py"""
import io, math, os, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / '_handoff' / 'design'
OUT = ROOT / 'assets' / 'img'; SRC = ROOT / 'assets' / 'src'
P, K, R = '#FFEFDA', '#18130F', '#D62412'
DEFS = f'''<defs>
<pattern id="d1" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="1.5" fill="{K}"/></pattern>
<pattern id="d2" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="2.7" fill="{K}"/></pattern>
<pattern id="dr" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="2.1" fill="#8E1509"/></pattern>
</defs>'''
def burst(cx, cy, n=22, r0=250, r1=900):
    s = ''
    for i in range(n):
        a = 2*math.pi*i/n; w = .028 if i % 2 else .05
        s += f'<path d="M{cx+r0*math.cos(a):.0f} {cy+r0*math.sin(a):.0f}L{cx+r1*math.cos(a-w):.0f} {cy+r1*math.sin(a-w):.0f}L{cx+r1*math.cos(a+w):.0f} {cy+r1*math.sin(a+w):.0f}Z" fill="{K}" opacity=".9"/>'
    return s
def bg(cx=500, cy=300, rays=True):
    return f'<rect width="1000" height="640" fill="{P}"/><rect width="1000" height="640" fill="url(#d1)"/>' + (burst(cx, cy) if rays else '') + f'<circle cx="{cx}" cy="{cy}" r="270" fill="{P}"/><circle cx="{cx}" cy="{cy}" r="270" fill="url(#d1)" opacity=".45"/>'
def floor(y=560): return f'<rect x="0" y="{y}" width="1000" height="{640-y}" fill="{P}"/><rect x="0" y="{y}" width="1000" height="{640-y}" fill="url(#d2)"/><path d="M0 {y}H1000" stroke="{K}" stroke-width="7"/>'
def shape(d, fill=P, w=7, dots=None, extra=''):
    s = f'<path d="{d}" fill="{fill}" stroke="{K}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
    if dots: s = s[:-2].replace(f'stroke-width="{w}"', 'stroke-width="0"') + '/>' + f'<path d="{d}" fill="url(#{dots})" stroke="{K}" stroke-width="{w}" stroke-linejoin="round"/>'
    return s
def rr(x, y, w, h, r, fill=P, sw=7, dots=None):
    a = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{K}" stroke-width="{sw}"/>'
    if dots: a += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="url(#{dots})" stroke="{K}" stroke-width="{sw}"/>'
    return a
def limb(d, w=26, fill=P): return f'<path d="{d}" fill="none" stroke="{K}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{fill}" stroke-width="{w-13}" stroke-linecap="round" stroke-linejoin="round"/>'
def hand(x, y, r=21): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{P}" stroke="{K}" stroke-width="7"/><path d="M{x-7} {y+4}q7 6 14 0M{x-7} {y-5}q7 6 14 0" fill="none" stroke="{K}" stroke-width="4" stroke-linecap="round"/>'
def eyes(kind, x, y, c=P, s=1):
    L = lambda dx: {
      'open': f'<ellipse cx="{x+dx}" cy="{y}" rx="{10*s}" ry="{17*s}" fill="{c}"/>',
      'happy': f'<path d="M{x+dx-14*s} {y+7*s}Q{x+dx} {y-18*s} {x+dx+14*s} {y+7*s}" fill="none" stroke="{c}" stroke-width="{8*s}" stroke-linecap="round"/>',
      'sad': f'<ellipse cx="{x+dx}" cy="{y+3}" rx="{10*s}" ry="{13*s}" fill="{c}"/><path d="M{x+dx-14*s} {y-(8 if dx<0 else 24)*s}L{x+dx+14*s} {y-(24 if dx<0 else 8)*s}" stroke="{c}" stroke-width="{6*s}" stroke-linecap="round"/>',
      'flat': f'<path d="M{x+dx-13*s} {y}h{26*s}" stroke="{c}" stroke-width="{8*s}" stroke-linecap="round"/>',
      'x': f'<path d="M{x+dx-11*s} {y-11*s}l{22*s} {22*s}m0 {-22*s}l{-22*s} {22*s}" stroke="{c}" stroke-width="{7*s}" stroke-linecap="round"/>'}[kind]
    return L(-32*s) + L(32*s)
MOUTH = {'open': '', 'happy': 'M-16 32q16 18 32 0', 'sad': 'M-14 42q14 -16 28 0', 'flat': 'M-12 36h24', 'x': 'M-20 36l10 -8l10 8l10 -8l10 8'}
def robot(x, y, s=1, eye='happy', shirt=P, arms=('down', 'down'), extra=''):
    """origin = centre of head"""
    A = {'down': ('M-62 128Q-108 160 -96 218', -96, 226), 'up': ('M-62 128Q-128 110 -122 34', -122, 22), 'out': ('M-62 128Q-110 140 -152 112', -158, 108), 'hip': ('M-62 128Q-130 150 -72 200', -66, 204)}
    B = {'down': ('M62 128Q108 160 96 218', 96, 226), 'up': ('M62 128Q128 110 122 34', 122, 22), 'out': ('M62 128Q110 140 152 112', 158, 108), 'hip': ('M62 128Q130 150 72 200', 66, 204)}
    g = f'<g transform="translate({x} {y}) scale({s})">'
    for d, hx, hy in (A[arms[0]], B[arms[1]]): g += limb(d) + hand(hx, hy)
    g += shape('M-66 92Q0 78 66 92L78 250H-78Z', shirt, dots='dr' if shirt == R else 'd1') + rr(-26, 128, 52, 24, 5, R if shirt == P else P, 5)
    g += limb('M0 -78V-112', 14) + f'<circle cx="0" cy="-120" r="13" fill="{R}" stroke="{K}" stroke-width="6"/>'
    g += f'<ellipse cx="-104" cy="4" rx="20" ry="32" fill="{P}" stroke="{K}" stroke-width="7"/><ellipse cx="104" cy="4" rx="20" ry="32" fill="{P}" stroke="{K}" stroke-width="7"/><ellipse cx="104" cy="4" rx="20" ry="32" fill="url(#d2)"/>'
    g += rr(-100, -78, 200, 164, 58) + f'<path d="M-40 -64Q-78 -56 -84 -18" fill="none" stroke="{K}" stroke-width="5" stroke-linecap="round"/>'
    g += rr(-76, -46, 152, 104, 32, K, 0) + eyes(eye, 0, -4) + (f'<path d="{MOUTH[eye]}" fill="none" stroke="{P}" stroke-width="6" stroke-linecap="round"/>' if MOUTH[eye] else '')
    return g + extra + '</g>'
def rack(x, y, w=170, h=420):
    s = rr(x, y, w, h, 6, K, 6)
    for i in range(int((h-30)//44)):
        yy = y+18+i*44
        s += rr(x+14, yy, w-28, 30, 4, P, 0) + f'<rect x="{x+14}" y="{yy}" width="{w-28}" height="30" fill="url(#d2)"/><circle cx="{x+32}" cy="{yy+15}" r="6" fill="{R}"/><rect x="{x+48}" y="{yy+10}" width="{w*.42:.0f}" height="10" fill="{K}"/>'
    return s
def zap(x, y, s=1, rot=0, c=R): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M0 0L-14 -46M22 -4L30 -56M44 4L70 -40" stroke="{c}" stroke-width="10" stroke-linecap="round" fill="none"/></g>'
def bug(x, y, s=1):
    g = f'<g transform="translate({x} {y}) scale({s})">'
    for sx in (-1, 1):
        for yy, dy in ((-30, -34), (10, 4), (48, 40)): g += f'<path d="M{sx*60} {yy}L{sx*104} {yy+dy-yy-14+yy//3}L{sx*126} {yy+dy-yy+22+yy//2}" fill="none" stroke="{K}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
        g += f'<path d="M{sx*18} -98Q{sx*30} -140 {sx*62} -142" fill="none" stroke="{K}" stroke-width="8" stroke-linecap="round"/><circle cx="{sx*64}" cy="-142" r="8" fill="{K}"/>'
    g += f'<ellipse cx="0" cy="14" rx="78" ry="88" fill="{R}" stroke="{K}" stroke-width="8"/><ellipse cx="0" cy="14" rx="78" ry="88" fill="url(#dr)"/><path d="M0 -60V100" stroke="{K}" stroke-width="7"/>'
    for cx, cy, r in ((-38, -8, 14), (36, 6, 16), (-34, 50, 13), (34, 56, 11)): g += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{K}"/>'
    g += f'<path d="M-52 -56Q-50 -108 0 -108Q50 -108 52 -56Q0 -30 -52 -56Z" fill="{K}"/><circle cx="-20" cy="-74" r="13" fill="{P}"/><circle cx="20" cy="-74" r="13" fill="{P}"/><circle cx="-16" cy="-72" r="5" fill="{K}"/><circle cx="24" cy="-72" r="5" fill="{K}"/>'
    return g + '</g>'
def laptop(x, y, s=1, screen=''):
    return f'<g transform="translate({x} {y}) scale({s})">' + rr(-190, -250, 380, 250, 18, P, 8, 'd2') + rr(-166, -228, 332, 204, 6, K, 0) + screen + shape('M-236 0H236L262 34Q262 46 246 46H-246Q-262 46 -262 34Z', P, 8, 'd1') + rr(-46, 0, 92, 14, 6, K, 0) + '</g>'
def shades(x, y, s=1): return f'<g transform="translate({x} {y}) scale({s})"><path d="M-118 -26H118L112 0Q104 46 62 46Q18 46 10 -4H-10Q-18 46 -62 46Q-104 46 -112 0Z" fill="{K}" stroke="{K}" stroke-width="7" stroke-linejoin="round"/><path d="M-88 28L-66 -14M-70 32L-48 -14M36 28L58 -14" stroke="{P}" stroke-width="8"/></g>'
def cat(x, y, s=1):
    g = f'<g transform="translate({x} {y}) scale({s})"><path d="M-86 60Q-98 -26 -78 -96L-34 -58Q0 -66 34 -58L78 -96Q98 -26 86 60Z" fill="{K}" stroke="{K}" stroke-width="8" stroke-linejoin="round"/><path d="M-66 -66L-46 -46L-64 -34ZM66 -66L46 -46L64 -34Z" fill="{R}"/>'
    for sx in (-1, 1): g += f'<circle cx="{sx*36}" cy="-8" r="25" fill="{P}"/><circle cx="{sx*36+4}" cy="-5" r="11" fill="{K}"/><path d="M{sx*56} 28L{sx*116} 18M{sx*56} 38L{sx*114} 46" stroke="{K}" stroke-width="5"/>'
    return g + f'<path d="M-9 24H9L0 35Z" fill="{R}"/><path d="M-14 46Q0 54 0 38Q0 54 14 46" fill="none" stroke="{P}" stroke-width="4"/></g>'
def code(x, y, rows, s=1, c=P):
    g = f'<g transform="translate({x} {y}) scale({s})">'
    for i, row in enumerate(rows):
        cx = 0
        for ind, w, col in row: cx += ind; g += f'<rect x="{cx}" y="{i*27}" width="{w}" height="12" rx="6" fill="{R if col else c}"/>'; cx += w+12
    return g + '</g>'
CODE = [[(0, 60, 1), (0, 110, 0)], [(26, 90, 0), (0, 50, 1)], [(26, 50, 0), (0, 120, 0)], [(52, 100, 1)], [(26, 70, 0), (0, 40, 0)], [(0, 50, 1)]]
def fire(x, y, s=1): return f'<g transform="translate({x} {y}) scale({s})">' + shape('M-70 0Q-110 -70 -60 -120Q-56 -86 -34 -84Q-52 -160 14 -214Q8 -150 44 -128Q58 -146 54 -168Q112 -100 74 0Z', R, 8, 'dr') + shape('M-34 0Q-50 -46 -14 -80Q-4 -44 16 -62Q48 -30 34 0Z', P, 6) + '</g>'
def text(x, y, t, size, c=K, a='middle', f='Georgia', w=900): return f'<text x="{x}" y="{y}" font-family="{f}" font-size="{size}" font-weight="{w}" text-anchor="{a}" fill="{c}">{t}</text>'
S = {}
S['lead-models'] = bg(500, 270) + ''.join(shape(d, R if i == 1 else P, 8, 'dr' if i == 1 else 'd1') for i, d in enumerate(['M110 470H360V640H110Z', 'M360 390H640V640H360Z', 'M640 510H890V640H640Z'])) + robot(235, 262, .82, 'sad', P, ('down', 'out')) + robot(765, 302, .82, 'flat', P, ('hip', 'down')) + robot(500, 156, .92, 'happy', R, ('up', 'up')) + shape('M446 40L436 -6L470 16L500 -18L530 16L564 -6L554 40Z', R, 7, 'dr').replace('<path', '<path transform="translate(0 32)"') + text(235, 580, '2', 92) + text(500, 540, '1', 130, P) + text(765, 612, '3', 82) + zap(120, 130, 1, -30) + zap(840, 150, 1, 20)
S['lead-coding'] = bg(540, 300) + floor(530) + laptop(560, 520, 1.42, code(-140, -200, CODE, 1.05)) + bug(560, 78, .78) + shades(560, 22, .52) + robot(185, 330, 1.0, 'sad', P, ('up', 'out')) + zap(700, 110, 1, 30) + zap(400, 120, 1, -60)
S['lead-security'] = bg(520, 320) + floor(570) + f'<path d="M400 290V190Q400 70 520 70Q640 70 640 190V250" fill="none" stroke="{K}" stroke-width="66" stroke-linecap="round"/><path d="M400 290V190Q400 70 520 70Q640 70 640 190V250" fill="none" stroke="{P}" stroke-width="44" stroke-linecap="round"/><path d="M400 290V190Q400 70 520 70Q640 70 640 190V250" fill="none" stroke="url(#d2)" stroke-width="44"/>' + rr(330, 280, 380, 300, 36, R, 9, 'dr') + f'<ellipse cx="455" cy="372" rx="34" ry="42" fill="{P}" stroke="{K}" stroke-width="7"/><ellipse cx="585" cy="372" rx="34" ry="42" fill="{P}" stroke="{K}" stroke-width="7"/><circle cx="444" cy="380" r="15" fill="{K}"/><circle cx="574" cy="380" r="15" fill="{K}"/><path d="M412 306L484 322M628 306L556 322" stroke="{K}" stroke-width="11" stroke-linecap="round"/><path d="M520 452a30 30 0 0 1 20 52l14 46h-68l14 -46a30 30 0 0 1 20 -52Z" fill="{K}"/><path d="M700 300l-36 40l28 24l-42 52" fill="none" stroke="{K}" stroke-width="9" stroke-linejoin="round"/>' + f'<g transform="translate(150 380) rotate(-14)">' + f'<circle cx="0" cy="-60" r="62" fill="{P}" stroke="{K}" stroke-width="9"/><circle cx="0" cy="-60" r="62" fill="url(#d1)"/><circle cx="-20" cy="-68" r="9" fill="{K}"/><circle cx="22" cy="-68" r="9" fill="{K}"/><path d="M-20 -40Q2 -18 26 -40" fill="none" stroke="{K}" stroke-width="7" stroke-linecap="round"/>' + shape('M-16 2H16V150H70V118H44V96H16Z', P, 8, 'd1') + limb('M-10 130L-50 180', 20) + limb('M8 140L40 196', 20) + '</g>' + robot(870, 330, .86, 'open', P, ('up', 'up')) + zap(690, 130, 1.2, 20) + f'<path d="M20 350h52M10 400h48M24 450h44" stroke="{K}" stroke-width="8" stroke-linecap="round"/>'
_pins = ''.join(f'<rect x="{x}" y="148" width="26" height="50" fill="{P}" stroke="{K}" stroke-width="7"/><rect x="{x}" y="478" width="26" height="50" fill="{P}" stroke="{K}" stroke-width="7"/>' for x in range(362, 640, 50)) + ''.join(f'<rect x="284" y="{y}" width="50" height="26" fill="{P}" stroke="{K}" stroke-width="7"/><rect x="666" y="{y}" width="50" height="26" fill="{P}" stroke="{K}" stroke-width="7"/>' for y in (226, 276, 326, 376, 426))
S['lead-chips'] = bg(500, 330) + rack(24, 90, 180, 480) + rack(796, 90, 180, 480) + floor(566) + limb('M330 360Q210 380 226 250', 44) + hand(226, 236, 34) + limb('M670 360Q790 380 774 250', 44) + hand(774, 236, 34) + _pins + rr(326, 190, 348, 296, 22, R, 9, 'dr') + rr(362, 226, 276, 224, 12, P, 6) + shades(500, 296, 1.02) + f'<path d="M430 378Q500 440 570 378Z" fill="{K}" stroke="{K}" stroke-width="7" stroke-linejoin="round"/><path d="M448 384H552" stroke="{P}" stroke-width="10"/>' + limb('M430 526V590', 34) + limb('M570 526V590', 34) + shape('M380 616Q384 580 446 580V616ZM620 616Q616 580 554 580V616Z', K, 6) + zap(196, 180, 1, -30) + zap(784, 170, 1, 20)
S['lead-opensource'] = bg(500, 260) + floor(580) + f'<path d="M210 330L90 250L290 200L390 290ZM790 330L910 250L710 200L610 290Z" fill="{P}" stroke="{K}" stroke-width="8" stroke-linejoin="round"/><path d="M210 330L90 250L290 200L390 290ZM790 330L910 250L710 200L610 290Z" fill="url(#d2)"/>' + robot(330, 190, .78, 'happy', P, ('up', 'down')) + cat(520, 250, 1.12) + laptop(712, 300, .42, code(-140, -200, CODE, 1.05)) + shape('M200 326H800L764 600H236Z', R, 9, 'dr') + rr(350, 380, 300, 150, 10, P, 7) + f'<path d="M440 416L402 455L440 494M560 416L598 455L560 494M522 402L478 508" fill="none" stroke="{K}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' + zap(470, 80, 1, -10) + zap(150, 190, .9, -40) + zap(820, 180, .9, 20)
S['lead-money'] = bg(560, 230) + f'<path d="M0 560Q130 500 250 560T520 560T780 560T1000 545V640H0Z" fill="{P}" stroke="{K}" stroke-width="7"/><path d="M0 560Q130 500 250 560T520 560T780 560T1000 545V640H0Z" fill="url(#d1)"/>' + shape('M560 30Q730 30 730 200Q730 320 580 370H540Q390 320 390 200Q390 30 560 30Z', R, 9, 'dr') + f'<path d="M430 130Q450 80 496 66" fill="none" stroke="{P}" stroke-width="13" stroke-linecap="round"/>' + text(562, 268, '&#8377;$', 176, P) + shape('M540 370H580L592 396H528Z', P, 7) + f'<path d="M560 396Q540 430 566 460" fill="none" stroke="{K}" stroke-width="7"/>' + robot(690, 456, .62, 'open', P, ('up', 'down')) + f'<path d="M560 396Q590 440 616 468" fill="none" stroke="{K}" stroke-width="7"/>' + ''.join(f'<g transform="translate({x} {y}) rotate({r})">' + rr(-58, -32, 116, 64, 6, P, 6, 'd1') + f'<circle r="18" fill="{R}" stroke="{K}" stroke-width="5"/></g>' for x, y, r in ((150, 160, -18), (270, 330, 14), (860, 130, 20), (900, 330, -16), (120, 420, 26)))
S['lead-general'] = bg(520, 260) + floor(560) + robot(400, 260, 1.36, 'happy', R, ('down', 'up')) + f'<g transform="translate(610 218) rotate(12)">' + rr(-80, -110, 250, 300, 4, P, 8) + text(45, -58, 'EXTRA!', 52, R) + f'<path d="M-60 -40H150M-60 -28H150" stroke="{K}" stroke-width="5"/>' + rr(-60, -8, 100, 84, 2, P, 5, 'd2') + ''.join(f'<path d="M56 {y}H150" stroke="{K}" stroke-width="8"/>' for y in (0, 22, 44, 66)) + ''.join(f'<path d="M-60 {y}H150" stroke="{K}" stroke-width="8"/>' for y in (102, 124, 146, 168)) + '</g>' + ''.join(rr(60+i*6, 520-i*22, 180, 22, 2, P, 5, 'd1' if i % 2 else None) for i in range(5)) + zap(240, 90, 1.2, -40) + zap(820, 130, 1.2, 30)
def curs(x, y, s): return f'<g transform="translate({x} {y}) scale({s})">' + shape('M-90 -190L-90 110L-24 58L18 150L70 124L30 36H116Z', P, 10) + f'<ellipse cx="-46" cy="-20" rx="13" ry="20" fill="{K}"/><ellipse cx="6" cy="-20" rx="13" ry="20" fill="{K}"/><path d="M-48 18Q-20 46 8 18Z" fill="{R}" stroke="{K}" stroke-width="6" stroke-linejoin="round"/></g>'
S['lead-agents'] = bg(480, 290) + floor(570) + limb('M330 380Q230 400 206 330', 30) + hand(200, 316, 26) + limb('M470 420Q560 440 640 400', 30) + limb('M370 470L330 560', 34) + limb('M440 480L490 560', 34) + shape('M286 590Q290 550 350 552V590ZM462 590Q466 550 526 552V590Z', K, 6) + curs(400, 290, 1.32) + f'<path d="M650 398Q740 340 790 460" fill="none" stroke="{K}" stroke-width="8"/>' + hand(646, 398, 26) + shape('M700 590Q690 470 800 470Q920 470 920 590Z', R, 9, 'dr') + f'<path d="M810 472V524M716 526H916" stroke="{K}" stroke-width="7"/><circle cx="752" cy="556" r="9" fill="{K}"/><circle cx="786" cy="556" r="9" fill="{K}"/>' + ''.join(rr(x, y, 170, 110, 8, P, 7) + f'<rect x="{x}" y="{y}" width="170" height="26" fill="{R}" stroke="{K}" stroke-width="7"/><rect x="{x+18}" y="{y+46}" width="100" height="12" fill="{K}"/><rect x="{x+18}" y="{y+72}" width="70" height="12" fill="{K}"/>' for x, y in ((40, 60), (700, 70), (790, 220))) + zap(560, 130, 1.1, 20)
def panel(body): return f'<rect width="1000" height="640" fill="{P}"/><rect width="1000" height="640" fill="url(#d1)"/>' + body
S['comic-fire'] = panel(rack(330, 170, 340, 480) + fire(420, 180, 1.0) + fire(570, 186, .8) + robot(170, 330, 1.15, 'x', P, ('up', 'up')) + shape('M730 600L760 380H900L930 600Z', P, 8, 'd1') + f'<path d="M760 380Q830 300 900 380" fill="none" stroke="{K}" stroke-width="10"/><path d="M752 440H908" stroke="{R}" stroke-width="22"/>' + floor(596))
S['comic-robot'] = panel(floor(560) + robot(500, 270, 1.7, 'happy', R, ('hip', 'up')) + zap(790, 160, 1.6, 20) + zap(200, 170, 1.6, -40))
S['comic-robot-sad'] = panel(floor(560) + robot(500, 270, 1.7, 'sad', R, ('down', 'down')) + f'<path d="M250 90q40 -40 90 -20q50 -50 110 -10q60 -30 90 20q80 -20 100 40q-20 40 -80 30H300q-80 0 -50 -60Z" fill="{K}" transform="translate(50 -70)"/><path d="M340 100l-20 50M430 100l-14 40M700 100l-20 60" stroke="{K}" stroke-width="9" stroke-linecap="round"/>')
S['comic-bug'] = panel(floor(560) + laptop(500, 540, 1.45, code(-140, -200, CODE, 1.05, P)) + bug(520, 330, 1.35) + zap(790, 140, 1.4, 20) + zap(180, 170, 1.4, -40))
S['comic-pr'] = panel(floor(570) + ''.join(rr(300+(-1)**i*8, 520-i*40, 400, 40, 4, P, 7, 'd1' if i % 2 else None) for i in range(10)) + robot(150, 330, 1.05, 'open', P, ('up', 'down')) + cat(520, 96, .95) + zap(760, 160, 1.3, 20))
def quant(im, colors=14):
    a = np.asarray(im.convert('RGB')).astype(int)
    pal = [(255, 239, 218), (24, 19, 15), (214, 36, 18)]
    def mix(p, q, t): return tuple(round(p[i]*(1-t)+q[i]*t) for i in range(3))
    for t in (.25, .5, .75): pal += [mix(pal[0], pal[1], t), mix(pal[0], pal[2], t), mix(pal[2], pal[1], t)]
    p = np.array(pal); d = ((a[:, :, None, :]-p[None, None])**2).sum(-1); idx = d.argmin(-1).astype('uint8')
    out = Image.fromarray(idx, 'P'); out.putpalette([c for q in pal for c in q]); return out
def clean(im, w):
    """Reference scans: flatten the paper texture to exact newsprint colour, resize, then palette."""
    im = im.convert('RGB')
    if w != im.width: im = im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(float); lum = a.mean(-1); sat = a.max(-1)-a.min(-1)
    a[(lum > 196) & (sat < 80)] = (255, 239, 218)
    return quant(Image.fromarray(a.astype('uint8')))
def save(im, name):
    f = OUT/f'{name}.png'; im.save(f, optimize=True); print(f'{name:18}{im.width}x{im.height}{f.stat().st_size/1024:8.1f} KB')
def cuts():
    a = Image.open(REF/'front.jpg').convert('RGB'); b = Image.open(REF/'second.jpg').convert('RGB')
    save(clean(a.crop((8, 4, 1018, 152)), 1010), 'masthead')
    save(clean(b.crop((14, 4, 424, 69)), 410), 'masthead-small')
    save(clean(a.crop((8, 1050, 150, 1236)), 142), 'spot-agents')
    save(clean(a.crop((670, 1060, 816, 1240)), 146), 'spot-github')
    save(clean(b.crop((14, 232, 611, 634)), 597), 'lead-research')
    save(clean(b.crop((644, 446, 1009, 640)), 365), 'field-notes')
    save(clean(b.crop((14, 884, 400, 960)), 386), 'corner-title')
    c = b.copy(); d = ImageDraw.Draw(c); d.rectangle((560, 960, 646, 1052), fill=(255, 239, 218)); d.rectangle((620, 1440, 800, 1475), fill=(255, 239, 218))
    save(clean(c.crop((586, 880, 1004, 1156)), 418), 'corner')
    save(clean(c.crop((484, 1308, 772, 1462)), 288), 'classified-ram')
    # Comic panels: baked-in 2025 dialogue is painted out, so every caption is live text.
    boxes = {'comic-ask': ((19, 1338, 348, 1496), (132, 1300, 304, 1370), [(150, 1360), (190, 1360), (160, 1382)]),
             'comic-yes': ((361, 1338, 661, 1496), (500, 1300, 616, 1367), [(545, 1358), (580, 1358), (570, 1388)]),
             'comic-panic': ((674, 1338, 1006, 1496), (785, 1300, 1004, 1367), [(812, 1355), (858, 1355), (819, 1377)])}
    for n, (box, bub, tail) in boxes.items():
        im = a.copy(); m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m); d.ellipse(bub, fill=255); d.polygon(tail, fill=255)
        m = m.filter(ImageFilter.MaxFilter(5)); tile = Image.new('RGB', im.size, (255, 239, 218)); t = ImageDraw.Draw(tile)
        for yy in range(1296, 1400, 4):
            for xx in range((yy//4 % 2)*3, 1024, 6): t.point((xx, yy), fill=(24, 19, 15))
        im.paste(tile, (0, 0), m)
        if n == 'comic-yes': box = (box[0], box[1]+6, box[2], box[3])
        save(clean(im.crop(box).resize((332, 159), Image.LANCZOS), 332), n)
def main():
    OUT.mkdir(parents=True, exist_ok=True); SRC.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(viewport={'width': 1000, 'height': 640})
        for n, body in S.items():
            svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 640" width="1000" height="640">{DEFS}{body}</svg>'
            (SRC/f'{n}.svg').write_text(svg, encoding='utf8')
            pg.set_content(f'<body style="margin:0">{svg}'); im = Image.open(io.BytesIO(pg.screenshot()))
            if n.startswith('comic'):
                top = {'comic-fire': 0, 'comic-pr': 0, 'comic-bug': 110, 'comic-robot': 60, 'comic-robot-sad': 60}[n]; im = im.crop((0, top, 1000, top+480))
            save(quant(im.resize((820, 525) if n.startswith('lead') else (420, 202), Image.LANCZOS)), n)
        b.close()
    if REF.exists(): cuts()
if __name__ == '__main__': cuts() if '--cuts' in sys.argv else main()
