const {chromium}=require('/opt/node-tools/node_modules/playwright');const path=require('path'),fs=require('fs');
const jobs=eval(process.argv[2]);
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage({viewport:{width:1280,height:720}});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
 await pg.route('**/*',r=>{const u=r.request().url();const a=u.match(/^https:\/\/aset\.lokal\/(.*?)(\?.*)?$/);if(a){let p=a[1];if(p.startsWith('three/'))p=path.join('node_modules',p);const f=path.join(__dirname,p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:/\.js$/.test(f)?'text/javascript':/\.html$/.test(f)?'text/html':'application/octet-stream'});}return r.abort();});
 await pg.goto('https://aset.lokal/uji.html');await pg.waitForFunction(()=>window.__ready===true,{timeout:60000});
 for(const [i,j] of jobs.entries()){await pg.evaluate(a=>window.__tampil(...a),j);await new Promise(r=>setTimeout(r,600));await pg.evaluate(a=>window.__tampil(...a),j);fs.writeFileSync(`uji-${i}.jpg`,await pg.screenshot({type:'jpeg',quality:88}));}
 console.log('errs',errs.slice(0,5));await b.close();})();
