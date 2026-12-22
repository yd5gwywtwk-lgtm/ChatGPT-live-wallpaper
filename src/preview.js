import {bootAssetFiles, wallpaperFiles} from './boot-hud-assets.mjs';
import {introSettingsFile, parseIntroLanguage} from './intro-settings.mjs';

const bootAssets=Object.fromEntries(Object.entries(bootAssetFiles).map(([key,[path]])=>[key,path]));
let wallpaperPath;
let themeSave, themeRevision=0;
async function readTheme(){
  const response=await fetch('theme-settings.json');
  if(!response.ok)throw Error('Unable to read theme settings');
  return response.json();
}
function saveTheme(){
  if(themeSave)return themeSave;
  const renderer=window.__gokuStartup;
  const pending=renderer?.status().theme?.pending;
  if(!pending)return;
  themeSave=(async()=>{
    try{
      const response=await fetch('theme-settings.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending.settings)});
      if(!response.ok)throw Error('Cannot save theme');
      renderer.themeSync(await response.json(),++themeRevision,pending.sequence);
    }catch{renderer.themeSaveFailed();}
    finally{themeSave=null;}
  })();
  return themeSave;
}
async function readRevealSettings(){
 try {
  const response=await fetch('assets/goku-loop.json');
  if(response.status===404)return undefined;
  if(!response.ok)throw Error(`HTTP ${response.status}`);
  return JSON.parse((await response.text()).replace(/^\uFEFF/,''));
 }catch(error){
  console.warn('Cannot read assets/goku-loop.json; using default sketch settings:',error.message);
  return undefined;
 }
}
async function readIntroLanguage() {
  try {
    const response = await fetch(introSettingsFile);
    if (response.status === 404) return 'en';
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    return parseIntroLanguage(await response.text());
  } catch (error) {
    console.warn('Cannot read intro-settings.json; using English:', error.message);
    return 'en';
  }
}
async function findWallpaper() {
  for (const path of Object.values(wallpaperFiles)) {
    const response = await fetch(path, {method: 'HEAD'});
    if (response.ok) return path;
    if (response.status !== 404) throw Error('Unable to open ' + path);
  }
}
async function start(){
 const errorBox=document.querySelector('#error');
 errorBox.hidden=true;
 try{
  await saveTheme();
  const [mediaUrl, introLanguage, themeSettings] = await Promise.all([
    findWallpaper(),
    readIntroLanguage(),
    readTheme().catch(()=>undefined),
  ]);
  const revealSettings=mediaUrl?await readRevealSettings():undefined;
  await installGokuStartup({mediaUrl,bootAssets,intro:true,force:true,revealSettings,introLanguage,themeSettings});
  wallpaperPath=mediaUrl;
 }catch(error){
  errorBox.hidden=false;
  errorBox.textContent=error.message;
 }
}
document.querySelector('#restart').onclick=start;start();
document.querySelectorAll('[data-page]').forEach(button => {
  button.onclick = () => {
    const page = button.dataset.page;
    document.querySelectorAll('#pages > main').forEach(panel => { panel.hidden = true; });
    let main = document.querySelector('#preview-' + page);
    if (!main) {
      main = document.createElement('main');
      main.id = 'preview-' + page;
      main.dataset.appShellMainSurface = 'preview';
      main.innerHTML = `
        <article class="thread-scroll-container" data-goku-chat></article>
        <div class="composer" data-composer-surface-variant="default">
          <div contenteditable="true" data-composer-body data-goku-chat role="textbox"
            aria-label="Preview message field" data-placeholder="Type to check readability"></div>
        </div>`;
      const article = main.querySelector('article');
      const heading = page === 'project' ? 'Project note' : 'Sample message';
      for (let i = 0; i < 18; i++) {
        const block = document.createElement('section');
        block.dataset.messageAuthorRole = i % 2 ? 'assistant' : 'user';
        if (i % 2 === 0) block.dataset.userMessageBubble = '';
        const title = document.createElement('h3');
        title.textContent = `${heading} ${i + 1}`;
        const paragraph = document.createElement('p');
        paragraph.textContent = 'Scroll through this conversation to check text contrast, code blocks, and the animated background.';
        block.append(title, paragraph);
        if (i % 3 === 0) {
          const pre = document.createElement('pre');
          pre.textContent = 'const message = "The background keeps playing";\nconsole.log(message);';
          block.append(pre);
        }
        if (i === 1) {
          const quote = document.createElement('blockquote');
          quote.textContent = 'A short quotation for checking contrast.';
          const table = document.createElement('table');
          table.innerHTML = '<thead><tr><th>Item</th><th>Value</th></tr></thead><tbody><tr><td>Wallpaper</td><td>Live</td></tr></tbody>';
          block.append(quote, table);
        }
        article.append(block);
      }
      document.querySelector('#pages').append(main);
    }
    main.hidden = false;
    window.__gokuStartup?.rebind();
  };
});
setInterval(saveTheme,450);
setInterval(()=>{
 const state=window.__gokuStartup?.status();
 const label=state?.phase==='intro'?'ChatGPT intro':state?.reveal.state==='drawing'?'Drawing the background'
  :state?.reveal.state==='color'?'Revealing color'
  :state?.videoWidth?(wallpaperPath===wallpaperFiles.demo?'Sample wallpaper':'Your video wallpaper')
  :state?.phase==='ambient'?'No wallpaper loaded. Extract the whole ZIP or add assets/goku-loop.mp4.':'Local preview';
 const status=document.querySelector('#status');
 if(status.textContent!==label)status.textContent=label;
},150);
