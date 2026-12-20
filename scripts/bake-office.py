"""Offline diffuse interreflection for the annex in office.js (NumPy and Pillow).

Form factors between one-unit Lambertian patches on the inward-facing
room shell. The desk top intercepts rays between the floor and the walls.
Only the indirect component is exported. Three.js supplies direct lighting,
the moving lamp, shadows and the local contact maps at runtime.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parents[1] / "office/studio/materials"
# Center, local horizontal and down axes, width, height, linear reflectance.
faces = {
    "floor": ((0,-7,6),(1,0,0),(0,0,1),24,24,(.12,.16,.18)),
    "ceiling": ((0,7,6),(1,0,0),(0,0,-1),24,24,(.51,.49,.43)),
    "files": ((-12,0,6),(0,0,-1),(0,-1,0),24,14,(.38,.34,.29)),
    "rack": ((12,0,6),(0,0,1),(0,-1,0),24,14,(.23,.31,.36)),
    "door": ((0,0,18),(-1,0,0),(0,-1,0),24,14,(.37,.32,.28)),
    "window": ((0,0,-6),(1,0,0),(0,-1,0),24,14,(.18,.23,.26)),
    "desktop": ((0,-2.24,.45),(1,0,0),(0,0,1),20,9,(.28,.105,.046)),
}
surfaces, normals, albedo, spans = [], [], [], {}
for name, (c, u, v, w, h, rgb) in faces.items():
    y, x = np.indices((h,w))
    grid = c + (x.reshape(-1,1)+.5-w/2)*u + (y.reshape(-1,1)+.5-h/2)*v
    surfaces.extend(grid)
    normals.extend([np.cross(v,u)]*(w*h))
    albedo.extend([rgb]*(w*h))
    spans[name] = slice(len(surfaces)-w*h, len(surfaces))
p, n, rho = [np.array(a, dtype=np.float32) for a in (surfaces,normals,albedo)]
direct = np.zeros_like(p)
for source, rgb in [
    ((-5.88,5.96,8.1),(145,97,48)), ((5.8,5.8,7.8),(61,101,147)),
    ((-1.25,-2.9,15.88),(14,7,3)), ((4,2,-4.8),(20,40,78)),
]:
    d = source-p
    r = np.linalg.norm(d,axis=1,keepdims=True)
    direct += np.maximum(0,(n*d).sum(1,keepdims=True)/r)*rgb/(r*r+3)
F = np.empty((len(p),len(p)),dtype=np.float32)
for i in range(0,len(p),96):
    rows = slice(i,i+96)
    d = p[None,:,:]-p[rows,None,:]
    facing = np.maximum(0,(d*n[rows,None,:]).sum(2))
    facing *= np.maximum(0,(-d*n[None,:,:]).sum(2))
    t = (-2.24-p[rows,None,1])/np.where(d[:,:,1]==0,1,d[:,:,1])
    blocked = (t>.001)&(t<.999)&(d[:,:,1]!=0)
    blocked &= abs(p[rows,None,0]+t*d[:,:,0])<10
    blocked &= abs(p[rows,None,2]+t*d[:,:,2]-.45)<4.5
    facing[blocked] = 0
    F[rows] = facing / (np.pi*((d*d).sum(2)+.15)**2)
F /= np.maximum(1,F.sum(1,keepdims=True))
bounce = F @ (rho*direct)
indirect = bounce + F @ (rho*bounce)
for name, span in spans.items():
    if name == 'window':
        continue
    w,h = faces[name][3:5]
    # Linear RGB. Scale for 8-bit storage and restore in the material.
    pixels = np.clip(indirect[span].reshape(h,w,3)*255*2,0,255).astype('uint8')
    image = Image.fromarray(pixels).resize((w*4,h*4),Image.Resampling.BICUBIC)
    image.filter(ImageFilter.GaussianBlur(1.7)).save(OUT / f"bounce-{name}.png")
