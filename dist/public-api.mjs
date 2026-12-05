let repositories;
export async function githubRows(path) {
  const response = await fetch('https://api.github.com' + path, {credentials: 'omit', signal: AbortSignal.timeout(12000)});
  if (!response.ok) throw Error('GitHub temporarily unavailable');
  if (response.status === 204) return [];
  const rows = await response.json();
  if (!Array.isArray(rows)) throw Error('Unexpected GitHub response');
  return rows;
}
export function publicRepositories() {
  if (!repositories) repositories = (async () => {
    const all = [];
    for (let page = 1; page <= 10; page++) {
      const rows = await githubRows('/users/chunma-san/repos?type=owner&sort=updated&per_page=100&page=' + page);
      all.push(...rows.filter(row => !row.private && row.owner?.login?.toLowerCase() === 'chunma-san'));
      if (rows.length < 100) return all;
    }
    throw Error('Repository directory truncated');
  })().catch(error => { repositories = null; throw error; });
  return repositories;
}
