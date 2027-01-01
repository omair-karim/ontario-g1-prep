const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'../docs'),tmp=require('os').tmpdir(),one='file://'+path.join(__dirname,'../dist/Ontario-G1-Prep.html');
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
const right=()=>p.evaluate(()=>{const S=JSON.parse(localStorage['g1prep.v1']);const it=S.run.items[S.run.i];const q=it.id;let r;if(q[0]==='r'){const h=s=>{let h=5381;for(const c of s)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};const o=OFFICIAL.find(x=>'r:off'+h(x[0])===q);r=o?o[1][o[2]]:RULES.find(x=>'r:'+h(x[1])===q)[2]}else{const s=SIGNS.find(x=>x[0]===q.slice(2));r=q[0]==='v'?s[0]:s[2]}return {i:it.opts.indexOf(r),n:new Set(it.opts).size,q}});
let bad=0;for(const t of await (async()=>{await p.goto(U+'#practice');return (await p.$$eval('.list [data-t]',b=>b.map(x=>x.dataset.t))).filter((_,i)=>i%2===+process.env.H)})()){await p.goto(U+'#practice');await p.click(`.list [data-t="${t}"]`);const n=await p.evaluate(()=>JSON.parse(localStorage['g1prep.v1']).run.items.length);for(let i=0;i<n;i++){const r=await right();if(r.i<0||r.n!==4){bad++;console.log(t,r)}await p.keyboard.press(String((i%4)+1));if(i%9===0)await wideQuiet();await p.keyboard.press('ArrowRight')}if(!(await p.textContent('.result h2')).includes(`of ${n}`)){bad++;console.log('no result',t)}}
if(process.env.H==='0'){await p.goto(U+'#practice');await p.click('[data-t=off]');await p.waitForSelector('.opt');await shot('off');ok('official set: 8, original order',await p.evaluate(()=>{const it=JSON.parse(localStorage['g1prep.v1']).run.items;return it.length===8&&it.every(i=>OFFICIAL.some(o=>o[1].join()===i.opts.join()))}))}
await p.goto(U+'#practice');await p.click('[data-t=park]');await p.click('#peek');await p.waitForSelector('.why');
{const r=await right(),t=await p.textContent('.why');ok('show answer names the right answer and the reason',t.includes('Correct answer: '+(r.i+1)+'. ')&&t.includes('Why: ')&&await p.locator('.opt.ok').count()===1&&await p.locator('.opt.no').count()===0);
ok('looking counts as missed',await p.evaluate(q=>JSON.parse(localStorage['g1prep.v1']).q[q].m===2,r.q));await shot('peek')}
await p.click('#next');{const r=await right();await p.click(`[data-o="${(r.i+1)%4}"]`);const t=await p.textContent('.why');ok('wrong pick also names the right answer',t.includes('Not quite')&&t.includes('Correct answer: '+(r.i+1)+'. '));await shot('wrong')}
ok('all topics run to the end',!bad);
console.log('errors',errs);await b.close();process.exit(errs.length?1:process.exitCode)})().catch(e=>{console.log(e);process.exit(1)});