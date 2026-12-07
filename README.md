# ChatGPT Live for Windows

ChatGPT Live is a local launcher for the ChatGPT Desktop app. It adds a silent startup animation in English or Vietnamese and a full-window video wallpaper. The wallpaper is drawn as an outline, fills with color, and then loops silently. The message composer uses a translucent blur, while the wallpaper behind the conversation stays sharp.

## Requirements

- A Windows PC with **ChatGPT Desktop by OpenAI** installed from Microsoft Store. Open the app and sign in on that PC first. [Get ChatGPT Desktop](https://apps.microsoft.com/detail/9PLM9XGG6VKS)
- The launcher looks for the Windows package `OpenAI.Codex` and uses the Node.js runtime bundled with it. The project has no npm dependencies.
- An H.264 MP4 for the animated wallpaper. The Windows ZIP includes an example video and matching sketch settings. If you download just the source, supply your own MP4.

## Install on another Windows PC

1. **Download the launcher.** Choose **Code → Download ZIP** on GitHub and add a video as described below. A packaged Windows ZIP, when available under [Releases](../../releases), includes an example video. Anyone can download the source from this repository.
2. **Extract the ZIP.** In File Explorer, right-click the downloaded ZIP and select **Extract All**. Keep the extracted launcher folder somewhere permanent, such as `Documents\ChatGPT-Live`. Open that folder and check that you can see `Preview.cmd`, `Start-ChatGPT.cmd`, and the `assets` folder.
3. **Preview the effect.** Double-click `Preview.cmd`. In the browser, select **Grant Access**, then **Confirm Identity**, and wait for the logo and wallpaper reveal to finish. Open **Long conversation** to see the wallpaper behind the text and check the composer’s blur. **Replay intro** starts the preview again. Close the preview console to stop its local server.
4. **Try the real app.** Save any draft and quit ChatGPT completely. If closing the window leaves it running, use **Quit** from the app menu or tray when available. Double-click `Start-ChatGPT.cmd`, then leave the ChatGPT window visible while the launcher connects. After completing the intro, open a conversation and check the wallpaper, playback, and composer.
5. **Add the desktop shortcut.** Once the real app works on that PC, double-click `Install-Desktop-Icon.cmd`. The installer backs up an existing desktop `ChatGPT.lnk` when present and creates a shortcut to this launcher. On later launches, quit ChatGPT completely first and use **ChatGPT** on the desktop. Keep the launcher folder at its original path because the shortcut points to it.

The intro buttons advance the animation and request no permissions or sign-in details. `Enter` and `Space` also advance these screens. Press `Esc` or select **Skip** to go straight to the wallpaper. The preview is a local mock conversation. Its message field is only for checking readability.

## Change the intro language

1. Double-click **`Set-Intro-Language.cmd`** in the launcher folder. The menu shows the current selection. English is the default.
2. Enter **1** for English or **2** for Vietnamese, then press Enter. The launcher saves the selection in `intro-settings.json` in the same folder. Press Enter without a number to leave it as it is.
3. If the browser preview is open, select **Replay intro**. For the desktop app, save any draft, quit ChatGPT completely, and reopen it with `Start-ChatGPT.cmd` or the installed shortcut. The intro uses the saved choice.

The setting applies to the intro in both the preview and ChatGPT Desktop. The preview's sample chat, the launcher messages, and this documentation use English. The ChatGPT app itself uses its own language setting.

To carry your choice to another PC, copy `intro-settings.json` into the new launcher folder or run the menu again there. For manual configuration, use `{"language":"en"}` or `{"language":"vi"}` in that file. If the file is missing or invalid, the intro uses English.

## Use your own MP4

1. Make a copy of `assets\goku-loop.mp4` and `assets\goku-loop.json` if you want to keep the current pair.
2. Name the replacement video `goku-loop.mp4` and put it in `assets`. If Windows hides file extensions, turn on **View → Show → File name extensions** in File Explorer so you can check the exact name.
3. Open `assets\goku-loop.json` in Notepad and adjust the settings below. Save it as JSON. Choose a sharp frame with visible outlines, especially if the video begins with a fade from black.
4. Select **Replay intro** in the browser preview or quit and relaunch ChatGPT to load the new files. The video fills the window and may crop at the edges, depending on your screen and video aspect ratios.

| Setting | Accepted value | What it changes |
| --- | --- | --- |
| `strokeColor` | Six-digit hex color, such as `#E8EFFC` | Color of the drawn lines |
| `strokeWidth` | Number from `0.5` to `3` | Line thickness |
| `strokeDensity` | Number from `0.2` to `1.5` | How much detail the sketch includes |
| `frameTime` | Non-negative time in seconds | Video frame used to draw the sketch |

Example settings for a pale sketch sampled 1.5 seconds into the video.

```json
{
  "strokeColor": "#E8EFFC",
  "strokeWidth": 1,
  "strokeDensity": 1,
  "frameTime": 1.5
}
```

Keep a separate MP4 and JSON pair for each wallpaper if you want different styles. Missing or invalid JSON uses the default sketch settings. A very dark or low-detail frame may produce little or no outline.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The preview opens but only the intro plays | Check that the MP4 is at `assets\goku-loop.mp4`. If it is present, try an H.264 MP4 and use **Replay intro**. |
| The launcher says ChatGPT is already running | Save your work, quit the app completely, then start it again with `Start-ChatGPT.cmd`. |
| The app opens but the effects never appear | Keep the main ChatGPT window visible during startup. Check the last message in the launcher console or the end of `launcher.log` in the launcher folder. |
| The drawing is sparse or the first frame is black | Increase `frameTime` to a frame with visible detail, then replay the preview. Try a higher `strokeDensity` if the sketch still has too few lines. |
| The wallpaper looks frozen | Check whether Windows is using reduced motion. The launcher honors that setting by skipping the intro and pausing the wallpaper. |
| The sweep or wallpaper stutters | Try a lower-resolution H.264 MP4 or a 30 fps encode. Replay in the browser first, then check how it runs in the desktop app. |
| The browser works but a pane stays opaque in the desktop app | Compare the app build on the two PCs. Desktop updates can change the layout markers used by the launcher. |
| The desktop shortcut stops working after you move the folder | Move the folder back to its original path, restore the shortcut, then run `Install-Desktop-Icon.cmd` from the new permanent location. |

To check which desktop package is installed, run this read-only command in PowerShell:

```powershell
Get-AppxPackage -Name OpenAI.Codex | Select-Object Name, Version, Architecture
```

## Turn off the effects or remove the launcher

1. Press `Ctrl+Alt+B` in ChatGPT or double-click `Restore.cmd` to remove the effects from the current session.
2. Run `Restore-Desktop-Icon.cmd` if you installed the launcher’s desktop shortcut. If the shortcut has since been changed, the tool preserves the backup in `local-state`.
3. Quit ChatGPT completely and open it normally from Start. This also closes the local debugging session.
4. Once the shortcut and normal startup are restored, you can remove the extracted launcher folder.

## Source and verification

| Files | Purpose |
| --- | --- |
| `Launch.ps1`, `Verify-Port.ps1`, `controller.mjs`, `cdp.mjs` | Find the Windows app, verify its local debugging endpoint, and apply the effects to the main window. |
| `boot-hud.js`, `renderer.js`, `wallpaper-reveal.js` | Render the intro, draw and color the wallpaper, play the video, and style the composer. |
| `Preview.cmd`, `preview-server.mjs`, `index.html`, `preview.js`, `preview.css` | Run the local browser preview. |
| `Desktop-Shortcut.ps1`, `Install-Desktop-Icon.cmd`, `Restore-Desktop-Icon.cmd` | Install and restore the local shortcut. |

The launcher connects over `127.0.0.1` and verifies the Windows account and app process that own the listener. It leaves the installed app package intact. User data stays on the original machine. Keep the generated `session.json`, `launcher.log`, and `local-state` files local when moving the project to another PC.

The browser preview allows you to verify the intro, sketch, color reveal, silent playback, chat switching, and composer styling. The integration has been developed against the Windows x64 package `26.1201.5006.0`. The preview does not exercise the desktop startup path, so test the real app before installing its shortcut on each PC.

## Credits

ChatGPT Live is an unofficial appearance customization. The ChatGPT name and logo belong to OpenAI. The intro and sketch effects draw from Antigravity Custom Theme Mod, and the launcher is based on Goku Startup. [Antigravity Custom Theme Mod](https://github.com/furinamikuvn/antigravity-custom-theme-mod) · [Goku Startup](https://github.com/Cyrus-0704/codex-goku-startup-animation) · [Intro license notice](LICENSE.boot-hud.txt)
