import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const origin='https://example.invalid';
const handlers={};
vm.runInNewContext(await readFile(new URL('../public/hors-connexion/sw.js',import.meta.url),'utf8'),{
 URL,Promise,Request,fetch:async()=> 'network',caches:{open:async()=>({match:async()=> 'offline static'})},self:{location:{origin},addEventListener:(name,fn)=>handlers[name]=fn}
});
function intercept(path,method='GET'){let response;handlers.fetch({request:{url:new URL(path,origin).href,method},respondWith:x=>response=x});return response;}
assert.equal(await intercept('/hors-connexion/index.html'),'offline static');
assert.equal(await intercept('/hors-connexion/audio.html'),'offline static');
assert.equal(intercept('/hors-connexion/reader.js?private=1'),undefined);
assert.equal(intercept('/hors-connexion/index.html','POST'),undefined);
assert.equal(intercept('/admin'),undefined);
assert.equal(intercept('https://external.invalid/hors-connexion/index.html'),undefined);
for(const file of ['../public/sw.js','../public/hors-connexion/sw.js'])assert.match(await readFile(new URL(file,import.meta.url),'utf8'),/shell-v1200/);
console.log('V11.0.1 : isolation du cache hors connexion, ressources publiques et version des caches vérifiées.');

const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
function luminance(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);}
const tones=[...css.matchAll(/--fayda-cover-(\d):(#\w{6})/g)];
assert.equal(tones.length,8);
for(const [,i,color] of tones)assert.ok((luminance('#F9EEE4')+0.05)/(luminance(color)+0.05)>=4.5,'Contraste couverture '+i);
console.log('8 contrastes texte/couverture vérifiés (ratio ≥ 4,5).');
