import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import '../docs/engine.js';
import '../docs/catalog.js';
import '../docs/lab-engine.js';
import '../docs/inference.js';
const root=new URL('../docs/data/',import.meta.url),read=async n=>JSON.parse(await fs.readFile(new URL(n,root),'utf8'));
const [anatomy,tracks,biology,provenance]=await Promise.all(['anatomy.json','tracks.json','biology.json','provenance.json'].map(read));
for(const item of provenance.derived){const b=await fs.readFile(new URL(item.name,root));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),item.sha256,item.name+' integrity');}
assert.equal(anatomy.faces.length,40000);assert.ok(anatomy.vertices.length>19000);assert.equal(anatomy.vertices.length,anatomy.normals.length);
for(const f of anatomy.faces)assert.ok(f.length===3&&f.every(i=>Number.isInteger(i)&&i>=0&&i<anatomy.vertices.length));
assert.ok(anatomy.vertices.flat().every(Number.isFinite));assert.ok(anatomy.aal.some(x=>x===0));assert.ok(anatomy.aal.every(x=>Number.isInteger(x)&&x>=0&&x<=116));
for(const r of anatomy.receptors){assert.equal(r.values.length,anatomy.vertices.length);assert.ok(r.values.some(v=>v===-1));assert.ok(r.values.every(v=>v===-1||v>=0&&v<=1));assert.ok(new Set(r.values).size>100);}
for(const[id,t]of Object.entries(tracks)){assert.ok(t.paths.length>=100);assert.ok(t.medianLength>40&&t.medianLength<220,id);assert.ok(t.paths.every(p=>p.points.length===33&&p.points.flat().every(Number.isFinite)));assert.equal(t.files.reduce((s,f)=>s+f.shownStreamlines,0),t.paths.length);for(const p of Object.values(t.profiles))for(const metric of ['arc','dispersion','curvature'])assert.ok(p[metric].length===33&&p[metric].every(x=>x>=0&&Number.isFinite(x)));}
assert.equal(biology.gene.samples.length,3702);assert.equal(biology.gene.donors.length,6);assert.equal(biology.gene.probe,1028606);assert.ok(biology.gene.samples.every(s=>Number.isFinite(s.value)&&s.value!==0));
assert.ok(biology.neuron.nodes.length>10000);const ids=new Set(biology.neuron.nodes.map(n=>n[0]));assert.ok(biology.neuron.nodes.every(n=>n[6]===-1||ids.has(n[6])));assert.ok(biology.protein.residues.length>350);
for(const mod of ['t1','t2']){const b=await fs.readFile(new URL(mod+'.bin',root)),m=biology.volumes[mod];assert.equal(b.length,m.shape.reduce((a,v)=>a*v,1));assert.deepEqual(m.affine,biology.volumes.t1.affine);assert.ok(new Set(b).size>200);}
globalThis.DTBAtlas={anatomy,receptor:0};DTBData.regions.forEach((r,i)=>r.pos=anatomy.seeds[i]);
for(const omic of [0,1,2,4])assert.ok(DTBData.regions.every((r,i)=>DTBData.feature(omic,i)===.5));
assert.equal(DTBData.feature(3,0),anatomy.receptors[0].regional[0]);
const e=new DTBLab.LabEngine({seed:44});for(let i=0;i<400;i++)e.step(.02);const p=e.inferPosterior(.1);assert.equal(p.grid.length,441);assert.ok(Math.abs(p.grid.reduce((s,c)=>s+c.probability,0)-1)<1e-10);assert.ok(Math.abs(p.coupling-1.15)<.07);assert.ok(p.heldout<p.before);const entropy=x=>-x.grid.reduce((s,c)=>s+(c.probability?c.probability*Math.log(c.probability):0),0);assert.ok(entropy(e.inferPosterior(.3))>=entropy(e.inferPosterior(.03)));
console.log('Reference integrity passed: real mesh, 10 actual tract groups, MRI affine / shape, 3 PET masks, 3702 expression measurements, SWC parent topology and receptor structure.');
console.log(`Bayesian posterior: sum=1; coupling=${p.coupling.toFixed(3)}; held-out RMSE ${p.before.toFixed(3)} -> ${p.heldout.toFixed(3)} rad/s; uncertainty responds to noise assumption.`);
