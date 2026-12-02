"""Render the original 48-second Ptolemy film. Requires Pillow and imageio-ffmpeg.
Usage: python scripts/render_explainer.py
The rectangles model products as areas; this is not a quadrilateral dissection.
"""
from pathlib import Path
import math, subprocess, os
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'static/media';OUT.mkdir(parents=True,exist_ok=True)
W,H,FPS,DURATION=1280,720,24,48
BG='#0d141f'; PANEL='#131f2d'; LINE='#2c3b50'; INK='#edf1f7'; MUTED='#a8b7ca'; BLUE='#79d7bd'; GREEN='#f0b66b'; GOLD='#85baff'; PURPLE='#c5a3ff'
FONT=Path(os.environ.get('PTOLEMY_FONT_DIR','/usr/share/fonts/truetype/dejavu'))
def font(n,serif=False): return ImageFont.truetype(str(FONT/('DejaVuSerif.ttf' if serif else 'DejaVuSans.ttf')),n)
F={n:font(n) for n in [13,14,16,18,20,22,26,30]};TITLE=font(52,True)
def ease(t): t=max(0,min(1,t));return t*t*(3-2*t)
def mix(a,b,t): return a+(b-a)*t
def point(t): return (math.cos(t),math.sin(t))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def text(d,xy,s,size=18,fill=INK,anchor=None): d.text(xy,s,font=F[size],fill=fill,anchor=anchor)
def line(d,a,b,color=LINE,width=2):d.line([a,b],fill=color,width=width)
def frame(t):
    image=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(image)
    stage=min(3,int(t/12));local=t-stage*12
    text(d,(64,37),'PTOLEMY  /  THE RECTANGLE BRIDGE',14,GOLD)
    text(d,(1216,37),'A GEOMETRY STORY',13,MUTED,'ra')
    titles=['Four points. One circle.','Make the products visible.','One height. Two widths.','Join the pieces. See the theorem.']
    d.text((64,83),titles[stage],font=TITLE,fill=INK)
    for x in range(85,565,30):
        for y in range(200,585,30):d.ellipse((x,y,x+1,y+1),fill=LINE)
    wave=math.sin(min(t,12)/12*math.pi*2)*.23 if stage==0 else 0
    pts=[point(-2.28+wave),point(-.45),point(.9),point(2.6)]
    screen=lambda p:(315+179*p[0],371+179*p[1])
    a,b,c,e=pts
    lengths={k:dist(pts[i],pts[j]) for k,i,j in [('AB',0,1),('BC',1,2),('CD',2,3),('AD',0,3),('AC',0,2),('BD',1,3)]}
    first=lengths['AB']*lengths['CD'];second=lengths['AD']*lengths['BC'];total=lengths['AC']*lengths['BD']
    split=first/total;p=(mix(a[0],c[0],split),mix(a[1],c[1],split))
    d.ellipse((136,192,494,550),outline=LINE,width=2)
    d.polygon([screen(v) for v in pts],fill='#14263a')
    for i,j,color in [(0,1,BLUE),(2,3,BLUE),(0,3,GREEN),(1,2,GREEN),(0,2,GOLD),(1,3,PURPLE)]: line(d,screen(pts[i]),screen(pts[j]),color,3)
    if stage>=2:
        line(d,screen(b),screen(p),MUTED,2)
        line(d,screen(a),screen(p),BLUE,7);line(d,screen(p),screen(c),GREEN,7)
        px,py=screen(p);d.ellipse((px-5,py-5,px+5,py+5),fill=INK);text(d,(px+12,py+12),'K',20)
    for name,v in zip('ABCD',pts):
        x,y=screen(v);d.ellipse((x-6,y-6,x+6,y+6),fill=BG,outline=INK,width=2)
        text(d,(x+v[0]*24,y+v[1]*24-3),name,20,INK,'mm')
    text(d,(315,586),'A, B, C, D stay in circle order.',14,MUTED,'mm')
    if stage==0:
        text(d,(670,222),'THE DIAGONAL PRODUCT',14,GOLD)
        d.text((670,262),'AC × BD',font=TITLE,fill=GOLD)
        text(d,(670,343),f'{total:.4f}',30)
        text(d,(670,412),'AB × CD  +  AD × BC',26)
        text(d,(670,463),f'{first:.4f}   +   {second:.4f}',22,MUTED)
        text(d,(670,527),'The balance holds as the points move.',18,MUTED)
    else:
        target_height=lengths['BD'];scale=105
        u=ease((local-1)/5) if stage==2 else (1 if stage==3 else 0)
        height1=mix(lengths['CD'],target_height,u);height2=mix(lengths['BC'],target_height,u)
        w1=first/height1*scale;w2=second/height2*scale
        # Preserve each rectangle's area throughout the morph.
        join=ease((local-1)/5) if stage==3 else 0
        gap=28*(1-join);left=680;top=300
        for x,w,h,color,fill,label,value in [(left,w1,height1,BLUE,'#1b3552','AB × CD',first),(left+w1+gap,w2,height2,GREEN,'#173f3b','AD × BC',second)]:
            d.rectangle((x,top,x+w,top+h*scale),fill=fill,outline=color,width=2)
            text(d,(x+w/2,top+h*scale/2-17),label,16,color,'mm')
            text(d,(x+w/2,top+h*scale/2+17),f'{value:.4f}',20,INK,'mm')
        if stage==1:
            text(d,(680,220),'MULTIPLICATION MAKES AN AREA',14,MUTED)
            text(d,(680,565),'Teal + amber = the diagonal product.',18,MUTED)
        else:
            text(d,(680,220),'RESHAPE WITHOUT CHANGING AREA',14,MUTED)
            text(d,(680,257),f'Shared height BD = {target_height:.4f}',18,GOLD)
            bottom=top+target_height*scale+24
            text(d,(left+w1/2,bottom),'AK',18,BLUE,'mm');text(d,(left+w1+gap+w2/2,bottom),'KC',18,GREEN,'mm')
            if stage==2:
                text(d,(680,565),'AK = AB·CD / BD     KC = AD·BC / BD',16,MUTED)
            else:
                line(d,(left,bottom+24),(left+w1+w2,bottom+24),GOLD,2)
                text(d,(680,578),'AK + KC = AC',22,GOLD)
                text(d,(680,617),'AC × BD = AB × CD + AD × BC',22)
    captions=[['Multiply the diagonals. Now compare the opposite-side products.','As the shape changes, the two totals stay equal.'],['Picture AB × CD and AD × BC as the areas of two rectangles.','Their colours match the opposite sides of the quadrilateral.'],['Give both rectangles height BD. Their areas stay unchanged.','Similar triangles identify the new widths as AK and KC.'],['K lies on AC, so AK + KC = AC. The widths fit exactly.','The joined rectangle has width AC and height BD.']]
    # Caption strip carries the full explanation for silent playback.
    d.rectangle((0,656,W,H),fill='#172331')
    text(d,(640,685),captions[stage][0 if local<6 else 1],18,INK,'mm')
    for i in range(4):d.rounded_rectangle((64+i*290,150,64+i*290+264,153),radius=1,fill=GOLD if i<=stage else LINE)
    text(d,(1216,625),f'{int(t):02d} / 48',13,MUTED,'ra')
    return image

def main():
    frame(30).save(OUT/'ptolemy-poster.jpg',quality=92)
    command=[imageio_ffmpeg.get_ffmpeg_exe(),'-y','-f','rawvideo','-vcodec','rawvideo','-s',f'{W}x{H}','-pix_fmt','rgb24','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'ptolemy-explainer.mp4')]
    proc=subprocess.Popen(command,stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
    try:
        for i in range(FPS*DURATION):proc.stdin.write(frame(i/FPS).tobytes())
    finally:proc.stdin.close()
    if proc.wait():raise RuntimeError('ffmpeg encoding failed')
    print(f'Rendered {DURATION}s at {W}×{H}, {FPS} fps: {(OUT/"ptolemy-explainer.mp4").stat().st_size:,} bytes')
if __name__=='__main__':main()
