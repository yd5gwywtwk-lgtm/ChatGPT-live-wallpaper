# ChatGPT Live for Windows

ChatGPT Live is a local launcher for the ChatGPT Desktop app. It adds a silent startup animation in English or Vietnamese and a full-window video wallpaper. The wallpaper is drawn as an outline, fills with color, and then loops silently. The message composer uses a translucent blur, while the wallpaper behind the conversation stays sharp.

## Quick start on Windows

You need a Windows PC with **ChatGPT Desktop by OpenAI** from Microsoft Store. Open the app and sign in once before continuing. The download below includes a sample wallpaper. [Get ChatGPT Desktop](https://apps.microsoft.com/detail/9PLM9XGG6VKS)

1. **Download and unzip.** Get the ZIP from [GitHub Releases](https://github.com/yd5gwywtwk-lgtm/chatgpt-live-windows/releases). Right-click the ZIP and choose **Extract All**. Put the extracted folder somewhere you plan to keep it, such as **Documents**.
2. **Double-click `Preview.cmd`.** Your browser opens a local demo. In the intro, click **Grant Access**, then **Confirm Identity**. These buttons advance the animation. Wait for the sample wallpaper to appear. You can press **Esc** to skip the intro. Close the preview window when finished.
3. **Double-click `Start-ChatGPT.cmd`.** First, save anything you are typing in ChatGPT and quit the app completely. Use **Quit** from the app menu or system tray if closing the window leaves it running. Keep the main ChatGPT window visible until the intro appears. After the intro, open a conversation to check the wallpaper.

**Optional shortcut.** After step 3 works, double-click **`scripts\Install-Desktop-Icon.cmd`**. Use the **ChatGPT** icon on your desktop next time. Windows needs the launcher folder to stay in the same place.

**Go back to normal.** Use **`scripts\Restore-Desktop-Icon.cmd`** to undo the shortcut change, then quit ChatGPT and reopen it from **Start**. To turn off the effects for the current session, press **Ctrl+Alt+B**.

You can open **`START-HERE.txt`** in the extracted folder for the same quick start. If Windows hides file extensions, `Preview.cmd` may appear as **Preview**.

**Upgrade an existing installation.** Use the old folder’s restore shortcut command if you installed its desktop shortcut. Extract the new ZIP into a fresh folder. Copy over `intro-settings.json`, `theme-settings.json` if present, your `assets\goku-loop.mp4`, and any edited wallpaper settings. Run the new preview before installing the new shortcut.

## Customize the theme

After the intro completes, click the diamond-shaped button at the bottom right or press **Ctrl+Alt+T** to open Theme settings in ChatGPT Desktop or the local preview.

- **Enable theme** controls the interface styling. **Live wallpaper** separately controls the video and sketch layer. A new installation starts with the original interface and its live wallpaper enabled.
- Choose Original, Glass, Neon / Cyber, Minimal, Warm, or Frosted Dark. Edits to a preset are saved as Custom and applied immediately.
- Expand Composer, Frames & messages, Borders & effects, and Accent colors to adjust surfaces, opacity, glass blur, focus, message spacing, borders, glow, and colors. Background colors are configurable for both light and dark modes.
- In Performance & backup, enable Reduce motion to pause the moving gradient. The theme also respects the operating system's reduced-motion preference and pauses border animation while the window is hidden.
- Reset individual groups or the whole theme, or export and import a versioned JSON configuration. Unsupported schema versions are rejected and invalid individual fields use safe defaults. Importing or resetting the appearance keeps the current live wallpaper setting.

Wait for **Saved** after making changes. The launcher saves the theme to `theme-settings.json` in its own folder and restores it at the next launch. Preview and Desktop use the same file. Theme labels use the saved English or Vietnamese intro language.

Press **Ctrl+Alt+B** or run `Restore.cmd` to remove all injected effects, including the theme panel, from the current desktop session.

## Change the intro language

1. Double-click **`scripts\Set-Intro-Language.cmd`** in the launcher folder. The menu shows the current selection. English is the default.
2. Enter **1** for English or **2** for Vietnamese, then press Enter. The launcher saves the selection in `intro-settings.json` in the same folder. Press Enter without a number to leave it as it is.
3. If the browser preview is open, select **Replay intro**. For the desktop app, save any draft, quit ChatGPT completely, and reopen it with `Start-ChatGPT.cmd` or the installed shortcut. The intro uses the saved choice.

The setting applies to the intro in both the preview and ChatGPT Desktop. The preview's sample chat, the launcher messages, and this documentation use English. The ChatGPT app itself uses its own language setting.

To carry your choice to another PC, copy `intro-settings.json` into the new launcher folder or run the menu again there. For manual configuration, use `{"language":"en"}` or `{"language":"vi"}` in that file. If the file is missing or invalid, the intro uses English.

## Use your own MP4

**Desktop limit: 8 MiB (8,388,608 bytes) per MP4.** If a personal clip is larger, Desktop skips it and tries the included sample. Compress the clip as H.264, shorten the loop, or lower the resolution and relaunch. Preview streams the file separately and can play a larger clip. A successful preview alone does not confirm it fits the desktop limit.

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

**The sidebar video moves but the conversation is black.** Update the launcher, save your drafts, quit ChatGPT completely and reopen it with Start-ChatGPT.cmd. Press Ctrl+Alt+T to check that Live wallpaper is on. Switch between two conversations and bring the window back from the background. The video pauses while hidden and should resume when visible. Theme can remain off.

For a local regression check from the source checkout, run `node tests/wallpaper.mjs` with Node.js 22+ and Chrome installed. Set CGLW_CHROME to the Chrome executable if needed. This uses a temporary profile, the sample clip and a simulated desktop backing layer.

| Symptom | What to check |
| --- | --- |
| The preview opens but only the intro plays | Extract the entire ZIP to restore the sample wallpaper. If you added a personal video, check its name and format. Move it out of **assets** and select **Replay intro** to try the sample again. |
| The launcher cannot find a compatible Node.js runtime | Install Node.js 22 or later, make sure its `node.exe` is on `PATH`, and open a new launcher window. |
| The launcher says ChatGPT is already running | Save your work, quit the app completely, then start it again with `Start-ChatGPT.cmd`. |
| The app opens but the effects never appear | Keep the main ChatGPT window visible during startup. Check the last message in the launcher console or the end of `launcher.log` in the launcher folder. |
| The drawing is sparse or the first frame is black | Increase `frameTime` to a frame with visible detail, then replay the preview. Try a higher `strokeDensity` if the sketch still has too few lines. |
| The wallpaper disappears while ChatGPT is open | [Restart the wallpaper launcher](#wallpaper-disappears-while-chatgpt-is-open). |
| The wallpaper looks frozen | Check whether Windows is using reduced motion. The launcher honors that setting by skipping the intro and pausing the wallpaper. |
| The sweep or wallpaper stutters | Try a lower-resolution H.264 MP4 or a 30 fps encode. Replay in the browser first, then check how it runs in the desktop app. |
| The browser works but a pane stays opaque in the desktop app | Compare the app build on the two PCs. Desktop updates can change the layout markers used by the launcher. |
| You deleted the desktop shortcut by accident | Run `scripts\Install-Desktop-Icon.cmd` again from the same launcher folder. |
| The desktop shortcut stops working after you move the folder | Run `scripts\Restore-Desktop-Icon.cmd` from the moved folder to restore the original shortcut, then run `scripts\Install-Desktop-Icon.cmd` from the new permanent location. |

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

**Remote debugging stays open while ChatGPT is running.** Restore.cmd and Ctrl+Alt+B remove the wallpaper and interface effects only. To close the port opened with `--remote-debugging-port`, save drafts, quit ChatGPT completely from the Windows system tray, then reopen the regular app from Start.

1. Press `Ctrl+Alt+B` in ChatGPT or double-click `Restore.cmd` to remove the effects from the current session.
2. Run `scripts\Restore-Desktop-Icon.cmd` if you installed the launcher’s desktop shortcut. If the shortcut has since been changed, the tool preserves the backup in `local-state`.
3. Quit ChatGPT completely and open it normally from Start. This also closes the local debugging session.
4. Once the shortcut and normal startup are restored, you can remove the extracted launcher folder.

## Source and verification

The launcher rotates launcher.log before appending when it reaches 1 MiB. It retains one prior generation as launcher.log.1. Keep both files private.

| Files | Purpose |
| --- | --- |
| `scripts/` | Find the Store app and Node.js, verify the debugging listener, and manage the shortcut. |
| `src/controller.mjs` and `src/cdp.mjs` | Select the main desktop window and apply or restore the effects. |
| `src/boot-hud.js`, `src/renderer.js`, and `src/wallpaper-reveal.js` | Render the intro, wallpaper, and composer styling. |
| `src/theme-config.js`, `src/theme-labels.js`, and `src/theme-settings.mjs` | Theme presets, schema validation, translations, and persistent configuration. |
| `src/theme-styles.js` and `src/theme.js` | Central desktop selector map, isolated CSS, and live theme panel. |
| `Preview.cmd` and `src/preview-server.mjs` | Run the local browser preview using the same renderer and assets. |
| `tests/` | Verify target selection, intro settings, and the layout of the extracted ZIP. |

### Compatibility and local access

The launcher looks for Microsoft Store package `OpenAI.Codex` and prefers its bundled Node.js. If an update removes the runtime under `app/resources/cua_node/bin/node.exe`, the launcher uses a compatible `node.exe` from `PATH`. Changes to the package ID, `app/ChatGPT.exe`, or the desktop window's DOM selectors can still break startup or the visual effects. Development covered Windows x64 package `26.1201.5006.0`. Use the browser preview to check visual effects and the desktop app to verify integration with your installed build.

The launcher opens an Electron DevTools Protocol (CDP) port on `127.0.0.1`. Other processes on the same machine can potentially connect to it and interact with the ChatGPT session. The controller checks that the port belongs to the expected app and Windows account. `X-Goku-Token` protects the controller's restore endpoint only. On a shared machine, open ChatGPT normally from Start. To close the CDP port after using the launcher, quit ChatGPT completely, including from the system tray if needed. Keep `session.json`, `launcher.log`, and `local-state` on your machine.

### Build and verify a ZIP

Run these from the repository root with Node.js 22 or later and PowerShell. The build packages tracked files from the specified commit and includes the sample video.

```powershell
node --test
powershell.exe -NoProfile -File scripts/Build-Release.ps1 -Ref HEAD -Output chatgpt-live-windows-v1.0.0.zip
Expand-Archive chatgpt-live-windows-v1.0.0.zip -DestinationPath 'release check'
node tests/preview-smoke.mjs 'release check/chatgpt-live-windows'
```

Before publishing, extract the ZIP to a Windows path containing spaces. Run `Preview.cmd` and check the intro and sample video. Quit ChatGPT completely, run `Start-ChatGPT.cmd`, and verify the effect in a conversation. Run `Restore.cmd` and confirm the effect clears. Quit the app before reopening it from Start.

For a theme integration check, open Theme settings and try Glass and Neon with the video playing. Toggle wallpaper and theme independently, focus and type in the composer, open a different conversation, and change the app between light and dark modes. Verify user and assistant frames, code blocks, sidebar, and attachment controls. Change a setting, wait for Saved, restart from the launcher, and verify the change persists. Test Reduce motion and JSON export/import, then use Ctrl+Alt+B to verify cleanup. If a desktop update changes layout markers, update the selector map in `src/theme-styles.js`.

## Credits

ChatGPT Live is an unofficial appearance customization. The ChatGPT name and logo belong to OpenAI. The intro and sketch effects draw from Antigravity Custom Theme Mod, and the launcher is based on Goku Startup. [Antigravity Custom Theme Mod](https://github.com/furinamikuvn/antigravity-custom-theme-mod) · [Goku Startup](https://github.com/Cyrus-0704/codex-goku-startup-animation) · [Intro license notice](LICENSE.boot-hud.txt)

The included mountain wallpaper was generated for this project. The MIT terms in [LICENSE](LICENSE) cover the project's original contributions. The Boot HUD and reveal code keep their [separate MIT notice](LICENSE.boot-hud.txt).
