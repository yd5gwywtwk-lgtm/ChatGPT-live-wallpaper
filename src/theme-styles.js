/* Central selector map. Keep app-specific DOM knowledge here. */
(() => {
  const outsideOverlay = ':not(:is([role="dialog"], [role="dialog"] *, [role="menu"], [role="menu"] *, [aria-modal="true"], [aria-modal="true"] *))';
  const main = ':is([data-app-shell-main-surface], main)';
  const scoped = selector => `${main} :is(${selector})${outsideOverlay}`;
  const selectors = {
    composer: scoped('[data-composer-surface-variant], [data-codex-composer-root]:not(:has([data-composer-surface-variant])), form[data-thread-find-composer]:not(:has([data-composer-surface-variant], [data-codex-composer-root]))'),
    composerBody: scoped('[data-composer-body]'),
    user: scoped('[data-user-message-bubble], [data-local-conversation-user-anchor]:not(:has([data-user-message-bubble])), [data-message-author-role="user"]:not(:has([data-user-message-bubble])), [data-testid="user-message"]:not(:has([data-user-message-bubble], [data-message-author-role="user"]))'),
    assistant: scoped('[data-turn-response], [data-local-conversation-final-assistant], [data-live-response-surface]:not([data-turn-response] *), [data-message-author-role="assistant"]:not([data-turn-response] *), [data-testid="assistant-message"]:not([data-turn-response] *, :has([data-message-author-role="assistant"]))'),
    supporting: scoped('pre, blockquote, table, [data-composer-attachment-pill], [data-testid="attachment"], [data-attachment-card], [data-file-attachment], [data-summary-panel-variant]'),
    sidebar: `:is([data-sidebar-navigation-root], nav[aria-label="Chat history"], aside[data-testid="sidebar"])${outsideOverlay}`,
    header: `:is([data-app-shell-titlebar], [data-app-shell-header], [data-app-shell-topbar], [data-testid="conversation-header"], [data-cglw-preview-header])${outsideOverlay}`,
    transcript: scoped('.thread-scroll-container, [data-rail-chat-transcript], [role="log"]'),
    controls: scoped('[data-composer-surface-variant] button, [data-codex-composer-root] button, form[data-thread-find-composer] button'),
    send: scoped('[data-testid="send-button"], [data-testid="composer-send-button"], [data-composer-submit-button], [data-composer-surface-variant] button[type="submit"], [data-codex-composer-root] button[type="submit"], [data-composer-trailing-controls] button:is([aria-label="Send"], [aria-label="Send message"], [aria-label="Gửi"], [aria-label="Gửi tin nhắn"])'),
    editor: scoped('[data-composer-body] [contenteditable="true"], [data-codex-composer-root] [contenteditable="true"], [data-codex-composer-root] textarea, form[data-thread-find-composer] textarea'),
    overlay: outsideOverlay,
  };
  const active = 'html[data-cglw-theme-active] body';
  const property = (group, key) => `var(--cglw-theme-${group}-${key})`;
  function surface(group) {
    const target = selectors[group];
    const base = `${active} ${target}`;
    const variable = key => property(group, key);
    const gradientAfter = ['gradient', 'animated'].map(mode =>
      `html[data-cglw-theme-active][data-cglw-theme-${group}="${mode}"] body ${target}::after`).join(',');
    return `
      ${base} {
        background-color:${variable('background')} !important;
        border:${variable('width')} solid ${variable('border-color')} !important;
        border-radius:${variable('radius')} !important;
        box-shadow:${variable('shadow')} !important;
        backdrop-filter:blur(${variable('blur')}) saturate(${variable('saturation')}) !important;
        -webkit-backdrop-filter:blur(${variable('blur')}) saturate(${variable('saturation')}) !important;
        text-shadow:var(--cglw-theme-text-shadow);
      }
      ${base}.cglw-theme-positioned {position:relative}
      ${gradientAfter} {
        content:""; position:absolute; inset:0; padding:${variable('width')}; border-radius:inherit;
        background:conic-gradient(from var(--cglw-theme-turn), var(--cglw-theme-primary), var(--cglw-theme-secondary), var(--cglw-theme-primary));
        mask:linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask-composite:exclude;
        pointer-events:none; z-index:1;
      }
      html[data-cglw-theme-active][data-cglw-theme-${group}="animated"] body ${target}::after {
        animation:cglw-theme-rotate var(--cglw-theme-speed) linear infinite;
        animation-play-state:var(--cglw-theme-play-state);
      }
    ` + (group === 'composer' ? '' : `
      ${base} {padding:${variable('padding')} !important}
      html[data-cglw-theme-active][data-cglw-theme-${group}-accent] body ${target} {border-inline-start:${variable('accent-width')} solid var(--cglw-theme-primary) !important}
    `);
  }
  const css = `
    @property --cglw-theme-turn { syntax:"<angle>"; inherits:false; initial-value:0deg; }
    @keyframes cglw-theme-rotate { to { --cglw-theme-turn:360deg } }
    html[data-cglw-theme-active] { --cglw-theme-play-state:running }
    html[data-cglw-theme-active][data-cglw-theme-motion-paused] { --cglw-theme-play-state:paused }
    @media (prefers-reduced-motion:reduce) { html[data-cglw-theme-active] { --cglw-theme-play-state:paused !important } }
    ${surface('composer')}
    ${surface('user')}
    ${surface('assistant')}
    ${active} ${selectors.composerBody} {background-color:transparent !important}
    html[data-cglw-theme-active][data-cglw-theme-focus] body ${selectors.composer}:focus-within {
      outline:2px solid var(--cglw-theme-primary) !important; outline-offset:2px;
      transition:outline-color .16s ease, box-shadow .16s ease;
    }
    ${active} ${selectors.controls} {transition:background-color .16s ease, color .16s ease, box-shadow .16s ease}
    ${active} ${selectors.controls}:focus-visible {outline:2px solid var(--cglw-theme-secondary);outline-offset:2px}
    ${active} ${selectors.send}:not(:disabled):not([aria-disabled="true"]) {
      box-shadow:0 0 0 1px var(--cglw-theme-primary); background-color:var(--cglw-theme-primary) !important; color:var(--cglw-theme-accent-ink) !important;
    }
    ${active} ${selectors.editor} {caret-color:var(--cglw-theme-primary);text-shadow:var(--cglw-theme-text-shadow)}
    html[data-cglw-theme-active][data-cglw-theme-sync] body ${selectors.supporting} {
      background-color:var(--cglw-theme-support-background) !important; border:1px solid var(--cglw-theme-secondary) !important;
      border-radius:var(--cglw-theme-assistant-radius) !important;
    }
    html[data-cglw-theme-active][data-cglw-theme-sync] body ${selectors.sidebar},
    html[data-cglw-theme-active][data-cglw-theme-sync] body ${selectors.header} {
      background-color:var(--cglw-theme-support-background) !important; border-color:var(--cglw-theme-secondary) !important;
    }
    html[data-cglw-theme-active][data-cglw-theme-sync] body ${selectors.transcript} {
      scrollbar-color:var(--cglw-theme-primary) transparent;
    }
    html[data-cglw-theme-active][data-cglw-theme-motion-paused] body ${selectors.controls} {transition:none}
    @media (prefers-reduced-motion:reduce) {
      ${active} ${selectors.controls}, ${active} ${selectors.composer}:focus-within {transition:none !important}
    }
  `;
  const positionAttributes = ['data-composer-surface-variant', 'data-codex-composer-root', 'data-thread-find-composer',
    'data-user-message-bubble', 'data-local-conversation-user-anchor', 'data-turn-response',
    'data-local-conversation-final-assistant', 'data-live-response-surface', 'data-message-author-role', 'data-testid', 'role'];
  globalThis.CGLWThemeStyles = {selectors, css, positionAttributes};
})();
