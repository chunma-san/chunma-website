import {safeMedia, safeURL, validRows, restoreLibrary, libraryMessage} from './library.mjs?v=20261205';
import {novels} from './novels.mjs?v=20261205';
import {parseRoute, tabRoutes} from './navigation.mjs?v=20261205';
import {publicRepositories} from './public-api.mjs?v=20261205';
const $ = selector => document.querySelector(selector);
const kinds = ['anime', 'manga'];
let projects = [], projectsStarted = false, tab = parseRoute(location.hash).tab || 'novel';
let localLibrary = restoreLibrary(null);
const publicLibrary = {anime: [], manga: []};
const publicState = {anime: 'idle', manga: 'idle'};
let storageWarning = '';
try { localLibrary = restoreLibrary(JSON.parse(localStorage.getItem('sanctuary-safe-library-v1'))); } catch {}
function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function renderProjects() {
  const query = $('#project-search').value.toLowerCase();
  const rows = projects.filter(p => (p.name + ' ' + (p.description || '') + ' ' + (p.language || '')).toLowerCase().includes(query));
  $('#project-count').textContent = rows.length + ' public projects';
  $('#project-grid').replaceChildren();
  for (const project of rows) {
    const link = node('a', undefined, 'project-card');
    link.href = safeURL(project.html_url); link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.append(node('h3', project.name), node('p', project.description || 'A public project. Explore the repository to learn more.'));
    const meta = node('div', undefined, 'project-meta');
    meta.append(node('span', project.language || 'Source'));
    if (project.fork) meta.append(node('span', 'Fork'));
    link.append(meta); $('#project-grid').append(link);
  }
  if (!rows.length) $('#project-grid').append(node('p', projects.length ? 'No projects match your search.' : 'No public projects to display.', 'muted'));
}
async function loadProjects() {
  if (projectsStarted) return;
  projectsStarted = true;
  let saved = false;
  $('#project-status').textContent = 'Loading public projects…';
  try {
    const response = await fetch('projects.json', {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error();
    projects = rows; saved = true; renderProjects();
  } catch {}
  try {
    projects = await publicRepositories(); renderProjects();
    $('#project-status').textContent = 'Live from GitHub · New public projects appear automatically.';
  } catch {
    $('#project-status').textContent = saved ? 'Showing the saved public-project directory. Live updates will retry on your next visit.' : 'Projects are temporarily unavailable. Open GitHub to browse the full list.';
  }
}
function renderLibrary() {
  const novel = tab === 'novel';
  $('#connect-open').hidden = novel;
  $('#library-cards').classList.toggle('novel-grid', novel);
  for (const button of document.querySelectorAll('[data-tab]')) {
    const selected = button.dataset.tab === tab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  $('#library-cards').replaceChildren(); $('#library-stats').replaceChildren();
  if (novel) {
    $('#library-empty').hidden = true; $('#library-stats').hidden = false; $('#library-retry').hidden = true;
    const count = node('span'); count.append(node('b', String(novels.length)), document.createTextNode('Novels')); $('#library-stats').append(count);
    for (const item of novels) {
      const card = node('a', undefined, 'media-card'); card.href = item.url; card.target = '_blank'; card.rel = 'noopener noreferrer';
      const cover = node('img'); cover.src = item.cover; cover.alt = item.title; cover.loading = 'lazy'; cover.width = 400; cover.height = 600;
      card.append(cover, node('h3', item.title), node('small', 'Read on Webnovel ↗')); $('#library-cards').append(card);
    }
    $('#library-status').textContent = ''; return;
  }
  const local = localLibrary[tab];
  const rows = local || publicLibrary[tab];
  $('#library-empty').hidden = rows.length > 0;
  $('#library-stats').hidden = !rows.length;
  $('#library-retry').hidden = publicState[tab] !== 'unavailable';
  const message = libraryMessage(publicState[tab], publicLibrary[tab].length);
  $('#library-empty-message').textContent = 'Open the connected profile, or import a MAL XML export here. All ratings and genres are included.';
  if (rows.length) {
    const total = rows.reduce((sum, row) => sum + row.progress, 0);
    for (const [value, label] of [[rows.length, tab === 'anime' ? 'Visible anime' : 'Visible manga'], [total, tab === 'anime' ? 'Episodes watched' : 'Chapters read']]) {
      const stat = node('span'); stat.append(node('b', String(value)), document.createTextNode(label)); $('#library-stats').append(stat);
    }
  }
  for (const row of rows) {
    const media = row.media, card = node('a', undefined, 'media-card');
    card.href = safeURL(media.url); card.target = '_blank'; card.rel = 'noopener noreferrer';
    const coverURL = safeURL(media.images?.webp?.large_image_url || media.images?.jpg?.large_image_url);
    if (coverURL) {
      const image = node('img'); image.src = coverURL; image.alt = media.title_english || media.title; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer'; image.width = 400; image.height = 600;
      image.addEventListener('error', () => image.replaceWith(node('div', 'Cover unavailable', 'cover-unavailable')), {once: true});
      card.append(image);
    } else card.append(node('div', 'Cover unavailable', 'cover-unavailable'));
    card.append(node('h3', media.title_english || media.title), node('small', row.status + ' · ' + row.progress + (tab === 'anime' ? ' episodes' : ' chapters')));
    $('#library-cards').append(card);
  }
  $('#library-status').textContent = (rows.length ? (local ? 'Local XML import' : 'Live AniList · @chunma') + ' · ' + rows.length + ' titles · All ratings and genres included.' : message) + storageWarning;
}
function selectTab(kind) { tab = kind; renderLibrary(); if (kind !== 'novel') void loadPublicLibrary(kind); }
const buttons = [...document.querySelectorAll('[data-tab]')];
for (const button of buttons) {
  button.onclick = () => { selectTab(button.dataset.tab); location.hash = tabRoutes[tab]; };
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = buttons.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].click(); buttons[next].focus();
  });
}
$('#project-search').addEventListener('input', renderProjects);
function pageOpened(page, kind) {
  if (page === 'projects') void loadProjects();
  if (page === 'library') selectTab(kind || 'novel');
}
document.addEventListener('archive-route', event => pageOpened(event.detail.page, event.detail.tab));
const initial = parseRoute(location.hash); pageOpened(initial.page, initial.tab); renderLibrary();
async function loadPublicLibrary(kind, retry = false) {
  if (publicState[kind] === 'loading' || (!retry && publicState[kind] !== 'idle')) return;
  publicState[kind] = 'loading'; renderLibrary();
  const query = 'query($type:MediaType!){MediaListCollection(userName:"chunma",type:$type){lists{entries{status progress media{id idMal title{romaji english native} siteUrl coverImage{large}}}}}}';
  try {
    const response = await fetch('https://graphql.anilist.co', {method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(12000), headers: {'Content-Type': 'application/json'}, body: JSON.stringify({query, variables: {type: kind.toUpperCase()}})});
    if (!response.ok) throw Error();
    const body = await response.json();
    const lists = body.data?.MediaListCollection?.lists;
    if (body.errors || !Array.isArray(lists)) throw Error();
    publicLibrary[kind] = validRows(lists.flatMap(list => list.entries).filter(entry => entry?.media).map(entry => ({media: {anilist_id: entry.media.id, mal_id: entry.media.idMal || entry.media.id, title: entry.media.title?.romaji || entry.media.title?.english || entry.media.title?.native, url: entry.media.siteUrl, images: {jpg: {large_image_url: entry.media.coverImage?.large}}}, progress: entry.progress, status: String(entry.status || 'In my list').replaceAll('_', ' ').toLowerCase()})));
    publicState[kind] = 'ready';
  } catch { publicState[kind] = 'unavailable'; }
  renderLibrary();
}
$('#library-retry').onclick = () => { if (tab !== 'novel') void loadPublicLibrary(tab, true); };
const dialog = $('#connect-dialog');
for (const id of ['connect-open', 'empty-connect']) $('#' + id).onclick = () => dialog.showModal();
function setMAL() {
  const username = $('#mal-user').value.trim();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(username)) return;
  try { localStorage.setItem('sanctuary-mal-user', username); } catch {}
  $('#mal-link').href = 'https://myanimelist.net/profile/' + encodeURIComponent(username);
  $('#mal-label').textContent = '@' + username;
}
$('#mal-user').addEventListener('change', setMAL);
let username = 'chu_n_ma';
try { const saved = localStorage.getItem('sanctuary-mal-user'); if (/^[a-zA-Z0-9_-]{1,80}$/.test(saved || '')) username = saved; } catch {}
$('#mal-user').value = username; setMAL();
let importController = null;
async function checkedFetch(url, signal) {
  for (let retry = 0; retry < 3; retry++) {
    const response = await fetch(url, {credentials: 'omit', signal: AbortSignal.any([signal, AbortSignal.timeout(12000)])});
    if (response.status === 429) { await delay(2500, signal); continue; }
    if (!response.ok) throw Error('Metadata unavailable');
    return (await response.json()).data;
  }
  throw Error('Service rate limit');
}
function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
    signal.addEventListener('abort', abort, {once: true});
  });
}
$('#cancel-import').onclick = () => importController?.abort();
$('#xml-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file || importController) return;
  if (file.size > 10 * 1024 * 1024) { $('#import-status').textContent = 'Please select an XML file smaller than 10 MB.'; event.target.value = ''; return; }
  importController = new AbortController();
  const {signal} = importController;
  $('#xml-file').disabled = true; $('#clear-library').disabled = true; $('#cancel-import').hidden = false;
  try {
    const source = await file.text(); signal.throwIfAborted();
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('This XML contains unsupported document declarations.');
    const xml = new DOMParser().parseFromString(source, 'application/xml');
    if (xml.querySelector('parsererror') || xml.documentElement?.localName !== 'myanimelist') throw Error('This is not a valid MAL XML export. Unzip the export first.');
    const kind = xml.querySelector('myanimelist > anime') ? 'anime' : xml.querySelector('myanimelist > manga') ? 'manga' : null;
    if (!kind) throw Error('No anime or manga entries were found.');
    const entries = [...xml.querySelectorAll('myanimelist > ' + kind)], accepted = [], seen = new Set();
    let checked = 0, unavailable = 0, metadataAvailable = true;
    setMAL();
    for (const entry of entries) {
      signal.throwIfAborted();
      const id = entry.querySelector(kind === 'anime' ? 'series_animedb_id' : 'manga_mangadb_id')?.textContent?.trim();
      if (!/^[1-9]\d*$/.test(id || '') || seen.has(id)) { checked++; continue; }
      seen.add(id);
      $('#import-status').textContent = 'Loading title metadata… ' + checked + ' / ' + entries.length + '. Keep the page open, or cancel to keep your previous library.';
      try {
        if (!metadataAvailable) throw Error('Metadata service unavailable');
        const media = await checkedFetch('https://api.jikan.moe/v4/' + kind + '/' + id + '/full', signal);
        if (!safeMedia(media)) throw Error();
        accepted.push({media, progress: Math.max(0, Number(entry.querySelector(kind === 'anime' ? 'my_watched_episodes' : 'my_read_chapters')?.textContent) || 0), status: entry.querySelector('my_status')?.textContent || 'In my list'});
      } catch (error) {
        signal.throwIfAborted(); unavailable++; metadataAvailable = false;
        const title = entry.querySelector(kind === 'anime' ? 'series_title' : 'manga_title')?.textContent?.trim();
        if (title) accepted.push({media: {mal_id: Number(id), title, url: 'https://myanimelist.net/' + kind + '/' + id}, progress: Math.max(0, Number(entry.querySelector(kind === 'anime' ? 'my_watched_episodes' : 'my_read_chapters')?.textContent) || 0), status: entry.querySelector('my_status')?.textContent || 'In my list'});
      }
      checked++;
      if (metadataAvailable && checked < entries.length) await delay(1100, signal);
    }
    if (!accepted.length) throw Error('No title metadata could be loaded. Your previous library has been kept. You can try the same file again.');
    // Do not discard previously imported entries when their metadata refresh fails.
    for (const row of accepted) { const previous = localLibrary[kind]?.find(old => old.media.mal_id === row.media.mal_id); if (!row.media.images && previous?.media.images) row.media.images = previous.media.images; }
    const ids = new Set(accepted.map(row => row.media.mal_id));
    localLibrary[kind] = validRows([...accepted, ...(localLibrary[kind] || []).filter(row => seen.has(String(row.media.mal_id)) && !ids.has(row.media.mal_id))]);
    storageWarning = '';
    try { localStorage.setItem('sanctuary-safe-library-v1', JSON.stringify(localLibrary)); }
    catch { storageWarning = ' Browser storage is unavailable or full; this import lasts for this visit only.'; }
    selectTab(kind); location.hash = tabRoutes[kind];
    $('#import-status').textContent = accepted.length + ' titles imported. ' + unavailable + ' titles used XML details or previous entries because public metadata was unavailable.' + storageWarning;
  } catch (error) { $('#import-status').textContent = signal.aborted ? 'Import cancelled. Your previous library has been kept.' : error.message || 'Import failed. Your previous library has been kept.'; }
  finally { importController = null; $('#xml-file').disabled = false; $('#xml-file').value = ''; $('#clear-library').disabled = false; $('#cancel-import').hidden = true; renderLibrary(); }
});
$('#clear-library').onclick = () => {
  localLibrary = restoreLibrary(null); storageWarning = '';
  try { localStorage.removeItem('sanctuary-safe-library-v1'); }
  catch { storageWarning = ' Browser storage could not be cleared; saved titles may return on your next visit.'; }
  $('#import-status').textContent = 'Local imports cleared for this visit. Public AniList lists remain connected.' + storageWarning;
  renderLibrary();
};
async function loadDiscordPresence() {
  const label = $('#discord-status'), states = {online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline'};
  try {
    const response = await fetch('https://api.lanyard.rest/v1/users/891081797318897715', {signal: AbortSignal.timeout(10000), cache: 'no-store', credentials: 'omit'});
    if (!response.ok) throw Error();
    const body = await response.json(), status = body.data?.discord_status;
    if (!body.success || body.data?.discord_user?.id !== '891081797318897715' || !Object.hasOwn(states, status)) throw Error();
    label.dataset.presence = status; label.textContent = states[status]; label.title = 'Discord presence via Lanyard · refreshes every 30 seconds';
  } catch { label.dataset.presence = 'unknown'; label.textContent = 'Status unavailable'; label.title = 'Discord presence could not be refreshed'; }
}
loadDiscordPresence();
setInterval(() => { if (!document.hidden) loadDiscordPresence(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadDiscordPresence(); });
