# يرسم أيقونة البومة (المعلم خالد)
from PIL import Image, ImageDraw
import os
S = 1024
im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
# خلفية متدرجة
bg = Image.new('RGBA', (S, S))
for y in range(S):
    t = y / S
    r = int(109 + (14 - 109) * t); g = int(74 + (165 - 74) * t); b = int(255 + (233 - 255) * t)
    ImageDraw.Draw(bg).line([(0, y), (S, y)], fill=(r, g, b, 255))
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S, S], 230, fill=255)
im.paste(bg, (0, 0), mask)
k = S / 132 * 0.78; ox = S / 2 - 60 * k; oy = S * 0.11
P = lambda x, y: (ox + x * k, oy + y * k)
E = lambda cx, cy, rx, ry, f: d.ellipse([P(cx - rx, cy - ry), P(cx + rx, cy + ry)], fill=f)
V = '#7c5cff'
d.polygon([P(30, 42), P(25, 19), P(47, 33)], fill=V); d.polygon([P(90, 42), P(95, 19), P(73, 33)], fill=V)
E(22, 95, 12, 22, '#5b3df0'); E(98, 95, 12, 22, '#5b3df0')
E(60, 77, 39, 45, V)
E(60, 94, 25, 24, '#f1ecff')
E(44, 61, 15.5, 15.5, 'white'); E(76, 61, 15.5, 15.5, 'white')
E(46, 62, 7.5, 7.5, '#1e1b4b'); E(74, 62, 7.5, 7.5, '#1e1b4b')
E(48.5, 58.5, 2.4, 2.4, 'white'); E(76.5, 58.5, 2.4, 2.4, 'white')
E(33, 76, 4.5, 4.5, '#ff9fb8'); E(87, 76, 4.5, 4.5, '#ff9fb8')
d.polygon([P(52.5, 71), P(67.5, 71), P(60, 80)], fill='#ffb020')
d.polygon([P(33, 27), P(60, 15), P(87, 27), P(60, 39)], fill='#1e1b4b')
d.polygon([P(43, 31), P(43, 39), P(60, 45), P(77, 39), P(77, 31), P(60, 39)], fill='#312e81')
d.line([P(84, 27), P(84, 41)], fill='#fbbf24', width=int(2.6 * k)); E(84, 43, 3.8, 3.8, '#fbbf24')
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
for n in (512, 192, 180):
    im.resize((n, n), Image.LANCZOS).save(os.path.join(out, f'icon-{n}.png'))
# أيقونة قابلة للقص (maskable) بخلفية كاملة
full = Image.new('RGBA', (S, S)); full.paste(bg, (0, 0)); full.alpha_composite(im.resize((int(S*.8), int(S*.8)), Image.LANCZOS), (int(S*.1), int(S*.1)))
full.resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'maskable-512.png'))
print('ok')
