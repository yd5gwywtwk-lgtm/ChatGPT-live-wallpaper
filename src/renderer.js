/* Reversible window presentation; no app installation files or messages are changed. */
globalThis.installGokuStartup = async function (options = {}) {
  if (window.top !== window) throw Error('Main window only');
  const composer = '[data-composer-surface-variant]';
  const backing = '[data-app-shell-surface-backing]';
  const mainSurface = '[data-app-shell-main-surface]';
  // Desktop layout markers change independently of the wallpaper lifecycle.
  const response = '[data-turn-response]';
  const chatMarkers = [composer, response, '[data-user-message-bubble]', '[data-codex-composer]', '[data-codex-composer-root]', 'form[data-thread-find-composer]', '.thread-scroll-container', '[data-goku-chat]'];
  const keepOpaque = ['pre', '[role="dialog"]', '[role="menu"]', composer, '[data-summary-panel-variant]', '[data-user-message-bubble]'];
  const dom = {
    main: mainSurface,
    sidebar: '[data-sidebar-navigation-root]',
    backing,
    composer,
    composerBody: '[data-composer-body]',
    shell: `[data-app-shell-frame],[data-app-shell-workspace-row],[data-app-shell-workspace],[data-app-shell-active-page],${mainSurface},${backing}`,
    thread: '.thread-scroll-container,[data-rail-chat-transcript]',
    chat: chatMarkers.join(','),
    surface: '.bg-surface:not(' + [...keepOpaque, ...keepOpaque.map(item => item + ' *')].join(',') + ')',
    light: '.light,[data-theme="light"]',
    attributes: ['class', 'style', 'hidden', 'data-goku-wallpaper', mainSurface.slice(1,-1),
      composer.slice(1,-1), response.slice(1,-1)],
  };

  const sessionId = options.sessionId || 'preview';
  const disabledKey = 'goku-disabled:' + sessionId;
  if (!options.force && sessionStorage.getItem(disabledKey) === '1') return {installed: false, disabled: true};
  window.__gokuStartup?.dispose('replace');
  window.__gokuWallpaperDisabled = false;
  window.__gokuWallpaperSessionId = sessionId;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  const owned = [];
  let disposed = false, paused = reduced, phase = 'loading', elapsed = 0, started = 0;
  let main = null, previousFocus = null, priorBodyInert = null;
  let wallpaperShown = false, previousWallpaperAttribute = null, mediaReady = false;
  let revealRequested = false, playPending = false;
  let introReady = false, preparation = null;
  let cancelMedia, observer, watchdog, releaseBoot, themeObserver, theme;
  let wallpaperEnabled = true;
  let rebindQueued = false, lastHeartbeat = Date.now();
  let url = options.mediaUrl, objectUrl;

  function add(tag, id, parent = document.documentElement) {
    const element = document.createElement(tag);
    element.id = id;
    element.dataset.gokuOwned = '2';
    parent.append(element);
    owned.push(element);
    return element;
  }

  const style = add('style', 'goku-wallpaper-style', document.head);
  style.textContent = `
    body[data-goku-wallpaper="full"] { isolation:isolate }
    body[data-goku-wallpaper="full"] > #root,
    body[data-goku-wallpaper="full"] :is(${dom.shell}),
    body[data-goku-wallpaper="full"] ${dom.backing}::before,
    body[data-goku-wallpaper="full"] ${dom.main}
      :is(${dom.thread}) {
      background-color:transparent!important;
      background-image:none!important
    }
    body[data-goku-wallpaper="full"] ${dom.sidebar} {
      background-color:color-mix(in srgb, var(--color-surface, #111827) 24%, transparent)!important
    }
    body[data-goku-wallpaper="full"] :is(${dom.main},${dom.sidebar})
      ${dom.surface} {
      background-color:transparent!important
    }
    body[data-goku-wallpaper="full"] ${dom.main} pre {
      background-color:var(--color-surface-secondary, rgba(15,18,24,.96))!important
    }
    body[data-goku-wallpaper="full"] ${dom.main} ${dom.composer} {
      background-color:color-mix(in srgb, var(--color-surface-secondary,#25282d) 36%, transparent)!important;
      backdrop-filter:blur(12px)
    }
    body[data-goku-wallpaper="full"] ${dom.main} ${dom.composer} ${dom.composerBody} {
      background-color:transparent!important
    }
    #goku-wallpaper-layer {
      position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;
      background:#06080e;color-scheme:dark
    }
    #goku-wallpaper-layer[hidden] { display:none!important }
  `;

  const background = add('div', 'goku-wallpaper-layer', body);
  background.hidden = true;
  background.setAttribute('aria-hidden', 'true');
  const bgShadow = background.attachShadow({mode: 'open'});
  const videoStyle = document.createElement('style');
  videoStyle.textContent = `
    video,canvas,.scrim {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    video {object-fit:cover;object-position:center;filter:brightness(.54)}
    .scrim {background:linear-gradient(var(--cglw-theme-scrim,transparent),var(--cglw-theme-scrim,transparent)),linear-gradient(90deg,rgba(6,8,14,.27),transparent 45%),rgba(6,8,14,.14)}
    canvas[hidden] {display:none}
    :host([data-light]) video {filter:brightness(.9)}
    :host([data-light]) .scrim {background:linear-gradient(var(--cglw-theme-scrim,transparent),var(--cglw-theme-scrim,transparent)),rgba(252,252,255,.70)}
    :host([data-light]) canvas:not([hidden]) {opacity:.27}
  `;
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const sketchCanvas = document.createElement('canvas');
  sketchCanvas.hidden = true;
  bgShadow.append(videoStyle, video, scrim, sketchCanvas);

  const intro = add('div', 'goku-intro-layer');
  intro.setAttribute('popover', 'manual');
  intro.tabIndex = -1;
  Object.assign(intro.style, {
    position:'fixed', inset:'0', width:'100vw', height:'100vh', margin:'0', padding:'0',
    border:'0', maxWidth:'none', maxHeight:'none', overflow:'hidden', background:'#000',
    color:'#fff', zIndex:'2147483600', containerType:'inline-size', display:'none',
    opacity:'1', pointerEvents:'auto', webkitAppRegion:'no-drag',
  });
  const introShadow = intro.attachShadow({mode: 'open'});
  const reveal = globalThis.createChatGPTWallpaperReveal({
    canvas: sketchCanvas, video, settings: options.revealSettings, onComplete: syncWallpaper,
  });

  let lastChatAt = -Infinity;
  function visibleMain() {
    const now = performance.now();
    let transitioning = null;
    for (const surface of document.querySelectorAll(dom.main)) {
      const marker = surface.querySelector(dom.chat);
      const box = getComputedStyle(surface).display === 'contents' ? marker : surface;
      if (!box || !box.clientWidth || !box.clientHeight || box.checkVisibility?.({visibilityProperty:true}) === false) continue;
      if (marker) {
        lastChatAt = now;
        return surface;
      }
      // React can clear a thread before mounting the new composer.
      if (surface === main && now - lastChatAt < 800) transitioning = surface;
    }
    return transitioning;
  }

  function showWallpaper(show) {
    if (wallpaperShown === show) {
      // Restore the wallpaper flag if the shell reset it during navigation.
      if (show && body.getAttribute('data-goku-wallpaper') !== 'full') {
        body.setAttribute('data-goku-wallpaper', 'full');
      }
      if (background.hidden !== !show) background.hidden = !show;
      return;
    }
    wallpaperShown = show;
    background.hidden = !show;
    if (show) {
      previousWallpaperAttribute = body.getAttribute('data-goku-wallpaper');
      body.setAttribute('data-goku-wallpaper', 'full');
    } else if (previousWallpaperAttribute === null) {
      body.removeAttribute('data-goku-wallpaper');
    } else {
      body.setAttribute('data-goku-wallpaper', previousWallpaperAttribute);
    }
  }

  function applyColorScheme() {
    const light = getComputedStyle(body).colorScheme.trim() === 'light'
      || document.documentElement.matches(dom.light);
    if (background.hasAttribute('data-light') !== light) background.toggleAttribute('data-light', light);
  }

  function syncWallpaper() {
    if (disposed) return;
    showWallpaper(wallpaperEnabled && mediaReady && !!main && phase === 'ambient');
    if (!wallpaperEnabled || !mediaReady || phase !== 'ambient' || paused || document.hidden) {
      video.pause();
      return;
    }
    if (revealRequested) {
      if (!main) return;
      revealRequested = false;
      if (reveal.start()) return;
    }
    if (reveal.active || !video.paused || playPending) return;
    playPending = true;
    video.play().catch(error => {
      if (error.name !== 'AbortError' && !disposed) dispose('error');
    }).finally(() => { playPending = false; });
  }

  function bindMain() {
    rebindQueued = false;
    if (disposed) return;
    // The app shell may remove injected siblings when recreating its layout.
    if (!style.isConnected) document.head.append(style);
    if (!background.isConnected) body.append(background);
    main = visibleMain();
    applyColorScheme();
    syncWallpaper();
  }

  function queueRebind(records) {
    if (disposed || rebindQueued) return;
    const needsRepair = !style.isConnected || !background.isConnected || background.hidden === wallpaperShown;
    if (!needsRepair && records.every(record => (record.target.nodeType === 1 ? record.target : record.target.parentElement)?.closest('[data-goku-owned]'))) return;
    rebindQueued = true;
    queueMicrotask(bindMain);
  }

  function releaseIntro() {
    introReady = false;
    if (preparation !== null) {
      window.cancelIdleCallback(preparation);
      preparation = null;
    }
    releaseBoot?.();
    releaseBoot = null;
    try { if (intro.matches(':popover-open')) intro.hidePopover(); } catch {}
    intro.style.display = 'none';
    intro.style.opacity = '1';
    if (priorBodyInert !== null) {
      body.inert = priorBodyInert;
      priorBodyInert = null;
    }
    if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    previousFocus = null;
  }

  function prepareDuringIntro() {
    if (!introReady || !mediaReady || phase !== 'intro' || preparation !== null) return;
    preparation = window.requestIdleCallback(() => {
      preparation = null;
      if (phase === 'intro') reveal.prepare();
    });
  }

  let warningShown = false;
  function showVideoWarning() {
    if (options.videoWarning && !warningShown) {
      warningShown = true;
      notify(options.videoWarning);
    }
  }

  function finishIntro({skipped = false} = {}) {
    if (disposed || phase !== 'intro') return;
    elapsed = (performance.now() - started) / 1000;
    phase = 'ambient';
    revealRequested = Boolean(url && !skipped && !paused);
    if (skipped) reveal.reset();
    syncWallpaper();
    releaseIntro();
    showVideoWarning();
  }

  function replay() {
    if (disposed || phase === 'loading' || phase === 'intro' || reduced) return;
    reveal.reset();
    revealRequested = false;
    previousFocus = document.activeElement;
    priorBodyInert = body.inert;
    body.inert = true;
    intro.style.display = 'block';
    try { intro.showPopover(); } catch {}
    phase = 'intro';
    started = performance.now();
    elapsed = 0;
    syncWallpaper();
    try {
      releaseBoot = globalThis.mountCodexBootHud({
        root:introShadow, assets:options.bootAssets, language:options.introLanguage, onComplete:finishIntro,
        onReady:() => { introReady = true; prepareDuringIntro(); },
      });
      intro.focus({preventScroll:true});
    } catch (error) {
      finishIntro({skipped:true});
      throw error;
    }
  }

  function pause() {
    if (disposed || !url) return;
    paused = !paused;
    if (paused && reveal.active) reveal.reset();
    syncWallpaper();
  }

  function keyboard(event) {
    if (event.key === 'Escape' && phase === 'intro') {
      event.preventDefault();
      event.stopImmediatePropagation();
      finishIntro({skipped:true});
    }
    if (event.ctrlKey && event.altKey && event.code === 'KeyB') {
      event.preventDefault();
      event.stopImmediatePropagation();
      dispose('user');
    }
  }

  function waitForVideo(event, update, timeout = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => done(Error(`Video ${event} timed out`)), timeout);
      const ready = () => done();
      const error = () => done(Error('Video decode failed'));
      cancelMedia = () => done(Error('Animation disposed'));
      function done(reason) {
        clearTimeout(timer);
        video.removeEventListener(event, ready);
        video.removeEventListener('error', error);
        cancelMedia = null;
        if (reason) reject(reason);
        else resolve();
      }
      video.addEventListener(event, ready, {once:true});
      video.addEventListener('error', error, {once:true});
      try { update(); } catch (failure) { done(failure); }
    });
  }

  function notify(message) {
    const note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.textContent = message;
    note.style.cssText = 'position:fixed;bottom:60px;right:14px;max-width:min(420px,90vw);padding:12px;background:#192233;color:white;border-radius:8px;font:14px/1.5 system-ui;pointer-events:none;z-index:2147483645';
    document.documentElement.append(note);
    setTimeout(() => note.remove(), 10000);
  }

  function dispose(reason = 'user') {
    if (disposed) return;
    disposed = true;
    phase = 'disposed';
    clearInterval(watchdog);
    observer?.disconnect();
    themeObserver?.disconnect();
    try { theme?.dispose(); } catch (error) { console.warn('Theme cleanup:', error.message); }
    cancelMedia?.();
    reveal.reset();
    releaseIntro();
    showWallpaper(false);
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    for (const element of owned) element.remove();
    window.removeEventListener('keydown', keyboard, true);
    document.removeEventListener('visibilitychange', bindMain);
    if (window.__gokuStartup === api) delete window.__gokuStartup;
    if (reason === 'user' || reason === 'error') {
      try { sessionStorage.setItem(disabledKey, '1'); } catch {}
      window.__gokuWallpaperDisabled = true;
      window.__gokuWallpaperSessionId = sessionId;
      // The controller polls the disabled flag and session ID once per second.
      if (reason === 'user') notify(options.introLanguage === 'vi'
        ? 'Đã gỡ hiệu ứng. Để đóng --remote-debugging-port, thoát hẳn ChatGPT từ khay hệ thống rồi mở lại từ Start.'
        : 'Effects removed. To close --remote-debugging-port, quit ChatGPT from the system tray and reopen normally from Start.');
    }
  }

  const api = {
    version: 2, sessionId, dispose, replay, pause, skip: () => finishIntro({skipped:true}),
    rebind: bindMain, themeSync: (...args) => theme?.sync(...args),
    themeSaveFailed: () => theme?.failed(), heartbeat: () => { lastHeartbeat = Date.now(); },
    status: () => ({
      version: 2, phase, elapsed:Number((phase === 'intro' ? (performance.now() - started) / 1000 : elapsed).toFixed(2)),
      paused, videoTime:Number(video.currentTime.toFixed(2)), videoWidth:video.videoWidth, videoHeight:video.videoHeight,
      ready:!url || mediaReady, connected:background.isConnected, mainConnected:!!main?.isConnected, mainId:main?.id || null,
      wallpaperEnabled, theme:theme?.state() ?? null,
      introVisible:intro.style.display !== 'none', reducedMotion:reduced, reveal:reveal.status(),
    }),
  };
  window.__gokuStartup = api;

  try {
    if (options.videoBase64) {
      const encoded = options.videoBase64;
      // Keep chunk boundaries aligned to Base64 quartets and yield between batches.
      const stride = 256 * 1024;
      const parts = [];
      for (let offset = 0; offset < encoded.length; offset += stride) {
        const part = encoded.slice(offset, offset + stride);
        if (Uint8Array.fromBase64) parts.push(Uint8Array.fromBase64(part));
        else {
          const binary = atob(part);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
          parts.push(bytes);
        }
        if (offset + stride < encoded.length && (offset + stride) % (4 * stride) === 0) {
          await new Promise(resolve => setTimeout(resolve, 0));
          if (disposed) return {installed:false};
        }
      }
      objectUrl = URL.createObjectURL(new Blob(parts, {type:'video/mp4'}));
      url = objectUrl;
    }
    window.addEventListener('keydown', keyboard, true);
    try {
      theme = globalThis.installCGLWTheme({
        initial:options.themeSettings, language:options.introLanguage,
        onWallpaperChange:enabled => {
          wallpaperEnabled = enabled;
          if (!enabled) { revealRequested = false; reveal.reset(); }
          syncWallpaper();
        },
      });
    } catch (error) {
      console.warn('Theme installation:', error.message);
    }
    watchdog = setInterval(() => {
      if (options.managed && Date.now() - lastHeartbeat > 15000) { dispose('error'); return; }
      if (mediaReady && !document.hidden) bindMain();
    }, 1000);
    phase = 'ambient';
    if (options.intro === true) replay();
    if (phase !== 'intro') showVideoWarning();
    if (url) {
      await waitForVideo('loadeddata', () => { video.src = url; video.load(); });
      if ((phase === 'intro' || revealRequested) && reveal.options.frameTime > 0 && Number.isFinite(video.duration)) {
        const sample = Math.min(reveal.options.frameTime, Math.max(0, video.duration - .05));
        if (sample > .01) {
          await waitForVideo('seeked', () => { video.currentTime = sample; }, 3000).catch(error => {
            if (!disposed) console.warn('Unable to seek to the wallpaper sketch frame:', error.message);
          });
        }
      }
      if (disposed) return {installed:false};
      mediaReady = true;
      prepareDuringIntro();
      observer = new MutationObserver(queueRebind);
      observer.observe(body, {subtree:true,childList:true,attributes:true,attributeFilter:dom.attributes});
      observer.observe(document.head, {childList:true});
      themeObserver = new MutationObserver(applyColorScheme);
      themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});
      document.addEventListener('visibilitychange',bindMain);
      bindMain();
    }
    return {installed:true,status:api.status()};
  } catch (error) {
    if (disposed) return {installed:false};
    dispose('error');
    throw error;
  }
};
