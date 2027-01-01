"""Plot public ISLES 2022 voxel data (CC BY 4.0, doi:10.5281/zenodo.7960856)."""
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import nibabel as nib
from scipy.ndimage import map_coordinates

out = Path(__file__).resolve().parents[1] / "assets" / "images"
out.mkdir(exist_ok=True)
root = out.parents[4] / "src/data/ISLES-2022"

def read(kind, case="0001"):
    name = "sub-strokecase" + case
    folder = root / "derivatives" if kind == "msk" else root
    return nib.as_closest_canonical(nib.load(next((folder/name).rglob("*_"+kind+".nii.gz"))))

d, a, m, f = map(read, ("dwi", "adc", "msk", "FLAIR"))
assert all(np.allclose(d.affine, img.affine, atol=.001) for img in (a,m))
D,A,M = [img.get_fdata(dtype=np.float32) for img in (d,a,m)]
z = int(M.sum((0,1)).argmax())
xy = np.argwhere(M[:,:,z])
from scipy.ndimage import distance_transform_edt
x,y = np.unravel_index(distance_transform_edt(M[:,:,z]).argmax(),M.shape[:2])
print("RAS indices", x,y,z)
grid = np.indices(D.shape[:2])
coords = nib.affines.apply_affine(np.linalg.solve(f.affine,d.affine),
    np.stack([*grid,np.full_like(grid[0],z)],axis=-1))
F = map_coordinates(f.get_fdata(dtype=np.float32),coords.transpose(2,0,1),order=1)
sl = D[:,:,z]
def chart(name, panels):
    fig,axes=plt.subplots(1,len(panels),figsize=(2.08*len(panels),2.28))
    fig.subplots_adjust(left=.005,right=.995,bottom=.01,top=.87,wspace=.035)
    for ax,(title,v,style) in zip(axes,panels):
        window = sl if name=='planes' else v
        ax.imshow(v.T,origin='lower',cmap='gray',vmin=0,vmax=np.percentile(window[window>0],99.8),interpolation='nearest')
        ax.set_title(title,fontsize=11)
        ax.set_axis_off()
        if style=='mask':
            ax.contour(M[:,:,z].T,[.5],colors=['#ffd25a'],linewidths=.85)
        if style=='box':
            from matplotlib.patches import Rectangle
            ax.add_patch(Rectangle(xy.min(0)-.5,* (np.ptp(xy,axis=0)+1),fill=False,edgecolor='#ffd25a',lw=1))
        if isinstance(style,tuple):
            ax.axvline(style[0],color='#ffd25a',lw=.6)
            ax.axhline(style[1],color='#ffd25a',lw=.6)
    fig.savefig(out/('ch02-'+name+'.pdf'),dpi=300)
    plt.close(fig)

chart('sequences',[('DWI',sl,None),('ADC',A[:,:,z],None),('FLAIR',F,None)])
chart('planes',[('Axial',sl,(x,y)),('Coronal',D[:,y,:],(x,z)),('Sagittal',D[x,:,:],(y,z))])
chart('tasks',[('Lesion present',sl,None),('Bounding box',sl,'box'),('Reference contour',sl,'mask')])
b=read('dwi','0176')
B=b.get_fdata(dtype=np.float32)
j=B.shape[2]//2
print("second case",j,b.header.get_zooms())
chart('sampling',[('Case 0001  /  2.0 mm',sl,None),('Case 0176  /  4.8 mm',B[:,:,j],None)])
