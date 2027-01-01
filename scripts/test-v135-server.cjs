// Test-only anonymous Supabase fixture. Never preload in production.
const original=global.fetch;
const textId="11111111-1111-4111-8111-111111111111",bookId="22222222-2222-4222-8222-222222222222";
const row={id:textId,title:"Poème SSR témoin",author:"Auteur de test",collection:"Al-Jamiu",edition:{book_id:bookId,book_title:"Ouvrage SSR témoin",position:1,audio_url:"https://audio.example.test/silence.wav",audio_cues:[{verse_id:"v1",start:0,end:.7},{verse_id:"v2",start:1,end:1.7}]},poem:{id:textId,title_ar:"مِثَالٌ",verses:[{id:"v1",position:1,arabic:"مِثَالٌ لِلاخْتِبَارِ",transliteration:"Mithāl test",translations:{fr:"Vers témoin"}},{id:"v2",position:2,arabic:"نُورٌ لِلاخْتِبَارِ",translations:{fr:"Deuxième vers témoin"}}]},first_arabic:"مِثَالٌ لِلاخْتِبَارِ",first_phonetic:"Mithāl test"};
global.fetch=async function(input,init){
 const url=new URL(typeof input==="string"?input:input instanceof URL?input.href:input.url);
 if(url.hostname!=="example.supabase.co")return original(input,init);
 const headers=new Headers(init?.headers||input?.headers);
 if(headers.get("authorization")!=="Bearer test-anon-key")throw Error("Fixture: access must be anonymous");
 const name=url.pathname.split("/").pop();let data=[];
 if(name==="fayda_heritage"){
  const id=url.searchParams.get("id"),book=url.searchParams.get("edition->>book_id");
  data=id&&id!=="eq."+textId||book&&book!=="eq."+bookId?[]:[row];
  if(headers.get("accept")?.includes("object"))data=data[0]??null;
 }
 if(name==="fayda_home_books_v10")data=[{id:bookId,kind:"book",title:"Ouvrage SSR témoin",author:"Auteur de test",collection:"Al-Jamiu",text_count:1}];
 if(name==="fayda_home_heritage_v994")data=[row];
 return new Response(JSON.stringify(data),{status:200,headers:{"content-type":"application/json"}});
};
