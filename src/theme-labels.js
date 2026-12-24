/* Theme labels follow the launcher language setting. */
(() => {
  const en = {
    title: 'Theme', close: 'Close theme settings', open: 'Open theme settings (Ctrl+Alt+T)',
    enabled: 'Enable theme', wallpaperEnabled: 'Live wallpaper', preset: 'Preset', custom: 'Custom',
    original: 'Original', glass: 'Glass', neon: 'Neon / Cyber', minimal: 'Minimal', warm: 'Warm', frost: 'Frosted Dark',
    composer: 'Composer', frames: 'Frames & messages', user: 'Your messages', assistant: 'AI responses',
    effects: 'Borders & effects', accent: 'Accent colors', backup: 'Performance & backup',
    light: 'Background (light mode)', dark: 'Background (dark mode)', opacity: 'Background opacity',
    blur: 'Glass blur', radius: 'Corner radius', padding: 'Padding', saturation: 'Saturation',
    border: 'Border mode', none: 'None', solid: 'Solid', gradient: 'Static gradient', animated: 'Moving gradient',
    width: 'Border width', borderColor: 'Border color', glow: 'Glow intensity', focus: 'Focus highlight', accentBar: 'Side accent',
    speed: 'Gradient cycle', reduced: 'Reduce motion', scrim: 'Background overlay', textShadow: 'Text shadow',
    sync: 'Style supporting surfaces', primary: 'Primary accent', secondary: 'Secondary accent',
    reset: 'Reset group', resetAll: 'Reset theme', export: 'Export JSON', import: 'Import JSON',
    pending: 'Saving…', saved: 'Saved', saveFailed: 'Unable to save; retrying', imported: 'Theme imported',
    invalid: 'Invalid or unsupported theme JSON', motion: 'System reduced motion is respected.',
  };
  const vi = {
    title: 'Giao diện', close: 'Đóng cài đặt giao diện', open: 'Mở cài đặt giao diện (Ctrl+Alt+T)',
    enabled: 'Bật Theme', wallpaperEnabled: 'Hình nền động', preset: 'Mẫu giao diện', custom: 'Tùy chỉnh',
    original: 'Nguyên bản', glass: 'Kính mờ', neon: 'Neon / Cyber', minimal: 'Tối giản', warm: 'Dịu mắt / Ấm', frost: 'Kính lạnh tối',
    composer: 'Thanh chat', frames: 'Khung & tin nhắn', user: 'Tin nhắn của bạn', assistant: 'Phản hồi AI',
    effects: 'Viền & hiệu ứng', accent: 'Màu nhấn', backup: 'Hiệu năng & sao lưu',
    light: 'Nền (chế độ sáng)', dark: 'Nền (chế độ tối)', opacity: 'Độ đục của nền',
    blur: 'Độ mờ kính', radius: 'Bo góc', padding: 'Khoảng đệm', saturation: 'Độ bão hòa',
    border: 'Chế độ viền', none: 'Không viền', solid: 'Đơn sắc', gradient: 'Chuyển sắc tĩnh', animated: 'Chuyển sắc động',
    width: 'Độ dày viền', borderColor: 'Màu viền', glow: 'Cường độ sáng', focus: 'Làm nổi bật khi nhập', accentBar: 'Vạch nhấn bên cạnh',
    speed: 'Chu kỳ chuyển sắc', reduced: 'Giảm chuyển động', scrim: 'Lớp phủ nền', textShadow: 'Bóng chữ',
    sync: 'Đồng bộ khung phụ', primary: 'Màu nhấn chính', secondary: 'Màu nhấn phụ',
    reset: 'Đặt lại nhóm', resetAll: 'Đặt lại Theme', export: 'Xuất JSON', import: 'Nhập JSON',
    pending: 'Đang lưu…', saved: 'Đã lưu', saveFailed: 'Chưa lưu được; đang thử lại', imported: 'Đã nhập Theme',
    invalid: 'JSON giao diện không hợp lệ hoặc không được hỗ trợ', motion: 'Tôn trọng cài đặt giảm chuyển động của hệ thống.',
  };
  globalThis.CGLWThemeLabels = {en, vi};
})();
