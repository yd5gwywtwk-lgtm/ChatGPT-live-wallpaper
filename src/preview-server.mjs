import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {execFile} from 'node:child_process';
import {bootAssetFiles,wallpaperFiles} from './boot-hud-assets.mjs';
import {introSettingsFile} from './intro-settings.mjs';
import {readThemeSettings,writeThemeSettings} from './theme-settings.mjs';
const sourceDir=dirname(fileURLToPath(import.meta.url));
const root=dirname(sourceDir);
const allowed=new Map([['/','text/html; charset=utf-8'],['/index.html','text/html; charset=utf-8'],['/preview.css','text/css'],['/preview.js','text/javascript'],['/renderer.js','text/javascript'],['/assets/poster.jpg','image/jpeg']]);
for (const path of Object.values(wallpaperFiles)) allowed.set('/'+path,'video/mp4');
allowed.set('/boot-hud.js','text/javascript');
allowed.set('/boot-hud-assets.mjs','text/javascript');
allowed.set('/intro-settings.mjs','text/javascript');
allowed.set('/'+introSettingsFile,'application/json');
allowed.set('/wallpaper-reveal.js','text/javascript');
for (const file of ['theme-config.js','theme-labels.js','theme-styles.js','theme.js']) allowed.set('/'+file,'text/javascript');
allowed.set('/assets/goku-loop.json','application/json');
for(const [file,type] of Object.values(bootAssetFiles))allowed.set('/'+file,type);
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/theme-settings.json'){
   const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
   if(req.method==='GET'){
    res.writeHead(200,headers).end(JSON.stringify(await readThemeSettings(root)));return;
   }
   const mediaType=req.headers['content-type']?.split(';',1)[0].trim().toLowerCase();
   if(req.method!=='POST'||req.headers.origin!==`http://127.0.0.1:${server.address().port}`||mediaType!=='application/json'){
    res.writeHead(403).end();return;
   }
   let size=0;
   const chunks=[];
   for await(const chunk of req){
    size+=chunk.length;
    if(size>65536){res.writeHead(413).end();return;}
    chunks.push(chunk);
   }
   let settings;
   try{settings=globalThis.CGLWThemeConfig.parse(Buffer.concat(chunks).toString('utf8'));}
   catch{res.writeHead(400).end();return;}
   await writeThemeSettings(root,settings);
   res.writeHead(200,headers).end(JSON.stringify(settings));return;
  }
  if(!['GET','HEAD'].includes(req.method)||!allowed.has(path)){res.writeHead(404).end();return;}
  const directory=path.startsWith('/assets/')||path==='/'+introSettingsFile?root:sourceDir;
  const file=join(directory,path==='/'?'index.html':path.slice(1)),size=(await stat(file)).size;
  let start=0,end=size-1,status=200;
  if(req.headers.range){const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!m){res.writeHead(416,{'Content-Range':`bytes */${size}`}).end();return;}
   start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1;
   if(start>end||start>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`}).end();return;}status=206;}
  const headers={'Content-Type':allowed.get(path),'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(status===206)headers['Content-Range']=`bytes ${start}-${end}/${size}`;
  res.writeHead(status,headers);if(req.method==='HEAD'){res.end();return;}
  createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
 }catch(error){if(!res.headersSent)res.writeHead(error.code==='ENOENT'?404:500);res.end();}
});
server.listen(0,'127.0.0.1',()=>{const url=`http://127.0.0.1:${server.address().port}/`;console.log(`Preview: ${url}\nClose this console to stop the local preview.`);if(!process.argv.includes('--no-open'))execFile('explorer.exe',[url],{windowsHide:true},()=>{});});
process.on('SIGINT',()=>server.close(()=>process.exit()));
