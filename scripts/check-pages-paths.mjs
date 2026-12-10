// Exercise real HTTP resource loading at root and project-style prefixes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const site=fileURLToPath(new URL('../docs/',import.meta.url));
const index=await fs.readFile(path.join(site,'index.html'),'utf8');
let prefix='/';const server=http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(!pathname.startsWith(prefix)){res.writeHead(404);res.end('outside current project');return;}
  const rel=pathname.slice(prefix.length)||'index.html';const file=path.resolve(site,rel);
  if(!file.startsWith(site)){res.writeHead(403);res.end();return;}
  const bytes=await fs.readFile(file);const ext=path.extname(file);
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.bin':'application/octet-stream'}[ext]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':mime});res.end(bytes);
 }catch{res.writeHead(404);res.end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
try{
 for(const basePath of ['/','/digital-twin-brain/','/research/dtb/']){
  prefix=basePath;const base=origin+prefix;
  const response=await fetch(base);assert.equal(response.status,200);assert.ok((await response.text()).includes('Digital Twin'));
  const assets=[...index.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)].map(m=>m[1]);
  for(const asset of assets){const r=await fetch(new URL(asset,base));assert.equal(r.status,200,base+asset);await r.arrayBuffer();}
  const loader=await (await fetch(new URL('atlas-loader.js',base))).text(),requests=[];
  const document={currentScript:{src:new URL('atlas-loader.js',base).href},baseURI:base+'index.html?demo=1#twin'};
  const context={window:{},document,URL,Uint8Array,console,fetch:async(url,options)=>{const u=new URL(String(url),document.baseURI);requests.push(u.href);assert.ok(u.href.startsWith(base+'data/'),u.href);return fetch(u,options);}};
  vm.runInNewContext(loader,context,{filename:'atlas-loader.js'});
  const atlas=await context.window.DTBAtlas.ready;
  assert.equal(atlas.status,'ready');assert.equal(atlas.anatomy.faces.length,40000);assert.equal(Object.keys(atlas.tracks).length,10);
  assert.equal(atlas.biology.gene.samples.length,3702);assert.equal(requests.length,6);assert.ok(atlas.volumes.t1.length>1000000);assert.ok(atlas.sample('t1',[0,-16,20])>=0);
  assert.equal(new URL('./data/provenance.json',document.baseURI).href,base+'data/provenance.json');
  console.log('PASS HTTP prefix '+prefix+': '+assets.length+' assets + 6 reference files, real mesh / MRI / biology parsed.');
 }
}finally{await new Promise(resolve=>server.close(resolve));}
