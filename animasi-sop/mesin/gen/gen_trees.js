const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT=process.argv[2];
const JOBS=[['oak_l','Oak Large',0],['oak_m','Oak Medium',0],['ash_m','Ash Medium',0],['aspen_m','Aspen Medium',0],['bush_2','Bush 2',0]];
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage(); pg.setDefaultTimeout(0); const errs=[]; pg.on('pageerror',e=>errs.push(String(e))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.route('**/*',r=>{const u=r.request().url();let m=u.match(/^https:\/\/aset\.lokal\/three167\/(.*)$/);
   if(m)return r.fulfill({path:path.join(__dirname,'node_modules/three',m[1]),contentType:'text/javascript'});
   m=u.match(/^https:\/\/aset\.lokal\/eztree\/(.*)$/); if(m)return r.fulfill({path:path.join(__dirname,'node_modules/@dgreenheck/ez-tree',m[1]),contentType:'text/javascript'});
   if(u.startsWith('file:')||u.startsWith('data:'))return r.continue();return r.abort();});
 await pg.goto('file://'+path.join(__dirname,'gen_trees.html'));
 await pg.waitForFunction(()=>window.__ready===true,{timeout:120000});
 fs.mkdirSync(OUT,{recursive:true});
 for(const [n,p] of JOBS) for(const lo of [false,true]){
   const R=await pg.evaluate(([p,lo])=>window.gen(p,lo,0),[p,lo]);
   fs.writeFileSync(path.join(OUT,n+(lo?'_lo':'')+'.glb'),Buffer.from(R.b64,'base64')); console.log(n+(lo?'_lo':''),'tri',R.tri,'ukuran',(R.b64.length*.75/1e6).toFixed(2)+' MB');
 }
 console.log('errs',errs.slice(0,3)); await b.close();})();
