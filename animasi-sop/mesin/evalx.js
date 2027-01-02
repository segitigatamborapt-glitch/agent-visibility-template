// node evalx.js LEBAR TINGGI t "ekspresi js" -> mencetak hasil
const {chromium}=require('/opt/node-tools/node_modules/playwright');const path=require('path'),fs=require('fs');
const [W,H,t,expr]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:+W,height:+H}});pg.on('pageerror',e=>console.log('PAGEERR',String(e)));
 await pg.route('**/*',r=>{const u=r.request().url();const a=u.match(/^https:\/\/aset\.lokal\/(.*?)(\?.*)?$/);if(a){let p=a[1]||'index.html';if(p.startsWith('three/'))p=path.join('node_modules',p);const f=path.join(__dirname,p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:/\.js$/.test(f)?'text/javascript':/\.html$/.test(f)?'text/html':'application/octet-stream'});}return r.abort();});
 await pg.goto('https://aset.lokal/index.html'+(process.env.Q||''));await pg.waitForFunction(()=>window.__ready===true,{timeout:300000});
 await pg.evaluate(t=>window.__setTime(+t),t);
 const out=await pg.evaluate(expr);console.log(typeof out==='string'?out:JSON.stringify(out,null,1));await b.close();})();
