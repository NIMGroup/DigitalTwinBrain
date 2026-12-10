(function(root){'use strict';
const A=root.DTBAtlas={status:'loading',receptor:0};
// Resolve data relative to this script so repository subpaths need no configuration.
const dataBase=new URL('./data/',document.currentScript?.src||document.baseURI);
A.ready=(async()=>{
 const fetchJSON=async name=>{const r=await fetch(new URL(name,dataBase));if(!r.ok)throw new Error(name+' '+r.status);return r.json();};
 const fetchVolume=async name=>{const r=await fetch(new URL(name+'.bin',dataBase));if(!r.ok)throw new Error(name+' '+r.status);return new Uint8Array(await r.arrayBuffer());};
 const [anatomy,tracks,biology,provenance,t1,t2]=await Promise.all([fetchJSON('anatomy.json'),fetchJSON('tracks.json'),fetchJSON('biology.json'),fetchJSON('provenance.json'),fetchVolume('t1'),fetchVolume('t2')]);
 Object.assign(A,{anatomy,tracks,biology,provenance,volumes:{t1,t2},status:'ready'});
 A.toView=([x,y,z])=>[x/72,(z-7)/72,(y+16)/72];
 A.toMNI=([x,y,z])=>[x*72,z*72-16,y*72+7];
 A.sample=(modality,xyz)=>{const meta=biology.volumes[modality],v=A.volumes[modality],a=meta.affine,ijk=xyz.map((x,i)=>Math.round((x-a[i][3])/a[i][i]));if(ijk.some((x,i)=>x<0||x>=meta.shape[i]))return 0;return v[(ijk[0]*meta.shape[1]+ijk[1])*meta.shape[2]+ijk[2]];};
 A.visiblePaths=(id,state,software=false)=>{const paths=tracks[id]?.paths||[],perSide=software?(id===state.selectedTract?55:23):120,counters={};return paths.filter(path=>{if(state.hemisphere!=='both'&&path.side!=='both'&&state.hemisphere!==path.side)return false;const n=counters[path.side]=(counters[path.side]||0)+1;return n<=perSide;}).map(p=>p.points);};
 return A;
})();
A.ready.catch(error=>{A.status='error';A.error=String(error);});
})(window);
