import assert from 'node:assert/strict';
import '../docs/engine.js';
import '../docs/catalog.js';
import '../docs/lab-engine.js';
const {LabEngine,evaluateLab}=globalThis.DTBLab;
const {tracts,regions}=globalThis.DTBData;
const {readFile}=await import('node:fs/promises');
const anatomy=JSON.parse(await readFile(new URL('../docs/data/anatomy.json',import.meta.url),'utf8'));
globalThis.DTBAtlas={anatomy,receptor:0};regions.forEach((r,i)=>r.pos=anatomy.seeds[i]);
assert.equal(regions.length,24);
assert.equal(tracts.length,10);
for(const scenario of ['baseline','noise','missing','stress']){
 const r=evaluateLab(scenario);assert.ok(r.finite);assert.ok(r.recovered);assert.ok(r.improvement>15);assert.ok(r.meanError<.15);
 console.log(`${scenario}: mean state error ${r.meanError.toFixed(4)}; matched open-loop reduction ${r.improvement.toFixed(1)}%`);
}
const e=new LabEngine({seed:72});for(let i=0;i<350;i++)e.step(.02);
const calibrated=e.calibrate();assert.ok(calibrated.after<calibrated.before);assert.equal(calibrated.candidates.length,5);
for(const tract of tracts){const m=new LabEngine();const [a,b]=tract.edges[0],before=m.matrix[a][b];m.setDamage(tract.id,1);assert.ok(m.matrix[a][b]<before*.3);assert.equal(m.matrix[a][b],m.matrix[b][a]);}
const f=new LabEngine({seed:17}).forecast({horizon:2,members:8});
assert.equal(f.baseline.length,61);assert.equal(f.intervention.length,61);
assert.ok(f.intervention.at(-1).mean<f.baseline.at(-1).mean-.02);
assert.ok(f.spread>.005);
for(const p of [...f.baseline,...f.intervention])assert.ok(p.low<=p.mean&&p.mean<=p.high&&Number.isFinite(p.mean));
assert.deepEqual(new LabEngine({seed:17}).forecast({horizon:2,members:8}),f);
const clone=e.clone();assert.deepEqual(clone.observed,e.observed);assert.equal(clone.modelCoupling,e.modelCoupling);
for(const profile of ['reference','load','variable','focal']){const m=new LabEngine({profile});for(let i=0;i<500;i++)m.step(.02);assert.ok(m.observed.every(Number.isFinite));assert.ok(m.amp.every(v=>v>0&&v<2.3));}
const game=new LabEngine();assert.equal(game.attack('noise').ok,false);game.startArena();assert.equal(game.attack('noise').ok,true);assert.equal(game.arena.energy,80);assert.equal(game.attack('delay').ok,false);for(let i=0;i<2251;i++)game.step(.02,false);assert.equal(game.arena.done,true);assert.equal(game.arena.active,false);assert.ok(Math.abs(game.arena.stable+game.arena.unstable-45)<.05);assert.equal(game.attack('lesion').ok,false);
const a=new LabEngine({seed:19}),b=new LabEngine({seed:19});for(let i=0;i<100;i++){a.step(.02);b.step(.02);}assert.deepEqual(a.observed,b.observed);
console.log(`Calibration held-out error ${calibrated.before.toFixed(4)} -> ${calibrated.after.toFixed(4)} rad/s.`);
console.log(`Counterfactual target response ${f.delta.toFixed(4)} a.u.; 8-member range ${f.spread.toFixed(4)} a.u.`);
console.log('Named-tract damage, 24-node stability, calibration, deterministic forecast, uncertainty bands, 45-second game and seeded replay passed.');

const responses={};
for(const mode of ['tms','tdcs','ti']){const model=new LabEngine({seed:51});model.assimilate=false;model.closed=false;model.stimulate(mode,.7);for(let i=0;i<120;i++)model.step(.02);assert.ok(model.amp.every(Number.isFinite));responses[mode]=model.metrics.amplitude;}
assert.ok(responses.tdcs<responses.tms-.003,'diffuse intervention changes more of the network than focal intervention');
const delayed=new LabEngine({seed:61}),reference=new LabEngine({seed:61});delayed.startArena();reference.startArena();assert.ok(delayed.attack('delay').ok);let delayedError=0,referenceError=0;for(let i=0;i<250;i++){delayed.step(.02);reference.step(.02);delayedError+=delayed.metrics.error;referenceError+=reference.metrics.error;}assert.ok(delayedError>referenceError*2,'delayed observations measurably challenge assimilation');
console.log('TMS, tDCS, TI response kernels and delayed-observation perturbation passed.');
