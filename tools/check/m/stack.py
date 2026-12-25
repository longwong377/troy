import sys
from PIL import Image
o,c=sys.argv[1],int(sys.argv[2]); im=[Image.open(f).convert('RGB') for f in sys.argv[3:] if __import__("os").path.exists(f)]; w,h=im[0].size; r=-(-len(im)//c); O=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(im): O.paste(x.resize((w,h)),(i%c*w,i//c*h))
O.save(o)
