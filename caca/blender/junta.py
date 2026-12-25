# Monta as folhas de 4x4 quadros. Uso: python junta.py pasta-quadros pasta-saida
import sys
from PIL import Image
for n in('gripen','tigre','tucano'):
    a=Image.new('RGBA',(2048,2048))
    for q in range(13):a.paste(Image.open(f'{sys.argv[1]}/{n}-{q:02d}.png').convert('RGBA'),(q%4*512,q//4*512))
    a.save(f'{sys.argv[2]}/{n}.webp',quality=88,method=6)
