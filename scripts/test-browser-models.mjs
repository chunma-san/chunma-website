import assert from 'node:assert/strict';
import {parseRoute,tabRoutes} from '../dist/navigation.mjs';
import {restoreLibrary,validRows,libraryMessage,safeURL} from '../dist/library.mjs';
for(const [hash,page,tab] of [['','home',null],['#library','library','novel'],['#anime','library','anime'],['#manga','library','manga'],['#novels','library','novel'],['#%','index',null],['#missing','index',null],['#projects','projects',null]]) {
 assert.equal(parseRoute(hash).page,page); assert.equal(parseRoute(hash).tab,tab);
}
for(const [tab,route] of Object.entries(tabRoutes))assert.equal(parseRoute('#'+route).tab,tab);
const item={media:{mal_id:1,title:'Example'},progress:-2,status:'watching'};
const library=restoreLibrary({anime:[null,{},item,item],manga:'invalid'});
assert.equal(library.anime.length,1);assert.equal(library.anime[0].progress,0);assert.equal(library.manga,null);
assert.equal(restoreLibrary(null).anime,null);assert.deepEqual(validRows('invalid'),[]);
assert.match(libraryMessage('unavailable',0),/private or unavailable/);assert.match(libraryMessage('loading',0),/Loading/);assert.match(libraryMessage('ready',0),/empty/);
assert.equal(safeURL('javascript:alert(1)'),'');assert.equal(safeURL('https://anilist.co@evil.example/'),'');
console.log('Route recovery, tab round trips, saved library validation and private-list states passed');

const distinct=[{media:{anilist_id:100001,mal_id:42,title:'MAL-linked title'},progress:1},{media:{anilist_id:42,mal_id:42,title:'AniList-only title'},progress:2}];
assert.equal(validRows([...distinct,distinct[0]]).length,2);
assert.equal(validRows(distinct).reduce((sum,row)=>sum+row.progress,0),3);
console.log('Independent AniList and MAL ID namespaces preserved');
