import {open} from 'node:fs/promises';
import {join} from 'node:path';

// The managed app receives its MP4 inside a CDP script, unlike the HTTP preview.
export const maxVideoBytes = 8 * 1024 * 1024;

export async function readWallpaper(root, files, language) {
  let videoWarning;
  for (const path of Object.values(files)) {
    let file;
    try {
      file = await open(join(root, path), 'r');
      const {size} = await file.stat();
      if (size > maxVideoBytes) {
        videoWarning = language === 'vi'
          ? 'Video vượt 8 MiB. Hãy nén MP4 H.264 xuống tối đa 8 MiB rồi mở lại launcher.'
          : 'Video exceeds 8 MiB. Compress the H.264 MP4 to 8 MiB or less, then reopen the launcher.';
        continue;
      }
      if (!size) continue;
      // The file may grow during a copy. Read only the size checked on this handle.
      const bytes = Buffer.alloc(size);
      let offset = 0;
      while (offset < size) {
        const {bytesRead} = await file.read(bytes, offset, size - offset, offset);
        if (!bytesRead) break;
        offset += bytesRead;
      }
      if (offset !== size) continue;
      console.log('Using wallpaper: ' + path);
      return {videoBase64:bytes.toString('base64'), videoWarning};
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn('Cannot read wallpaper. Check access to the assets folder and try again.');
    } finally {
      await file?.close();
    }
  }
  console.warn('No usable wallpaper. Extract the full ZIP or add an H.264 MP4 under assets.');
  return {videoWarning};
}
