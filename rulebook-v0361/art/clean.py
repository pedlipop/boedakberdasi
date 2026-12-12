import sys
from PIL import Image
import numpy as np
from scipy import ndimage
for f in sys.argv[1:]:
    im=np.array(Image.open(f).convert('RGB')).astype(int)
    white=(im.min(axis=2)>235)
    # dilate white border slightly to seal gaps
    wall=ndimage.binary_dilation(white,iterations=2)
    lab,n=ndimage.label(~wall)
    h,w=lab.shape
    corners=set([lab[0,0],lab[0,w-1],lab[h-1,0],lab[h-1,w-1]])-{0}
    bg=np.isin(lab,list(corners))
    # include white pixels touching bg only if they form the outer side? keep border
    alpha=np.where(bg,0,255).astype(np.uint8)
    alpha=ndimage.grey_closing(alpha,size=3)
    out=np.dstack([im.astype(np.uint8),alpha])
    o=Image.fromarray(out,'RGBA'); bb=o.getbbox(); o=o.crop(bb)
    s=max(o.size); c=Image.new('RGBA',(s+20,s+20),(0,0,0,0)); c.paste(o,((s+20-o.size[0])//2,(s+20-o.size[1])//2))
    c.resize((512,512),Image.LANCZOS).save('clean_'+f)
