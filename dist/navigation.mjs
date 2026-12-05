const tabs = {novels: 'novel', anime: 'anime', manga: 'manga'};
const pages = new Set(['home', 'index', 'about', 'connections', 'terminal', 'projects', 'github-activity']);
export const tabRoutes = {novel: 'novels', anime: 'anime', manga: 'manga'};

export function parseRoute(fragment) {
  let name;
  try { name = decodeURIComponent(fragment.replace(/^#/, '') || 'home'); }
  catch { name = 'index'; }
  if (name === 'library') name = 'novels';
  if (Object.hasOwn(tabs, name)) return {name, page: 'library', tab: tabs[name]};
  if (!pages.has(name)) name = 'index';
  return {name, page: name, tab: null};
}
