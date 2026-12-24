/* Reversible theme UI and CSS variable application. */
globalThis.installCGLWTheme = function ({initial, language, onWallpaperChange} = {}) {
  const config = globalThis.CGLWThemeConfig;
  const {selectors, css, positionAttributes} = globalThis.CGLWThemeStyles;
  const labels = globalThis.CGLWThemeLabels[language] || globalThis.CGLWThemeLabels.en;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const groups = ['composer', 'user', 'assistant'];
  const positioned = new Set(), properties = new Set(), attributes = new Set();
  const inputs = new Map();
  let settings = config.normalize(initial), revision = -1, sequence = 0, pending = null, frame = 0;
  let disposed = false, lastWallpaper, priorFocus;
  const style = document.createElement('style');
  style.id = 'cglw-theme-style';
  style.textContent = css;
  document.head.append(style);
  const host = document.createElement('div');
  host.id = 'cglw-theme-panel';
  host.dataset.gokuOwned = '2';
  document.body.append(host);
  const shadow = host.attachShadow({mode: 'open'});
  const uiStyle = document.createElement('style');
  uiStyle.textContent = `
    :host { position:fixed; right:16px; bottom:16px; z-index:2147483000; font:13px/1.4 system-ui,sans-serif;
      color:#f2f4f8; color-scheme:dark; -webkit-app-region:no-drag; }
    * {box-sizing:border-box} [hidden] {display:none!important}
    button,select,input {font:inherit} button,select {color:inherit;background:#2a303c;border:1px solid #454d5e;border-radius:7px;padding:7px;cursor:pointer}
    button:hover {background:#414a5a} button:focus-visible,select:focus-visible,input:focus-visible {outline:2px solid var(--cglw-theme-primary,#90b2ff);outline-offset:2px}
    .cglw-theme-open {width:38px;height:38px;font-size:19px;background:#202636;box-shadow:0 2px 9px #0006;border-radius:50%}
    .cglw-theme-panel {width:min(345px,calc(100vw - 32px));max-height:min(76vh,670px);overflow:auto;
      background:#171b24;border:1px solid #465167;border-radius:13px;padding:13px;box-shadow:0 8px 28px #0008;
      scrollbar-color:var(--cglw-theme-primary,#90b2ff) transparent}
    header {display:flex;align-items:center;justify-content:space-between;gap:8px; margin-bottom:9px}
    header strong {font-size:15px} header button {font-size:16px;line-height:1;padding:6px 9px}
    details {border-top:1px solid #343b48;padding:9px 0} summary {font-weight:600;cursor:pointer; padding:2px 0;}
    .cglw-theme-fields {display:grid;gap:8px;margin:9px 0 3px} label {display:grid;grid-template-columns:minmax(0,1fr) minmax(92px,43%);align-items:center;gap:7px}
    label span {overflow-wrap:anywhere} input[type=range] {width:100%;margin:0} input[type=checkbox] {justify-self:end;width:17px;height:17px;margin:0}
    input[type=color] {width:42px;height:26px;padding:0;border:0;background:transparent;justify-self:end;cursor:pointer}
    input {accent-color:var(--cglw-theme-primary,#90b2ff)} select {width:100%;min-width:0;padding:5px}
    .cglw-theme-range {display:flex;align-items:center;gap:6px} output {min-width:36px;text-align:right;font-variant-numeric:tabular-nums;color:#c0c9db;font-size:11px}
    .cglw-theme-actions {display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} .cglw-theme-status {min-height:1.5em;margin:8px 0 0;font-size:11px;color:#b5c5dc}
    .cglw-theme-note {font-size:11px;color:#b5c5dc;margin:7px 0} .cglw-theme-subheading {margin:8px 0 2px;font-weight:600}
  `;
  shadow.append(uiStyle);
  const create = (tag, parent, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    parent.append(element);
    return element;
  };
  const button = (parent, text, action) => {
    const element = create('button', parent, text);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  };
  const launcher = button(shadow, '◈', () => togglePanel(true));
  launcher.className = 'cglw-theme-open';
  launcher.title = labels.open;
  launcher.setAttribute('aria-label', labels.open);
  launcher.setAttribute('aria-expanded', 'false');
  const panel = create('section', shadow, undefined, 'cglw-theme-panel');
  panel.id = 'cglw-theme-settings';
  panel.hidden = true;
  panel.setAttribute('aria-label', labels.title);
  launcher.setAttribute('aria-controls', panel.id);
  const header = create('header', panel);
  create('strong', header, labels.title);
  const close = button(header, '×', () => togglePanel(false));
  close.setAttribute('aria-label', labels.close);
  const controls = create('div', panel, undefined, 'cglw-theme-fields');
  const status = create('p', panel, '', 'cglw-theme-status');
  status.setAttribute('role', 'status');
  const notice = create('p', panel, '', 'cglw-theme-note');
  notice.setAttribute('role', 'alert');
  notice.hidden = true;
  function togglePanel(open = panel.hidden) {
    if (open === !panel.hidden) return;
    if (open) priorFocus = document.activeElement === host ? null : document.activeElement;
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) close.focus({preventScroll:true});
    else if (priorFocus?.isConnected) priorFocus.focus({preventScroll:true});
    else launcher.focus({preventScroll:true});
  }
  function keyboard(event) {
    if (event.ctrlKey && event.altKey && event.code === 'KeyT' && !event.repeat) {
      event.preventDefault(); event.stopImmediatePropagation(); togglePanel();
    } else if (event.key === 'Escape' && !panel.hidden && shadow.activeElement) {
      event.preventDefault(); event.stopImmediatePropagation(); togglePanel(false);
    }
  }
  const inputKey = (group, name) => `${group || 'root'}.${name}`;
  const get = (group, name) => group ? settings[group][name] : settings[name];
  function field(parent, group, name, rule) {
    const label = create('label', parent);
    create('span', label, labels[name]);
    let input, output;
    if (rule.type === 'enum') {
      input = create('select', label);
      for (const value of rule.values) {
        const option = create('option', input, labels[value]); option.value = value;
      }
    } else if (rule.type === 'number') {
      const range = create('div', label, undefined, 'cglw-theme-range');
      input = create('input', range);
      Object.assign(input, {type:'range', min:rule.min, max:rule.max, step:1});
      output = create('output', range);
    } else {
      input = create('input', label);
      input.type = rule.type === 'boolean' ? 'checkbox' : 'color';
    }
    input.id = `cglw-theme-${group || 'root'}-${name}`;
    label.htmlFor = input.id;
    inputs.set(inputKey(group, name), {group, name, input, output});
    input.addEventListener('input', () => {
      const value = rule.type === 'boolean' ? input.checked : rule.type === 'number' ? input.valueAsNumber : input.value;
      if (group) {
        settings[group][name] = value; settings.preset = 'custom'; settings.enabled = true;
      } else if (name === 'preset') {
        if (value === 'custom') {settings.preset = 'custom'; settings.enabled = true;}
        else settings = config.preset(value, settings.wallpaperEnabled);
      } else settings[name] = value;
      changed();
    });
  }
  function section(key, open = false) {
    const details = create('details', panel); details.open = open;
    create('summary', details, labels[key]);
    return create('div', details, undefined, 'cglw-theme-fields');
  }
  function fields(parent, group, names = Object.keys(config.fields[group])) {
    for (const name of names) field(parent, group, name, config.fields[group][name]);
    button(create('div', parent, undefined, 'cglw-theme-actions'), labels.reset, () => {
      const defaults = config.preset()[group];
      for (const name of names) settings[group][name] = defaults[name];
      settings.preset = 'custom'; settings.enabled = true; changed();
    });
  }
  field(controls, null, 'enabled', {type:'boolean'});
  field(controls, null, 'wallpaperEnabled', {type:'boolean'});
  field(section('preset', true), null, 'preset', {type:'enum', values:[...config.presets, 'custom']});
  fields(section('composer'), 'composer');
  const frames = section('frames');
  for (const group of ['user', 'assistant']) {
    create('div', frames, labels[group], 'cglw-theme-subheading'); fields(frames, group);
  }
  fields(section('effects'), 'effects', ['speed', 'scrim', 'textShadow', 'sync']);
  fields(section('accent'), 'accent');
  const backup = section('backup');
  fields(backup, 'effects', ['reduced']);
  create('p', backup, labels.motion, 'cglw-theme-note');
  const actions = create('div', backup, undefined, 'cglw-theme-actions');
  button(actions, labels.resetAll, () => {settings = config.preset('original', settings.wallpaperEnabled); changed();});
  button(actions, labels.export, () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(settings, null, 2)], {type:'application/json'}));
    const link = create('a', shadow); link.href = url; link.download = 'cglw-theme.json'; link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const file = create('input', backup); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true;
  button(actions, labels.import, () => file.click());
  file.addEventListener('change', async () => {
    try {
      const selected = file.files[0];
      if (!selected) return;
      if (selected.size > 65536) throw Error('Theme file too large');
      const imported = config.parse(await selected.text());
      if (disposed) return;
      settings = {...imported, wallpaperEnabled:settings.wallpaperEnabled}; changed();
      notice.textContent = labels.imported; notice.hidden = false;
    } catch {notice.textContent = labels.invalid; notice.hidden = false;}
    finally {file.value = '';}
  });
  // Keep confirmation below all controls and visually unobtrusive.
  panel.append(status);
  panel.append(notice);

  function updateControls() {
    for (const {group, name, input, output} of inputs.values()) {
      const value = get(group, name);
      if (input.type === 'checkbox') input.checked = value;
      else if (input.value !== String(value)) input.value = value;
      if (output) {
        const unit = ['opacity', 'saturation', 'scrim'].includes(name) ? '%' : name === 'speed' ? 's' : 'px';
        output.value = `${value}${unit}`;
      }
    }
  }
  function put(name, value) {
    const key = `--cglw-theme-${name}`; properties.add(key);
    if (root.style.getPropertyValue(key) !== value) root.style.setProperty(key, value);
  }
  function attribute(name, value) {
    const key = `data-cglw-theme-${name}`; attributes.add(key);
    if (value === false) root.removeAttribute(key);
    else if (root.getAttribute(key) !== String(value)) root.setAttribute(key, String(value));
  }
  const alpha = (color, opacity) => `${color}${Math.round(opacity * 2.55).toString(16).padStart(2, '0')}`;
  const isLight = () => getComputedStyle(document.body).colorScheme.trim() === 'light' || root.matches('.light,[data-theme="light"]');
  const effectiveColor = surface => isLight() ? surface.light : surface.dark;
  const active = () => settings.enabled && settings.preset !== 'original';
  const gradientGroups = () => groups.filter(group => ['gradient', 'animated'].includes(settings[group].border) && settings[group].width > 0);
  function reconcilePositions() {
    frame = 0;
    const targets = new Set();
    if (active()) for (const group of gradientGroups()) {
      for (const element of document.querySelectorAll(selectors[group])) {
        targets.add(element);
        if (getComputedStyle(element).position === 'static') {
          element.classList.add('cglw-theme-positioned'); positioned.add(element);
        }
      }
    }
    for (const element of positioned) if (!targets.has(element)) {
      element.classList.remove('cglw-theme-positioned'); positioned.delete(element);
    }
  }
  function queuePositions() {
    if (!frame && !disposed) frame = requestAnimationFrame(reconcilePositions);
  }
  const observer = new MutationObserver(queuePositions);
  let observing = false;
  function observePositions() {
    const enabled = active() && gradientGroups().length > 0;
    if (enabled !== observing) {
      observing = enabled;
      if (enabled) observer.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:positionAttributes});
      else observer.disconnect();
    }
    queuePositions();
  }
  function clearAppearance() {
    for (const name of attributes) root.removeAttribute(name);
    for (const name of properties) root.style.removeProperty(name);
    attributes.clear(); properties.clear();
  }
  function apply() {
    if (disposed) return;
    try {
      if (active()) {
        const light = isLight();
        put('primary', settings.accent.primary); put('secondary', settings.accent.secondary);
        const rgb = settings.accent.primary.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
        const luminance = rgb.map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
          .reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
        put('accent-ink', luminance > .179 ? '#101217' : '#ffffff');
        for (const group of groups) {
          const surface = settings[group];
          const value = (key, setting) => put(`${group}-${key}`, setting);
          const border = surface.width === 0 ? 'none' : surface.border;
          value('background', alpha(effectiveColor(surface), surface.opacity));
          value('width', `${border === 'none' ? 0 : surface.width}px`);
          value('border-color', border === 'solid' ? surface.borderColor : 'transparent');
          value('radius', `${surface.radius}px`); value('blur', `${surface.blur}px`);
          value('padding', `${surface.padding || 0}px`); value('saturation', `${surface.saturation || 100}%`);
          value('accent-width', `${Math.max(2, surface.width)}px`);
          value('shadow', surface.glow ? `0 0 ${surface.glow}px ${alpha(border === 'solid' ? surface.borderColor : settings.accent.primary, 55)}` : 'none');
          attribute(group, border); attribute(`${group}-accent`, !!surface.accentBar);
        }
        put('speed', `${settings.effects.speed}s`);
        put('scrim', alpha(light ? '#ffffff' : '#03050a', settings.effects.scrim));
        put('text-shadow', settings.effects.textShadow ? `0 0 ${settings.effects.textShadow}px ${light ? '#ffffffaa' : '#000000bb'}` : 'none');
        put('support-background', alpha(effectiveColor(settings.assistant), Math.max(50, settings.assistant.opacity)));
        attribute('focus', settings.composer.focus); attribute('sync', settings.effects.sync);
        attribute('motion-paused', settings.effects.reduced || motion.matches || document.hidden);
        attribute('active', true);
      } else clearAppearance();
      // The UI can use the selected accent even while the appearance is disabled.
      host.style.setProperty('--cglw-theme-primary', settings.accent.primary);
      observePositions();
      if (lastWallpaper !== settings.wallpaperEnabled) {
        lastWallpaper = settings.wallpaperEnabled;
        onWallpaperChange?.(lastWallpaper);
      }
    } catch (error) {console.warn('Theme appearance:', error.message);}
  }
  function changed() {
    settings = config.normalize(settings); pending = ++sequence;
    notice.hidden = true;
    updateControls(); apply(); status.textContent = labels.pending;
  }
  const scheme = new MutationObserver(apply);
  scheme.observe(root, {attributes:true, attributeFilter:['class', 'data-theme']});
  scheme.observe(document.body, {attributes:true, attributeFilter:['class', 'data-theme']});
  document.addEventListener('visibilitychange', apply);
  motion.addEventListener('change', apply);
  window.addEventListener('keydown', keyboard, true);
  updateControls(); apply();
  return {
    state: () => ({revision, pending:pending === null ? null : {sequence:pending, settings:structuredClone(settings)}}),
    sync(next, nextRevision, acknowledgement = null) {
      if (disposed) return;
      if (pending !== null && pending !== acknowledgement) return;
      pending = null; revision = nextRevision; settings = config.normalize(next);
      updateControls(); apply(); status.textContent = labels.saved;
    },
    failed() {if (!disposed) status.textContent = labels.saveFailed;},
    dispose() {
      if (disposed) return;
      disposed = true; observer.disconnect(); scheme.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener('keydown', keyboard, true);
      document.removeEventListener('visibilitychange', apply); motion.removeEventListener('change', apply);
      for (const element of positioned) element.classList.remove('cglw-theme-positioned');
      clearAppearance(); host.remove(); style.remove();
    },
  };
};
