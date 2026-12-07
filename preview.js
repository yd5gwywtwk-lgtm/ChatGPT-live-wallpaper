import {bootAssetFiles} from './boot-hud-assets.mjs';
import {introSettingsFile, parseIntroLanguage} from './intro-settings.mjs';

const wallpaper='assets/goku-loop.mp4';
const bootAssets=Object.fromEntries(Object.entries(bootAssetFiles).map(([key,[path]])=>[key,path]));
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
async function start(){
 const errorBox=document.querySelector('#error');
 errorBox.hidden=true;
 try{
  const [response, introLanguage] = await Promise.all([
    fetch(wallpaper, {method:'HEAD'}),
    readIntroLanguage(),
  ]);
  if(!response.ok&&response.status!==404)throw Error('Unable to open '+wallpaper);
  const revealSettings=response.ok?await readRevealSettings():undefined;
  await installGokuStartup({mediaUrl:response.ok?wallpaper:undefined,bootAssets,intro:true,force:true,revealSettings,introLanguage});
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
        article.append(block);
      }
      document.querySelector('#pages').append(main);
    }
    main.hidden = false;
    window.__gokuStartup?.rebind();
  };
});
setInterval(()=>{
 const state=window.__gokuStartup?.status();
 const label=state?.phase==='intro'?'ChatGPT intro':state?.reveal.state==='drawing'?'Drawing the background'
  :state?.reveal.state==='color'?'Revealing color':state?.videoWidth?'Video wallpaper':'Local preview';
 const status=document.querySelector('#status');
 if(status.textContent!==label)status.textContent=label;
},150);
