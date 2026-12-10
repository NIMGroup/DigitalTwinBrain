"""Build small display derivatives from public reference data (never patient data).
Requires numpy scipy nibabel fast-simplification. Raw downloads live outside Git.
All source URLs, checksums, processing and limitations are saved to provenance.json.
"""
import sys,json,gzip,struct,io,zipfile,hashlib,pathlib,shutil
import numpy as np
import nibabel as nib
from scipy.ndimage import map_coordinates, distance_transform_edt
import fast_simplification
RAW=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(__file__).resolve().parents[1]/'docs/data';OUT.mkdir(exist_ok=True)
def write(name,obj):
 (OUT/name).write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False))
def rd(a,n=4):return np.round(a,n).tolist()
def view(x):
 a=np.array(x,dtype=float).copy();return np.stack((a[...,0]/72,(a[...,2]-7)/72,(a[...,1]+16)/72),axis=-1)
def sample(im,xyz,order=1):
 ijk=nib.affines.apply_affine(np.linalg.inv(im.affine),xyz);return map_coordinates(im.get_fdata(),ijk.T,order=order,mode='constant',cval=0)
# Anatomical cortex: actual MNI mesh, with QEM simplification only.
b=gzip.decompress((RAW/'brain.mz3').read_bytes());magic,attr,nf,nv,skip=struct.unpack('<HHIII',b[:16]);assert magic==23117 and attr==3
f=np.frombuffer(b,dtype='<u4',offset=16+skip,count=nf*3).reshape(-1,3);v=np.frombuffer(b,dtype='<f4',offset=16+skip+nf*12,count=nv*3).reshape(-1,3)
v,f=fast_simplification.simplify(v.astype(float),f.astype(np.int32),target_count=40000,agg=5)
world=v.copy();v=view(v);normals=np.zeros_like(v);fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
# Coordinate permutation reverses chirality. Reverse faces if normals face inward.
if np.median(np.sum(fn*(v[f].mean(1)-v.mean(0)),axis=1))<0:f=f[:,[0,2,1]];fn=-fn
for k in range(3):np.add.at(normals,f[:,k],fn)
normals/=np.maximum(1e-12,np.linalg.norm(normals,axis=1))[:,None]
nei=np.zeros_like(v);count=np.zeros(len(v))
for i,j in [(0,1),(1,2),(2,0),(1,0),(2,1),(0,2)]:np.add.at(nei,f[:,i],v[f[:,j]]);np.add.at(count,f[:,i],1)
curvature=np.sum((nei/np.maximum(1,count)[:,None]-v)*normals,axis=1);curvature=np.clip(curvature/.018,-1,1)
aal=nib.load(RAW/'aal.nii.gz');labels=json.load(open(RAW/'aal.json'))['labels'];ald=aal.get_fdata();distances,indices=distance_transform_edt(ald==0,return_distances=True,return_indices=True);filled=np.where(distances<=4,ald[tuple(indices)],0)
aal_fill=nib.Nifti1Image(filled,aal.affine);al=sample(aal_fill,world,0).astype(int)
# 24 display seeds, 22 derived from AAL centroids, 2 inferior tractway landmarks.
seed_names=['Frontal_Mid_L','Frontal_Mid_R','Precentral_L','Precentral_R','Postcentral_L','Postcentral_R','Parietal_Sup_L','Parietal_Sup_R','Temporal_Sup_L','Temporal_Sup_R','Calcarine_L','Calcarine_R','Hippocampus_L','Hippocampus_R','Thalamus_L','Thalamus_R','Cingulum_Post_L','Cingulum_Ant_R','Cerebelum_Crus1_L','Cerebelum_Crus1_R',None,None,'Frontal_Mid_Orb_L','Frontal_Mid_Orb_R']
seed_world=[]
for i,n in enumerate(seed_names):
 if n:
  ijk=np.argwhere(ald==labels.index(n));seed_world.append(nib.affines.apply_affine(aal.affine,ijk.mean(0)))
 else:seed_world.append(np.array([-7 if i==20 else 7,-25,-45]))
seeds=view(seed_world)
reg=np.argmin(((v[:,None,:]-seeds[None,:,:])**2).sum(2),axis=1)
receptors=[]
for name in ['5ht2a','gaba','d1']:
 im=nib.load(RAW/(name+'.nii'));data=im.get_fdata();positive=data[data>0];lo,hi=np.percentile(positive,[2,98]);raw=sample(im,world);val=np.where(raw>0,np.clip((raw-lo)/(hi-lo),0,1),-1)
 regional=[float(np.mean(val[(reg==i)&(raw>0)])) if ((reg==i)&(raw>0)).any() else .5 for i in range(24)]
 receptors.append({'id':name,'values':rd(val,3),'regional':rd(regional,4),'limits':rd([lo,hi],4),'units':'tracer-specific source values; 2–98 percentile display normalization, not cross-tracer concentration'})
write('anatomy.json',{'vertices':rd(v),'normals':rd(normals),'faces':f.tolist(),'curvature':rd(curvature,3),'aal':al.tolist(),'labels':labels,'seeds':rd(seeds),'seedMNI':rd(np.array(seed_world),2),'seedAAL':seed_names,'receptors':receptors,'originalVertices':nv,'originalFaces':nf})
# True streamline coordinates from a population atlas. No synthetic paths or mirroring.
z=zipfile.ZipFile(RAW.parent/'Atlas_80_Bundles.zip')
assert hashlib.md5((RAW.parent/'Atlas_80_Bundles.zip').read_bytes()).hexdigest()=='78331d527a10ec000d4f33bac472e099'
sets={'CC':['CC'],'CST':['CST_L','CST_R'],'AF':['AF_L','AF_R'],'CG':['C_L','C_R'],'IFOF':['IFOF_L','IFOF_R'],'ILF':['ILF_L','ILF_R'],'SLF':['SLF_L','SLF_R'],'UF':['UF_L','UF_R'],'OR':['OR_L','OR_R'],'FPT':['FPT_L','FPT_R']}
tracks={}
for group,names in sets.items():
 paths=[];details=[];profiles={};lengths=[]
 for name in names:
  raw=z.read('Atlas_80_Bundles/bundles/'+name+'.trk');t=nib.streamlines.load(io.BytesIO(raw));ss=t.streamlines
  chosen=np.linspace(0,len(ss)-1,min(120,len(ss)),dtype=int);rs=[];ll=[]
  for j in chosen:
   a=np.asarray(ss[j],dtype=float);dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))];q=np.stack([np.interp(np.linspace(0,dist[-1],33),dist,a[:,k]) for k in range(3)],1)
   if rs and np.linalg.norm(q[0]-rs[0][0])+np.linalg.norm(q[-1]-rs[0][-1])>np.linalg.norm(q[-1]-rs[0][0])+np.linalg.norm(q[0]-rs[0][-1]):q=q[::-1]
   rs.append(q);ll.append(float(dist[-1]));paths.append({'side':'left' if name.endswith('_L') else 'right' if name.endswith('_R') else 'both','points':rd(view(q))})
  a=np.array(rs);center=a.mean(0);disp=np.sqrt(np.mean(np.sum((a-center)**2,axis=2),axis=0));d1=np.gradient(a,axis=1);d2=np.gradient(d1,axis=1);curve=np.linalg.norm(np.cross(d1,d2),axis=2)/np.maximum(1e-8,np.linalg.norm(d1,axis=2)**3)
  side='left' if name.endswith('_L') else 'right' if name.endswith('_R') else 'both';profiles[side]={'dispersion':rd(disp,3),'curvature':rd(np.median(curve,axis=0),4),'arc':rd(np.linspace(0,np.median(ll),33),2)}
  lengths.extend(ll);details.append({'file':name+'.trk','originalStreamlines':len(ss),'shownStreamlines':len(rs),'sha256':hashlib.sha256(raw).hexdigest()})
 tracks[group]={'paths':paths,'files':details,'profiles':profiles,'lengths':rd(lengths,2),'medianLength':round(float(np.median(lengths)),2),'iqr':rd(np.percentile(lengths,[25,75]),2),'units':'mm; geometric statistics of the displayed streamline subset, not axon counts or tissue FA'}
 print(group,len(paths),tracks[group]['medianLength'])
write('tracks.json',tracks)
# True, paired 2-mm MRI volumes (uint8 display derivative); retain RAS+ affine.
volumes={}
for name in ['t1','t2']:
 im=nib.load(RAW/(name+'.nii'));data=im.get_fdata()[::2,::2,::2];hi=np.percentile(data[data>0],99.6);arr=np.clip(data/hi*255,0,255).astype(np.uint8);(OUT/(name+'.bin')).write_bytes(arr.tobytes(order='C'));aff=im.affine.copy();aff[:3,:3]*=2
 volumes[name]={'shape':list(arr.shape),'affine':aff.tolist(),'displayRange':[0,round(float(hi),4)],'sourceMD5':hashlib.md5((RAW/(name+'.nii')).read_bytes()).hexdigest()}
# Human neuron SWC: measured morphology; coordinates are in micrometres.
swc=np.loadtxt(RAW/'human-neuron.swc');soma=swc[0,2:5];node_xyz=swc[:,2:5]-soma;center=(node_xyz.max(0)+node_xyz.min(0))/2;points=(node_xyz-center)/260
neuron={'specimen':488386504,'reconstruction':623320232,'file':623320234,'nodeCount':len(swc),'nodes':[[int(row[0]),int(row[1]),*rd(p),round(float(row[5]),3),int(row[6])] for row,p in zip(swc,points)],'coordinateNote':'SWC μm, centred and scaled /260 for display; cell is a distinct donor, not registered to MNI'}
# Measured crystallographic receptor model: chain A, includes an engineered fusion.
ca=[];lig=[]
for line in (RAW/'6a93.pdb').read_text().splitlines():
 if line.startswith('ATOM') and line[21:22]=='A' and line[12:16].strip()=='CA':ca.append([int(line[22:26]),float(line[30:38]),float(line[38:46]),float(line[46:54])])
 if line.startswith('HETATM') and line[21:22]=='A' and line[17:20].strip()=='8NU':lig.append([float(line[30:38]),float(line[38:46]),float(line[46:54])])
coords=np.array(ca)[:,1:];cen=(coords.max(0)+coords.min(0))/2;coords=(coords-cen)/30
protein={'pdb':'6A93','chain':'A','residues':[[int(q[0]),*rd(p)] for q,p in zip(ca,coords)],'ligand':rd((np.array(lig)-cen)/30) if lig else [],'note':'Crystal structure of engineered 5-HT2AR with risperidone; C-alpha trace, not full atomistic simulation'}
# Actual AHBA microarray measurements; native-donor MRI coordinates are NOT MNI.
expr=json.load(open(RAW/'htr2a-expression.json'))['msg'];probe=expr['probes'][0];assert probe['id']==1028606
samples=[]
for sample,value in zip(expr['samples'],probe['expression_level']):samples.append({'donor':sample['donor']['name'],'structure':sample['structure']['name'],'group':sample['top_level_structure']['name'],'value':round(float(value),4)})
gene={'symbol':'HTR2A','probe':1028606,'samples':samples,'donors':sorted(set(s['donor'] for s in samples)),'note':'AHBA normalized microarray expression, 6 post-mortem donors; discrete samples, not individual genome or single-cell spatial transcriptomics. No MNI interpolation.'}
write('biology.json',{'neuron':neuron,'protein':protein,'gene':gene,'volumes':volumes})
for src,name in [('niivue-license.txt','NiiVue-LICENSE.txt'),('receptors-license.md','Hansen-receptors-LICENSE.md')]:shutil.copy(RAW/src,OUT/name)
(OUT/'HCP842-LICENSE.txt').write_bytes(z.read('Atlas_80_Bundles/LICENSE'));(OUT/'HCP842-README.txt').write_bytes(z.read('Atlas_80_Bundles/README'))
provenance={'version':'3.0','retrieved':'2026-12-10','coordinateConvention':'MRI/mesh/tract display: [x/72,(z-7)/72,(y+16)/72], source RAS+ MNI mm. Standard templates differ; overlay is reference-space visualization, no patient registration or registration error claim. AAL surface labels sampled from nearest label voxel in MNI (extends labels up to 4 mm beyond original boundaries; gray means no label; for orientation only).','assets':[],'processing':['MNI surface QEM decimation from 612200 to 40000 triangles; computed smooth normals and curvature for lighting.','HCP842 ICBM2009a bundles: deterministically sample up to 120 real streamlines per source, resample to 33 arc-length points. No synthetic jitter or mirrored bundles.','Paired ICBM2009a T1/T2 downsampled 2x to 2mm, intensity scaled to uint8 for display.','Hansen PET maps sampled at MNI mesh vertices; each tracer independently normalised between positive-voxel 2nd and 98th percentiles; no across-tracer absolute comparison.','AHBA HTR2A probe1028606: 3702 original discrete measurements; six donors; no spatial interpolation or genetic variation inference.','Molecular and neuronal coordinates are independent local scales; they do not reconstruct one subject across all scales.'],'limitations':['Population reference atlases and different donor sources, not a validated personalised digital twin.','Tractography estimates pathways and has false positives/negatives; streamlines are not axons.','No empirical subject fMRI/EEG, genotype, epigenome or metabolome connected.','Dynamics, closed-loop interventions and games are synthetic 24-node educational simulations.','PET receptor availability is not a full proteome; gene expression is not genomic sequence; T1/T2 is not a validated myelin concentration.'],'sources':[{'id':'mesh','title':'MNI152 2009 surface · NiiVue / Surf Ice','url':'https://github.com/niivue/niivue/blob/63f1dbc2a89922ee51ee2964bbb94bb831f8a187/packages/niivue/demos/images/mni152_2009.mz3','license':'BSD-2-Clause distribution; source mesh attribution NiiVue / Surf Ice'},{'id':'tracts','title':'Advanced Atlas of 80 Bundles · HCP842 · DIPY','url':'https://figshare.com/articles/dataset/Advanced_Atlas_of_80_Bundles_in_MNI_space/7375883','license':'DIPY derivative: CC BY 4.0; upstream HCP842: CC BY-SA 4.0; Human Connectome Project acknowledgment retained','doi':'10.1016/j.neuroimage.2018.04.027'},{'id':'mri','title':'ICBM 152 nonlinear atlas 2009a · McGill BIC','url':'https://www.bic.mni.mcgill.ca/ServicesAtlases/ICBM152NLin2009','license':'ICBM atlas terms; attribution required; research reference'},{'id':'pet','title':'Hansen et al. 2022 · neurotransmitter receptor atlas','url':'https://github.com/netneurolab/hansen_receptors/tree/f8b41da92a733f99368c1f39d4959731aa1316c1','license':'CC BY-NC-SA 4.0; derivatives for non-commercial research demonstration','doi':'10.1038/s41593-022-01186-3'},{'id':'gene','title':'Allen Human Brain Atlas · HTR2A probe1028606','url':'https://human.brain-map.org/','license':'Allen Institute Terms of Use; attribution retained','api':'https://api.brain-map.org/api/v2/data/query.json?criteria=service::human_microarray_expression[probes$eq1028606][num_rows$eq5000]'},{'id':'cell','title':'Allen Cell Types · Human specimen488386504','url':'https://celltypes.brain-map.org/experiment/morphology/488386504','license':'Allen Institute Terms of Use; attribution retained','download':'https://api.brain-map.org/api/v2/well_known_file_download/623320234'},{'id':'molecule','title':'RCSB PDB · 6A93 · 5-HT2AR–risperidone','url':'https://www.rcsb.org/structure/6A93','license':'wwPDB archive CC0; cite original structure','doi':'10.1038/s41594-018-0180-z'},{'id':'aal','title':'AAL116 · spatial labels distributed with NiiVue','url':'https://github.com/niivue/niivue/blob/63f1dbc2a89922ee51ee2964bbb94bb831f8a187/packages/niivue/demos/images/aal.nii.gz','license':'Original AAL attribution / source terms apply'}]}
for src in sorted(RAW.iterdir()):
 if src.is_file():provenance['assets'].append({'name':src.name,'bytes':src.stat().st_size,'sha256':hashlib.sha256(src.read_bytes()).hexdigest()})
provenance['derived']=[{'name':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in sorted(OUT.iterdir()) if f.is_file() and f.name!='provenance.json']
provenance['downloadSources']=json.load(open(pathlib.Path(__file__).parent/'reference-sources.json'));write('provenance.json',provenance);print('Built',len(v),'vertices',len(f) if isinstance(f,np.ndarray) else '','gene samples',len(samples),'SWC nodes',len(swc),'protein residues',len(ca))
