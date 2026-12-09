"use strict";
/* ========== 書本 (test site only for now) ==========
   Everything about the book (name, plans, words, MP3) lives in the user's private GitHub repo and is read
   with a fine-grained token. This public code names no book: the book tab and its settings only appear
   once book.json has been downloaded with a working token. Never write the book's name in this repo. */
const BK={name:"",short:"",fullName:"延伸單字",total:0,days:90,verBasic:"基本型",verDeep:"深入型",plans:[]};
const bkCfg=()=>{const d={repo:"theyijulin-source/lemon-ear-data",tokenExp:"",dayStart:4,usOnly:false,lastSync:""};const b=settings.bk||(settings.bk={});for(const k in d)if(!(k in b))b[k]=d[k];return b};
/* the token stays in its own key, so backups and copies never carry it */
const bkToken=()=>DB.get("bk.token","");
let bkBook=DB.get("bk.book",null);
function bkMeta(){if(!bkBook)return;BK.name=bkBook.title||"";BK.short=bkBook.short||"";BK.total=bkBook.total||0;
  if(bkBook.verBasic)BK.verBasic=bkBook.verBasic;if(bkBook.verDeep)BK.verDeep=bkBook.verDeep;BK.plans=bkBook.plans||[];BK.planNote=bkBook.planNote||"";BK.fullName=bkBook.fullName||"延伸單字";BK.days=bkPlanDays();
  let ch=0;for(const c of cards)if(c.kind==="book"&&c.bk&&BK.name&&c.book!==BK.name){c.book=BK.name;ch=1}if(ch)saveCards()}
/* the book shows only with a token on this phone and a book.json it downloaded (an expired token still counts) */
const bkOn=()=>BETA&&!!bkToken()&&!!(bkBook&&bkBook.title);
function bkGate(){const on=bkOn();document.documentElement.classList.toggle("f-book",on);
  const L="書本分頁（今天的學習、單字小故事、小測、聽全部語音、瀏覽單字、延伸單字表、雜誌和書本一起複習）";const i=BETA_ONLY.indexOf(L);
  if(on&&i<0)BETA_ONLY.unshift(L);if(!on&&i>=0)BETA_ONLY.splice(i,1);return on}
const bkDays={};
function bkDay(n){if(!(n in bkDays)){bkDays[n]=DB.get("bk.day."+n,null)}return bkDays[n]}
let bkPlan=Object.assign({start:null,step:0,last:null,ro:null,plan:null},DB.get("bk.plan",{}));
const bkSavePlan=()=>DB.set("bk.plan",bkPlan);

/* ---------- plans: described in the private book.json ----------
   plan.stages = [{days, per (Days per study day: 0.5 = half a Day, 1, 2), cards (parts that become new cards),
   play (parts heard in the player and used in the quiz), full (card back opens examples and tips), ver (basic|deep), name}]
   Each stage goes through the whole book once. Cards already made are never learned again. */
const BK_DEF=[{days:60,per:0.5,cards:["56"],play:["56"],full:false,ver:"basic",name:"第一輪"},{days:30,per:1,cards:["56","7"],play:["56","7"],full:true,ver:"deep",name:"第二輪"}];
function bkPlanObj(){const ps=BK.plans||[];return ps.find(p=>p.id===bkPlan.plan)||ps.find(p=>p.on)||ps[0]||{id:"def"}}
const bkStages=(p=bkPlanObj())=>p&&p.stages&&p.stages.length?p.stages:BK_DEF;
const bkPlanDays=p=>bkStages(p).reduce((a,x)=>a+x.days,0);
function bkSeg(d,p){const sts=bkStages(p);d=Math.max(1,Math.min(bkPlanDays(p),d));
  let i=d-1,k=0;while(k<sts.length-1&&i>=sts[k].days){i-=sts[k].days;k++}
  const st=sts[k];let parts;
  if(st.per<1)parts=[{day:Math.floor(i/2)+1,half:i%2+1}];
  else{const n=Math.max(1,Math.round(st.per));parts=Array.from({length:n},(_,j)=>({day:i*n+j+1,half:0}))}
  return {d,round:k+1,st,parts,days:parts.map(x=>x.day),day:parts[0].day,half:parts[0].half}}
function bkPartWords(day,half){const D=bkDay(day);if(!D)return [];const w=D.words,h=Math.ceil(w.length/2);
  return half===1?w.slice(0,h):half===2?w.slice(h):w}
const bkSegItems=s=>s.parts.flatMap(p=>bkPartWords(p.day,p.half).map(w=>({day:p.day,w})));
const bkSegHave=s=>s.days.every(d=>!!bkDay(d));
const bkCardOf=(day,n)=>cards.find(c=>c.kind==="book"&&c.bk&&c.bk.day===day&&c.bk.n===n);
const bkNewWords=s=>bkSegItems(s).filter(x=>s.st.cards.includes(x.w.part)&&!bkCardOf(x.day,x.w.n));
const bkSegLabel=s=>s.parts.length>1?`Day ${s.days[0]}–${s.days[s.days.length-1]}`:`Day ${s.day}${s.half===1?" 前半":s.half===2?" 後半":""}`;
const bkCur=()=>bkSeg(bkPlan.step+1);
const bkPlanShort=p=>String((p||bkPlanObj()).name||"").split("（")[0];
/* switch plan: keep every card, start at the first study day that still has words to learn */
function bkSwitchPlan(id){const p=(BK.plans||[]).find(x=>x.id===id);if(!p)return;
  const tot=bkPlanDays(p);let step=0;
  for(let d=1;d<=tot;d++){const s=bkSeg(d,p);if(!bkSegHave(s)||bkNewWords(s).length)break;step=d}
  const doneBefore=Math.max(0,step-(bkPlan.last===today()?1:0));
  bkPlan.plan=id;bkPlan.step=step;if(bkPlan.start||step)bkPlan.start=addDays(today(),-doneBefore);bkSavePlan();BK.days=tot;
  const ss=DB.get("bk.sess",null);if(ss&&ss.date===today()&&ss.stage!=="done"){ss.d=step+1;if(ss.stage!=="review")ss.stage="new";DB.set("bk.sess",ss)}
  bkCacheAudio().catch(()=>{})}
bkMeta();

/* a study session is kept for the day so leaving and coming back carries on */
function bkSess(){let s=DB.get("bk.sess",null);
  if(!s||s.date!==today()){s={date:today(),d:bkPlan.step+1,stage:"review",t0:Date.now(),rv:0,rvOk:0,nw:0,qz:0,qzOk:0,forgot:[],counted:false,segs:0};
    if(bkPlan.last&&daysBetween(bkPlan.last,today())>3&&bkPlan.ro!==today()){bkPlan.ro=today();bkSavePlan()}
    DB.set("bk.sess",s)}
  return s}
const bkSaveSess=s=>DB.set("bk.sess",s);
const bkReviewOnly=()=>bkPlan.ro===today();
function bkBehind(){if(!bkPlan.start)return 0;const should=daysBetween(bkPlan.start,today());const done=Math.max(0,bkPlan.step-(bkPlan.last===today()?1:0));return Math.max(0,should-done)}
function bkFinishDate(){const left=BK.days-bkPlan.step-(bkPlan.last===today()?0:1);return addDays(today(),Math.max(0,left))}

/* ---------- private repo ---------- */
async function gh(path,blob){const c=bkCfg(),t=bkToken();if(!t)throw new Error("notoken");
  const r=await fetch(`https://api.github.com/repos/${c.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`,
    {headers:{Authorization:"Bearer "+t,Accept:"application/vnd.github.raw+json","X-GitHub-Api-Version":"2022-11-28"},cache:"no-store"});
  if(!r.ok)throw new Error(r.status===401?"token":r.status===404?"404":r.status===403?"forbidden":"HTTP "+r.status);
  return blob?r.blob():r.json()}
const ghErr=e=>{const m=String(e&&e.message||e);
  return m==="notoken"?"還沒設定私人 repo 的 token":m==="token"?"token 不能用（可能過期了），請到設定貼上新的":m==="404"?"在私人 repo 找不到書本檔案":m==="forbidden"?"token 沒有讀取這個 repo 的權限":/Failed to fetch|NetworkError|Load failed/i.test(m)?"沒有網路，先用手機上已有的內容":"讀不到私人 repo："+m};
let bkSyncing=null;
function bkSync(force){if(bkSyncing)return bkSyncing;
  const c=bkCfg();if(!bkToken())return Promise.resolve(false);
  if(!force&&c.lastSync&&Date.now()-Date.parse(c.lastSync)<12e4&&bkBook)return bkCacheAudio().then(()=>true);
  return bkSyncing=(async()=>{try{
    const ls=await gh("books");const dir=Array.isArray(ls)&&(ls.find(x=>x.type==="dir")||{}).name;if(!dir)throw new Error("404");
    const b=await gh(`books/${dir}/book.json`);
    /* only Days that are new or whose "updated" changed are downloaded (a Day without "updated" is fetched again only on a manual check) */
    const added=[],changed=[];
    for(const x of b.days||[]){const old=bkDay(x.day);if(old&&(x.updated?old._updated===x.updated:!force))continue;
      const d=await gh(x.file);d._updated=x.updated;DB.set("bk.day."+x.day,d);bkDays[x.day]=d;(old?changed:added).push(x.day)}
    bkSync.news={added,changed};
    bkBook=b;DB.set("bk.book",b);bkMeta();bkGate();c.lastSync=new Date().toISOString();saveSettings();
    await bkCacheAudio();return true}
  catch(e){toast(ghErr(e));return false}finally{bkSyncing=null}})()}

/* ---------- audio: kept on the phone (today + next Day), dropped after 14 days unused, 100 MB at most ---------- */
let bkAud=DB.get("bk.aud",{});
const bkUrls={};
/* iPhone only plays a blob that says it is audio; GitHub sends it as a plain file */
const asMp3=b=>b&&b.type!=="audio/mpeg"?new Blob([b],{type:"audio/mpeg"}):b;
async function bkBlob(path,fetchIt){let b=asMp3(await IDB.get("bk:"+path).catch(()=>null));
  if(!b&&fetchIt){b=asMp3(await gh(path,true));await IDB.put("bk:"+path,b)}
  if(b){bkAud[path]={used:today(),size:b.size};DB.set("bk.aud",bkAud)}return b}
async function bkUrl(path,fetchIt=true){if(bkUrls[path])return bkUrls[path];
  try{const b=await bkBlob(path,fetchIt);return b?bkUrls[path]=URL.createObjectURL(b):""}catch(e){return ""}}
async function bkCacheAudio(){const s=bkCur(),nx=bkSeg(bkPlan.step+2);const deep=s.st.full||s.st.ver==="deep";
  for(const day of [...new Set([...s.days,...nx.days])]){const D=bkDay(day);if(!D||!D.audio)continue;
    const p=(D.audio.basic||{}).path;if(p&&!bkAud[p])await bkUrl(p).catch(()=>"");
    if(deep){const q=(D.audio.deep||{}).path;if(q&&!bkAud[q])await bkUrl(q).catch(()=>"")}}
  const keep=Object.entries(bkAud).sort((a,b)=>a[1].used<b[1].used?1:-1);let tot=0;
  for(const [p,m] of keep){tot+=m.size||0;if(daysBetween(m.used,today())>14||tot>100*1048576){await IDB.del("bk:"+p);delete bkAud[p];if(bkUrls[p]){URL.revokeObjectURL(bkUrls[p]);delete bkUrls[p]}}}
  DB.set("bk.aud",bkAud)}
const bkAudSize=()=>Object.values(bkAud).reduce((s,m)=>s+(m.size||0),0);

/* word clips: US then UK (or US only) from the 基本型 MP3; phone voice when the file isn't here */
const bkAu=new Audio();bkAu.preload="auto";bkAu.setAttribute("playsinline","");
let bkEnd=0,bkTick=null;
function bkStopClip(){bkEnd=0;clearInterval(bkTick);bkAu.pause();bkAu.muted=false}
function bkPlayRange(url,a,b){if(PL.on&&!PL.paused)plPause();try{stopEngine()}catch(e){}
  clearInterval(bkTick);a=Math.max(0,a-0.15);bkEnd=b+0.04;
  if(bkAu.src!==url){bkAu.src=url;bkAu.load()}
  if(bkAu.readyState>=1){bkAu.currentTime=a;bkAu.muted=false;bkAu.play().catch(()=>{})}
  else{/* play() has to happen inside the tap on iPhone: start muted, jump and unmute once the file is open */
    bkAu.muted=true;bkAu.play().catch(()=>{});
    bkAu.addEventListener("loadedmetadata",()=>{bkAu.currentTime=a;bkAu.muted=false;bkAu.play().catch(()=>{})},{once:true})}
  /* stop on time: near the end, a timer set from the time left stops it (iPhone runs the 40 ms check late, so the next word's start leaked in) */
  let st=null;bkTick=setInterval(()=>{if(!bkEnd||bkAu.muted)return;const left=bkEnd-bkAu.currentTime;
    if(left<=0){clearTimeout(st);bkStopClip();return}
    if(left<0.5&&!st&&!bkAu.paused)st=setTimeout(()=>{st=null;if(bkEnd&&!bkAu.muted&&bkEnd-bkAu.currentTime<0.12)bkStopClip()},Math.max(0,(left-0.02)/(bkAu.playbackRate||1)*1000))},40)}
const bkWordSeg=w=>{const t=w.t||{};return bkCfg().usOnly?t.us:(t.w3||t.usuk)};
function bkSay(day,w,withZh){const D=bkDay(day);const full=w.src==="full";const a=D&&D.audio&&D.audio[full?"full":"basic"];const p=a&&a.path;const t=w.t||{};
  const seg=full&&withZh&&!bkCfg().usOnly?t.all:bkWordSeg(w);const u=p&&bkUrls[p];
  if(u&&seg){bkPlayRange(u,seg[0],seg[1]);return}
  if(p&&seg)bkUrl(p).then(x=>{if(x)bkPlayRange(x,seg[0],seg[1]);else tts(w.w)});else tts(w.w)}
function bkSayEx(day,w,i){const x=(w.ex||[])[i];if(!x)return;const D=bkDay(day);const p=D&&D.audio&&D.audio.deep&&D.audio.deep.path;
  const seg=x.t&&(bkCfg().usOnly||!x.tUK?x.t:[x.t[0],x.tUK[1]]);
  if(!p||!seg){tts(x.en);return}const u=bkUrls[p];if(u){bkPlayRange(u,seg[0],seg[1]);return}
  toast("下載原音中…");bkUrl(p).then(v=>{if(v)toast("原音準備好了，請再按一次");else tts(x.en)})}
function bkPrime(days){for(const d of days){const D=bkDay(d);if(!D||!D.audio)continue;for(const k of ["basic","deep"]){const p=(D.audio[k]||{}).path;if(p)bkUrl(p,k==="basic"||days.length<=2)}}}

/* ---------- cards ---------- */
function bkMakeCard(day,w){let c=bkCardOf(day,w.n);if(c)return c;
  c={id:uid(),w:w.w,kind:"book",book:BK.name,unit:"Day "+day,bk:{day,n:w.n},zh:w.zh,pos:w.pos,ipa:w.ipa||"",ex:(w.ex[0]||{}).en||"",created:today(),due:null,step:0,reps:0,tag:w.part==="56"?"Part 5/6":"Part 7"};
  cards.push(c);saveCards();return c}
const bkWordOf=c=>{const D=c.bk&&bkDay(c.bk.day);if(!D)return null;if(typeof c.bk.n==="string")return bkFullWord(c.bk.day,+c.bk.n.slice(1));return D.words.find(x=>x.n===c.bk.n)};
/* magazine cards are switched off for now (FEAT.magcards): review, today and the badge count book cards only */
const bkDueCards=()=>dueCards().filter(c=>FEAT.magcards||c.kind==="book");
const bkListen=c=>c.kind==="book"&&(c.step||0)>=3; /* interval of 4 days or more: sound only on the front */
const stars=n=>n?" "+"★".repeat(n):"";
const bkWrapEn=t=>t.split(/([A-Za-z][A-Za-z'’-]*)/).map((p,i)=>i%2?`<span data-w="${esc(p)}" class="bkw">${esc(p)}</span>`:esc(p)).join("");
function bkFindWord(surf){const lw=surf.toLowerCase();
  for(const k in bkDays){const D=bkDays[k];if(!D)continue;
    const f=D.words.find(x=>{const a=x.w.toLowerCase();if(a===lw)return true;if(/ /.test(a)||a.length<4)return false;const st=a.replace(/(e|y)$/,"");return lw.startsWith(st)&&lw.length-a.length<=4});
    if(f)return {w:f,day:+k}}return null}
async function bkWordPop(el){const surf=el.dataset.w;const hit=bkFindWord(surf);
  hideTip();tipEl=el;el.classList.add("sel");
  const paint=h=>{tip.innerHTML=h;placeTip(el);const b=tip.querySelector("[data-bkpsay]");if(b)b.onclick=e=>{e.stopPropagation();if(hit)bkSay(hit.day,hit.w);else tts(b.dataset.bkpsay)}};
  const top=(head,meta,tag)=>`<div class="wd-h"><span class="en">${esc(head)}</span><span class="small muted">${meta}</span>${tag}<button class="icon wd-say" data-bkpsay="${esc(head)}" aria-label="播放發音">${ICON.spk}</button></div>`;
  if(hit){const w=hit.w;paint(top(w.w,`${esc(w.pos||"")} ${w.ipa?"["+esc(w.ipa)+"]":""}`,`<span class="wbtag">Day ${hit.day}</span>`)+`<span class="wd-zh">${esc(w.zh)}</span>`);return}
  paint(top(surf,"","")+`<span class="small muted">查字典中…</span>`);
  const z=await zhDict(surf).catch(()=>null);if(tipEl!==el)return;
  const d=await dict(surf).catch(()=>null);if(tipEl!==el)return;
  paint(top(z&&z.lemma||surf,`${esc(d&&d.pos||"")} ${d&&d.ipa?"["+esc(d.ipa)+"]":""}`,`<span class="small muted">字典</span>`)+(z?`<span class="wd-zh">${esc(z.zh)}</span>`:`<span class="small muted">字典裡找不到這個字</span>`))}
/* 相關單字 and 出題重點: one word per line, the pattern of a tip on its own line above its explanation */
const BK_REL={"派":"衍生","同":"同義","反":"反義"};
function bkRelHtml(rel){if(!rel||!rel.length)return "";let kind="";
  const POS="(?:n|v|a|ad|adv|prep|conj|phr|pron)\\.";
  const rows=rel.map(r=>{let s=String(r).trim();const m=s.match(/^(派|同|反)\s*/);if(m){kind=m[1];s=s.slice(m[0].length)}
    const ipa=(s.match(/\[[^\]]*\]/g)||[]).join(" ");s=s.replace(/\[[^\]]*\]/g,"").trim();
    let body;
    if(new RegExp("^"+POS).test(s)){/* other meanings of the word itself */
      const parts=s.split(new RegExp("("+POS+"(?:\\s*/\\s*"+POS+")*)")).filter(x=>x.trim());const out=[];
      for(let i=0;i<parts.length;i++){if(new RegExp("^"+POS).test(parts[i])){out.push(`<i>${esc(parts[i])}</i> <span>${esc((parts[i+1]||"").trim())}</span>`);i++}else out.push(`<span>${esc(parts[i])}</span>`)}
      return `<div class="bkrel"><span class="bkrk">也可當</span><span class="bkrw">${out.join("<br>")}${ipa?` <span class="muted small">${esc(ipa)}</span>`:""}</span></div>`}
    const e=s.match(new RegExp("^([A-Za-z][A-Za-z0-9'’ ,()~./…\\-]*?)\\s*(?=("+POS+")|[^\\x00-\\x7F]|$)"));
    const en=e?e[1].trim():"";let rest=e?s.slice(e[0].length).trim():s;
    const pm=rest.match(new RegExp("^((?:"+POS+"\\s*(?:/\\s*)?)+)"));const pos=pm?pm[1].trim():"";if(pm)rest=rest.slice(pm[0].length).trim();
    body=`${en?`<b class="en">${esc(en)}</b> `:""}${pos?`<i>${esc(pos)}</i> `:""}<span>${esc(rest)}</span>${ipa?` <span class="muted small">${esc(ipa)}</span>`:""}`;
    return `<div class="bkrel"><span class="bkrk ${kind?"k"+kind:""}">${kind?BK_REL[kind]:""}</span><span class="bkrw">${body}</span></div>`});
  return `<div class="bksec"><b class="bksh">相關單字</b>${rows.join("")}</div>`}
function bkTipHtml(tips){if(!tips||!tips.length)return "";
  return `<div class="bksec"><b class="bksh">出題重點</b>${tips.map(t=>{const i=String(t).indexOf("：");const head=i>0&&i<90?t.slice(0,i):"",body=head?t.slice(i+1):t;
    return `<div class="bktip">${head?`<b class="bkth">${esc(head)}</b>`:""}<span>${esc(body)}</span></div>`}).join("")}</div>`}
function bkBack(c,w,open){const ex=(w&&w.ex)||[],tips=(w&&w.tip)||[],rel=(w&&w.rel)||[];
  const more=`${ex.map((x,i)=>`<div class="bkex"><button class="icon" data-bkex="${i}" aria-label="唸例句">${ICON.spk}</button><span><i class="en">${bkWrapEn(x.en)}</i><br><span class="small muted">${esc(x.zh)}</span></span></div>`).join("")}
    ${bkRelHtml(rel)}${bkTipHtml(tips)}`;
  return `<div style="height:1px;background:var(--line)"></div>
   <span style="font-size:calc(22px*var(--fs));font-weight:700;color:var(--acc);text-align:center">${esc(c.zh||"")}</span>
   ${w?(open?more:`<details class="bkmore"><summary class="small">更多：例句、出題重點</summary>${more}</details>`):""}`}

/* ---------- one card flow, used by 今天 and by the 複習 tab ---------- */
function cardFlow(opts){
  /* opts: items [{c}|{nw:{day,w}}], title, onDone(stats), back */
  document.body.classList.add("full");
  const q=opts.items.slice();const st={n:0,ok:0,forgot:[]};let shown=false;const total=q.length;let done=0;
  const tL=q.filter(x=>x.learn).length,tR=total-tL;let dL=0;const hist=[];
  const ac=new AbortController();cleanup=()=>{ac.abort();bkStopClip();try{stopEngine()}catch(e){}};
  const draw=()=>{
    const it=q[0];try{hideTip()}catch(e){}if(!it){ac.abort();opts.onDone(st);return}
    const isNew=!!it.nw,learn=!!it.learn;const c=isNew?null:cards.find(x=>x.id===it.c);if(learn)shown=true;
    if(!isNew&&!c){q.shift();draw();return}
    const book=isNew||c.kind==="book";const day=isNew?it.nw.day:c.bk&&c.bk.day;const w=isNew?it.nw.w:book?bkWordOf(c):null;
    const l=!book&&c.lessonId?lessons.find(x=>x.id===c.lessonId):null;
    const listen=!isNew&&bkListen(c)||(!isNew&&!book&&(c.step||0)>=3);
    const word=isNew?w.w:c.w;const pct=total?Math.round(done/total*100):0;
    const info=book?`${BK.name}・Day ${day}${w?`・${w.part==="full"?BK.fullName:w.part==="56"?"● Part 5/6":"○ Part 7"}${stars(w.star)}`:""}`:`${c.cat?c.cat+"・":""}${c.from||"雜誌"}`;
    V().innerHTML=`<div class="wrap rv">
     <div class="topbar"><a class="back" href="${opts.back||"#/book"}" aria-label="結束">${ICON.close}</a><div style="flex:1;display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;font-size:calc(13px*var(--fs))"><b>${esc(opts.title)}${learn?"・新字":isNew?"・回想":""}</b><span class="muted">${learn?`${dL+1} / ${tL}`:`${Math.min(tR,done-dL+1)} / ${tR}`}</span></div><div class="pbar"><i style="width:${pct}%"></i></div></div></div>
     <div class="box rcard">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="small muted">${esc(info)}</span>${learn?'<span class="tag">新字</span>':isNew?'<span class="tag">回想</span>':""}</div>
      <div class="rword">${listen&&!shown?`<span class="muted" style="font-size:calc(15px*var(--fs))">聽聽看，這是什麼字？</span>`:`<span class="en">${esc(word)}</span><span class="muted" style="font-size:calc(14px*var(--fs))">${esc((isNew?w.pos:c.pos)||"")} ${(isNew?w.ipa:c.ipa)?"["+esc(isNew?w.ipa:c.ipa)+"]":""}</span>`}
       <button class="icon" id="rSay" aria-label="播放發音" style="margin-top:6px;width:48px;height:48px">${ICON.spk}</button></div>
      ${shown?(book?bkBack(isNew?{zh:w.zh}:c,w,learn||bkCur().st.full):`<div style="height:1px;background:var(--line)"></div><span style="font-size:calc(22px*var(--fs));font-weight:700;color:var(--acc);text-align:center">${esc(c.zh||"")}</span>${c.ex?`<span class="en" style="font-style:italic;color:var(--muted);text-align:center">${esc(c.ex)}</span>`:""}`)
       :`<div style="flex:1"></div><button class="btn block" id="rShow">看答案</button>`}
     </div>
     ${learn?`<div class="rbtns" style="display:grid;grid-template-columns:1fr 2fr"><button id="rPrev" ${hist.length?"":"disabled"}><b>‹ 上一個</b><span>${hist.length?"回上一個字":"已經是第一個"}</span></button><button class="yes" id="rNext"><b>${dL+1<tL?"下一個 ›":"開始回想"}</b><span>${dL+1<tL?"看完今天的新字，會再回想一次":"翻卡想想看意思"}</span></button></div>`:shown?`<div class="rbtns"><button class="no" data-g="0"><b>忘了</b><span>${isNew?"等一下再出現":gradeLabel(c,0)}</span></button><button data-g="1"><b>模糊</b><span>${isNew?"明天":gradeLabel(c,1)}</span></button><button class="yes" data-g="2"><b>記得</b><span>${isNew?"明天":gradeLabel(c,2)}</span></button></div>`:""}
    </div>`;
    const say=()=>{if(book&&w)bkSay(day,w);else sayWord(l,word)};
    $("#rSay").onclick=say;
    const bx=$(".rv .topbar .back");if(bx)bx.onclick=e=>{e.preventDefault();ac.abort();go(opts.back||"#/book")}; /* same hash as the page behind (複習 tab) would do nothing */
    const nx=$("#rNext");if(nx)nx.onclick=()=>{hist.push(q.shift());done++;dL++;shown=false;draw()};
    const pv=$("#rPrev");if(pv)pv.onclick=()=>{if(!hist.length)return;q.unshift(hist.pop());done--;dL--;draw()};
    $$(".bkw").forEach(el=>el.onclick=e=>{e.stopPropagation();bkWordPop(el)});
    const sh=$("#rShow");if(sh)sh.onclick=()=>{shown=true;draw()};
    $$("[data-bkex]").forEach(b=>b.onclick=()=>bkSayEx(day,w,+b.dataset.bkex));
    $$("[data-g]").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;
      if(isNew){const nc=bkMakeCard(day,w);if(g===0){q.push({c:nc.id,again:true});st.forgot.push(w.w)}else{grade(nc,g);done++}q.shift();st.n++;if(g)st.ok++;shown=false;draw();return}
      if(it.again){if(g===0){q.push(q.shift());shown=false;draw();return}grade(c,0);c.due=addDays(today(),1);saveCards();q.shift();done++;shown=false;draw();return}
      grade(c,g);q.shift();st.n++;if(g){st.ok++;done++}else{q.push({c:c.id,again:true});st.forgot.push(c.w)}shown=false;draw()});
  };
  document.addEventListener("keydown",e=>{if(e.code==="Space"&&$("#rShow")){e.preventDefault();$("#rShow").click()}else if(["1","2","3"].includes(e.key)&&$(`[data-g="${+e.key-1}"]`))$(`[data-g="${+e.key-1}"]`).click()},{signal:ac.signal});
  draw()}

/* ---------- quiz ---------- */
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function bkQuizItems(s,words){const pool=s.days.flatMap(d=>(bkDay(d)||{words:[]}).words).filter(x=>s.st.play.includes(x.part));if(!pool.length)return [];
  const out=[];
  for(const w of shuffle(words).slice(0,10)){
    const others=shuffle(pool.filter(x=>x.n!==w.n&&x.pos===w.pos)).concat(shuffle(pool.filter(x=>x.n!==w.n&&x.pos!==w.pos)));
    const ex=(w.ex||[]).find(x=>{const stem=w.w.toLowerCase().slice(0,Math.max(3,w.w.length-2));return x.en.toLowerCase().includes(stem)&&x.en.split(" ").length>3});
    if(ex&&out.filter(x=>x.type==="fill").length<out.length/2){
      const stem=w.w.toLowerCase().slice(0,Math.max(3,w.w.length-2));const re=new RegExp("\\b("+stem.replace(/[^a-z' ]/g,"")+"[a-z]*(?: [a-z]+)?)","i");
      let m=ex.en.match(new RegExp("\\b"+w.w.replace(/[^a-zA-Z' ]/g,"")+"[a-z]*","i"))||ex.en.match(re);
      if(m){out.push({type:"fill",w,text:ex.en.replace(m[0],"_____"),zh:ex.zh,ans:m[0],opts:shuffle([m[0],...others.slice(0,3).map(x=>x.w)])});continue}}
    out.push({type:"choice",w,text:w.zh,pos:w.pos,ans:w.w,opts:shuffle([w.w,...others.slice(0,3).map(x=>x.w)])})}
  return out}
function quizFlow(items,onDone,back){document.body.classList.add("full");let i=0,ok=0,picked=null;const wrong=[];
  cleanup=()=>bkStopClip();
  const draw=()=>{const it=items[i];if(!it){onDone({n:items.length,ok,wrong});return}
    const pct=Math.round(i/items.length*100);
    V().innerHTML=`<div class="wrap rv"><div class="topbar"><a class="back" href="${back}" aria-label="結束小測">${ICON.close}</a><div style="flex:1;display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;font-size:calc(13px*var(--fs))"><b>小測</b><span class="muted">${i+1} / ${items.length}</span></div><div class="pbar"><i style="width:${pct}%"></i></div></div></div>
     <span class="tag" style="align-self:flex-start">${it.type==="fill"?"例句填空":"看中文選英文"}</span>
     <div class="box" style="padding:22px 18px;margin:10px 0;text-align:center;display:flex;flex-direction:column;gap:6px">
      ${it.type==="fill"?`<div class="en" style="font-size:calc(20px*var(--fs));line-height:1.5;text-align:left">${esc(it.text).replace("_____",`<span class="blank">${picked!=null?esc(it.opts[picked]):"　　　"}</span>`)}</div><div class="small muted" style="text-align:left">${esc(it.zh)}</div>`
       :`<div class="small muted">${esc(it.pos)}</div><div style="font-size:calc(24px*var(--fs));font-weight:700">${esc(it.text)}</div>`}
     </div>
     <div class="qopts">${it.opts.map((o,k)=>`<button class="qopt ${picked==null?"":o===it.ans?"ok":k===picked?"bad":"dim"}" data-o="${k}" ${picked!=null?"disabled":""}><span class="en">${esc(o)}</span></button>`).join("")}</div>
     ${picked!=null?`<div class="qfb ${it.opts[picked]===it.ans?"ok":"bad"}">${it.opts[picked]===it.ans?"答對了！":`答案是 <b class="en">${esc(it.ans)}</b>（${esc(it.w.zh)}）`}</div><button class="btn block" id="qNext" style="margin:12px 0 30px">${i+1<items.length?"下一題":"看今天的結果"}</button>`:""}
    </div>`;
    $$("[data-o]").forEach(b=>b.onclick=()=>{picked=+b.dataset.o;const right=it.opts[picked]===it.ans;if(right)ok++;else wrong.push(it.w.w);draw();bkSay(D0(it),it.w)});
    const n=$("#qNext");if(n)n.onclick=()=>{i++;picked=null;draw()}};
  const D0=it=>{for(const k in bkDays){const D=bkDays[k];if(D&&D.words.includes(it.w))return +k}return 1};
  draw()}

/* ---------- 今天 ---------- */
function bkTodayInfo(){const sess=DB.get("bk.sess",null);const fresh=!sess||sess.date!==today();
  const d=fresh?bkPlan.step+1:sess.d;const s=bkSeg(d);
  const due=bkDueCards().length;const ro=fresh?(bkPlan.last&&daysBetween(bkPlan.last,today())>3):bkReviewOnly();
  const nw=ro||!bkSegHave(s)?0:bkNewWords(s).length;
  const doneToday=!fresh&&sess.stage==="done";
  return {s,due,nw,ro,doneToday,have:bkSegHave(s),min:Math.max(1,Math.round((due*9+nw*40)/60+(nw?4:0)))}}
function viewToday(){
  if(!bkBook){go("#/book");return}
  const sess=bkSess();const s=bkSeg(sess.d);bkPrime(s.days);
  const back="#/book";
  const toNew=()=>{sess.stage=bkReviewOnly()||!bkSegHave(s)?"done":bkNewWords(s).length&&s.days.some(d=>(bkDay(d)||{}).story)?"story":"new";bkSaveSess(sess);viewToday()};
  if(sess.stage==="review"){const due=bkDueCards().sort((a,b)=>a.due<b.due?-1:1);
    if(!due.length){toNew();return}
    cardFlow({items:due.map(c=>({c:c.id})),title:"今天・複習",back,onDone:st=>{sess.rv+=st.n;sess.rvOk+=st.ok;sess.forgot.push(...st.forgot);toNew()}});return}
  if(sess.stage==="story"){viewStory(s,()=>{sess.stage="new";bkSaveSess(sess);viewToday()},back);return}
  if(sess.stage==="new"){const nw=bkNewWords(s);
    if(!nw.length){sess.stage="quiz";bkSaveSess(sess);viewToday();return}
    cardFlow({items:[...nw.map(x=>({nw:x,learn:true})),...nw.map(x=>({nw:x}))],title:"今天・"+bkSegLabel(s),back,onDone:st=>{sess.nw+=nw.length;sess.forgot.push(...st.forgot);sess.stage="quiz";bkSaveSess(sess);viewToday()}});return}
  if(sess.stage==="quiz"){const learned=bkSegItems(s).filter(x=>s.st.play.includes(x.w.part)&&bkCardOf(x.day,x.w.n)).map(x=>x.w);
    const items=bkQuizItems(s,learned);if(!items.length){bkCount(sess);sess.stage="done";bkSaveSess(sess);viewToday();return}
    quizFlow(items,r=>{sess.qz+=r.n;sess.qzOk+=r.ok;bkCount(sess);sess.stage="done";bkSaveSess(sess);viewToday()},back);return}
  viewSummary(sess)}
function bkCount(sess){if(sess.counted)return;sess.counted=true;
  if(!bkReviewOnly()){if(!bkPlan.start)bkPlan.start=today();bkPlan.step=Math.min(BK.days,bkPlan.step+1);bkPlan.last=today()}
  bkSavePlan();logToday("reviewed",0);logToday("bookDay")}
function viewSummary(sess){cleanup=()=>{};document.body.classList.remove("full");
  const next=bkSeg(bkPlan.step+1);const canMore=bkPlan.step<BK.days&&bkSegHave(next)&&!bkReviewOnly();
  const mins=Math.max(1,Math.round((Date.now()-sess.t0)/60000));
  const rate=sess.rv?Math.round(sess.rvOk/sess.rv*100)+"%":"—";
  const forgot=[...new Set(sess.forgot)];
  const tile=(n,l)=>`<div class="box" style="padding:10px 12px"><div style="font-size:calc(22px*var(--fs));font-weight:700">${n}</div><div class="small muted">${l}</div></div>`;
  V().innerHTML=`<div class="wrap" style="max-width:560px"><div style="padding:36px 0 6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">${mascot(84,"happy","pop")}
    <b style="font-size:calc(22px*var(--fs))">${bkReviewOnly()?"今天的複習做完了":`第 ${bkPlan.step} 天完成`}</b><span class="small muted">總進度 ${bkPlan.step} / ${BK.days} 天${streak()>1?`・連續學習 ${streak()} 天`:""}</span></div>
   <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px">${tile(sess.rv+" 張","複習")+tile(rate,"記得率")+tile(sess.nw+" 個","新字")+tile(sess.qz?`${sess.qzOk} / ${sess.qz}`:"—","小測答對")}</div>
   ${forgot.length?`<div class="box" style="padding:12px 14px;margin-top:10px"><b style="font-size:calc(14px*var(--fs))">今天忘了的字（明天再複習）</b><div class="en" style="font-size:calc(16px*var(--fs))">${forgot.map(esc).join("・")}</div></div>`:""}
   <p class="small muted" style="text-align:center;margin:12px 0">今天花了 ${mins} 分鐘${bkReviewOnly()?"・明天再接著學新的進度":`・明天：${bkSegLabel(next)}`}</p>
   <div style="display:flex;flex-direction:column;gap:10px;padding-bottom:40px">
    ${canMore?`<button class="bkmore-btn" id="sMore"><b>再學一段</b><span>${bkSegLabel(next)}・新字約 ${bkNewWords(next).length} 個・進度提前 1 天</span></button>`:""}
    <button class="ghost" id="sListen" style="padding:13px">${ICON.play} 聽全部語音</button>
    <a class="btn block" href="#/book">回書本</a></div></div>`;
  const m=$("#sMore");if(m)m.onclick=()=>{const s2={date:today(),d:bkPlan.step+1,stage:"new",t0:Date.now(),rv:0,rvOk:0,nw:0,qz:0,qzOk:0,forgot:[],counted:false};bkSaveSess(s2);go("#/today")};
  $("#sListen").onclick=()=>{plStartToday();go("#/player")}}

/* ---------- 書本 tab ---------- */
function viewBook(){cleanup=()=>{};
  const c=bkCfg();const tok=bkToken();const d=new Date();
  const exp=c.tokenExp?daysBetween(today(),c.tokenExp):null;
  const have0=(bkBook&&bkBook.days||[]).map(x=>x.day);const learned0=cards.filter(x=>x.kind==="book").length;
  const head=`<header class="page-h"><span class="small muted">${d.getMonth()+1} 月 ${d.getDate()} 日・週${WK[d.getDay()]}</span><h1 style="display:flex;align-items:center;gap:8px;font-size:calc(19px*var(--fs))">${esc(BK.name)} ${BTAG}</h1>${bkBook?`<span class="small muted">已有 Day ${have0.length?have0[0]+(have0.length>1?"–"+have0[have0.length-1]:""):"—"}・已學 ${learned0} / ${BK.total} 字</span>`:""}</header>`;
  if(!tok){V().innerHTML=`<div class="wrap" style="max-width:640px">${head}<div class="box" style="padding:18px;display:flex;flex-direction:column;gap:10px"><b>先連上你的私人資料</b><span class="small muted">書本內容和原音放在你自己的私人 GitHub repo。到設定頁貼上 token，就會自動下載。</span><a class="btn" href="#/settings" style="align-self:flex-start">去設定</a></div></div>`;return}
  if(!bkBook){V().innerHTML=`<div class="wrap" style="max-width:640px">${head}<div class="box empty">${mascot(80,"listen")}<b style="color:var(--text)">正在下載書本內容…</b></div></div>`;
    bkSync(true).then(ok=>{if(location.hash==="#/book"&&bkBook)viewBook();else if(!ok&&location.hash==="#/book")V().querySelector(".empty b").textContent="下載失敗，請到設定確認 token"});return}
  const T=bkTodayInfo();const s=T.s;bkPrime(s.days);const learned=cards.filter(x=>x.kind==="book").length;
  const behind=bkBehind();const pct=Math.round(bkPlan.step/BK.days*100);
  const have=(bkBook.days||[]).map(x=>x.day);
  V().innerHTML=`<div class="wrap" style="max-width:640px">${head}
   ${exp!=null&&exp<=14?`<div class="warn">${ICON.shield}<span>${exp<0?"私人 repo 的 token 已經過期，現在用手機上已有的內容；要拿新的 Day 請到設定貼上新 token。":`私人 repo 的 token 再 ${exp} 天到期，記得到 GitHub 建一把新的貼到設定。`}</span></div>`:""}
   <div class="box bktoday">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:calc(17px*var(--fs))">今天　第 ${Math.min(s.d,BK.days)} 天</b><span class="small muted">${esc(BK.short)}${s.st.name?"・"+esc(s.st.name):""}</span></div>
    <span class="small muted">${T.ro?"隔了幾天沒讀，今天先只複習":T.have?`${bkSegLabel(s)}・${esc(s.days.map(d=>bkDay(d).title||"").join("、"))}`:`${bkSegLabel(s)} 還沒加入，先只複習`}${behind&&!T.ro?`・<span style="color:var(--err)">落後 ${behind} 天</span>`:""}</span>
    <div class="bknums" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>${T.due}</b><span>複習</span></div><div><b>${T.doneToday?0:T.nw}</b><span>新字</span></div></div>
    ${T.doneToday?`<a class="btn block" href="#/today">看今天的結果</a>`:`<a class="btn block" href="#/today">今天的學習</a>`}
    <div class="bkacts">${T.have?`<button class="ghost block" id="bListen">${ICON.play} 聽全部語音</button>`:""}<a class="ghost block" href="#/browse" id="bBrowse"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/></svg> 瀏覽單字</a></div>
    <div style="display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;font-size:calc(13px*var(--fs))"><span>總進度・<a href="#/settings">${esc(bkPlanShort())}</a></span><span class="muted">第 ${bkPlan.step} / ${BK.days} 天・預計 ${md(bkFinishDate())} 讀完</span></div><div class="pbar"><i style="width:${pct}%"></i></div></div>
   </div>
   <p class="note" style="margin-top:14px">內容更新：${c.lastSync?new Date(c.lastSync).toLocaleString("zh-TW",{hour12:false,month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}):"—"}・<a href="#" id="bSync">檢查新內容</a></p>
  </div>`;
  $("#bBrowse").onclick=()=>{BR.q=""};
  const L1=$("#bListen");if(L1)L1.onclick=()=>{plStartToday();go("#/player")};
  $("#bSync").onclick=e=>{e.preventDefault();toast("檢查中…");bkSync.news=null;bkSync(true).then(ok=>{if(!ok)return;
    const n=bkSync.news||{added:[],changed:[]};const L=a=>"Day "+a.join("、");
    toast(n.added.length||n.changed.length?[n.added.length?"新加入 "+L(n.added):"",n.changed.length?"已更新 "+L(n.changed):""].filter(Boolean).join("・"):"已是最新內容");viewBook()})};
  bkSync(false)}

/* ---------- 複習 tab: one queue for magazine and book cards (book cards only while FEAT.magcards is off) ---------- */
let rvFilter="全部";
function viewReviewAll(){cleanup=()=>{};
  const due=bkDueCards().sort((a,b)=>a.due<b.due?-1:1);
  const cnt=f=>due.filter(c=>f==="全部"||(f==="書本"?c.kind==="book":c.kind!=="book")).length;
  const list=due.filter(c=>rvFilter==="全部"||(rvFilter==="書本"?c.kind==="book":c.kind!=="book"));
  V().innerHTML=`<div class="wrap" style="max-width:640px"><header class="page-h"><h1>複習</h1><span class="small muted">${FEAT.magcards?"雜誌和書本的單字卡一起排，到期的先複習":"書本的單字卡，到期的先複習"}</span></header>
   ${bkOn()&&FEAT.magcards?`<div class="chips" role="group" aria-label="篩選">`:"<div hidden>"}${["全部","書本","雜誌"].map(f=>`<button class="chip ${f===rvFilter?"on":""}" data-rf="${f}">${f} ${cnt(f)}</button>`).join("")}</div>
   ${list.length?`<button class="btn block" id="rvGo" style="margin:12px 0">開始複習 ${list.length} 張</button>`:`<div class="box empty" style="margin-top:12px">${mascot(80,"plain")}<b style="color:var(--text)">${due.length?"這個分類今天沒有要複習的":"今天沒有要複習的卡片"}</b></div>`}
   <p style="margin-top:8px"><a href="#/cards">看全部單字卡 ›</a></p></div>`;
  $$("[data-rf]").forEach(b=>b.onclick=()=>{rvFilter=b.dataset.rf;viewReviewAll()});
  const g=$("#rvGo");if(g)g.onclick=()=>{bkPrime([...new Set(list.filter(c=>c.bk).map(c=>c.bk.day))]);
    cardFlow({items:list.map(c=>({c:c.id})),title:"複習",back:"#/review",onDone:st=>{document.body.classList.remove("full");
      V().innerHTML=`<div class="wrap" style="max-width:560px"><div class="empty">${mascot(100,"happy","pop")}<b style="font-size:calc(20px*var(--fs));color:var(--text)">複習完了！</b><span>複習 ${st.n} 張・記得 ${st.ok} 張</span><a class="btn" href="#/review">好</a></div></div>`;bkBadge()}})}}

/* ---------- 整天連續播 ---------- */
const plAu=new Audio();plAu.preload="auto";plAu.setAttribute("playsinline","");
const PL={on:false,paused:true,day:1,scope:"today",ver:"basic",rep:0,rate:1,sleep:0,sleepAt:0,a:0,b:0,words:[],loops:0,timer:null,cur:-1};
function plSeg(){const ss=DB.get("bk.sess",{});return bkSeg(ss.date===today()?ss.d:bkPlan.step+1)}
function plWords(){const s=plSeg();const D=bkDay(PL.day);if(!D)return [];const p=s.parts.find(x=>x.day===PL.day);
  const ws=PL.scope==="today"&&p?bkPartWords(p.day,p.half):D.words;return ws.filter(w=>s.st.play.includes(w.part))}
function plRange(){const ws=PL.words;const k=PL.ver==="deep"?"deep":"word";if(!ws.length||!ws[0].t)return [0,0];
  return [Math.max(0,ws[0].t[k][0]-0.3),ws[ws.length-1].t[k][1]+0.3]}
function plStartToday(){const sess=DB.get("bk.sess",null);const d=sess&&sess.date===today()?sess.d:bkPlan.step+1;const s=bkSeg(d);
  PL.day=s.day;PL.scope="today";PL.ver=s.st.ver==="deep"?"deep":"basic";PL.started=false;plLoad(false)}
async function plLoad(autoplay){const D=bkDay(PL.day);if(!D){toast("這個 Day 還沒加入");return}
  PL.words=plWords();[PL.a,PL.b]=plRange();PL.loops=0;
  const p=D.audio[PL.ver].path;const u=bkUrls[p];
  if(!u){toast("準備原音中…");const x=await bkUrl(p);if(!x){toast("沒有網路，原音還沒存到手機");return}
    PL.on=true;PL.paused=true;plAu.src=x;plAu.load();plMedia();plDraw();toast("原音準備好了，請按播放");return}
  PL.on=true;
  if(plAu.src!==u){plAu.src=u;plAu.load()}
  plAu.playbackRate=PL.rate;
  if(autoplay){/* start inside the tap; jump to the range start once the file is open */
    if(plAu.readyState>=1)plPlay();
    else{plAu.play().catch(()=>{});PL.paused=false;plAu.addEventListener("loadedmetadata",()=>{plAu.currentTime=PL.a;plAu.playbackRate=PL.rate;plPlay()},{once:true})}}
  else if(plAu.readyState>=1)plAu.currentTime=PL.a;else plAu.addEventListener("loadedmetadata",()=>{plAu.currentTime=PL.a},{once:true});
  plMedia();plDraw()}
function plPlay(){bkStopClip();PL.started=true;try{stopEngine()}catch(e){}if(plAu.readyState>=1&&(plAu.currentTime<PL.a-0.5||plAu.currentTime>PL.b))plAu.currentTime=PL.a;
  plAu.play().then(()=>{PL.paused=false;plDraw()}).catch(()=>toast("播不出來，請再按一次播放"));
  clearInterval(PL.timer);PL.timer=setInterval(plTick,200)}
function plPause(){plAu.pause();PL.paused=true;clearInterval(PL.timer);plDraw()}
function plStop(){plPause();PL.on=false;plDraw()}
function plTick(){if(!PL.on)return;const t=plAu.currentTime;
  if(PL.sleepAt&&Date.now()>=PL.sleepAt){PL.sleepAt=0;PL.sleep=0;plPause();toast("睡眠定時到了，已經停止");return}
  if(t>=PL.b||plAu.ended){PL.loops++;if(PL.rep&&PL.loops>=PL.rep){plPause();plAu.currentTime=PL.a;return}plAu.currentTime=PL.a;if(plAu.paused)plAu.play().catch(()=>{})}
  const k=PL.ver==="deep"?"deep":"word";let i=PL.words.findIndex(w=>w.t&&t>=w.t[k][0]-0.3&&t<w.t[k][1]+0.08);
  if(i<0&&!plAu.paused){const nx=PL.words.find(w=>w.t&&w.t[k][0]>t);if(nx){plAu.currentTime=Math.max(0,nx.t[k][0]-0.12);i=PL.words.indexOf(nx)}}
  else if(i>=0&&!plAu.paused){/* a ○ word comes next: jump right when this word ends instead of waiting for the next tick */
    const w=PL.words[i],nx=PL.words[i+1];clearTimeout(PL.skipT);
    if(nx&&nx.t&&nx.t[k][0]-w.t[k][1]>1.5){const rem=(w.t[k][1]+0.08-t)/PL.rate;
      if(rem<1.2)PL.skipT=setTimeout(()=>{const c=plAu.currentTime;if(!plAu.paused&&c>=w.t[k][1]-0.6&&c<nx.t[k][0]-0.2)plAu.currentTime=Math.max(0,nx.t[k][0]-0.12)},Math.max(0,rem*1000))}}
  plSeekShow();let e=-1;const w=PL.words[i];if(PL.ver==="deep"&&w)e=(w.ex||[]).findIndex(x=>x.t&&t>=x.t[0]&&t<(x.tUK||x.t)[1]);
  if(i!==PL.cur){PL.cur=i;PL.ex=e;plDraw(true)}else if(e!==PL.ex){PL.ex=e;plDraw(true)}}
const fmtS=x=>{x=Math.max(0,Math.round(x));return Math.floor(x/60)+":"+String(x%60).padStart(2,"0")};
function plSeekShow(){const r=$("#pSeek");if(!r||r._drag)return;const v=Math.max(0,Math.min(PL.b-PL.a,plAu.currentTime-PL.a));r.value=v;const c=$("#pCur");if(c)c.textContent=fmtS(v)}
plAu.addEventListener("ended",()=>{if(PL.on)plTick()});
/* magazine audio starting (lesson, teacher's explanation, example clips) stops the book: never two sounds at once */
[au,ex,clipAu].forEach(a=>a.addEventListener("play",()=>{if(PL.on&&!PL.paused)plPause();if(bkEnd||!bkAu.paused)bkStopClip()}));
plAu.addEventListener("timeupdate",()=>{if(PL.on&&!PL.paused)plTick()}); /* keeps going while the screen is locked */
function plJump(dir){const k=PL.ver==="deep"?"deep":"word";const i=Math.max(0,Math.min(PL.words.length-1,(PL.cur<0?0:PL.cur)+dir));const w=PL.words[i];if(w&&w.t)plAu.currentTime=w.t[k][0]}
function plMedia(){if(!("mediaSession" in navigator))return;const ms=navigator.mediaSession;
  try{ms.metadata=new MediaMetadata({title:`Day ${PL.day}${PL.scope==="today"?"・今天的範圍":""}`,artist:BK.name,album:PL.ver==="deep"?BK.verDeep:BK.verBasic});
    ms.setActionHandler("play",plPlay);ms.setActionHandler("pause",plPause);ms.setActionHandler("previoustrack",()=>plJump(-1));ms.setActionHandler("nexttrack",()=>plJump(1))}catch(e){}}
function plDraw(light){bkMini();if(location.hash!=="#/player")return;
  if(light){$$(".plw").forEach((el,i)=>el.classList.toggle("on",i===PL.cur));$$(".plex").forEach(el=>el.classList.toggle("on",+el.dataset.wi===PL.cur&&+el.dataset.ei===PL.ex));const el=$(".plw.on");if(el)el.scrollIntoView({block:"center",behavior:"smooth"});return}
  viewPlayer()}
function viewPlayer(){cleanup=()=>{};bkPrime([PL.day]);
  if(!PL.on&&bkBook){if(!PL.words.length)plStartToday()}
  const D=bkDay(PL.day);const have=(bkBook&&bkBook.days||[]).map(x=>x.day);const s1=plSeg();
  const opt=(id,cur,arr,label)=>`<select id="${id}" class="plsel sm" aria-label="${label}">${arr.map(([v,l])=>`<option value="${v}" ${String(v)===String(cur)?"selected":""}>${l}</option>`).join("")}</select>`;
  const len=Math.max(0,PL.b-PL.a);const pos=Math.max(0,Math.min(len,plAu.currentTime-PL.a));
  V().innerHTML=`<div class="wrap" style="max-width:640px">
   <div class="plhead">
    <header style="display:flex;align-items:center;gap:8px;padding:8px 0 4px"><a class="back" href="#/book" aria-label="回書本">${ICON.back}</a><h1 style="flex:1;font-size:calc(19px*var(--fs));margin:0">聽全部語音 ${BTAG}</h1></header>
    ${!D?"":`<div class="plopts">${opt("pDay",PL.day,have.map(d=>[d,"Day "+d]),"Day")}${opt("pScope",PL.scope,[["today","今天的範圍"],["day","整個 Day"]],"範圍")}${opt("pVer",PL.ver,[["basic",BK.verBasic.split(" ").pop()],["deep",BK.verDeep.split(" ").pop()+"（含例句）"]],"版本")}${opt("pRate",PL.rate,[[0.8,"0.8x"],[0.9,"0.9x"],[1,"1x"],[1.1,"1.1x"],[1.25,"1.25x"]],"速度")}${opt("pSleep",PL.sleep,[[0,"不定時"],[15,"15 分後停"],[30,"30 分後停"],[60,"60 分後停"]],"睡眠定時")}</div>
    <div class="plrep" role="group" aria-label="重複">${[[1,"播一次"],[2,"重複 2 次"],[0,"一直重複"]].map(([v,l])=>`<button class="chip ${PL.rep===v?"on":""}" data-rep="${v}" aria-pressed="${PL.rep===v}">${l}</button>`).join("")}</div>
    <div class="plbar"><span id="pCur" class="small muted">${fmtS(pos)}</span><input type="range" id="pSeek" min="0" max="${len.toFixed(1)}" step="0.1" value="${pos.toFixed(1)}" aria-label="播放位置"><span class="small muted">${fmtS(len/PL.rate)}</span></div>
    <div class="plctl"><button class="icon" id="pPrev" aria-label="上一個字">${ICON.prev}</button><button class="plbig" id="pPlay" aria-label="${PL.paused?"播放":"暫停"}">${PL.paused?ICON.play:ICON.pause}</button><button class="icon" id="pNext" aria-label="下一個字">${ICON.next}</button></div>`}
   </div>
   ${!D?`<div class="box empty">這個 Day 還沒加入</div>`:`
   <div class="box list" style="margin-top:10px">${PL.words.map((w,i)=>`<button class="srow plw ${i===PL.cur?"on":""} ${s1.st.play.includes(w.part)?"":"dim"}" data-pw="${i}"><span class="small muted" style="width:22px">${w.n}</span><span class="t"><b class="en">${esc(w.w)}</b><span>${PL.ver==="deep"&&w.pos?`<i class="muted">${esc(w.pos)}</i> `:""}${esc(w.zh)}</span>${PL.ver==="deep"?(w.ex||[]).map((x,j)=>`<span class="plex ${i===PL.cur&&j===PL.ex?"on":""}" data-wi="${i}" data-ei="${j}"><i class="en">${esc(x.en)}</i><br>${esc(x.zh)}</span>`).join(""):""}</span><span class="small muted">${w.part==="56"?"●":"○"}</span></button>`).join("")}</div>
   <p class="note" style="margin:14px 0 30px">按 ▶ 從頭連續播（鎖定螢幕也會繼續）；點一個字只唸那個字。${s1.st.play.length===1?"這個階段只播 ● 的字，○ 的字會跳過。":""}${s1.parts.length>1?`今天的範圍有 ${s1.parts.length} 個 Day，聽完一個 Day 請在上面換下一個。`:""}</p>`}</div>`;
  if(!D)return;
  const re=()=>{PL.words=plWords();[PL.a,PL.b]=plRange();PL.loops=0;PL.cur=-1};
  $("#pPlay").onclick=()=>{if(!PL.on||!plAu.src){plLoad(true);return}PL.paused?plPlay():plPause()};
  $("#pPrev").onclick=()=>plJump(-1);$("#pNext").onclick=()=>plJump(1);
  $("#pDay").onchange=e=>{PL.day=+e.target.value;plLoad(!PL.paused)};
  $("#pScope").onchange=e=>{PL.scope=e.target.value;re();if(plAu.readyState>=1)plAu.currentTime=PL.a;viewPlayer()};
  $("#pVer").onchange=e=>{PL.ver=e.target.value;plLoad(!PL.paused)};
  $$("[data-rep]").forEach(b=>b.onclick=()=>{PL.rep=+b.dataset.rep;PL.loops=0;$$("[data-rep]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)})});
  $("#pRate").onchange=e=>{PL.rate=+e.target.value;plAu.playbackRate=PL.rate;viewPlayer()};
  $("#pSleep").onchange=e=>{PL.sleep=+e.target.value;PL.sleepAt=PL.sleep?Date.now()+PL.sleep*60000:0};
  const sk=$("#pSeek");sk.oninput=()=>{sk._drag=true;$("#pCur").textContent=fmtS(+sk.value)};
  sk.onchange=()=>{sk._drag=false;if(plAu.readyState>=1)plAu.currentTime=PL.a+(+sk.value);plTick()};
  $$("[data-pw]").forEach(b=>b.onclick=()=>{const i=+b.dataset.pw,w=PL.words[i];if(!w||!w.t)return;
    if(!PL.paused)plPause();const k=PL.ver==="deep"?"deep":"word";if(plAu.readyState>=1)plAu.currentTime=w.t[k][0];
    PL.cur=i;$$(".plw").forEach((el,j)=>el.classList.toggle("on",j===i));plSeekShow();
    const seg=PL.ver==="deep"?w.t.deep:bkWordSeg(w);const p=bkDay(PL.day).audio[PL.ver].path;const u=bkUrls[p];
    if(u)bkPlayRange(u,seg[0],seg[1]);else bkUrl(p).then(x=>{if(x)toast("原音準備好了，請再點一次");else tts(w.w)})})}

/* mini player above the tabs on other pages */
function bkMini(){let m=$("#bkMini");const show=PL.on&&PL.started&&location.hash!=="#/player"&&!document.body.classList.contains("full");
  document.body.classList.toggle("hasmini",show);
  if(!show){if(m)m.hidden=true;return}
  if(!m){m=document.createElement("div");m.id="bkMini";document.body.appendChild(m)}
  const w=PL.words[PL.cur];m.hidden=false;
  m.innerHTML=`<a href="#/player" class="t"><b class="en">${esc(w?w.w:"Day "+PL.day)}</b><span>聽全部語音・Day ${PL.day}${PL.scope==="today"?" 今天的範圍":""}</span></a><button id="bkMiniP" aria-label="${PL.paused?"播放":"暫停"}">${PL.paused?ICON.play:ICON.pause}</button><button id="bkMiniX" aria-label="關閉播放" class="x">${ICON.close}</button>`;
  $("#bkMiniP").onclick=()=>PL.paused?plPlay():plPause();$("#bkMiniX").onclick=plStop}

/* due-count badge on the 複習 tab */
function bkBadge(){const n=bkDueCards().length;$$('[data-nav="review"]').forEach(a=>{let b=a.querySelector(".nbadge");if(!n){if(b)b.remove();return}if(!b){b=document.createElement("span");b.className="nbadge";a.appendChild(b)}b.textContent=n>99?"99+":n})}

/* ---------- settings section ---------- */
function bkPrivHtml(){const c=bkCfg();const t=bkToken();const exp=c.tokenExp?daysBetween(today(),c.tokenExp):null;
  return `<details class="box fold" id="pvFold"><summary><b>私人資料 ${BTAG}</b><span class="small ${t&&bkBook?"okc":"muted"}">${t&&bkBook?"已連接":"未連接"}</span></summary>
  <div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:10px">
   <span class="small muted">放在你自己的 GitHub 私人 repo 裡的學習內容。token 只存在這台裝置，不會進備份檔。</span>
   <label class="small">repo<input id="bkRepo" class="inp" value="${esc(c.repo)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
   <label class="small">token${t?`<span class="okc">（已設定）</span>`:""}<input id="bkTok" class="inp" type="password" placeholder="${t?"要換新的才貼":"github_pat_…"}" autocomplete="off"></label>
   <label class="small">token 到期日（選填，設了會在到期前 14 天提醒）<input id="bkExp" class="inp" type="date" value="${esc(c.tokenExp)}"></label>
   ${exp!=null?`<span class="small ${exp<=14?"":"muted"}" style="${exp<=14?"color:var(--err)":""}">${exp<0?"已經過期":`還有 ${exp} 天`}</span>`:""}
   <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" id="bkSave">儲存並下載內容</button>${t?`<button class="ghost" id="bkOff">清掉 token</button>`:""}<span class="small muted" id="bkMsg"></span></div>
   <details class="bkhow"><summary class="small">怎麼申請 token？</summary>
    <ol class="small muted" style="margin:6px 0 0;padding-left:20px;line-height:1.7">
     <li>電腦打開 GitHub，右上角頭像 → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</li>
     <li>Expiration 選 No expiration 或 1 年（手機掉了就到同一頁把這把 token 刪掉）</li>
     <li>Repository access 選 Only select repositories，勾上面那個 repo</li>
     <li>Permissions → Repository permissions → Contents 選 Read-only（只能讀，不能改）</li>
     <li>按 Generate token，複製那一串（只顯示一次），貼到上面的 token 欄，按「儲存並下載內容」</li>
    </ol></details>
  </div></details>`}
function bkSettingsHtml(){if(!bkOn())return "";const c=bkCfg();const t=bkToken();const exp=c.tokenExp?daysBetween(today(),c.tokenExp):null;
  const st=bkPlan.start?`第 ${Math.min(BK.days,bkPlan.step+(bkPlan.last===today()?0:1))} / ${BK.days} 天・預計 ${md(bkFinishDate())} 完成`:"還沒開始";
  return `<details class="box fold" id="bkFold"><summary><b>書本 - ${esc(BK.name)} ${BTAG}</b><span class="small muted">${st}</span></summary>
  <div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:14px">
   <div><b>進度計畫</b>
    <div class="list" style="margin-top:6px">${BK.plans.map(p=>{const on=p.id===bkPlanObj().id;return `<details class="bkplan"><summary class="srow"><span class="t"><b>${esc(p.name)}</b><span>${esc(p.min||"")}／天・共 ${bkPlanDays(p)} 天</span></span><span class="small ${on?"okc":"muted"}">${on?"✓ 使用中":"可以改用"}</span></summary><div style="padding:0 14px 12px;display:flex;flex-direction:column;gap:8px"><span class="small muted">${esc(p.desc)}</span>${on?"":`<button class="mini" data-plan="${esc(p.id)}" style="align-self:flex-start">改用這個計畫</button>`}</div></details>`}).join("")}</div>
    <p class="note" style="margin-top:6px">換計畫時，已經學過的字和複習進度都保留，只把還沒學的內容照新計畫重排天數，之後也可以換回來。${esc(BK.planNote||"")}</p>
   </div>
   <div class="list">
    <div class="srow"><span class="t"><b>每天幾點換日</b><span>這個時間以前讀的，還算前一天</span></span><select id="bkDs" class="plsel">${[0,1,2,3,4,5,6].map(h=>`<option value="${h}" ${h===c.dayStart?"selected":""}>${h===0?"半夜 12 點":"凌晨 "+h+" 點"}</option>`).join("")}</select></div>
    <label class="srow"><span class="t"><b>只唸美式</b><span>關掉時：美式唸完接英式（單字和例句都是）</span></span><input type="checkbox" id="bkUs" ${c.usOnly?"checked":""}></label>
    <div class="srow"><span class="t"><b>存在手機的原音</b><span>${(bkAudSize()/1048576).toFixed(1)} MB・14 天沒用自動清掉，最多 100 MB</span></span><button class="mini" id="bkClr">清除</button></div>
   </div>
  </div></details>`}
function bkSettingsBind(){const c=bkCfg();if(!$("#bkSave"))return;
  $("#bkSave").onclick=async()=>{c.repo=$("#bkRepo").value.trim()||c.repo;c.tokenExp=$("#bkExp").value;const t=$("#bkTok").value.trim();if(t)DB.set("bk.token",t);saveSettings();
    if(!bkToken()){$("#bkMsg").textContent="請貼上 token";return}
    $("#bkMsg").textContent="連線中…";const ok=await bkSync(true);
    if(ok&&bkBook&&bkBook.title){bkGate();toast(`連接好了，已有 ${(bkBook.days||[]).length} 個 Day`);viewSettings();return}
    if(ok)DB.set("bk.book",bkBook=null);$("#bkMsg").textContent="讀不到，請確認 repo 和 token"};
  const off=$("#bkOff");if(off)off.onclick=()=>{if(!confirm("清掉這台裝置上的 token？書本會先藏起來，學習進度會保留，重新貼上就會回來。"))return;DB.set("bk.token","");PL.on&&plStop();bkGate();viewSettings()};
  if(!$("#bkDs"))return;
  $$("[data-plan]").forEach(b=>b.onclick=()=>{const p=BK.plans.find(x=>x.id===b.dataset.plan);if(!p)return;
    if(!confirm(`改用「${p.name}」？\n已經學過的字和複習進度都會保留，只把還沒學的內容照新計畫重排天數。之後可以再換回來。`))return;
    bkSwitchPlan(p.id);toast(`已改用 ${bkPlanShort(p)}，接下來從 ${bkSegLabel(bkCur())} 開始`);viewSettings();const f=$("#bkFold");if(f)f.open=true});
  $("#bkDs").onchange=e=>{c.dayStart=+e.target.value;saveSettings()};
  $("#bkUs").onchange=e=>{c.usOnly=e.target.checked;saveSettings()};
  $("#bkClr").onclick=async()=>{for(const p of Object.keys(bkAud))await IDB.del("bk:"+p);bkAud={};DB.set("bk.aud",bkAud);toast("清掉了，用到時會再下載");viewSettings()}}

if(BETA){
  const bkOnly=f=>(...a)=>{if(!bkOn()){go("#/");return}return f(...a)};
  route(/^\/book$/,bkOnly(viewBook),{nav:"book"});
  route(/^\/today$/,bkOnly(viewToday),{full:true,nav:"book"});
  route(/^\/player$/,bkOnly(viewPlayer),{nav:"book"});
  bkGate();
  route(/^\/review$/,viewReviewAll,{nav:"review"});
  if(bkOn()&&(!location.hash||location.hash==="#"||location.hash==="#/"))history.replaceState(null,"","#/book");
  window.addEventListener("hashchange",()=>setTimeout(()=>{bkMini();bkBadge()},0));
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){bkBadge();if(location.hash==="#/book"&&bkOn())viewBook()}});
  setTimeout(()=>{bkMini();bkBadge()},0);
}
