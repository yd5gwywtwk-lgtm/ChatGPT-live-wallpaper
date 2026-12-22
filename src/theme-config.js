/* Shared schema for the injected renderer, preview server and controller. */
(() => {
  const version = 1;
  const modes = ['none', 'solid', 'gradient', 'animated'];
  const surface = (light, dark, opacity, blur, radius, padding, border = 'solid') => ({
    light, dark, opacity, blur, radius, padding, border, width: 1, borderColor: '#8195ad', glow: 0,
  });
  const defaults = {
    version, enabled: false, wallpaperEnabled: true, preset: 'original',
    composer: {...surface('#f8fafc', '#24272e', 72, 12, 18, 0), saturation: 130, focus: true},
    user: {...surface('#edf2fa', '#273244', 70, 4, 14, 12), accentBar: false},
    assistant: {...surface('#ffffff', '#171d28', 36, 0, 14, 12), accentBar: false},
    effects: {speed: 12, reduced: false, scrim: 0, textShadow: 0, sync: true},
    accent: {primary: '#648eff', secondary: '#5eead4'},
  };
  const presets = {
    original: {},
    glass: {
      composer: {opacity: 42, blur: 24, saturation: 155, radius: 22, borderColor: '#9cb6d8', glow: 12},
      user: {opacity: 45, blur: 16, borderColor: '#9cb6d8'},
      assistant: {opacity: 28, blur: 10, borderColor: '#a7bdd9'}, effects: {scrim: 10},
    },
    neon: {
      composer: {light: '#e6edff', dark: '#101323', opacity: 78, blur: 14, border: 'animated', width: 2, glow: 32},
      user: {border: 'gradient', glow: 12, opacity: 65},
      assistant: {border: 'gradient', glow: 8, opacity: 48},
      effects: {speed: 15, scrim: 14}, accent: {primary: '#a78bfa', secondary: '#22d3ee'},
    },
    minimal: {
      composer: {opacity: 94, blur: 0, saturation: 100, radius: 8, borderColor: '#778393'},
      user: {opacity: 92, blur: 0, radius: 8, borderColor: '#778393'},
      assistant: {opacity: 75, blur: 0, radius: 8, borderColor: '#778393'}, effects: {sync: true, scrim: 8},
      accent: {primary: '#64748b', secondary: '#94a3b8'},
    },
    warm: {
      composer: {light: '#fff1db', dark: '#362b26', opacity: 80, borderColor: '#b28c68', radius: 20},
      user: {light: '#f5e3cc', dark: '#49382d', opacity: 76, borderColor: '#b28c68'},
      assistant: {light: '#fdf1e2', dark: '#302921', opacity: 64, border: 'none'},
      effects: {scrim: 18}, accent: {primary: '#d69e64', secondary: '#d4b996'},
    },
    frost: {
      composer: {light: '#ecf4ff', dark: '#101b2d', opacity: 80, blur: 20, borderColor: '#9eb8da', glow: 9},
      user: {light: '#ddeaff', dark: '#192b45', opacity: 78, borderColor: '#7792b8'},
      assistant: {light: '#eaf2fa', dark: '#122135', opacity: 65, borderColor: '#7792b8'},
      effects: {scrim: 22}, accent: {primary: '#7ca7e4', secondary: '#b0d9f7'},
    },
  };
  const number = (min, max) => ({type: 'number', min, max});
  const color = {type: 'color'};
  const bool = {type: 'boolean'};
  const surfaceFields = {
    light: color, dark: color, opacity: number(0, 100), blur: number(0, 30), radius: number(0, 32),
    padding: number(0, 24), border: {type: 'enum', values: modes}, width: number(0, 4),
    borderColor: color, glow: number(0, 50),
  };
  const {padding, ...composerFields} = surfaceFields;
  const fields = {
    composer: {...composerFields, saturation: number(50, 200), focus: bool},
    user: {...surfaceFields, accentBar: bool}, assistant: {...surfaceFields, accentBar: bool},
    effects: {speed: number(5, 40), reduced: bool, scrim: number(0, 60), textShadow: number(0, 15), sync: bool},
    accent: {primary: color, secondary: color},
  };
  function preset(name = 'original', wallpaperEnabled = true) {
    const result = structuredClone(defaults);
    if (typeof name !== 'string' || !Object.hasOwn(presets, name)) name = 'original';
    result.enabled = name !== 'original';
    result.wallpaperEnabled = wallpaperEnabled;
    result.preset = name;
    for (const [group, values] of Object.entries(presets[name])) Object.assign(result[group], values);
    return result;
  }
  function valid(value, rule) {
    if (rule.type === 'number') return typeof value === 'number' && Number.isFinite(value) && value >= rule.min && value <= rule.max;
    if (rule.type === 'color') return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
    if (rule.type === 'enum') return rule.values.includes(value);
    return typeof value === 'boolean';
  }
  function normalize(raw) {
    if (!raw || raw.version !== version || typeof raw !== 'object' || Array.isArray(raw)) return preset();
    const key = typeof raw.preset === 'string' && Object.hasOwn(presets, raw.preset) ? raw.preset : 'original';
    const result = preset(key);
    if (raw.preset === 'custom') result.preset = 'custom';
    for (const key of ['enabled', 'wallpaperEnabled']) if (valid(raw[key], bool)) result[key] = raw[key];
    for (const [group, rules] of Object.entries(fields)) {
      for (const [name, rule] of Object.entries(rules)) {
        const value = raw[group]?.[name];
        if (valid(value, rule)) result[group][name] = value;
      }
    }
    return result;
  }
  function parse(text) {
    const raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.version !== version) throw Error('Unsupported theme schema');
    return normalize(raw);
  }
  globalThis.CGLWThemeConfig = {version, fields, modes, presets: Object.keys(presets), preset, normalize, parse};
})();
