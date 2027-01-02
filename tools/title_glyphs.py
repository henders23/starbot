# Letter outlines for js/title3d.js: python3 title_glyphs.py font.woff2 "HULBREAKWOT:"   (needs fonttools and brotli)
import sys,json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont(sys.argv[1]);gs=f.getGlyphSet();cm=f.getBestCmap();o={}
def cub(p,a,b,c,n=4):return [[round(sum(w*q[i] for w,q in zip(((1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3),(p,a,b,c)))) for i in(0,1)] for t in((k+1)/n for k in range(n))]
def qua(p,a,c,n=4):return [[round((1-t)**2*p[i]+2*(1-t)*t*a[i]+t*t*c[i]) for i in(0,1)] for t in((k+1)/n for k in range(n))]
for ch in dict.fromkeys(sys.argv[2]):
    p=DecomposingRecordingPen(gs);gs[cm[ord(ch)]].draw(p);cs=[]
    for op,a in p.value:
        if op=='moveTo':cur=[list(a[0])];cs.append(cur)
        elif op=='lineTo':cur.append(list(a[0]))
        elif op=='curveTo':cur+=cub(cur[-1],*a)
        elif op=='qCurveTo':
            for i in range(len(a)-1):
                e=a[-1] if i==len(a)-2 else [(a[i][k]+a[i+1][k])/2 for k in(0,1)];cur+=qua(cur[-1],a[i],e)
    for c in cs:
        if c[0]==c[-1]:c.pop()
    o[ch]=[gs[cm[ord(ch)]].width,cs]
print(json.dumps(o,separators=(',',':')))
print('cap height',f['OS/2'].sCapHeight,'units',f['head'].unitsPerEm,'glyf' in f,file=sys.stderr)
