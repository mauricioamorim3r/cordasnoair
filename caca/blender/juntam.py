# Monta as folhas 2x2 dos pontos conhecidos. Uso: python juntam.py pasta-quadros pasta-saida
import sys
from PIL import Image
from marcos import FASES
for f,ms in FASES.items():
    a=Image.new('RGBA',(1280,1280))
    for i,m in enumerate(ms):a.paste(Image.open(f'{sys.argv[1]}/{f}-{m.__name__}.png').convert('RGBA').resize((640,640)),(i%2*640,i//2*640))
    a.save(f'{sys.argv[2]}/{f}.webp',quality=86,method=6)
