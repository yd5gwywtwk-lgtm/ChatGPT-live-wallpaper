# Launcher troubleshooting

- If the demo plays instead of your clip, check the file size of assets/goku-loop.mp4. Desktop accepts up to 8 MiB. Shorten the loop or lower the resolution and export H.264 MP4 again. Preview uses a separate HTTP stream.
- If an older launcher error is missing, check launcher.log.1. The next rotation replaces this file.
- If saving preview settings returns 403, use the original preview tab and send JSON with application/json, optionally with a charset parameter. A different origin is rejected.
- After Restore.cmd or Ctrl+Alt+B, quit completely from the system tray and reopen normally from Start to close the debugging port.
