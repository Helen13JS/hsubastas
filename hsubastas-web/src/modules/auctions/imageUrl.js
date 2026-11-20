export function normalizeImageUrl(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  if (text.length > 2048 || /[\s\\]/.test(text)) throw new Error('INVALID_IMAGE_URL');
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname) throw new Error();
    return url.href;
  } catch { throw new Error('INVALID_IMAGE_URL'); }
}
