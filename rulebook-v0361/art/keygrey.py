import sys
from PIL import Image
import numpy as np
from scipy import ndimage
for f in sys.argv[1:]:
    im=np.array(Image.open(f).convert('RGB')).astype(int)
    ref=np.median(np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3)]),axis=0)
    d=np.abs(im-ref).max(axis=2)
    cand=d<28
    lab,n=ndimage.label(cand); h,w=lab.shape
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(edge))
    alpha=np.where(bg,0,255).astype(np.uint8)
    alpha=ndimage.binary_opening(alpha>0,iterations=2).astype(np.uint8)*255
    o=Image.fromarray(np.dstack([im.astype(np.uint8),alpha]),'RGBA'); o=o.crop(o.getbbox())
    s=max(o.size); c=Image.new('RGBA',(s+20,s+20),(0,0,0,0)); c.paste(o,((s+20-o.size[0])//2,(s+20-o.size[1])//2))
    c.resize((512,512),Image.LANCZOS).save('clean_'+f)
