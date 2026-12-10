/* Discrete Bayesian inference on the declared educational oscillator model.
   Uniform grid prior; independent Gaussian derivative noise; no SBI/VBI package. */
(function(root){'use strict';
root.DTBLab.LabEngine.prototype.inferPosterior=function(sigma=.1){
 let samples=this.history.filter(h=>h.features&&h.velocity).slice(-200);
 if(samples.length<60){const warm=this.clone(49);warm.closed=false;warm.assimilate=false;warm.effects={noise:0,lesion:0,delay:0,dropout:0};for(let i=0;i<360;i++)warm.step(.02);samples=warm.history;}
 const split=Math.floor(samples.length*.72),train=samples.slice(0,split),test=samples.slice(split),N=this.observed.length;
 const score=(k,d,data)=>{let sum=0,n=0;for(const h of data)for(let i=0;i<N;i++){const r=h.velocity[i]-this.omega(i)-h.inputs[i]-k*h.features[i]-d*Math.sin(i*.9+.2);sum+=r*r;n++;}return{mse:sum/Math.max(1,n),n};};
 const grid=[];for(let y=0;y<21;y++)for(let x=0;x<21;x++){const coupling=.4+x*.06,detuning=-.12+y*.012,sc=score(coupling,detuning,train);grid.push({x,y,coupling,detuning,mse:sc.mse,logp:-sc.n*sc.mse/(2*sigma*sigma)});}
 const best=Math.max(...grid.map(c=>c.logp));let sum=0;for(const c of grid){c.probability=Math.exp(c.logp-best);sum+=c.probability;}for(const c of grid)c.probability/=sum;
 const quantile=(name,p)=>{const sorted=grid.slice().sort((a,b)=>a[name]-b[name]);let acc=0;for(const c of sorted){acc+=c.probability;if(acc>=p)return c[name];}return sorted.at(-1)[name];};
 const coupling=grid.reduce((s,c)=>s+c.coupling*c.probability,0),detuning=grid.reduce((s,c)=>s+c.detuning*c.probability,0),heldout=Math.sqrt(score(coupling,detuning,test).mse);
 const before=Math.sqrt(score(this.modelCoupling,this.detuning,test).mse);this.posterior={grid,coupling,detuning,ciCoupling:[quantile('coupling',.05),quantile('coupling',.95)],ciDetuning:[quantile('detuning',.05),quantile('detuning',.95)],sigma,heldout,before,training:train.length,heldoutSamples:test.length,prior:'uniform 21×21 grid',likelihood:'iid Gaussian on synthetic phase-speed observations; known noise sigma; teaching model',generatedAt:this.time};return this.posterior;
};
})(typeof window!=='undefined'?window:globalThis);
