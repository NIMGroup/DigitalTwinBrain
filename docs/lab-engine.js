(function(root){'use strict';
const {clamp,wrap,random}=root.DTB,{regions,tracts,feature}=root.DTBData,N=regions.length;
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
class LabEngine{
 constructor(options={}){
  this.seed=options.seed||20261210;this.rng=random(this.seed);this.profile=options.profile||'reference';this.time=0;
  this.target=0;this.strength=.4;this.assimilate=true;this.closed=true;this.observationGain=1;
  this.trueCoupling=1.15;this.modelCoupling=.82;this.detuning=.085;this.omicIndex=3;this.omicWeight=.4;this.excitabilityBias=0;
  this.observed=regions.map((r,i)=>.22*i+.16*Math.sin(i));this.twin=this.observed.map((v,i)=>v+.17*Math.sin(i*1.3+.6));
  this.amp=regions.map((r,i)=>1+.04*Math.cos(i));this.twinAmp=this.amp.map((v,i)=>v+.04*Math.sin(i));
  this.damage=Object.fromEntries(tracts.map(t=>[t.id,0]));this.baseMatrix=regions.map((a,i)=>regions.map((b,j)=>i===j?0:.035*Math.exp(-Math.hypot(...a.pos.map((v,k)=>v-b.pos[k]))/.9)));
  this.rebuildMatrix();this.effects={noise:0,lesion:0,delay:0,dropout:0};this.pulse={remaining:0,mode:'tms',power:0};
  this.history=[];this.delayed=[];this.sampleClock=0;this.calibration=null;this.lastForecast=null;
  this.arena={active:false,done:false,remaining:45,elapsed:0,energy:100,unstable:0,stable:0,attacks:0,cooldown:0};
  this.updateMetrics();
 }
 rebuildMatrix(){this.matrix=this.baseMatrix.map(r=>r.slice());for(const t of tracts)for(const[a,b]of t.edges){const w=.9*(1-this.damage[t.id]);this.matrix[a][b]+=w;this.matrix[b][a]+=w;}this.degrees=this.matrix.map(r=>Math.max(1,r.reduce((s,v)=>s+v,0)));}
 setDamage(id,value){if(!(id in this.damage))return;this.damage[id]=clamp(Number(value),0,1);this.rebuildMatrix();}
 omega(i){const base=2.35+.18*Math.sin(i*.83)+.12*Math.cos(i*.37);const profile=this.profile==='load'?1.18:1;return base*profile+this.omicWeight*(feature(this.omicIndex,i)-.5)*.35*[1,.25,1,.2,.15][this.omicIndex];}
 excitability(i){return 1+this.excitabilityBias+this.omicWeight*(feature(this.omicIndex,i)-.5)*.32*[.15,.85,.4,.8,1.1][this.omicIndex]+(this.profile==='focal'&&(i===8||i===9)?.65:0);}
 field(i){const p=regions[i].pos,q=regions[this.target].pos;const d2=p.reduce((s,v,k)=>s+(v-q[k])**2,0);const spread=this.pulse.mode==='tdcs'?.95:this.pulse.mode==='ti'?.28:.2;return Math.exp(-d2/spread);}
 step(dt,record=true){
  dt=clamp(dt,0,.02);this.time+=dt;for(const k in this.effects)this.effects[k]=Math.max(0,this.effects[k]-dt);this.pulse.remaining=Math.max(0,this.pulse.remaining-dt);
  this.delayed.push(this.observed.slice());if(this.delayed.length>23)this.delayed.shift();
  const obs=this.effects.delay>0?this.delayed[0]:this.observed;
  const assimilation=this.assimilate?(.7+4.2*this.strength)*this.observationGain*(this.effects.dropout>0?.12:1)*(this.effects.delay>0?.6:1):0;
  const co=[],ct=[],velocity=[],knownInputs=[];const nextO=[],nextT=[],nextA=[],nextTA=[];
  for(let i=0;i<N;i++){
   let couplingO=0,couplingT=0,amplitudeCoupling=0;
   for(let j=0;j<N;j++){const w=this.matrix[i][j];if(w<1e-8)continue;couplingO+=w*Math.sin(this.observed[j]-this.observed[i]);couplingT+=w*Math.sin(this.twin[j]-this.twin[i]);amplitudeCoupling+=w*(this.amp[j]*Math.cos(this.observed[j]-this.observed[i])-this.amp[i]);}
   co[i]=couplingO/this.degrees[i];ct[i]=couplingT/this.degrees[i];
   const local=this.field(i);const feedback=this.closed?.6*this.strength*(.25+.75*local)*wrap(this.twin[i]-this.observed[i]):0;
   const stimulation=this.pulse.remaining>0?this.pulse.power*local*(this.pulse.mode==='ti'?.35+.65*Math.abs(Math.cos(this.time*1.7)):.65+.35*Math.cos(this.time*6)):0;
   const loss=this.effects.lesion>0&&i<10?.18:1;
   const sigma=(this.profile==='variable'?.11:.027)+(this.effects.noise>0?1.5:0);
   knownInputs[i]=feedback+stimulation*.2*Math.sin(this.time*4);
   velocity[i]=this.omega(i)+this.trueCoupling*loss*co[i]+knownInputs[i]+sigma*(this.rng()-.5)*10;
   nextO[i]=wrap(this.observed[i]+dt*velocity[i]);
   nextT[i]=wrap(this.twin[i]+dt*(this.omega(i)+this.detuning*Math.sin(i*.9+.2)+this.modelCoupling*ct[i]+assimilation*wrap(obs[i]-this.twin[i])+stimulation*.19*Math.sin(this.time*4)));
   nextA[i]=clamp(this.amp[i]+dt*((this.excitability(i)-this.amp[i]**2)*this.amp[i]+.08*amplitudeCoupling/this.degrees[i]-stimulation*this.amp[i]),.08,2.2);
   nextTA[i]=clamp(this.twinAmp[i]+dt*((this.excitability(i)-this.twinAmp[i]**2)*this.twinAmp[i]+assimilation*.7*(this.amp[i]-this.twinAmp[i])-stimulation*.97*this.twinAmp[i]),.08,2.2);
  }
  this.observed=nextO;this.twin=nextT;this.amp=nextA;this.twinAmp=nextTA;this.updateMetrics();
  this.sampleClock+=dt;
  if(record&&this.sampleClock>=.06){this.sampleClock-=.06;this.history.push({time:this.time,observed:this.metrics.observed,twin:this.metrics.twin,phases:nextO.slice(),twinPhases:nextT.slice(),amplitudes:nextA.slice(),features:co,velocity,inputs:knownInputs});if(this.history.length>420)this.history.shift();}
  const a=this.arena;if(a.active){a.remaining=Math.max(0,a.remaining-dt);a.elapsed+=dt;a.energy=clamp(a.energy+6.5*dt,0,100);a.cooldown=Math.max(0,a.cooldown-dt);if(this.metrics.similarity<80)a.unstable+=dt;else a.stable+=dt;if(a.remaining===0){a.active=false;a.done=true;}}
  return this.metrics;
 }
 updateMetrics(){const error=Math.sqrt(mean(this.observed.map((v,i)=>wrap(v-this.twin[i])**2+.15*(this.amp[i]-this.twinAmp[i])**2)));const r=mean(this.observed.map(Math.cos)),im=mean(this.observed.map(Math.sin));this.metrics={error,similarity:100*Math.exp(-.85*error),observed:mean(this.observed.map((v,i)=>this.amp[i]*Math.sin(v))),twin:mean(this.twin.map((v,i)=>this.twinAmp[i]*Math.sin(v))),coherence:Math.hypot(r,im),amplitude:mean(this.amp),targetAmplitude:this.amp[this.target],coupling:this.modelCoupling};}
 stimulate(mode='tms',power=this.strength){this.pulse={mode,remaining:2.4,power:clamp(power,0,1)*1.7};}
 clone(seed=this.seed+1){const e=new LabEngine({seed,profile:this.profile});for(const key of ['time','target','strength','assimilate','closed','observationGain','trueCoupling','modelCoupling','detuning','omicIndex','omicWeight','excitabilityBias'])e[key]=this[key];for(const k of['observed','twin','amp','twinAmp'])e[k]=this[k].slice();e.damage={...this.damage};e.rebuildMatrix();e.effects={...this.effects};e.pulse={...this.pulse};e.updateMetrics();return e;}
 calibrate(){
  let samples=this.history.filter(h=>h.features&&h.velocity).slice(-220);
  if(samples.length<45){const e=this.clone(49);e.assimilate=false;e.closed=false;e.effects={noise:0,lesion:0,delay:0,dropout:0};for(let i=0;i<300;i++)e.step(.02);samples=e.history;}
  const split=Math.floor(samples.length*.72),train=samples.slice(0,split),test=samples.slice(split);
  const score=(k,d,data)=>{let s=0,n=0;for(const h of data)for(let i=0;i<N;i++){const residual=h.velocity[i]-(this.omega(i)+k*h.features[i]+d*Math.sin(i*.9+.2)+h.inputs[i]);s+=residual*residual;n++;}return Math.sqrt(s/Math.max(1,n));};
  const before=score(this.modelCoupling,this.detuning,test),candidates=[];
  for(const k of[.6,.85,1.15,1.4])for(const d of[-.08,-.04,0,.04,.08])candidates.push({coupling:k,detuning:d,error:score(k,d,train)});
  candidates.sort((a,b)=>a.error-b.error);const best=candidates[0];this.modelCoupling=best.coupling;this.detuning=best.detuning;
  this.calibration={before,after:score(best.coupling,best.detuning,test),samples:samples.length,candidates:candidates.slice(0,5),...best};return this.calibration;
 }
 forecast({horizon=6,mode='tms',action='stimulate',bundle='CST',members=8}={}){
  horizon=clamp(horizon,2,10);members=clamp(members,4,12);const paths=[[],[]];
  for(let branch=0;branch<2;branch++)for(let member=0;member<members;member++){
   const e=this.clone(5100+member);e.assimilate=false;e.closed=false;e.trueCoupling=this.modelCoupling*(1+(member-(members-1)/2)*.035);e.excitabilityBias+=(member-(members-1)/2)/Math.max(1,(members-1)/2)*(.045+Math.min(.08,this.metrics.error*.1));e.effects={noise:0,lesion:0,delay:0,dropout:0};
   e.observed=this.twin.map((v,i)=>wrap(v+Math.sin(member*3.1+i)*this.metrics.error*.35));e.amp=this.twinAmp.map((v,i)=>v*(1+.02*Math.sin(member+i)));e.twin=e.observed.slice();e.twinAmp=e.amp.slice();
   if(branch===1&&action==='stimulate')e.stimulate(mode,this.strength);if(branch===1&&action==='lesion')e.setDamage(bundle,.85);
   const series=[e.amp[e.target]];for(let k=1;k<=60;k++){const steps=Math.max(1,Math.ceil(horizon/60/.02));for(let j=0;j<steps;j++)e.step(horizon/60/steps,false);series.push(e.amp[e.target]);}paths[branch].push(series);
  }
  const aggregate=group=>Array.from({length:61},(_,i)=>{const values=group.map(s=>s[i]).sort((a,b)=>a-b);return{time:i*horizon/60,mean:mean(values),low:values[Math.floor((values.length-1)*.1)],high:values[Math.ceil((values.length-1)*.9)]};});
  const baseline=aggregate(paths[0]),intervention=aggregate(paths[1]);const result={baseline,intervention,horizon,members,action,mode,bundle,target:this.target,delta:intervention.at(-1).mean-baseline.at(-1).mean,spread:intervention.at(-1).high-intervention.at(-1).low,createdAt:this.time};this.lastForecast=result;return result;
 }
 functionalConnectivity(){const h=this.history.slice(-110);if(h.length<8)return regions.map((_,i)=>regions.map((_,j)=>i===j?1:0));const signals=regions.map((_,i)=>h.map(p=>Math.sin(p.phases[i])*p.amplitudes[i]));const means=signals.map(mean);return signals.map((a,i)=>signals.map((b,j)=>{let co=0,va=0,vb=0;for(let k=0;k<a.length;k++){const x=a[k]-means[i],y=b[k]-means[j];co+=x*y;va+=x*x;vb+=y*y;}return co/Math.sqrt(Math.max(1e-12,va*vb));}));}
 startArena(){this.arena={active:true,done:false,remaining:45,elapsed:0,energy:100,unstable:0,stable:0,attacks:0,cooldown:0};this.effects={noise:0,lesion:0,delay:0,dropout:0};this.twin=this.observed.map((v,i)=>v+.02*Math.sin(i));this.updateMetrics();}
 attack(type){const a=this.arena,cost={noise:20,lesion:30,delay:25}[type];if(!a.active)return{ok:false,reason:'请先开始挑战'};if(a.cooldown>0)return{ok:false,reason:'扰动注入中，请稍候'};if(a.energy<cost)return{ok:false,reason:'能量不足，等待自动恢复'};if(!cost)return{ok:false,reason:'未知扰动'};a.energy-=cost;a.attacks++;a.cooldown=.8;this.effects[type]=type==='delay'?4.5:5;if(type!=='delay')this.observed=this.observed.map((v,i)=>wrap(v+(i%2?1:-1)*(type==='noise'?.65:.9)));this.updateMetrics();return{ok:true,cost};}
}
function evaluateLab(scenario='baseline'){
 const a=new LabEngine({seed:31}),b=new LabEngine({seed:31});b.assimilate=false;b.closed=false;
 if(scenario==='noise'){a.profile=b.profile='variable';}if(scenario==='missing')a.observationGain=.25;if(scenario==='stress')a.profile=b.profile='load';
 let err=0,open=0,n=0;for(let k=0;k<750;k++){a.step(.02,false);b.step(.02,false);if(k>250){err+=a.metrics.error;open+=b.metrics.error;n++;}}
 a.observed=a.observed.map((v,i)=>wrap(v+(i%2?.8:-.8)));a.updateMetrics();const shock=a.metrics.error;for(let k=0;k<400;k++)a.step(.02,false);
 return{finite:[...a.observed,...a.amp].every(Number.isFinite),meanError:err/n,openError:open/n,recovered:a.metrics.error<shock*.4,finalError:a.metrics.error,improvement:(1-err/Math.max(open,1e-9))*100};
}
root.DTBLab={LabEngine,evaluateLab,N};
})(typeof window!=='undefined'?window:globalThis);
