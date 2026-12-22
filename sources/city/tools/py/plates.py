# The number plates of the traffic: one sheet of 4 x 4 plates (1024 x 512), drawn here with SIL OFL fonts.   python plates.py <fonts folder> <out.png>
# 0 .. 7 white (private), 8 .. 11 green (business), 12 .. 15 yellow (kei car).  None of them can belong to a real car: numbers ending in 42 or 49 and the letters o, shi, he are never given out.
import sys
from PIL import Image, ImageDraw, ImageFont
F, OUT = sys.argv[1], sys.argv[2]
W, H, S = 256, 128, 4
WHITE = ((236, 237, 233), (12, 84, 58)); GREEN = ((8, 88, 60), (240, 242, 238)); YELLOW = ((238, 184, 14), (22, 22, 20))
P = [(WHITE, '品川', '330', 'さ', '28-42'), (WHITE, '世田谷', '501', 'も', '・5-49'), (WHITE, '品川', '302', 'へ', '71-06'), (WHITE, '練馬', '530', 'ね', '13-42'),
     (WHITE, '横浜', '331', 'し', '80-23'), (WHITE, '品川', '500', 'ほ', '96-49'), (WHITE, '杉並', '300', 'お', '・7-71'), (WHITE, '川崎', '502', 'む', '35-42'),
     (GREEN, '品川', '300', 'い', '・6-42'), (GREEN, '練馬', '501', 'え', '21-49'), (GREEN, '足立', '400', 'お', '30-18'), (GREEN, '品川', '100', 'か', '57-42'),
     (YELLOW, '品川', '480', 'へ', '14-07'), (YELLOW, '世田谷', '580', 'た', '65-49'), (YELLOW, '練馬', '480', 'し', '・8-34'), (YELLOW, '多摩', '581', 'ぬ', '40-42')]
sheet = Image.new('RGB', (W * 4, H * 4))
def fit(txt, font, h, w=None, squeeze=1.0, stroke=0):
    """the text as a grey picture, h high (its ink), narrowed by squeeze, never wider than w"""
    f = ImageFont.truetype(F + '/' + font, 400); b = f.getbbox(txt); im = Image.new('L', (b[2] - b[0] + 40, b[3] - b[1] + 40), 0); ImageDraw.Draw(im).text((20 - b[0], 20 - b[1]), txt, 255, font=f, stroke_width=stroke, stroke_fill=255)
    im = im.crop(im.getbbox()); r = h / im.height; ww = im.width * r * squeeze; ww = min(ww, w or ww); return im.resize((max(1, round(ww)), max(1, round(h))), Image.LANCZOS)
for n, ((bg, fg), place, kind, kana, num) in enumerate(P):
    c = Image.new('RGB', (W * S, H * S), bg); d = ImageDraw.Draw(c); u = lambda v: round(v * S)
    def ink(m, x, y): c.paste(Image.new('RGB', m.size, fg), (round(x), round(y)), m)
    d.rounded_rectangle([u(1.5), u(1.5), u(W - 1.5), u(H - 1.5)], u(7), outline=tuple(round(v * .82) for v in bg), width=u(1.6))
    a = fit(place, 'ZenKaku.ttf', u(27), u(80)); b = fit(kind, 'MPlusRounded.ttf', u(27), None, .84); gap = u(9); x = (W * S - a.width - b.width - gap) / 2
    ink(a, x, u(11)); ink(b, x + a.width + gap, u(11))
    k = fit(kana, 'ZenKaku.ttf', u(25), u(27)); ink(k, u(14), u(72))
    big = u(63); x = u(50); step = u(44)                                   # four figures and the short line between them
    for i, ch in enumerate(num.replace('-', '')):
        cx = x + i * step + (u(16) if i > 1 else 0) + u(20)
        if ch == '・': d.ellipse([cx - u(5), u(82) - u(5), cx + u(5), u(82) + u(5)], fill=fg); continue
        g = fit(ch, 'MPlusRounded.ttf', big, u(38), .8 if ch != '1' else .86); ink(g, cx - g.width / 2, u(51))
    d.rounded_rectangle([x + 2 * step - u(3), u(80), x + 2 * step + u(11), u(86)], u(2), fill=fg)
    for bx in (u(52), u(W - 52)): d.ellipse([bx - u(5), u(8), bx + u(5), u(18)], fill=(168, 170, 170), outline=(120, 122, 122), width=u(1))
    sheet.paste(c.resize((W, H), Image.LANCZOS), (n % 4 * W, n // 4 * H))
sheet.save(OUT); print(OUT, sheet.size)
