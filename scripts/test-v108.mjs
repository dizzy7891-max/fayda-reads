import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){try{return next(specifier,context);}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND'&&specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier))return next(specifier+'.ts',context);throw e;}}});
const {chapterCards,homeShelves,railHref}=await import('../lib/home-chapters.ts');
const {bookContents}=await import('../lib/book-contents.ts');
const book={id:'jamiu',kind:'book',title:"Jâmi'u Jawâmi' ad-Dawâwîn",collection:'Al-Jamiu',author:'Auteur',text_count:197};
const titles=["Jabr al-Kasr fî Madhi Chafî'i Yawm al-Hashr","Tuhfat Atyab al-Anfâs fî Madhi al-Qutb Sîdî Abî al-'Abbâs","Jalâ' as-Sudûr fî Madhi ach-Chuyûkh al-Buhûr wa Marâthîhim","Nawâdir al-Hikam li-Sâhib Jâmi' al-Kalim wa Wasâyâ al-Murîdîn","Miftâh al-'Atiyyah fî al-Istighâthât bi-Khayr al-Bariyyah","Al-Kibrît al-Ahmar fî at-Tawassul bi-Awâ'il as-Suwar","Tayyib al-Anfâs fî Madâ'ih al-Khatm Abî al-'Abbâs"];
const totals=[60,35,14,16,19,24,29];
const sections=[],rows=[],placements=[];
for(let i=0;i<7;i++){
 const id='c'+i,base={book_id:'jamiu',title_ar:'',status:'published',source_reference:'test',position:i+1,depth:0};
 sections.push({...base,id,parent_id:null,kind:'chapter',title:titles[i]});
 sections.push({...base,id:'s'+i,parent_id:id,kind:'section',title:'Section '+i,depth:1,position:1});
 for(let j=0;j<totals[i];j++){
  const rid=id+'t'+j;rows.push({id:rid,title:'Texte '+rid,author:'Auteur',collection:'Al-Jamiu',edition:{book_id:'jamiu',position:j+1}});
  placements.push({corpus_id:rid,book_id:'jamiu',section_id:'s'+i});
 }
}
sections.push({...sections[0],id:'draft',status:'draft'}, {...sections[0],id:'empty'}, {...sections[0],id:'provisional',kind:'section'});
assert.equal(rows.length,197);
const cards=chapterCards(book,{rows,sections:sections.reverse(),placements});
assert.equal(cards.length,7);assert.deepEqual(cards.map(c=>c.text_count),totals);assert.ok(cards.every(c=>c.shortArabic&&c.shortTitle.length<c.title.length));
assert.equal(railHref(cards[0]),'/ouvrage/jamiu?rubrique=c0#sommaire');
for(let i=0;i<7;i++)assert.equal(bookContents(rows,sections,placements,'','section:c'+i).shown.length,totals[i]);
const diwan={...book,id:'diwan',collection:'Dawâwîn as-Sitta',title:'Taysīr al-Wuṣūl'};
assert.deepEqual(chapterCards(diwan,{rows,sections,placements}),[]);
const shelves=homeShelves([book,diwan],{jamiu:cards});
assert.equal(shelves[0].cards[0].id,'diwan');assert.equal(shelves[1].cards.length,7);assert.equal(shelves[1].whole.id,'jamiu');
assert.equal(homeShelves([book],{})[0].cards[0].id,'jamiu');
console.log('V10.8 : sept chapitres, 197 textes, filtres, exclusions et repli vérifiés.');
