const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'../dist/app'),tmp=require('os').tmpdir(),one='file://'+path.join(__dirname,'../dist/Ontario-G1-Prep.html');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';try{const d=fs.readFileSync(dir+f);r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(d)}catch{r.writeHead(404);r.end()}}).listen(+process.env.P);
const errs=[];const ok=(n,c)=>{if(!c)process.exitCode=1;console.log(c?'ok  ':'FAIL',n)};
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const shot=(n,o={})=>p.screenshot({path:`${tmp}/s-${n}.png`,...o});
const U='http://localhost:'+process.env.P+'/';
const wide=0;await p.goto(U);
await p.goto(U+'#signs');await p.fill('#find','merge');ok('search',await p.$$eval('.sc',x=>x.length)>=2);await p.fill('#find','');await p.click('#hide');await p.click('.sc');await shot('hide');
await p.goto(U+'#guide');await p.check('#chk2');await p.reload();ok('checklist saved',await p.isChecked('#chk2'));
await p.waitForTimeout(500);await p.goto(U);await p.waitForTimeout(500);srv.closeAllConnections();srv.close();await ctx.setOffline(true);
await p.goto(U).catch(()=>{});ok('opens offline',await p.locator('#mock').count()===1);await p.click('#mock');await p.waitForSelector('.opt');ok('mock works offline',await p.locator('.opt').count()===4);await ctx.setOffline(false);
const d=await b.newContext({viewport:{width:1280,height:850},colorScheme:'dark'});const f=await d.newPage();f.on('pageerror',e=>errs.push(e.message));await f.goto(one);await f.waitForTimeout(300);await f.screenshot({path:tmp+'/s-dark.png'});await f.goto(one+'#practice');await f.waitForTimeout(200);await f.screenshot({path:tmp+'/s-dprac.png'});
const l=await b.newContext({viewport:{width:1280,height:850}});const g=await l.newPage();await g.goto(one);await g.waitForTimeout(300);await g.screenshot({path:tmp+'/s-desk.png'});
console.log('errors',errs);await b.close();process.exit(errs.length?1:process.exitCode)})().catch(e=>{console.log(e);process.exit(1)});
