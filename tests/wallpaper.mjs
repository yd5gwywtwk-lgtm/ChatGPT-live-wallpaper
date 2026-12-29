// Run manually. Only the temporary launcher copy gets test settings.
import * as fs from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {mediaChecks} from './sandbox.mjs';
import {session} from '../src/cdp.mjs';

const source=dirname(dirname(fileURLToPath(import.meta.url)));
const tmp=await fs.mkdtemp(join(tmpdir(),'Live thử nghiệm 🎨 '));
const root=join(tmp,'unzipped app');
const env={TEMP:tmp,TMP:tmp,TMPDIR:tmp};
for(const key of ['SYSTEMROOT','WINDIR','COMSPEC','PATH','PATHEXT','ProgramFiles','ProgramFiles(x86)','SystemDrive','ProgramData','ALLUSERSPROFILE','ProgramW6432','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','OS','PUBLIC','SYSTEMDRIVE','SystemRoot']){
  if(process.env[key])env[key]=process.env[key];
}
Object.assign(env,{USERPROFILE:tmp,HOME:tmp,APPDATA:join(tmp,'roaming'),LOCALAPPDATA:join(tmp,'local')});
const children=[];
let failed=0, passed=0;
function start(exe,args,environment=env){
  const child=spawn(exe,args,{env:environment,cwd:tmp,windowsHide:true,stdio:['ignore','pipe','ignore']});
  children.push(child);
  return child;
}
async function check(id,fn){
  try {await fn();console.log('PASS',id);passed++;}
  catch(e){console.log('FAIL',id,e.message.slice(0,115));failed++;}
}
async function until(fn,ms=8000){
  const end=Date.now()+ms;
  while(Date.now()<end){const result=await fn();if(result)return result;await delay(80);}
  throw Error('Timed out waiting for sandbox response');
}
try {
  await fs.mkdir(env.LOCALAPPDATA,{recursive:true});
  await fs.mkdir(env.APPDATA,{recursive:true});
  for(const folder of ['src','assets/boot-hud']) {
    await fs.mkdir(join(root,folder),{recursive:true});
    for(const file of await fs.readdir(join(source,folder))){
      if(/\.(js|mjs|css|html|jpg)$/.test(file))
        await fs.copyFile(join(source,folder,file),join(root,folder,file));
    }
  }
  for(const file of ['demo-wallpaper.mp4','goku-loop.json'])
    await fs.copyFile(join(source,'assets',file),join(root,'assets',file));
  const server=start(process.execPath,[join(root,'src/preview-server.mjs'),'--no-open']);
  let output='';
  server.stdout.on('data',b=>output+=b);
  const base=await until(()=>output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]);
  await browserTest(base);
  console.log({passed,failed});
  if(failed)process.exitCode=1;
} finally {
  for(const child of children.reverse())if(child.pid && child.exitCode===null&&child.signalCode===null){
    const closed=once(child,'exit');child.kill();await closed;
  }
  await fs.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
}

async function browserTest(base){
  const profile=join(tmp,'isolated chrome');
  const chrome=process.env.CGLW_CHROME || join(process.env.ProgramFiles || '/opt','Google/Chrome/Application/chrome.exe');
  try { await fs.access(chrome); } catch { throw Error('Chrome missing. Set CGLW_CHROME to the installed browser executable.'); }
  // Windows Chrome needs the OS profile paths for process startup. Its browsing
  // state is isolated by the mandatory disposable --user-data-dir below.
  const browserEnv={...env};
  for(const key of ['USERPROFILE','LOCALAPPDATA','APPDATA','HOMEDRIVE','HOMEPATH','USERNAME','USERDOMAIN','SESSIONNAME']){
    if(process.env[key])browserEnv[key]=process.env[key];
  }
  const browser=start(chrome,['--disable-component-update','--disable-default-apps','--headless=new','--disable-background-networking','--disable-sync','--no-first-run','--disable-extensions',
    '--no-default-browser-check','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],browserEnv);
  const port=await until(async()=>{
    if(browser.exitCode!==null)throw Error('Isolated Chrome exited: '+browser.exitCode);
    const text=await fs.readFile(join(profile,'DevToolsActivePort'),'utf8').catch(()=>'');
    return Number(text.split('\n')[0]);
  },15000);
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const client=await session(pages.find(item=>item.url==='about:blank').webSocketDebuggerUrl,port);
  async function js(expression){
    const r=await client.request('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},9000);
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||'Browser evaluation failed');
    return r.result.value;
  }
  async function load(){
    await client.request('Page.navigate',{url:base+'?case='+Date.now()});
    await until(()=>js('document.readyState==="complete" && !!document.querySelector("#restart")'));
    await delay(1100);
    await js('window.__gokuStartup?.skip()');
  }
  try {
    await load();
    await until(()=>js('window.__gokuStartup?.status().ready'));
    await wallpaperChecks(js);
    await mediaChecks(check, js);
  } finally {client.close();}
}

async function wallpaperChecks(js){
  // Model the extra opaque layer used by the native shell but absent in Preview.
  await js(`window.hostFrame=document.querySelector('[data-app-shell-frame]');
    window.chat=document.querySelector('[data-app-shell-main-surface]');
    window.parentSlot=chat.parentNode;
    window.backing=document.createElement('div');
    backing.setAttribute('data-app-shell-surface-backing','');
    backing.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:-1';
    hostFrame.prepend(backing);
    const skin=document.createElement('style');
    skin.textContent='[data-app-shell-surface-backing]::before{content:"";position:absolute;inset:0;background:black}';
    document.head.append(skin);
    window.layer=document.getElementById('goku-wallpaper-layer');
    window.wallpaperStyle=document.querySelector('#goku-wallpaper-style');
    window.clip=layer.shadowRoot.querySelector('video');
    window.isLive=()=>layer.isConnected&&!layer.hidden&&document.body.dataset.gokuWallpaper==='full'
      &&getComputedStyle(backing,'::before').backgroundColor==='rgba(0, 0, 0, 0)';
    window.tick=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))));
    window.marker=chat.cloneNode(false);marker.removeAttribute('id');
    window.changeChat=async attr=>{
      const next=marker.cloneNode(false);
      const field=document.createElement('div');
      field.setAttribute(attr,'');next.append(field);
      next.style.cssText='display:block;width:500px;height:460px';
      chat.replaceWith(next);window.chat=next;await tick();
      return isLive();
    };true`);
  await check('L01',async()=>assert.equal(await js("getComputedStyle(backing,'::before').backgroundColor"),'rgba(0, 0, 0, 0)'));
  for(const [index,attr] of ['data-composer-surface-variant','data-turn-response','data-user-message-bubble','data-goku-chat'].entries()){
    await check('L0'+(index+2),async()=>assert.equal(await js('changeChat('+JSON.stringify(attr)+')'),true));
  }
  await check('L06',async()=>assert.equal(await js("document.body.removeAttribute('data-goku-wallpaper');tick().then(isLive)"),true));
  await check('L07',async()=>assert.equal(await js("layer.hidden=true;tick().then(isLive)"),true));
  await js("document.querySelector('#goku-wallpaper-style') && (layer.hidden=false);window.__gokuStartup.rebind();true");
  await check('L08',async()=>assert.equal(await js("document.getElementById('goku-wallpaper-style').remove();tick().then(isLive)"),true));
  await js("if(!document.getElementById('goku-wallpaper-style'))document.head.append(wallpaperStyle);true");
  await check('L09',async()=>assert.equal(await js("layer.remove();tick().then(isLive)"),true));
  await js('if(!layer.isConnected)document.body.append(layer);true');
  await check('L10',async()=>assert.equal(await js("chat.replaceChildren();tick().then(isLive)"),true));
  await check('L11',async()=>assert.equal(await js("chat.remove();tick().then(()=>layer.hidden)"),true));
  await js('parentSlot.append(chat);true');
  await check('L12',async()=>assert.equal(await js("changeChat('data-goku-chat')"),true));
  await check('L13',async()=>{
    const frames=await js('clip.getVideoPlaybackQuality().totalVideoFrames');
    for(let n=0;n<30;n++){
      const flag=n%2?'data-composer-surface-variant':'data-turn-response';
      assert.ok(await js('changeChat('+JSON.stringify(flag)+')'),'Frame occluded on turn '+n);
    }
    assert.ok(await js('!clip.paused && clip.getVideoPlaybackQuality().totalVideoFrames>'+frames));
    assert.equal(await js("document.querySelectorAll('#goku-wallpaper-layer').length"),1);
  });
  await check('L14',async()=>{
    await js("window.ctrl=document.querySelector('#cglw-theme-panel').shadowRoot.querySelector('#cglw-theme-root-wallpaperEnabled');ctrl.click()");
    await delay(1150);
    assert.ok(await js("layer.hidden&&clip.paused&&!document.body.hasAttribute('data-goku-wallpaper')"));
  });
  await check('L15',async()=>{
    await js('ctrl.click()');
    await until(()=>js('isLive()&&!clip.paused'));
  });
  await check('L17',async()=>{
    await js("chat.firstChild.style.cssText='display:block;width:460px;height:200px';chat.style.display='contents';true");
    assert.ok(await js('tick().then(isLive)'));
  });
  await check('L18',async()=>{
    await js("chat.style.display='none'");
    assert.ok(await js('tick().then(()=>layer.hidden)'));
    await js("chat.style.display='block'");
    assert.ok(await js('tick().then(isLive)'));
  });
  await check('L19',async()=>{
    await js("chat.innerHTML='<div></div>';true");
    await delay(1100);
    await js('window.__gokuStartup.rebind()');
    assert.equal(await js('layer.hidden'),true);
    assert.ok(await js("chat.firstChild.setAttribute('data-turn-response','');tick().then(isLive)"));
  });
  await check('L20',async()=>{
    await js("window.toggleTheme=document.getElementById('cglw-theme-panel').shadowRoot.querySelector('#cglw-theme-root-enabled');toggleTheme.click()");
    assert.ok(await js('tick().then(isLive)'));
    await js('toggleTheme.click()');
    assert.ok(await js('tick().then(isLive)'));
  });
  await check('L21',async()=>{
    await js("layer.remove();wallpaperStyle.remove();document.body.removeAttribute('data-goku-wallpaper');true");
    assert.ok(await js('tick().then(isLive)'));
    await until(()=>js('!clip.paused && clip.videoWidth>0'));
    assert.equal(await js("document.querySelectorAll('#goku-wallpaper-style').length"),1);
  });
  await check('L22',async()=>{
    await js("window.__gokuStartup.pause()");
    await delay(1150);
    assert.ok(await js('clip.paused && isLive()'));
    await js('window.__gokuStartup.pause()');
    await until(()=>js('!clip.paused && isLive()'));
  });
  await check('L23',async()=>{
    // Emulate tab visibility without moving focus away from the user's editor.
    try {
      await js("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));true");
      await until(()=>js('clip.paused'));
      await js("document.body.removeAttribute('data-goku-wallpaper');true");
    } finally {
      await js("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));true");
    }
    await until(()=>js('isLive()&&!clip.paused'));
    const prior=await js('clip.getVideoPlaybackQuality().totalVideoFrames');
    await until(()=>js('clip.getVideoPlaybackQuality().totalVideoFrames>'+prior));
  });
  await check('L24',async()=>{
    await js("window.stale=chat.cloneNode(true);stale.id='qa-old';stale.style.display='none';parentSlot.prepend(stale);true");
    assert.ok(await js("changeChat('data-composer-surface-variant')"));
    assert.notEqual(await js("window.__gokuStartup.status().mainId"),'qa-old');
    await js('stale.remove();true');
  });
  await check('L25',async()=>{
    await js("clip.pause();true");
    await until(()=>js('isLive()&&!clip.paused'),2300);
  });
  await check('L16',async()=>{
    await js('window.__gokuStartup.dispose("replace");true');
    await delay(1150);
    assert.ok(await js("!document.querySelector('#goku-wallpaper-layer')&&!document.body.hasAttribute('data-goku-wallpaper')&&getComputedStyle(backing,'::before').backgroundColor==='rgb(0, 0, 0)'"));
  });
}
