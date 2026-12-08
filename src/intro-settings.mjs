export const introSettingsFile = 'intro-settings.json';

export function parseIntroLanguage(text) {
  const settings = JSON.parse(text.replace(/^\uFEFF/, ''));
  return settings?.language === 'vi' ? 'vi' : 'en';
}
