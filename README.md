# ChatGPT Live for Windows

ChatGPT Live is a local launcher for the ChatGPT Desktop app. It adds a silent startup animation in English or Vietnamese and a full-window video wallpaper. The wallpaper is drawn as an outline, fills with color, and then loops silently. The message composer uses a translucent blur, while the wallpaper behind the conversation stays sharp.

## Quick start on Windows

You need a Windows PC with **ChatGPT Desktop by OpenAI** from Microsoft Store. Open the app and sign in once before continuing. The download below includes a sample wallpaper. [Get ChatGPT Desktop](https://apps.microsoft.com/detail/9PLM9XGG6VKS)

1. **Download and unzip.** [Download ZIP](https://github.com/yd5gwywtwk-lgtm/chatgpt-live-windows/archive/refs/heads/main.zip). Right-click the ZIP and choose **Extract All**. Put the extracted folder somewhere you plan to keep it, such as **Documents**.
2. **Double-click `Preview.cmd`.** Your browser opens a local demo. In the intro, click **Grant Access**, then **Confirm Identity**. These buttons advance the animation. Wait for the sample wallpaper to appear. You can press **Esc** to skip the intro. Close the preview window when finished.
3. **Double-click `Start-ChatGPT.cmd`.** First, save anything you are typing in ChatGPT and quit the app completely. Use **Quit** from the app menu or system tray if closing the window leaves it running. Keep the main ChatGPT window visible until the intro appears. After the intro, open a conversation to check the wallpaper.

**Optional shortcut.** After step 3 works, double-click **`Install-Desktop-Icon.cmd`**. Use the **ChatGPT** icon on your desktop next time. Windows needs the launcher folder to stay in the same place.

**Go back to normal.** Use **`Restore-Desktop-Icon.cmd`** to undo the shortcut change, then quit ChatGPT and reopen it from **Start**. To turn off the effects for the current session, press **Ctrl+Alt+B**.

You can open **`START-HERE.txt`** in the extracted folder for the same quick start. If Windows hides file extensions, `Preview.cmd` may appear as **Preview**.

## Change the intro language

1. Double-click **`Set-Intro-Language.cmd`** in the launcher folder. The menu shows the current selection. English is the default.
2. Enter **1** for English or **2** for Vietnamese, then press Enter. The launcher saves the selection in `intro-settings.json` in the same folder. Press Enter without a number to leave it as it is.
3. If the browser preview is open, select **Replay intro**. For the desktop app, save any draft, quit ChatGPT completely, and reopen it with `Start-ChatGPT.cmd` or the installed shortcut. The intro uses the saved choice.

The setting applies to the intro in both the preview and ChatGPT Desktop. The preview's sample chat, the launcher messages, and this documentation use English. The ChatGPT app itself uses its own language setting.

To carry your choice to another PC, copy `intro-settings.json` into the new launcher folder or run the menu again there. For manual configuration, use `{"language":"en"}` or `{"language":"vi"}` in that file. If the file is missing or invalid, the intro uses English.

## Use your own MP4

1. Open the **assets** folder. Copy your H.264 MP4 there and name it **`goku-loop.mp4`**. If Windows hides file endings, select **View → Show → File name extensions** in File Explorer to check the exact name.
2. Select **Replay intro** in the preview, or quit ChatGPT and start it again with the launcher. Your MP4 takes priority. To go back to the sample wallpaper, move your `goku-loop.mp4` out of **assets**.

### Optional sketch settings

Open `assets\goku-loop.json` in Notepad to adjust the sketch. Choose a sharp frame with visible outlines, especially if the video begins with a fade from black. The video fills the window and may crop at the edges.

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
| The preview opens but only the intro plays | Extract the entire ZIP to restore the sample wallpaper. If you added a personal video, check its name and format. Move it out of **assets** and select **Replay intro** to try the sample again. |
| The launcher says ChatGPT is already running | Save your work, quit the app completely, then start it again with `Start-ChatGPT.cmd`. |
| The app opens but the effects never appear | Keep the main ChatGPT window visible during startup. Check the last message in the launcher console or the end of `launcher.log` in the launcher folder. |
| The drawing is sparse or the first frame is black | Increase `frameTime` to a frame with visible detail, then replay the preview. Try a higher `strokeDensity` if the sketch still has too few lines. |
| The wallpaper disappears while ChatGPT is open | [Restart the wallpaper launcher](#wallpaper-disappears-while-chatgpt-is-open). |
| The wallpaper looks frozen | Check whether Windows is using reduced motion. The launcher honors that setting by skipping the intro and pausing the wallpaper. |
| The sweep or wallpaper stutters | Try a lower-resolution H.264 MP4 or a 30 fps encode. Replay in the browser first, then check how it runs in the desktop app. |
| The browser works but a pane stays opaque in the desktop app | Compare the app build on the two PCs. Desktop updates can change the layout markers used by the launcher. |
| You deleted the desktop shortcut by accident | Run `Install-Desktop-Icon.cmd` again from the same launcher folder. |
| The desktop shortcut stops working after you move the folder | Run `Restore-Desktop-Icon.cmd` from the moved folder to restore the original shortcut, then run `Install-Desktop-Icon.cmd` from the new permanent location. |

To check which desktop package is installed, run this read-only command in PowerShell:

```powershell
Get-AppxPackage -Name OpenAI.Codex | Select-Object Name, Version, Architecture
```

### Wallpaper disappears while ChatGPT is open

ChatGPT Live checks that its local connection still belongs to the ChatGPT Desktop app. If this check fails, the launcher can stop and remove the wallpaper while ChatGPT stays open.

1. Save anything you are typing. In the ChatGPT menu, choose **Quit**. If ChatGPT stays open, look for its icon in the Windows system tray next to the clock, right-click it, and choose **Quit** there.
2. Open the folder you extracted, double-click **`Start-ChatGPT.cmd`**, and keep ChatGPT visible. Complete the intro, then open a conversation and check that the wallpaper loops.
3. If the wallpaper disappears again, double-click **`Preview.cmd`** to check whether the same video plays in the browser. Open **`launcher.log`** from the launcher folder in Notepad. If you ask for help, include the last error and say whether the preview worked. Keep `session.json` private.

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

The included mountain wallpaper was generated for this project.
