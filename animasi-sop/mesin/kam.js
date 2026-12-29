// node kam.js LEBAR TINGGI t px,py,pz,tx,ty,tz,fov out.jpg  -> render dengan kamera bebas
const {chromium}=require('/opt/node-tools/node_modules/playwright');const path=require('path'),fs=require('fs');
const [W,H,t,cam,out]=process.argv.slice(2);const c=cam.split(',').map(Number);
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:+W,height:+H}});pg.on('pageerror',e=>console.log('PAGEERR',String(e)));
 await pg.route('**/*',r=>{const u=r.request().url();const a=u.match(/^https:\/\/aset\.lokal\/(.*?)(\?.*)?$/);if(a){let p=a[1]||'index.html';if(p.startsWith('three/'))p=path.join('node_modules',p);const f=path.join(__dirname,p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:/\.js$/.test(f)?'text/javascript':/\.html$/.test(f)?'text/html':'application/octet-stream'});}return r.abort();});
 await pg.goto('https://aset.lokal/index.html'+(process.env.Q||''));await pg.waitForFunction(()=>window.__ready===true,{timeout:300000});
 await pg.evaluate(a=>{window.__ov={p:[a[0],a[1],a[2]],t:[a[3],a[4],a[5]],fov:a[6]||35};window.__setTime(a[7]);},[...c,t]);
 fs.writeFileSync(out,await pg.screenshot({type:'jpeg',quality:90}));await b.close();})();
