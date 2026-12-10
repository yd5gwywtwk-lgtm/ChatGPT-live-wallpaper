/* Boot HUD adapted from furinamikuvn/antigravity-custom-theme-mod; see LICENSE.boot-hud.txt. */
globalThis.mountCodexBootHud = function ({root, assets, language, onReady = () => {}, onComplete}) {
    const vietnamese = language === 'vi';
    const label = (english, vietnameseText) => vietnamese ? vietnameseText : english;
    const drawingTitle = label('RECEIVING REQUEST', 'ĐANG TIẾP NHẬN YÊU CẦU');
    const drawingSubtitle = label('ACCESS REQUEST RECEIVED', 'ĐÃ NHẬN YÊU CẦU TRUY CẬP');
    const fillingTitle = label('READING PERMISSIONS', 'BẮT ĐẦU ĐỌC QUYỀN HẠN');
    const fillingSubtitle = label('PERMISSION READ STARTED', 'ĐANG ĐỌC QUYỀN HẠN');
    const elapsedLabel = label('ELAPSED', 'THỜI GIAN');
    const awaitingConfirmation = label('AWAITING CONFIRMATION', 'CHỜ XÁC NHẬN');
    const verified = label('COMPLETE · VERIFIED', 'HOÀN TẤT · ĐÃ XÁC THỰC');
    const timers = [];
    const objectUrls = [];
    let bootClock, hexTimer, keydown;
    let finished = false;

    function assetUrl(key) {
      const asset = assets[key];
      if (typeof asset === 'string') return asset;
      const bytes = Uint8Array.from(atob(asset.base64), char => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], {type: asset.type}));
      objectUrls.push(url);
      return url;
    }

    function clearBootTimers() {
      for (const timer of timers.splice(0)) clearTimeout(timer);
      clearInterval(bootClock);
      clearInterval(hexTimer);
      window.removeEventListener('keydown', keydown, true);
    }

    function dispose() {
      clearBootTimers();
      for (const url of objectUrls.splice(0)) URL.revokeObjectURL(url);
      root.replaceChildren();
    }

    let starfieldUrl;
    try {
      starfieldUrl = assetUrl('starfieldBg');
    } catch (error) {
      dispose();
      throw error;
    }

    const bootStyle = document.createElement('style');
    bootStyle.id = 'chatgpt-boot-styles';
    bootStyle.textContent = `
      #chatgpt-boot-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        background: #000000;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 22px 30px;
        font-family: ui-monospace, 'JetBrains Mono', 'Cascadia Mono', Consolas, monospace;
        color: #f4f4f5;
        overflow: hidden;
        transition: background-color 0.6s ease, opacity 0.65s ease;
        user-select: none;
      }
      #chatgpt-boot-overlay.hud-mode { background: #050507; }
      #chatgpt-boot-overlay.done { opacity: 0; pointer-events: none; }
      #chatgpt-boot-overlay.done.instant { display: none; transition: none; }

      #chatgpt-boot-overlay .chatgpt-boot-starfield {
        position: absolute;
        inset: -8px;
        z-index: 0;
        background: url("${starfieldUrl}") center center / cover no-repeat;
        filter: blur(1.2px) brightness(0.62) contrast(1.08);
        opacity: 0;
        transition: opacity 0.85s ease;
        pointer-events: none;
      }
      #chatgpt-boot-overlay.hud-mode .chatgpt-boot-starfield { opacity: 0.55; }
      #chatgpt-boot-overlay .chatgpt-boot-vignette {
        position: absolute;
        inset: 0;
        z-index: 0;
        background: radial-gradient(circle at 50% 48%, rgba(4,4,6,0.25) 20%, rgba(4,4,6,0.74) 100%);
        opacity: 0;
        transition: opacity 0.85s ease;
        pointer-events: none;
      }
      #chatgpt-boot-overlay.hud-mode .chatgpt-boot-vignette { opacity: 1; }
      #chatgpt-boot-overlay .chatgpt-splash-sheen {
        position: absolute;
        inset: 0 auto 0 0;
        width: clamp(110px, 27vw, 460px);
        z-index: 3;
        pointer-events: none;
        transform: translate3d(calc(-100% - 20vh), 0, 0) skewX(-22deg);
        will-change: transform;
        background: linear-gradient(90deg, transparent 28%, rgba(255,255,255,0.06) 46%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0.05) 54%, transparent 72%);
      }
      #chatgpt-boot-overlay .chatgpt-splash-sheen.run { animation: chatgptDiagSheen 1.25s cubic-bezier(0.25,0.1,0.25,1) forwards; }
      @keyframes chatgptDiagSheen { to { transform: translate3d(calc(100vw + 20vh), 0, 0) skewX(-22deg); } }

      #chatgpt-boot-overlay .chatgpt-hud-scanline {
        position: absolute; left: 0; right: 0; height: 46px; z-index: 4; pointer-events: none; opacity: 0;
        background: linear-gradient(180deg, transparent, rgba(255,255,255,0.08), transparent);
      }
      #chatgpt-boot-overlay .chatgpt-hud-scanline.sweep { animation: chatgptHudScan 0.85s ease-out forwards; }
      @keyframes chatgptHudScan {
        0% { top: 8%; opacity: 0; }
        25% { opacity: 1; }
        100% { top: 92%; opacity: 0; }
      }

      #chatgpt-flash-curtain {
        position: fixed;
        inset: 0;
        z-index: 2147483001;
        pointer-events: none;
        opacity: 0;
        background: radial-gradient(circle at 82% 85%, rgba(255,255,255,0.96) 0%, rgba(212,212,216,0.78) 48%, rgba(161,161,170,0.55) 100%);
      }
      #chatgpt-flash-curtain.burst { animation: chatgptFlashBurst 1.15s cubic-bezier(0.22,1,0.36,1) forwards; }
      @keyframes chatgptFlashBurst { 0% { opacity: 0; } 28% { opacity: 0.92; } 100% { opacity: 0; } }

      #chatgpt-boot-overlay .chatgpt-boot-header,
      #chatgpt-boot-overlay .chatgpt-boot-footer {
        position: relative; z-index: 5; display: flex; justify-content: space-between;
        font-size: 10.5px; letter-spacing: 0.14em; color: #71717a; opacity: 0; transition: opacity 0.45s ease;
      }
      #chatgpt-boot-overlay .chatgpt-boot-header { align-items: flex-start; }
      #chatgpt-boot-overlay .chatgpt-boot-footer { align-items: center; padding-bottom: 18px; }
      #chatgpt-boot-overlay.hud-mode .chatgpt-boot-header,
      #chatgpt-boot-overlay.hud-mode .chatgpt-boot-footer { opacity: 1; }

      #chatgpt-boot-overlay .chatgpt-boot-brand { display: flex; flex-direction: column; gap: 3px; }
      #chatgpt-boot-overlay .chatgpt-boot-brand strong {
        font-size: 14px; color: #ffffff; letter-spacing: 0.16em;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; font-weight: 700;
      }
      #chatgpt-boot-overlay .chatgpt-boot-brand .sub-line { font-size: 9px; color: #71717a; letter-spacing: 0.22em; }
      #chatgpt-boot-overlay .chatgpt-boot-rev { margin-top: 10px; font-size: 9.5px; color: #52525b; display: flex; align-items: center; gap: 8px; }
      #chatgpt-boot-overlay .chatgpt-boot-rev .blue-rev { color: #60a5fa; }

      #chatgpt-boot-overlay .chatgpt-boot-skip {
        cursor: pointer; background: transparent; border: none; color: #71717a;
        padding: 4px 8px; font-family: inherit; font-size: 10.5px; letter-spacing: 0.16em; transition: color 0.15s ease;
      }
      #chatgpt-boot-overlay .chatgpt-boot-skip:hover { color: #ffffff; }

      #chatgpt-boot-overlay .chatgpt-boot-stage-wrap {
        position: relative; z-index: 5; flex: 1; display: flex; align-items: center; justify-content: center;
      }
      #chatgpt-boot-overlay .chatgpt-boot-stage {
        display: none; flex-direction: column; align-items: center; text-align: center; max-width: 560px; width: 100%;
      }
      #chatgpt-boot-overlay .chatgpt-boot-stage.active { display: flex; }

      #chatgpt-boot-overlay .chatgpt-stagger-char {
        display: inline-block; opacity: 0; transform: translateY(2px); filter: blur(1.5px);
        animation: chatgptCharFadeIn 0.24s cubic-bezier(0.22,1,0.36,1) forwards;
      }
      #chatgpt-boot-overlay .chatgpt-stagger-space { display: inline-block; width: 0.32em; }
      @keyframes chatgptCharFadeIn { to { opacity: 1; transform: translateY(0); filter: blur(0); } }
      #chatgpt-boot-overlay .wipe-out { opacity: 0; transition: opacity 0.28s ease; }
      #chatgpt-boot-overlay .stage-fade-out { opacity: 0 !important; transform: scale(1.06); transition: opacity 0.58s ease, transform 0.58s cubic-bezier(0.22,1,0.36,1); }
      #chatgpt-boot-overlay .chatgpt-welcome-reveal { opacity: 0; transform: translateY(6px); animation: chatgptWelcomeIn 0.48s cubic-bezier(0.22,1,0.36,1) forwards; }
      @keyframes chatgptWelcomeIn { to { opacity: 1; transform: translateY(0); } }

      #chatgpt-boot-overlay .chatgpt-splash-logo {
        width: 68px; height: 68px; object-fit: contain; margin-bottom: 16px; opacity: 0;
        filter: drop-shadow(0 0 22px rgba(255,255,255,0.18)); animation: chatgptSplashFade 2.5s ease forwards;
      }
      #chatgpt-boot-overlay .chatgpt-splash-wordmark {
        font-family: 'Segoe UI', system-ui, sans-serif; font-size: 15px; font-weight: 700; letter-spacing: 0.42em;
        color: #ffffff; margin-bottom: 5px; opacity: 0; animation: chatgptSplashFade 2.5s ease 0.15s forwards;
      }
      #chatgpt-boot-overlay .chatgpt-splash-caption {
        font-size: 9px; letter-spacing: 0.36em; color: #71717a; opacity: 0; animation: chatgptSplashFade 2.5s ease 0.25s forwards;
      }
      @keyframes chatgptSplashFade {
        0% { opacity: 0; transform: scale(0.95); }
        20% { opacity: 1; transform: scale(1); }
        76% { opacity: 1; }
        100% { opacity: 0; }
      }

      #chatgpt-boot-overlay .chatgpt-hud-title {
        font-family: 'Segoe UI', system-ui, sans-serif; font-size: 26px; font-weight: 400; letter-spacing: 0.22em; color: #f4f4f5;
      }
      #chatgpt-boot-overlay .chatgpt-hud-subtitle { font-size: 10.5px; letter-spacing: 0.38em; color: #8c8c94; margin-bottom: 30px; }
      #chatgpt-boot-overlay .chatgpt-hud-btn {
        position: relative; overflow: hidden; cursor: pointer; background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.34); color: #e4e4e7; padding: 9px 26px;
        font-family: inherit; font-size: 11px; letter-spacing: 0.2em; transition: border-color 0.2s ease, color 0.2s ease;
      }
      #chatgpt-boot-overlay .chatgpt-hud-btn::before {
        content: ''; position: absolute; inset: 0; background: #ffffff; transform: scaleX(0); transform-origin: left center;
        transition: transform 0.28s cubic-bezier(0.22,1,0.36,1); z-index: 0;
      }
      #chatgpt-boot-overlay .chatgpt-hud-btn span { position: relative; z-index: 1; }
      #chatgpt-boot-overlay .chatgpt-hud-btn:hover::before,
      #chatgpt-boot-overlay .chatgpt-hud-btn.triggered::before { transform: scaleX(1); }
      #chatgpt-boot-overlay .chatgpt-hud-btn:hover,
      #chatgpt-boot-overlay .chatgpt-hud-btn.triggered { color: #000000; border-color: #ffffff; }
      #chatgpt-boot-overlay .chatgpt-hud-hint { margin-top: 12px; font-size: 9.5px; color: #52525b; letter-spacing: 0.14em; }

      #chatgpt-boot-overlay .chatgpt-id-table { width: 290px; padding: 12px 0; margin-bottom: 22px; display: flex; flex-direction: column; gap: 7px; font-size: 10.5px; }
      #chatgpt-boot-overlay .chatgpt-id-row { display: flex; justify-content: space-between; align-items: center; }
      #chatgpt-boot-overlay .chatgpt-id-row span:first-child { color: #52525b; letter-spacing: 0.14em; }
      #chatgpt-boot-overlay .chatgpt-id-row span:last-child { color: #f4f4f5; font-weight: 600; letter-spacing: 0.16em; }

      #chatgpt-boot-overlay .chatgpt-icon-morph-box { position: relative; width: 112px; height: 112px; margin: 8px 0 14px; display: flex; align-items: center; justify-content: center; }
      #chatgpt-boot-overlay .chatgpt-icon-outline-svg { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 0.45s ease; }
      #chatgpt-boot-overlay .chatgpt-icon-outline-svg.fade-stroke { opacity: 0; }
      #chatgpt-boot-overlay .chatgpt-icon-outline-path { fill: none; stroke: #fff; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 6px rgba(255,255,255,0.28)); }
      #chatgpt-boot-overlay .chatgpt-icon-outline-path.trace { animation: chatgptTraceOutline 1.05s cubic-bezier(0.35,0.05,0.25,1) forwards; }
      @keyframes chatgptTraceOutline { to { stroke-dashoffset: 0; } }
      #chatgpt-boot-overlay .chatgpt-icon-color-fill {
        position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: fill;
        clip-path: inset(85% 0 0 0); opacity: 0;
        transition: clip-path 1.05s cubic-bezier(0.35,0.05,0.25,1), opacity 0.12s ease, filter 0.45s ease;
      }
      #chatgpt-boot-overlay .chatgpt-icon-color-fill.filled { clip-path: inset(0); opacity: 1; filter: drop-shadow(0 0 14px rgba(255,255,255,0.28)); }

      #chatgpt-boot-overlay .chatgpt-dot-grid-small { font-size: 10px; letter-spacing: 0.48em; color: #52525b; line-height: 1.8; }
      #chatgpt-boot-overlay .chatgpt-hex-column {
        position: absolute; right: 36px; top: 50%; transform: translateY(-50%); font-size: 9.5px; line-height: 1.85;
        color: rgba(255,255,255,0.24); letter-spacing: 0.16em; text-align: right; pointer-events: none; opacity: 0; transition: opacity 0.3s ease;
      }
      #chatgpt-boot-overlay .chatgpt-hex-column.visible { opacity: 1; }

      #chatgpt-boot-overlay .chatgpt-verify-ring-stage { position: relative; width: 390px; height: 390px; display: flex; align-items: center; justify-content: center; }
      #chatgpt-boot-overlay .chatgpt-arc-svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: chatgptSpinCW 4.2s linear infinite; }
      #chatgpt-boot-overlay .chatgpt-arc-svg-inner { position: absolute; inset: 28px; width: calc(100% - 56px); height: calc(100% - 56px); animation: chatgptSpinCCW 5.5s linear infinite; }
      #chatgpt-boot-overlay .chatgpt-orbit-dots { position: absolute; inset: 42px; border-radius: 50%; animation: chatgptSpinCW 3.4s linear infinite; }
      #chatgpt-boot-overlay .chatgpt-orbit-dot { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: #60a5fa; }
      #chatgpt-boot-overlay .chatgpt-orbit-dot.w { background: #ffffff; width: 3px; height: 3px; }
      @keyframes chatgptSpinCW { to { transform: rotate(360deg); } }
      @keyframes chatgptSpinCCW { to { transform: rotate(-360deg); } }

      #chatgpt-boot-overlay .chatgpt-welcome-eyebrow { font-size: 16px; font-weight: 700; letter-spacing: 0.26em; color: #f4f4f5; margin-bottom: 10px; }
      #chatgpt-boot-overlay .chatgpt-welcome-solid-box {
        background: #ffffff; color: #050505; padding: 4px 18px; font-family: 'Segoe UI', system-ui, sans-serif;
        font-size: 17px; font-weight: 800; letter-spacing: 0.16em; margin-bottom: 22px; box-shadow: 0 0 28px rgba(255,255,255,0.22);
      }
      #chatgpt-boot-overlay .chatgpt-welcome-flare-wrap { position: relative; width: 260px; height: 58px; display: flex; align-items: center; justify-content: center; margin-bottom: 10px; }
      #chatgpt-boot-overlay .chatgpt-welcome-flare-wrap svg { width: 46px; height: 46px; object-fit: contain; position: relative; z-index: 2; }

      #chatgpt-boot-overlay .chatgpt-bottom-progress-track {
        position: absolute; left: 50%; transform: translateX(-50%); width: 33.33vw; max-width: 440px;
        bottom: 4px; height: 2px; background: rgba(255,255,255,0.12);
      }
      #chatgpt-boot-overlay .chatgpt-bottom-progress-bar { width: 0%; height: 100%; background: #ffffff; transition: width 0.55s cubic-bezier(0.22,1,0.36,1); }
      #chatgpt-boot-overlay .chatgpt-eq-bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 11px; margin-right: 10px; }
      #chatgpt-boot-overlay .chatgpt-eq-bars span { width: 2px; background: #60a5fa; animation: chatgptEqPulse 0.9s ease-in-out infinite alternate; }
      #chatgpt-boot-overlay .chatgpt-eq-bars span:nth-child(2) { animation-delay: 0.2s; }
      #chatgpt-boot-overlay .chatgpt-eq-bars span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes chatgptEqPulse { from { height: 3px; opacity: 0.45; } to { height: 11px; opacity: 1; } }
    `;
    root.appendChild(bootStyle);

    const flashCurtain = document.createElement('div');
    flashCurtain.id = 'chatgpt-flash-curtain';
    root.appendChild(flashCurtain);

    const overlay = document.createElement('section');
    overlay.id = 'chatgpt-boot-overlay';
    overlay.lang = vietnamese ? 'vi' : 'en';
    overlay.setAttribute('aria-label', label('ChatGPT startup animation', 'Hiệu ứng khởi động ChatGPT'));
    overlay.innerHTML = `
      <div class="chatgpt-boot-starfield"></div>
      <div class="chatgpt-boot-vignette"></div>
      <div class="chatgpt-splash-sheen" id="chatgpt-splash-sheen"></div>
      <div class="chatgpt-hud-scanline" id="chatgpt-hud-scanline"></div>

      <header class="chatgpt-boot-header">
        <div class="chatgpt-boot-brand">
          <strong>ChatGPT</strong>
          <span class="sub-line">${label('STARTUP', 'KHỞI ĐỘNG')}</span>
          <div class="chatgpt-boot-rev">
            <span class="blue-rev" id="chatgpt-hud-clock">${elapsedLabel} 00:00:00</span>
          </div>
        </div>
        <button class="chatgpt-boot-skip" id="chatgpt-boot-skip" type="button">${label('SKIP', 'BỎ QUA')} ▸</button>
      </header>

      <div class="chatgpt-boot-stage-wrap">
        <div class="chatgpt-boot-stage active" id="chatgpt-stage-0">
          <svg class="chatgpt-splash-logo" id="chatgpt-splash-logo" viewBox="0 0 180 180" aria-hidden="true"><use href="#chatgpt-boot-logo" fill="#fff" /></svg>
          <div class="chatgpt-splash-wordmark">ChatGPT</div>
          <div class="chatgpt-splash-caption">${label('STARTING UP', 'ĐANG KHỞI ĐỘNG')}</div>
        </div>

        <div class="chatgpt-boot-stage" id="chatgpt-stage-1">
          <div style="margin-bottom:6px"><span class="chatgpt-hud-title" data-stagger="26">${label('ACCESS REQUEST', 'YÊU CẦU QUYỀN TRUY CẬP')}</span></div>
          <div class="chatgpt-hud-subtitle" data-stagger="14">${label('ACCESS PERMISSION REQUIRED', 'ĐANG CHỜ CẤP QUYỀN')}</div>
          <button class="chatgpt-hud-btn" id="chatgpt-btn-grant" type="button">
            <span>${label('GRANT ACCESS', 'CẤP QUYỀN')}</span>
          </button>
          <div class="chatgpt-hud-hint">${label('Press Enter or Space to continue', 'Nhấn Enter hoặc phím cách để tiếp tục')}</div>
        </div>

        <div class="chatgpt-boot-stage" id="chatgpt-stage-2">
          <div style="margin-bottom:6px"><span class="chatgpt-hud-title" data-stagger="26">${label('IDENTITY CHECK', 'XÁC MINH DANH TÍNH')}</span></div>
          <div class="chatgpt-hud-subtitle" data-stagger="14">${label('IDENTITY VERIFICATION', 'ĐANG CHỜ XÁC NHẬN')}</div>
          <div class="chatgpt-id-table">
            <div class="chatgpt-id-row"><span>${label('APP', 'ỨNG DỤNG')}</span><span>ChatGPT</span></div>
            <div class="chatgpt-id-row"><span>${label('MODE', 'CHẾ ĐỘ')}</span><span>${label('INTRO', 'KHỞI ĐỘNG')}</span></div>
            <div class="chatgpt-id-row"><span>${label('STATUS', 'TRẠNG THÁI')}</span><span>${awaitingConfirmation}</span></div>
          </div>
          <button class="chatgpt-hud-btn" id="chatgpt-btn-confirm" type="button">
            <span>${label('CONFIRM IDENTITY', 'XÁC NHẬN')}</span>
          </button>
          <div class="chatgpt-hud-hint">${label('Press Enter or Space to confirm', 'Nhấn Enter hoặc phím cách để xác nhận')}</div>
        </div>

        <div class="chatgpt-boot-stage" id="chatgpt-stage-morph">
          <div style="margin-bottom:6px"><span class="chatgpt-hud-title" id="chatgpt-morph-title" data-stagger="16">${drawingTitle}</span></div>
          <div class="chatgpt-hud-subtitle" id="chatgpt-morph-sub" data-stagger="10" style="margin-bottom:10px">${drawingSubtitle}</div>
          <div class="chatgpt-icon-morph-box">
            <svg class="chatgpt-icon-outline-svg" id="chatgpt-icon-outline-svg" viewBox="0 0 180 180" aria-hidden="true">
              <defs>
                <!-- Geometry from the official ChatGPT favicon on chatgpt.com. -->
                <path id="chatgpt-boot-logo" d="M101.228 164.247C96.2776 164.247 91.5751 163.307 87.1201 161.426C82.6651 159.545 78.7051 156.921 75.2401 153.555C71.4781 154.842 67.5676 155.486 63.5086 155.486C56.8756 155.486 50.7376 153.852 45.0946 150.585C39.4516 147.318 34.8976 142.863 31.4326 137.22C28.0666 131.577 26.3836 125.291 26.3836 118.361C26.3836 115.49 26.7796 112.371 27.5716 109.005C23.6116 105.342 20.5426 101.135 18.3646 96.3828C16.1866 91.5318 15.0976 86.4828 15.0976 81.2358C15.0976 75.8898 16.2361 70.7418 18.5131 65.7918C20.7901 60.8418 23.9581 56.5848 28.0171 53.0208C32.1751 49.3578 36.9766 46.8333 42.4216 45.4473C43.5106 39.8043 45.7876 34.7553 49.2526 30.3003C52.8166 25.7463 57.1726 22.1823 62.3206 19.6083C67.4686 17.0343 72.9631 15.7473 78.8041 15.7473C83.7541 15.7473 88.4566 16.6878 92.9116 18.5688C97.3666 20.4498 101.327 23.0733 104.792 26.4393C108.554 25.1523 112.464 24.5088 116.523 24.5088C123.156 24.5088 129.294 26.1423 134.937 29.4093C140.58 32.6763 145.085 37.1313 148.451 42.7743C151.916 48.4173 153.648 54.7038 153.648 61.6338C153.648 64.5048 153.252 67.6233 152.46 70.9893C156.42 74.6523 159.489 78.9093 161.667 83.7603C163.845 88.5123 164.934 93.5118 164.934 98.7588C164.934 104.105 163.796 109.253 161.519 114.203C159.242 119.153 156.024 123.459 151.866 127.122C147.807 130.686 143.055 133.161 137.61 134.547C136.521 140.19 134.195 145.239 130.631 149.694C127.166 154.248 122.859 157.812 117.711 160.386C112.563 162.96 107.069 164.247 101.228 164.247ZM64.5481 145.685C69.4981 145.685 73.8046 144.645 77.4676 142.566L105.386 126.528C106.376 125.835 106.871 124.895 106.871 123.707V110.936L70.9336 131.577C68.7556 132.864 66.5776 132.864 64.3996 131.577L36.3331 115.391C36.3331 115.688 36.2836 116.034 36.1846 116.43C36.1846 116.826 36.1846 117.42 36.1846 118.212C36.1846 123.261 37.3726 127.914 39.7486 132.171C42.2236 136.329 45.6391 139.596 49.9951 141.972C54.3511 144.447 59.2021 145.685 64.5481 145.685ZM66.0331 121.479C66.6271 121.776 67.1716 121.925 67.6666 121.925C68.1616 121.925 68.6566 121.776 69.1516 121.479L80.2891 115.094L44.5006 94.3038C42.3226 93.0168 41.2336 91.0863 41.2336 88.5123V56.2878C36.2836 58.4658 32.3236 61.8318 29.3536 66.3858C26.3836 70.8408 24.8986 75.7908 24.8986 81.2358C24.8986 86.0868 26.1361 90.7398 28.6111 95.1948C31.0861 99.6498 34.3036 103.016 38.2636 105.293L66.0331 121.479ZM101.228 154.446C106.475 154.446 111.227 153.258 115.484 150.882C119.741 148.506 123.107 145.239 125.582 141.081C128.057 136.923 129.294 132.27 129.294 127.122V95.0463C129.294 93.8583 128.799 92.9673 127.809 92.3733L116.523 85.8393V127.271C116.523 129.845 115.434 131.775 113.256 133.062L85.1896 149.249C90.0406 152.714 95.3866 154.446 101.228 154.446ZM106.871 100.095V79.8993L90.09 70.3953L73.1611 79.8993V100.095L90.09 109.599L106.871 100.095ZM63.5086 52.7238C63.5086 50.1498 64.5976 48.2193 66.7756 46.9323L94.8421 30.7458C89.9911 27.2808 84.6451 25.5483 78.8041 25.5483C73.5571 25.5483 68.8051 26.7363 64.5481 29.1123C60.2911 31.4883 56.9251 34.7553 54.4501 38.9133C52.0741 43.0713 50.8861 47.7243 50.8861 52.8723V84.7998C50.8861 85.9878 51.3811 86.9283 52.3711 87.6213L63.5086 94.1553V52.7238ZM138.947 123.707C143.897 121.529 147.807 118.163 150.678 113.609C153.648 109.055 155.133 104.105 155.133 98.7588C155.133 93.9078 153.896 89.2548 151.421 84.7998C148.946 80.3448 145.728 76.9788 141.768 74.7018L113.999 58.6638C113.405 58.2678 112.86 58.1193 112.365 58.2183C111.87 58.2183 111.375 58.3668 110.88 58.6638L99.7426 64.9008L135.68 85.8393C136.769 86.4333 137.561 87.2253 138.056 88.2153C138.65 89.1063 138.947 90.1953 138.947 91.4823V123.707ZM109.098 48.2688C111.276 46.8828 113.454 46.8828 115.632 48.2688L143.847 64.7523C143.847 64.0593 143.847 63.1683 143.847 62.0793C143.847 57.3273 142.659 52.8228 140.283 48.5658C138.006 44.2098 134.69 40.7448 130.334 38.1708C126.077 35.5968 121.127 34.3098 115.484 34.3098C110.534 34.3098 106.227 35.3493 102.564 37.4283L74.6461 53.4663C73.6561 54.1593 73.1611 55.0998 73.1611 56.2878V69.0588L109.098 48.2688Z" />
              </defs>
              <use id="chatgpt-boot-outline-path" class="chatgpt-icon-outline-path" href="#chatgpt-boot-logo" />
            </svg>
            <svg id="chatgpt-boot-color-fill" class="chatgpt-icon-color-fill" viewBox="0 0 180 180" aria-hidden="true"><use href="#chatgpt-boot-logo" fill="#fff" /></svg>
          </div>
          <div class="chatgpt-dot-grid-small">ChatGPT<br />· · · · · · · · · ·</div>
        </div>

        <div class="chatgpt-boot-stage" id="chatgpt-stage-5">
          <div class="chatgpt-verify-ring-stage">
            <svg class="chatgpt-arc-svg" viewBox="0 0 320 320">
              <circle cx="160" cy="160" r="146" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-dasharray="430 140 160 220" stroke-linecap="round" />
              <circle cx="160" cy="14" r="4.5" fill="#ffffff" />
            </svg>
            <svg class="chatgpt-arc-svg-inner" viewBox="0 0 264 264">
              <circle cx="132" cy="132" r="122" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="6 10" />
            </svg>
            <div class="chatgpt-orbit-dots">
              <div class="chatgpt-orbit-dot" style="top:12%;left:32%"></div>
              <div class="chatgpt-orbit-dot w" style="top:28%;right:14%"></div>
              <div class="chatgpt-orbit-dot" style="bottom:18%;left:22%"></div>
              <div class="chatgpt-orbit-dot w" style="bottom:24%;right:28%"></div>
            </div>
            <div>
              <div class="chatgpt-hud-title" data-stagger="24" style="font-size:17px;letter-spacing:0.1em;margin-bottom:6px">${verified}</div>
              <div class="chatgpt-hud-subtitle" data-stagger="14" style="margin-bottom:0;font-size:9px;letter-spacing:0.24em">${label('READ COMPLETE', 'ĐỌC QUYỀN HẠN HOÀN TẤT')}</div>
            </div>
          </div>
        </div>

        <div class="chatgpt-boot-stage" id="chatgpt-stage-6">
          <div class="chatgpt-welcome-eyebrow" data-stagger="28">${label('WELCOME TO', 'CHÀO MỪNG ĐẾN VỚI')}</div>
          <div class="chatgpt-welcome-solid-box chatgpt-welcome-reveal" style="animation-delay:240ms">ChatGPT</div>
          <div class="chatgpt-welcome-flare-wrap chatgpt-welcome-reveal" style="animation-delay:360ms">
            <svg viewBox="0 0 180 180" aria-hidden="true"><use href="#chatgpt-boot-logo" fill="#fff" /></svg>
          </div>
          <div class="chatgpt-hud-hint chatgpt-welcome-reveal" style="color:#a1a1aa;letter-spacing:0.2em;animation-delay:540ms">${label('SESSION READY', 'PHIÊN ĐÃ SẴN SÀNG')}</div>
        </div>
      </div>

      <div class="chatgpt-hex-column" id="chatgpt-hex-column"></div>

      <footer class="chatgpt-boot-footer">
        <div style="display:flex;align-items:center">
          <div class="chatgpt-eq-bars"><span></span><span></span><span></span></div>
          <span id="chatgpt-boot-step-label"></span>
        </div>
        <span id="chatgpt-boot-status-bottom"></span>
        <span>${label('ESC TO SKIP', 'NHẤN ESC ĐỂ BỎ QUA')}</span>
        <div class="chatgpt-bottom-progress-track">
          <div class="chatgpt-bottom-progress-bar" id="chatgpt-bottom-progress"></div>
        </div>
      </footer>
    `;
    root.appendChild(overlay);

    const splashSheen = root.getElementById('chatgpt-splash-sheen');
    const hudScanline = root.getElementById('chatgpt-hud-scanline');
    const stepLabel = root.getElementById('chatgpt-boot-step-label');
    const statusBottom = root.getElementById('chatgpt-boot-status-bottom');
    const bottomProgress = root.getElementById('chatgpt-bottom-progress');
    const hexColumn = root.getElementById('chatgpt-hex-column');
    const hudClock = root.getElementById('chatgpt-hud-clock');
    const morphTitle = root.getElementById('chatgpt-morph-title');
    const morphSub = root.getElementById('chatgpt-morph-sub');
    const iconOutlineSvg = root.getElementById('chatgpt-icon-outline-svg');
    const outlinePath = root.getElementById('chatgpt-boot-outline-path');
    const logoPath = root.getElementById('chatgpt-boot-logo');
    const colorFillImg = root.getElementById('chatgpt-boot-color-fill');
    let outlineTotalLen = 673;
    try {
      outlineTotalLen = Math.ceil(logoPath.getTotalLength() || 673);
    } catch (e) {
      outlineTotalLen = 673;
    }
    outlinePath.style.strokeDasharray = `${outlineTotalLen}`;
    outlinePath.style.strokeDashoffset = `${outlineTotalLen}`;

    let currentStage = 0;
    const bootStartMs = performance.now();

    function triggerScanline() {
      hudScanline.classList.remove('sweep');
      void hudScanline.offsetWidth;
      hudScanline.classList.add('sweep');
    }

    function startHexStream(active) {
      if (hexTimer) {
        clearInterval(hexTimer);
        hexTimer = null;
      }
      hexColumn.classList.toggle('visible', active);
      if (!active) return;
      const gen = () => {
        const lines = [];
        for (let i = 0; i < 6; i++) {
          const val = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
          lines.push(`0x${val} :: READ`);
        }
        hexColumn.innerHTML = lines.join('<br>');
      };
      gen();
      hexTimer = setInterval(gen, 110);
    }

    function applyCharStagger(el, stepMs = 24, baseDelayMs = 0) {
      if (!el) return;
      const raw = el.dataset.rawText || el.textContent.trim();
      el.dataset.rawText = raw;
      el.innerHTML = '';
      Array.from(raw).forEach((ch, idx) => {
        if (ch === ' ') {
          const sp = document.createElement('span');
          sp.className = 'chatgpt-stagger-space';
          el.appendChild(sp);
        } else {
          const span = document.createElement('span');
          span.className = 'chatgpt-stagger-char';
          span.textContent = ch;
          span.style.animationDelay = `${baseDelayMs + idx * stepMs}ms`;
          el.appendChild(span);
        }
      });
    }

    function showStage(idx, withCharAnim = true) {
      currentStage = idx;
      const ids = ['chatgpt-stage-0', 'chatgpt-stage-1', 'chatgpt-stage-2', 'chatgpt-stage-morph', 'chatgpt-stage-morph', 'chatgpt-stage-5', 'chatgpt-stage-6'];
      const targetId = ids[idx];
      ['chatgpt-stage-0', 'chatgpt-stage-1', 'chatgpt-stage-2', 'chatgpt-stage-morph', 'chatgpt-stage-5', 'chatgpt-stage-6'].forEach((id) => {
        const el = root.getElementById(id);
        if (!el) return;
        el.classList.remove('wipe-out', 'stage-fade-out');
        el.classList.toggle('active', id === targetId);
      });
      if (withCharAnim && idx > 0) {
        const activeEl = root.getElementById(targetId);
        if (activeEl) {
          activeEl.querySelectorAll('[data-stagger]').forEach((el, tIdx) => {
            applyCharStagger(el, parseInt(el.getAttribute('data-stagger') || '24', 10), tIdx * 90);
          });
        }
      }
      const meta = [
        [label('INITIALIZING', 'KHỞI TẠO'), label('LOADING INTRO', 'ĐANG TẢI HIỆU ỨNG'), 10],
        [label('AUTHORIZATION', 'CẤP QUYỀN'), label('AWAITING OPERATOR CONSENT', 'CHỜ CẤP QUYỀN'), 24],
        [label('IDENTITY CHECK', 'XÁC MINH DANH TÍNH'), awaitingConfirmation, 42],
        [label('ACCESS VECTOR', 'TRUY CẬP'), drawingTitle, 58],
        [label('PERMISSION STREAM', 'ĐỌC QUYỀN HẠN'), fillingTitle, 74],
        [label('VERIFY', 'XÁC THỰC'), verified, 90],
        [label('WELCOME', 'CHÀO MỪNG'), label('CHATGPT SESSION ACTIVE', 'CHATGPT ĐÃ SẴN SÀNG'), 100]
      ];
      stepLabel.textContent = `[ 0${idx} / 06 ] ${meta[idx][0]}`;
      statusBottom.textContent = meta[idx][1];
      bottomProgress.style.width = `${meta[idx][2]}%`;
    }

    function finishBoot(instant = false) {
      if (finished) return;
      finished = true;
      clearBootTimers();
      startHexStream(false);
      if (instant) {
        onComplete({skipped: true});
        return;
      }
      flashCurtain.classList.remove('burst');
      void flashCurtain.offsetWidth;
      flashCurtain.classList.add('burst');
      timers.push(
        setTimeout(() => {
          overlay.classList.add('done');
          timers.push(setTimeout(onComplete, 700));
        }, 340)
      );
    }

    function runAutoSequenceAfterConfirm() {
      morphTitle.dataset.rawText = drawingTitle;
      morphTitle.textContent = morphTitle.dataset.rawText;
      morphSub.dataset.rawText = drawingSubtitle;
      morphSub.textContent = morphSub.dataset.rawText;
      iconOutlineSvg.classList.remove('fade-stroke');
      colorFillImg.classList.remove('filled');
      outlinePath.classList.remove('trace');
      outlinePath.style.strokeDashoffset = String(outlineTotalLen);
      showStage(3, true);
      void outlinePath.offsetWidth;
      outlinePath.classList.add('trace');

      let fillPhaseStarted = false;
      const startColorFillStage = () => {
        if (fillPhaseStarted || !overlay.isConnected || overlay.classList.contains('done')) return;
        fillPhaseStarted = true;

        // Fill immediately on stroke completion while swapping the caption concurrently
        morphTitle.dataset.rawText = fillingTitle;
        morphTitle.textContent = morphTitle.dataset.rawText;
        morphSub.dataset.rawText = fillingSubtitle;
        morphSub.textContent = morphSub.dataset.rawText;
        showStage(4, true);
        startHexStream(true);
        void colorFillImg.offsetWidth;
        colorFillImg.classList.add('filled');

        timers.push(setTimeout(() => iconOutlineSvg.classList.add('fade-stroke'), 520));

        timers.push(setTimeout(() => {
          startHexStream(false);
          showStage(5, true);
          triggerScanline();
        }, 1250));

        timers.push(setTimeout(() => {
          const st5 = root.getElementById('chatgpt-stage-5');
          if (st5) st5.classList.add('stage-fade-out');
        }, 2950));

        timers.push(setTimeout(() => {
          showStage(6, true);
        }, 3620));

        timers.push(setTimeout(() => finishBoot(false), 5850));
      };

      outlinePath.addEventListener('animationend', startColorFillStage, { once: true });
      timers.push(setTimeout(startColorFillStage, 1080));
    }

    bootClock = setInterval(() => {
      const sec = Math.floor((performance.now() - bootStartMs) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      hudClock.textContent = `${elapsedLabel} 00:${mm}:${ss}`;
    }, 250);

    showStage(0, false);
    splashSheen.addEventListener('animationend', () => { splashSheen.hidden = true; }, {once: true});
    timers.push(setTimeout(() => splashSheen.classList.add('run'), 1050));

    timers.push(setTimeout(() => {
      overlay.classList.add('hud-mode');
      showStage(1, true);
      triggerScanline();
      timers.push(setTimeout(onReady, 850));
    }, 2600));

    root.getElementById('chatgpt-btn-grant').addEventListener('click', (e) => {
      if (currentStage !== 1) return;
      e.currentTarget.classList.add('triggered');
      const st1 = root.getElementById('chatgpt-stage-1');
      timers.push(setTimeout(() => st1 && st1.classList.add('wipe-out'), 240));
      timers.push(setTimeout(() => showStage(2, true), 580));
    });

    root.getElementById('chatgpt-btn-confirm').addEventListener('click', (e) => {
      if (currentStage !== 2) return;
      e.currentTarget.classList.add('triggered');
      const st2 = root.getElementById('chatgpt-stage-2');
      timers.push(setTimeout(() => st2 && st2.classList.add('wipe-out'), 240));
      timers.push(setTimeout(() => runAutoSequenceAfterConfirm(), 580));
    });

    root.getElementById('chatgpt-boot-skip').addEventListener('click', () => finishBoot(true));

    keydown = (e) => {
      if (overlay.classList.contains('done')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (currentStage === 1) {
          e.preventDefault();
          e.stopPropagation();
          const btn = root.getElementById('chatgpt-btn-grant');
          if (btn) btn.click();
        } else if (currentStage === 2) {
          e.preventDefault();
          e.stopPropagation();
          const btn = root.getElementById('chatgpt-btn-confirm');
          if (btn) btn.click();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishBoot(true);
      }
    };
    window.addEventListener('keydown', keydown, true);
    return dispose;
};
