/**
 * Validasi tautan file Google Drive dan ambil ID file-nya.
 * Hanya menerima tautan file (bukan folder) dari https://drive.google.com.
 */
export function driveFileId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') return null;
    const id = url.pathname.match(/^\/file\/d\/([\w-]+)(?:\/|$)/)?.[1]
      || (['/open', '/uc'].includes(url.pathname) ? url.searchParams.get('id') : null);
    return id && /^[\w-]+$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
