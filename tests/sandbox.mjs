import assert from 'node:assert/strict';

export async function mediaChecks(check, js) {
  await check('B26',async()=>{
    // Test policy only in this throwaway page. Do not change the desktop CSP.
    const blockedByPolicy=await js(`(async()=>{
      const meta=document.createElement("meta");
      meta.httpEquiv="Content-Security-Policy";
      meta.content="media-src 'self' blob:";
      document.head.append(meta);
      const blocked=new Promise(done=>document.addEventListener("securitypolicyviolation",e=>{if(e.violatedDirective==="media-src")done(true)},{once:true}));
      const media=document.createElement("video");
      media.src="http://localhost:"+location.port+"/fixture.mp4";
      media.load();return Promise.race([blocked,new Promise(done=>setTimeout(()=>done(false),1600))]);
    })()`);
    assert.ok(blockedByPolicy);
  });
  await check('B27',async()=>{
    const ok=await js(`(async()=>{
      const demo=new Uint8Array(await (await fetch('assets/demo-wallpaper.mp4')).arrayBuffer());
      const bytes=new Uint8Array(Math.max(demo.length,1048583));bytes.set(demo);bytes[bytes.length-1]=129;
      const parts=[];
      for(let i=0;i<bytes.length;i+=16384)parts.push(String.fromCharCode(...bytes.subarray(i,i+16384)));
      const videoBase64=btoa(parts.join(''));
      for(const fallback of [false,true]){
        const decoder=Uint8Array.fromBase64;
        try {
          if(fallback)Uint8Array.fromBase64=undefined;
          await installGokuStartup({force:true,videoBase64,videoWarning:"Test limit 8 MiB"});
          const video=document.querySelector('#goku-wallpaper-layer').shadowRoot.querySelector('video');
          const roundtrip=new Uint8Array(await (await fetch(video.src)).arrayBuffer());
          if(![...document.querySelectorAll("[role=status]")].some(note=>note.textContent==="Test limit 8 MiB"))return false;
        if(!video.videoWidth||roundtrip.length!==bytes.length||!bytes.every((value,index)=>value===roundtrip[index]))return false;
        } finally { if(fallback)Uint8Array.fromBase64=decoder; }
      }
      return true;
    })()`);
    assert.equal(ok,true);
  });
  await check('B28',async()=>{
    const sessionId = await js('window.__gokuStartup.sessionId');
    assert.ok(sessionId);
    await js(`window.__gokuWallpaperSessionId = 'stale-' + window.__gokuStartup.sessionId;
      window.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,altKey:true,code:'KeyB'}));true`);
    assert.equal(await js('window.__gokuWallpaperSessionId'), sessionId);
    assert.ok(await js(`!window.__gokuStartup && window.__gokuWallpaperDisabled && [...document.querySelectorAll('[role=status]')].some(el=>el.textContent.includes('system tray'))`));
  });
}
