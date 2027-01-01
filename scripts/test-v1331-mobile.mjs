const {chromium:pw}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import assert from 'node:assert/strict';
const browser=await pw.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']}:{})});
try{
const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
const id='00000000-0000-4000-8000-000000000007',rid='00000000-0000-4000-8000-000000000099',textId='11111111-1111-4111-8111-111111111111';
const user={id,aud:'authenticated',role:'authenticated',email:'test@example.test',app_metadata:{provider:'email'},user_metadata:{},created_at:'2025-01-01T00:00:00Z',is_anonymous:false};
const exp=Math.floor(Date.now()/1000)+3600,enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const session={access_token:enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:id,role:'authenticated',exp})+'.fakesignature',refresh_token:'test',expires_at:exp,expires_in:3600,token_type:'bearer',user};
await ctx.addInitScript(s=>localStorage.setItem('sb-example-auth-token',JSON.stringify(s)),session);
let inserted=false,uploaded=false,seen=false;const calls=[];
const pic=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j/akAAAAASUVORK5CYII=','base64');
const report={id:rid,reporter_id:id,target_kind:'passage',target_id:textId,target_title:'Poème témoin',target_book_id:null,passage_id:'v1',passage_snapshot:{position:1,arabic:'اختبار'},reason:'arabic',detail:'Vérification du vers',source_reference:'Page 4',status:'pending',review_note:'',decision_note:'',created_at:new Date().toISOString(),review_started_at:null,decided_at:null};
const event={id:'00000000-0000-4000-8000-000000000088',report_id:rid,kind:'reviewing',note:'Vérification ouverte',source_reference:'',occurred_at:new Date().toISOString(),read_at:null,fayda_heritage_reports_v132:{target_title:'Poème témoin',reporter_id:id}};
await ctx.route('https://example.supabase.co/**',async r=>{
const req=r.request(),u=new URL(req.url()),method=req.method(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','content-type':'application/json','content-range':'0-0/1'};
if(method==='OPTIONS')return r.fulfill({status:200,headers});
calls.push([method,u.pathname]);
let data=[];
if(u.pathname.endsWith('/user'))data=user;
else if(u.pathname.includes('/storage/v1/object/')){
 if(method==='POST'){uploaded=true;assert.ok(req.postDataBuffer().length<810000);data={Key:'fayda-report-evidence-v133/'+rid+'.jpg'};}
 else return r.fulfill({status:200,headers:{...headers,'content-type':'image/png'},body:pic});
}else if(u.pathname.endsWith('/fayda_heritage_reports_v132')){
 if(method==='POST'){inserted=true;data={id:rid};}
 else data=[report];
}else if(u.pathname.endsWith('/fayda_report_events_v133')){
 if(method==='PATCH'){seen=true;data=[];}else data=[{...event,read_at:seen?new Date().toISOString():null}];
}
return r.fulfill({status:200,headers,body:JSON.stringify(data)});
});
const page=await ctx.newPage();page.setDefaultTimeout(20000);const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3330';
await page.goto(base+'/texte/'+textId);
await page.getByRole('button',{name:'Signaler une erreur sur ce vers',exact:true}).click();
assert.equal(calls.filter(([m,u])=>u.includes('fayda_report_events_v133')||u.includes('fayda_heritage_reports_v132')||u.includes('/storage/v1/object/')).length,0);
const d=page.getByRole('dialog');
await d.getByLabel('Erreur constatée et correction proposée').fill('Vérification du vers');
await d.getByLabel('Photo de référence (facultative)').setInputFiles({name:'page.png',mimeType:'image/png',buffer:pic});
await d.getByRole('button',{name:'Envoyer le signalement'}).click();
await d.getByText('Justificatif photographique joint.').waitFor();
assert.equal(inserted,true);assert.equal(uploaded,true);
await page.goto(base+'/signalements?rapport='+rid);
await page.getByRole('button',{name:'Historique éditorial'}).click();
await page.getByText('Vérification ouverte',{exact:true}).first().waitFor();
await page.getByRole('button',{name:'Justificatif photographique'}).click();
await page.getByRole('button',{name:'Afficher la photo jointe'}).click();
await page.getByAltText('Page de référence jointe au signalement').waitFor();
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await page.goto(base+'/communaute?onglet=inbox');
await page.getByRole('heading',{name:'Suivi des signalements'}).waitFor();
await page.getByRole('button',{name:'Marquer cette page comme lue'}).click();
await page.getByRole('button',{name:'Marquer cette page comme lue'}).waitFor({state:'hidden'});
assert.equal(seen,true);
// Réouverture de l'historique sans requête supplémentaire.
await page.goto(base+'/signalements?rapport='+rid);
await page.getByRole('button',{name:'Historique éditorial'}).click();
await page.getByText('Vérification ouverte',{exact:true}).first().waitFor();
const beforeHistory=calls.filter(([m,u])=>m==='GET'&&u.includes('fayda_report_events_v133')).length;
await page.getByRole('button',{name:'Masquer l’historique'}).click();
await page.getByRole('button',{name:'Historique éditorial'}).click();
await page.getByText('Vérification ouverte',{exact:true}).first().waitFor();
assert.equal(calls.filter(([m,u])=>m==='GET'&&u.includes('fayda_report_events_v133')).length,beforeHistory);
await page.setViewportSize({width:320,height:650});
await page.evaluate(()=>localStorage.setItem('fayda-interface-v47','ar'));
await page.reload();
await page.getByRole('heading',{name:'بلاغاتي'}).waitFor();
await page.getByRole('button',{name:'السجل التحريري'}).waitFor();
assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
const second=await ctx.newPage();
await second.goto(base+'/signalements');
await second.evaluate(()=>{localStorage.removeItem('sb-example-auth-token');const c=new BroadcastChannel('sb-example-auth-token');c.postMessage({event:'SIGNED_OUT',session:null});c.close();});
await page.getByRole('link',{name:'سجّل الدخول',exact:true}).waitFor();
assert.equal(await page.getByText('Poème témoin',{exact:true}).count(),0);
console.log('V13.3.1 : RTL 320px, cache historique et déconnexion inter-onglets : OK.');
console.log('V13.3 mobile simulé : soumission, compression, photo, historique, notifications, marquage lu et absence de requêtes avant action : OK.');
}finally{await browser.close();}
