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
async function wideQuiet(){if(!await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)){console.log('FAIL wide',await p.textContent('#qh'))}}
await p.goto(U);await p.waitForTimeout(400);await shot('home');
const wide=async n=>ok('no sideways scroll '+n,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
for(const h of['practice','signs','guide']){await p.goto(U+'#'+h);await p.waitForTimeout(150);await wide(h);await shot(h,{fullPage:h==='guide'})}
// bank sanity across many builds
// mock: all correct
const right=()=>p.evaluate(()=>{const S=JSON.parse(localStorage['g1prep.v1']);const it=S.run.items[S.run.i];const q=it.id;let r;if(q[0]==='r'){const h=s=>{let h=5381;for(const c of s)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};const o=OFFICIAL.find(x=>'r:off'+h(x[0])===q);r=o?o[1][o[2]]:RULES.find(x=>'r:'+h(x[1])===q)[2]}else{const s=SIGNS.find(x=>x[0]===q.slice(2));r=q[0]==='v'?s[0]:s[2]}return {i:it.opts.indexOf(r),n:new Set(it.opts).size,q}});
await p.goto(U+'#home');await p.click('#mock');await shot('mock');let uniq=true;
for(let i=0;i<40;i++){const r=await right();if(r.i<0||r.n!==4){uniq=false;console.log(r)};await p.click(`[data-o="${r.i}"]`);if(i===12){await p.reload();ok('resumes after reload',await p.evaluate(()=>document.querySelector('.qtop span').textContent.includes('13 of 20')))}await p.click('#next')}
ok('every mock question has 4 distinct answers',uniq);ok('perfect mock passes',(await p.textContent('.result h2'))==='You passed'&&(await p.textContent('.scores')).includes('20/20'));
// mock 15/20 signs, 20 rules -> fail
await p.click('#again');for(let i=0;i<40;i++){const r=await right();await p.click(`[data-o="${i<5?(r.i+1)%4:r.i}"]`);await wideQuiet();await p.click('#next')}

ok('15 in signs fails',(await p.textContent('.result h2'))==='Not a pass yet');await shot('fail',{fullPage:true});
ok('5 missed saved',await p.evaluate(()=>Object.values(JSON.parse(localStorage['g1prep.v1']).q).filter(x=>x.m).length)===5);

for(let k=0;k<2;k++){await p.goto(U+'#practice');await p.click('[data-t=missed]');for(let i=0;i<5;i++){const r=await right();await p.click(`[data-o="${r.i}"]`);if(!i&&!k)await shot('why');await p.click('#next')}}
ok('missed clears after two right',await p.evaluate(()=>Object.values(JSON.parse(localStorage['g1prep.v1']).q).filter(x=>x.m).length)===0);

const seen=[];for(let k=0;k<3;k++){await p.goto(U+'#home');await p.click('#mock');await p.waitForSelector('.opt');seen.push(await p.evaluate(()=>JSON.parse(localStorage['g1prep.v1']).run.items.map(i=>i.id)))}
ok('3 mocks in a row share no question',new Set(seen.flat()).size===120);ok('mock signs all ask meaning',seen.flat().every(x=>x[0]!=='v'));
console.log('errors',errs);await b.close();process.exit(errs.length?1:process.exitCode)})().catch(e=>{console.log(e);process.exit(1)});