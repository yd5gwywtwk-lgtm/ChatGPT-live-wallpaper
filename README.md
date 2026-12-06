# ChatGPT Live cho Windows

Launcher tùy biến giao diện cho ChatGPT Desktop trên Windows. Intro dùng biểu tượng ChatGPT và chạy tắt tiếng. Sau intro, nền trải toàn cửa sổ, vẽ nét rồi lên màu và phát MP4 lặp. Video hiển thị rõ phía sau tin nhắn. Ô nhập ở cuối cửa sổ có nền mờ trong suốt.

## Tải về

- **Cài trên máy khác** — Tải `ChatGPT-Live-Windows.zip` trong [Releases](../../releases), giải nén rồi mở thư mục `ChatGPT-Live`. Gói gồm các tệp chạy, MP4 cùng cấu hình nét vẽ và `HUONG-DAN.md`.
- **Lấy mã nguồn** — Chọn **Code → Download ZIP**, hoặc clone repo. Nếu dùng bản mã nguồn, chép MP4 H.264 bạn muốn dùng vào `assets/goku-loop.mp4`. Intro có thể xem trước khi thêm MP4.

## Thử và tạo shortcut

1. Cài phiên bản **ChatGPT Desktop của OpenAI** có ChatGPT và Codex rồi mở ứng dụng để đăng nhập. Launcher tìm gói `OpenAI.Codex` và dùng Node.js đi kèm gói. [Microsoft Store](https://apps.microsoft.com/detail/9PLM9XGG6VKS)
2. Giữ thư mục launcher ở một vị trí cố định, ví dụ `Documents\ChatGPT-Live`. Chạy **`Preview.cmd`** để xem thử trong trình duyệt. Đóng cửa sổ dòng lệnh của trình xem trước để dừng máy chủ xem thử.
3. Lưu bản nháp và **thoát hẳn ChatGPT**. Chạy **`Start-ChatGPT.cmd`**, đưa cửa sổ ChatGPT ra trước và chờ intro hoàn tất. Kiểm tra nền video và ô nhập trong một cuộc trò chuyện.
4. Khi đã kiểm tra ứng dụng trên máy đích, chạy **`Install-Desktop-Icon.cmd`**. Lần sau dùng shortcut **ChatGPT** trên Desktop. Shortcut trỏ tới thư mục launcher hiện tại.

Nếu cửa sổ vẫn chưa nhận hiệu ứng, hãy kiểm tra tên tệp MP4, mở ChatGPT qua `Start-ChatGPT.cmd` sau khi thoát hẳn ứng dụng, và đọc thông báo trong cửa sổ dòng lệnh của launcher.

## Đổi video và nét vẽ

Đặt MP4 H.264 vào `assets/goku-loop.mp4`. Sửa `assets/goku-loop.json` bằng trình soạn thảo văn bản để điều chỉnh nét cho từng video. Có thể lưu riêng một cặp MP4 và JSON cho mỗi video, rồi chép đè cặp muốn dùng vào `assets`. Khởi chạy lại để đọc cấu hình mới.

| Trường | Giá trị |
| --- | --- |
| `strokeColor` | Mã hex sáu ký tự, ví dụ `#E8EFFC` |
| `strokeWidth` | Hệ số độ dày từ `0.5` đến `3` |
| `strokeDensity` | Mật độ từ `0.2` đến `1.5` |
| `frameTime` | Vị trí lấy khung hình tính bằng giây. Chọn đoạn có hình rõ nếu phần đầu video tối. |

## Hoàn tác

| Thao tác | Tác dụng |
| --- | --- |
| `Esc` trong intro | Bỏ qua intro |
| `Ctrl+Alt+B` trong ứng dụng hoặc `Restore.cmd` | Gỡ hiệu ứng của phiên đang mở |
| `Restore-Desktop-Icon.cmd` | Hoàn tác shortcut trên Desktop bằng bản sao lưu được tạo trên máy đó |

Để trở về phiên ChatGPT thông thường, hoàn tác shortcut, thoát hẳn ứng dụng rồi mở lại từ Start.

## Mã nguồn và kiểm thử

- `Launch.ps1`, `controller.mjs`, `Verify-Port.ps1`, `cdp.mjs` phụ trách khởi chạy và kết nối với cửa sổ ứng dụng. Launcher dùng cổng gỡ lỗi chỉ lắng nghe trên `127.0.0.1`, xác minh tiến trình và tài khoản Windows trước khi kết nối.
- `boot-hud.js`, `renderer.js`, `wallpaper-reveal.js` điều khiển intro, lớp nền và hiệu ứng vẽ nét. `preview-server.mjs`, `preview.js`, `preview.css` và `index.html` tạo bản mô phỏng để thử trong trình duyệt.
- Bản phát hành đã được giải nén và kiểm tra trong sandbox Microsoft Edge với đúng video đi kèm. Kiểm tra bao gồm intro tắt tiếng, nét vẽ, lên màu, phát lặp, chuyển cuộc trò chuyện, ô nhập mờ và hoàn tác. Video của lần kiểm tra nằm cùng gói ZIP trong [Releases](../../releases). Khả năng hoạt động trong ứng dụng thật phụ thuộc phiên bản ChatGPT Desktop trên máy đích.

## Nguồn tham khảo

Đây là tùy biến cá nhân cho ChatGPT Desktop. Biểu tượng ChatGPT thuộc OpenAI. Intro và hiệu ứng vẽ nền có phần dựa trên Antigravity Custom Theme Mod. Launcher dựa trên Goku Startup. [Antigravity Custom Theme Mod](https://github.com/furinamikuvn/antigravity-custom-theme-mod) · [Goku Startup](https://github.com/Cyrus-0704/codex-goku-startup-animation) · [Giấy phép phần intro](LICENSE.boot-hud.txt)
