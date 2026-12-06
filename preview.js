import {bootAssetFiles} from './boot-hud-assets.mjs';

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
async function start(){
 const errorBox=document.querySelector('#error');
 errorBox.hidden=true;
 try{
  const response=await fetch(wallpaper,{method:'HEAD'});
  if(!response.ok&&response.status!==404)throw Error('Unable to open '+wallpaper);
  const revealSettings=response.ok?await readRevealSettings():undefined;
  await installGokuStartup({mediaUrl:response.ok?wallpaper:undefined,bootAssets,intro:true,force:true,revealSettings});
 }catch(error){
  errorBox.hidden=false;
  errorBox.textContent=error.message;
 }
}
document.querySelector('#restart').onclick=start;start();
document.querySelectorAll('[data-page]').forEach(button=>button.onclick=()=>{const page=button.dataset.page;document.querySelectorAll('#pages>main').forEach(e=>e.hidden=true);let main=document.querySelector('#preview-'+page);if(!main){main=document.createElement('main');main.id='preview-'+page;main.dataset.appShellMainSurface='preview';main.innerHTML='<article class="thread-scroll-container" data-goku-chat></article><div class="composer"><div contenteditable="true" data-goku-chat role="textbox" aria-label="预览输入框" data-placeholder="本地预览，不发送"></div></div>';const article=main.querySelector('article');for(let i=0;i<18;i++){const block=document.createElement('section');const title=document.createElement('h3');title.textContent=(page==='project'?'项目记录 ':'历史消息 ')+(i+1);const p=document.createElement('p');p.textContent='切换对话时，背景继续播放。这个示例用于检查正文滚动、代码块和文字对比度。';block.append(title,p);if(i%3===0){const pre=document.createElement('pre');pre.textContent='const message = "保持背景播放";\nconsole.log(message);';block.append(pre);}article.append(block);}document.querySelector('#pages').append(main);}main.hidden=false;window.__gokuStartup?.rebind();});
setInterval(()=>{
 const state=window.__gokuStartup?.status();
 const label=state?.phase==='intro'?'Intro ChatGPT':state?.reveal.state==='drawing'?'Đang vẽ nét'
  :state?.reveal.state==='color'?'Đang lên màu':state?.videoWidth?'Nền video':'Giao diện mô phỏng';
 const status=document.querySelector('#status');
 if(status.textContent!==label)status.textContent=label;
},150);
