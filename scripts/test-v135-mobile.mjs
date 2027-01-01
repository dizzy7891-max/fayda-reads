import assert from "node:assert/strict";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]}:{})});
// Silent PCM, generated exclusively for the test; no recording or music is fetched.
const hz=8000,length=hz*4*2,wav=Buffer.alloc(44+length);
wav.write("RIFF");wav.writeUInt32LE(36+length,4);wav.write("WAVEfmt ",8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(length,40);
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
 const page=await ctx.newPage();let media=0;
 await ctx.route("https://audio.example.test/**",r=>{media++;const range=r.request().headers().range;const m=range?.match(/^bytes=(\d+)-(\d*)$/);if(m){const start=+m[1],end=m[2]?Math.min(+m[2],wav.length-1):wav.length-1;return r.fulfill({status:206,contentType:"audio/wav",headers:{"Accept-Ranges":"bytes","Content-Range":`bytes ${start}-${end}/${wav.length}`},body:wav.subarray(start,end+1)});}return r.fulfill({status:200,contentType:"audio/wav",headers:{"Accept-Ranges":"bytes"},body:wav});});
 await ctx.route("https://example.supabase.co/**",r=>r.fulfill({status:200,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","content-type":"application/json"},body:"[]"}));
 const base=process.env.TEST_BASE_URL||"http://127.0.0.1:3335",id="11111111-1111-4111-8111-111111111111";
 page.on("pageerror",e=>console.log("pageerror",e.message));
 await page.goto(base+"/texte/"+id);const panel=page.getByRole("region",{name:"Studio de récitation"});
 await panel.waitFor();assert.equal(media,0);
 const readBefore=await page.evaluate(()=>localStorage.getItem("fayda_v35_completed"));
 await panel.getByLabel("Vitesse").selectOption("1.5");await panel.getByLabel("Répétitions").selectOption("2");
 await panel.getByRole("button",{name:"Répéter une série"}).click();await panel.getByLabel("Au passage").focus();await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter");await panel.getByText("0:00 – 0:01",{exact:true}).waitFor({timeout:3000});
 await panel.getByRole("button",{name:"Démarrer la série"}).click();
 await panel.getByText("Répétition 1/2 · Segment 1/2").waitFor({timeout:3000});
 await panel.getByText(/Segment 2\/2/).waitFor({timeout:12000});
 await panel.getByText("Séance d’écoute terminée.").waitFor({timeout:12000});
 assert.equal(await page.evaluate(()=>localStorage.getItem("fayda_v35_completed")),readBefore);
 assert.ok(media>0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.reload();await panel.waitFor();assert.equal(await panel.getByLabel("Vitesse").inputValue(),"1.5");
 await page.setViewportSize({width:320,height:650});await page.evaluate(()=>localStorage.setItem("fayda-interface-v47","ar"));await page.reload();
 await page.getByRole("region",{name:"استوديو التلاوة"}).waitFor();
 assert.equal(await page.locator("html").getAttribute("dir"),"rtl");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log("V13.5 mobile : audio non préchargé, répétitions de deux passages, fin automatique, lecture non marquée, vitesse persistée et RTL 320px : OK.");
}finally{await browser.close();}
