// node snap.js LEBAR TINGGI t1 t2 ... -> snap-<t>.jpg  (env Q=?query)
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs');
const [W,H,...ts]=process.argv.slice(2);
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1}); pg.setDefaultTimeout(0);
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,300))});
 await pg.route('**/*',r=>{const u=r.request().url();const a=u.match(/^https:\/\/aset\.lokal\/(.*?)(\?.*)?$/);
   if(a){let p=a[1]||'index.html'; if(p.startsWith('three/'))p=path.join('node_modules',p); const f=path.join(__dirname,p);
     if(!fs.existsSync(f)) return r.fulfill({status:404,body:'tidak ada '+p});
     const ct=/\.js$/.test(f)?'text/javascript':/\.html$/.test(f)?'text/html':/\.json$/.test(f)?'application/json':'application/octet-stream';
     return r.fulfill({path:f,contentType:ct});}
   if(u.startsWith('data:')||u.startsWith('blob:'))return r.continue();return r.abort();});
 await pg.goto('https://aset.lokal/index.html'+(process.env.Q||''));
 try{await pg.waitForFunction(()=>window.__ready===true,{timeout:300000});}catch(e){console.log('ERR',errs.slice(0,8));process.exit(1);}
 console.log('total',await pg.evaluate(()=>window.__total));
 for(const t of ts){const t0=Date.now();await pg.evaluate(t=>window.__setTime(t),+t);fs.writeFileSync(`snap-${t}.jpg`,await pg.screenshot({type:'jpeg',quality:88,timeout:0}));console.log(t,Date.now()-t0,'ms');}
 console.log('errs',errs.slice(0,8));await b.close();})();
