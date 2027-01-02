// node render.js MULAI AKHIR keluaran.mp4   (env: LEBAR, TINGGI, Q=?query). Frame = indeks 24 fps; mp4 terfragmentasi agar aman bila proses mati
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{
 const [a,b,out]=process.argv.slice(2); const A=+a,B=+b, W=+(process.env.LEBAR||1920), H=+(process.env.TINGGI||1080);
 const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await br.newPage({viewport:{width:W,height:H},deviceScaleFactor:1}); pg.setDefaultTimeout(0); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
 await pg.route('**/*',r=>{const u=r.request().url();const m=u.match(/^https:\/\/aset\.lokal\/(.*?)(\?.*)?$/);
   if(m){let p=m[1]||'index.html';if(p.startsWith('three/'))p=path.join('node_modules',p);const f=path.join(__dirname,p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
     return r.fulfill({path:f,contentType:/\.js$/.test(f)?'text/javascript':/\.html$/.test(f)?'text/html':/\.ttf$/.test(f)?'font/ttf':'application/octet-stream'});}
   if(u.startsWith('data:')||u.startsWith('blob:'))return r.continue();return r.abort();});
 await pg.goto('https://aset.lokal/index.html'+(process.env.Q||'')); await pg.waitForFunction(()=>window.__ready===true,{timeout:600000});
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-profile:v','high','-tune','film','-g','48','-movflags','+frag_keyframe+empty_moov+default_base_moof','-r','24',out],{stdio:['pipe','inherit','inherit']});
 const t0=Date.now();
 for(let f=A;f<B;f++){
   await pg.evaluate(t=>window.__setTime(t),f/24);
   let buf=await pg.screenshot({type:'jpeg',quality:95,timeout:0});
   // konteks GPU hilang (memori habis) memberi bingkai putih kosong: hentikan agar potongan dirender ulang. Bingkai gelap saat transisi itu wajar.
   if(await pg.evaluate(()=>window.__ctxLost())){ff.stdin.end();fs.writeFileSync(out+'.log',`GAGAL frame ${f} (konteks GPU hilang)\n`);await br.close();process.exit(3);}
   if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
   if((f-A)%24===0) fs.writeFileSync(out+'.log',`${f} ${(f-A+1)}/${B-A} ${((Date.now()-t0)/(f-A+1)/1000).toFixed(2)} s/frame errs ${errs.length}\n`);
 }
 ff.stdin.end(); await new Promise(r=>ff.on('close',r));
 fs.writeFileSync(out+'.log',`DONE ${B-A} frames ${((Date.now()-t0)/1000/60).toFixed(1)} min errs ${JSON.stringify(errs.slice(0,3))}\n`); await br.close();})();
