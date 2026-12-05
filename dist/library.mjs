// Structural validation only: adult ratings and genres are not filtered.
export function safeMedia(media, type) {
  return !!media && Number.isInteger(media.mal_id) && media.mal_id > 0 && typeof media.title === 'string' && !!media.title.trim();
}
export function safeURL(url) { try { const u = new URL(url); const hosts = ['github.com', 'myanimelist.net', 'cdn.myanimelist.net','anilist.co','s4.anilist.co']; return u.protocol === 'https:' && hosts.includes(u.hostname) && !u.username && !u.password && (!u.port || u.port === '443') ? u.href : ''; } catch { return ''; } }

export function validRows(rows) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  return rows.filter(row => {
    if (!safeMedia(row?.media)) return false;
    const key = Number.isInteger(row.media.anilist_id) && row.media.anilist_id > 0 ? 'anilist:' + row.media.anilist_id : 'mal:' + row.media.mal_id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(row => ({...row, progress: Number.isFinite(Number(row.progress)) ? Math.max(0, Number(row.progress)) : 0}));
}

export function restoreLibrary(value) {
  const result = {anime: null, manga: null};
  for (const kind of Object.keys(result)) {
    if (Array.isArray(value?.[kind]) && value[kind].length) {
      const rows = validRows(value[kind]);
      if (rows.length) result[kind] = rows;
    }
  }
  return result;
}

export function libraryMessage(state, count) {
  if (state === 'loading') return 'Loading the public AniList list for @chunma…';
  if (state === 'unavailable') return 'The AniList list is private or unavailable. It will be checked again on your next visit, or you can retry now. Profile links remain connected. MAL lists can be imported as XML.';
  if (state === 'ready' && !count) return 'The public AniList list is empty. You can also import a MAL XML export in this browser.';
  return '';
}
