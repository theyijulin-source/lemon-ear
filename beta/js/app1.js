"use strict";
/* ========== storage ========== */
/* The test site lives in /beta/ on the same address. It keeps its own storage, so trying things there never touches the real lessons. */
const BETA=/\/beta\//.test(location.pathname);
const PFX=BETA?"elb.":"el.";
/* Features that aren't finished stay hidden */
/* beta-only features: on for the test site, off on the real site. Promote = set the flag to true (or remove it), drop its BTAG and its BETA_ONLY line. */
const FEAT={book:true,cards:true,magcards:false,drive:false,files:true,sync:BETA,dialog:BETA,asr2:BETA,tips:true};
/* "Beta" mark next to features that are only on the test site. When a feature is promoted, remove its BTAG and its line in BETA_ONLY. */
const BTAG=BETA?'<span class="btag" title="只在測試站">Beta</span>':"";
const BETA_ONLY=["重新抓取音檔和單字","對話課（說話者名字、Conversation 標題）對時間","語音辨識改成每 20 秒一段、漏掉的句子放在前後句中間"];
document.documentElement.classList.toggle("f-cards",FEAT.cards);document.documentElement.classList.toggle("f-drive",FEAT.drive);document.documentElement.classList.toggle("f-magcards",FEAT.magcards);document.documentElement.classList.toggle("beta",BETA);
const DB={
  get(k,d){try{const v=localStorage.getItem(PFX+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(PFX+k,JSON.stringify(v));return true}catch(e){toast("儲存空間滿了，請先備份再刪掉一些課程");return false}}
};
let lessons=DB.get("lessons",[]);
let cards=DB.get("cards",[]);
let settings=Object.assign({theme:"D",newPerDay:10,lastBackup:null,categories:["空中英語教室","大家說英語"],books:[]},DB.get("settings",{}));
let prog=DB.get("prog",{});
let actLog=DB.get("log",{});
const saveLessons=()=>DB.set("lessons",lessons);
const saveCards=()=>DB.set("cards",cards);
const saveSettings=()=>DB.set("settings",settings);
const saveProg=()=>DB.set("prog",prog);
function P(id){return prog[id]||(prog[id]={})}
function logToday(key,n=1){const d=today();const o=actLog[d]||(actLog[d]={});o[key]=(o[key]||0)+n;DB.set("log",actLog)}

/* audio files picked from the phone live in IndexedDB */
const IDB={
  db:null,
  open(){return this.db?Promise.resolve(this.db):new Promise((res,rej)=>{const r=indexedDB.open(BETA?"english-listening-beta":"english-listening",1);r.onupgradeneeded=()=>r.result.createObjectStore("audio");r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>rej(r.error)})},
  async put(k,blob){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction("audio","readwrite");t.objectStore("audio").put(blob,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})},
  async get(k){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction("audio").objectStore("audio").get(k);t.onsuccess=()=>res(t.result);t.onerror=()=>rej(t.error)})},
  async del(k){const db=await this.open();return new Promise(res=>{const t=db.transaction("audio","readwrite");t.objectStore("audio").delete(k);t.oncomplete=res;t.onerror=res})}
};
const blobUrls={};
async function audioSrc(u){
  if(!u)return "";
  if(u.startsWith("idb:")){if(blobUrls[u])return blobUrls[u];const b=await IDB.get(u.slice(4)).catch(()=>null);if(!b)return "";return blobUrls[u]=URL.createObjectURL(b)}
  if(u.startsWith("gdrive:"))return driveUrl(u.slice(7));
  return u;
}
/* ========== Google Drive audio ========== */
const DRIVE="https://www.googleapis.com/drive/v3/files";
function driveUrl(id){return settings.driveKey?`${DRIVE}/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(settings.driveKey)}`:""}
function driveId(text){text=(text||"").trim();if(!text)return "";
  const m=text.match(/\/folders\/([\w-]{10,})/)||text.match(/\/file\/d\/([\w-]{10,})/)||text.match(/[?&]id=([\w-]{10,})/);
  if(m)return m[1];return /^[\w-]{10,}$/.test(text)?text:""}
async function driveList(folder){
  if(!settings.driveKey)throw new Error("nokey");
  const out=[];let tok="";
  do{const q=encodeURIComponent(`'${folder}' in parents and trashed=false`);
    const r=await fetch(`${DRIVE}?q=${q}&fields=nextPageToken,files(id,name,mimeType,size)&orderBy=folder,name&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&key=${encodeURIComponent(settings.driveKey)}${tok?"&pageToken="+tok:""}`);
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error((j.error&&j.error.message)||("HTTP "+r.status));
    out.push(...(j.files||[]));tok=j.nextPageToken||"";}while(tok);
  return out.filter(f=>f.mimeType==="application/vnd.google-apps.folder"||/^audio\//.test(f.mimeType)||/\.(mp3|m4a|aac|wav|ogg)$/i.test(f.name))}
function driveErr(e){const m=String(e&&e.message||e);
  if(m==="nokey")return "還沒有 Google Drive 金鑰，請先到「設定」填入";
  if(/not found/i.test(m))return "找不到這個資料夾，請確認分享設成「知道連結的任何人」";
  if(/API key|referer|blocked|PERMISSION_DENIED|forbidden|has not been used|disabled/i.test(m))return "金鑰不能用：請確認已啟用 Google Drive API，且網站限制有加上這個網址";
  return "讀不到 Google Drive："+m}

/* ========== themes ========== */
const THEMES={
 D:{name:"晴空檸檬",v:["#F2F7FC","#FFFFFF","#D6E4F0","#E4EDF6","#FFF0B3","#E2ECF6","#D9E6F2","#FFE07A","#C9DAEA","#A9C3DC","#2F3E4E","#5E6E7E","#3A5470","#3C7A56","#FFD866","#3D3000","#2F6CA8","47,62,78"]},
 B:{name:"薄荷蜜桃",v:["#F2F8F2","#FFFFFD","#D5E7DA","#E4EFE6","#FFE2D4","#E1EFE4","#D9E9DD","#FFC3AA","#C9DFD0","#A9CDB6","#34463D","#62756B","#3C5E4E","#2F7A5C","#FFB199","#4A2418","#2F7A5C","52,70,61"]},
 C:{name:"櫻花奶茶",v:["#FFF6F4","#FFFDFC","#F3DCD8","#F7E7E4","#FFDDE2","#FBE9E7","#F4DFDC","#F7BFC9","#EBCFCB","#E0B4B6","#4D3838","#7D6363","#6E4646","#4F7A55","#F6A7B8","#4A1F2A","#B24E68","77,56,56"]},
 E:{name:"星夜",dark:true,err:"#F4A68F",errbg:"#4A2E2A",v:["#1B2130","#242B3B","#353F54","#2E3648","#4A4532","#2E3648","#3A4458","#7A6A30","#46516A","#5C6984","#E9E6DE","#A7AFBD","#C8D2E2","#8FD0A0","#F3CD6A","#2A2208","#F3CD6A","0,0,0"]}
};
const TVARS=["bg","paper","line","line2","hi","seg","track","hiword","pop","dash","text","muted","dark","green","btn","btntxt","acc","shadow"];
function applyTheme(){if(!THEMES[settings.theme])settings.theme="D";const t=THEMES[settings.theme];const r=document.documentElement.style;TVARS.forEach((k,i)=>r.setProperty("--"+k,t.v[i]));r.setProperty("--err",t.err||"#8A3B1E");r.setProperty("--errbg",t.errbg||"#FBEDE4");r.colorScheme=t.dark?"dark":"light";document.documentElement.dataset.dark=t.dark?"1":"";document.querySelector('meta[name=theme-color]').content=t.v[0]}

/* ========== utils ========== */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0")};
const pad=n=>String(n).padStart(2,"0");
const dstr=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today=()=>dstr(new Date(Date.now()-(FEAT.book?((typeof settings!=="undefined"&&settings.bk&&settings.bk.dayStart!=null)?settings.bk.dayStart:4):0)*36e5)); /* test site: a study day starts at 4 AM (設定) */
const addDays=(s,n)=>{const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return dstr(d)};
const daysBetween=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/864e5);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const WK="日一二三四五六";
function md(s){if(!s)return"";const[y,m,d]=s.split("-");return `${+m} 月 ${+d} 日`}
let toastTimer=null;
function toast(msg,undo){const t=$("#toast");t.innerHTML=`<span style="flex:1">${esc(msg)}</span>${undo?'<button type="button">復原</button>':""}`;t.hidden=false;clearTimeout(toastTimer);
  if(undo)t.querySelector("button").onclick=()=>{undo();t.hidden=true};toastTimer=setTimeout(()=>t.hidden=true,undo?6000:2800)}
function download(name,obj){const b=new Blob([JSON.stringify(obj,null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function pickFiles(accept,multiple){return new Promise(res=>{const i=document.createElement("input");i.type="file";i.accept=accept;i.multiple=!!multiple;i.onchange=()=>res([...i.files]);i.click()})}
let pronAudio=null;
function say(text){
  const t=String(text||"").replace(/\(.*?\)/g,"").trim();if(!t)return;
  const d=dictCache[t.toLowerCase()];
  if(d&&d.audio){try{if(pronAudio)pronAudio.pause();pronAudio=new Audio(d.audio);pronAudio.play().catch(()=>tts(t));return}catch(e){}}
  tts(t);if(!(t.toLowerCase() in dictCache))dict(t);
}
function tts(t){
  if(!("speechSynthesis" in window)){toast("這個瀏覽器不支援發音");return}
  const s=speechSynthesis;if(s.speaking||s.pending)s.cancel();
  const u=new SpeechSynthesisUtterance(t);u.lang="en-US";u.rate=.85;
  const v=s.getVoices().find(v=>/en[-_]US/i.test(v.lang));if(v)u.voice=v;
  setTimeout(()=>{try{s.resume();s.speak(u)}catch(e){}},60);
}
const AITAG='<span class="aitag" title="這段是 AI 補充的，不是雜誌原文">AI 補充</span>';
const DICTTAG='<span class="aitag" title="來自免費字典（中文：ECDICT 英漢字典；英文解釋：線上英英字典）">字典</span>';
const srcTag=s=>s==="ai"?AITAG:s==="dict"?DICTTAG:"";
const ICON={
 rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>',
 rep1:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/><path d="M11 10l1.5-1v6" stroke-width="1.8"/></svg>',
 edit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
 close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 play:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>',
 pause:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>',
 prev:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h2v12H3zM14 2v12L6 8z"/></svg>',
 next:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M11 2h2v12h-2zM2 2v12l8-6z"/></svg>',
 stop:'<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 3h10v10H3z"/></svg>',
 eye:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:18px;height:18px"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
 cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:24px;height:24px"><rect x="4" y="5" width="13" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/></svg>',
 shield:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;margin-top:1px"><path d="M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7z"/></svg>',
 qr:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>',
 bm:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
};
/* ========== Lemon Ear mascot ========== */
function mascot(px,mood,cls){
  mood=mood||"plain";const AC="#E9A3B9",BL="#8DB6D9";
  const st=(x,y,r,c)=>`<path d="M${x} ${y-r}Q${x+r*.15} ${y-r*.15} ${x+r} ${y}Q${x+r*.15} ${y+r*.15} ${x} ${y+r}Q${x-r*.15} ${y+r*.15} ${x-r} ${y}Q${x-r*.15} ${y-r*.15} ${x} ${y-r}Z" fill="${c}"/>`;
  const nt=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -14V0M0 -14Q6 -12 7 -6" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="-2.8" cy=".6" rx="3.6" ry="2.8" fill="${c}" transform="rotate(-20 -2.8 .6)"/></g>`;
  let deco="";
  if(mood==="happy")deco=st(14,22,5.5,AC)+st(88,80,4,BL)+nt(88,30,.75,BL);
  if(mood==="hi")deco=`<rect x="70" y="6" width="24" height="16" rx="8" class="hp"/><path d="M75 20L72 27L81 21Z" class="hp"/><text x="82" y="17.6" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="10" class="hpt">Hi</text>`;
  if(mood==="listen")deco=`<g class="mn">${nt(90,34,.75,AC)}</g><g class="mn d2">${nt(10,30,.65,BL)}</g>`;
  const F="#5B4A1F",ln=d=>`<path d="${d}" fill="none" stroke="${F}" stroke-width="1.9" stroke-linecap="round"/>`;
  const face=mood==="happy"?ln("M40.5 61Q43 58.4 45.5 61M54.5 61Q57 58.4 59.5 61")+ln("M46.5 66Q50 69.2 53.5 66")
    :mood==="listen"?ln("M40.5 59.6Q43 62 45.5 59.6M54.5 59.6Q57 62 59.5 59.6")+ln("M47.5 66.4Q50 68 52.5 66.4")
    :`<circle cx="43" cy="60" r="2.1" fill="${F}"/><circle cx="57" cy="60" r="2.1" fill="${F}"/>`+ln("M47.2 66Q50 68.4 52.8 66");
  const vb=mood==="plain"?"8 8 84 84":"0 0 100 100";
  return `<svg class="masc ${cls||""}" width="${px}" height="${px}" viewBox="${vb}" aria-hidden="true">
<path d="M50 31C48 21 53 15 61 13C62 22 57 28 50 31Z" fill="#6FAF6A"/>
<path d="M15 60L21 56C23 40 35 31 50 31C65 31 77 40 79 56L85 60L79 64C77 78 65 86 50 86C35 86 23 78 21 64Z" fill="#F6D04D"/>
<path d="M31 44C35 39 40 37 45 36" fill="none" stroke="#FBE79A" stroke-width="3" stroke-linecap="round"/>
<path d="M20 60C20 24 80 24 80 60" fill="none" class="hpr" stroke-width="9" stroke-linecap="round"/><path d="M20 60C20 24 80 24 80 60" fill="none" class="hps" stroke-width="5.5" stroke-linecap="round"/>
<rect x="12" y="53" width="13" height="20" rx="5" class="hp"/><rect x="75" y="53" width="13" height="20" rx="5" class="hp"/>${face}${deco}</svg>`}
function streak(){const on=k=>{const o=actLog[k];return o&&(o.listened||o.reviewed)};const d=new Date();if(!on(dstr(d)))d.setDate(d.getDate()-1);let n=0;while(on(dstr(d))&&n<999){n++;d.setDate(d.getDate()-1)}return n}
function celebrate(title,sub){const o=document.createElement("div");o.className="cele";o.setAttribute("role","status");
  o.innerHTML=`<div class="cele-c">${mascot(116,"happy","pop")}<b>${esc(title)}</b><span>${esc(sub||"")}</span><button class="btn" type="button">好</button></div>`;
  const close=()=>o.remove();o.onclick=e=>{if(e.target===o||e.target.closest("button"))close()};document.body.appendChild(o);setTimeout(close,6000)}


/* ========== SRS ========== */
const INT=[1,2,4,7,15,30,60];
function newToday(){return (actLog[today()]||{}).newLearned||0}
function dueCards(){const t=today();return cards.filter(c=>c.due&&c.due<=t)}
function newCards(){return cards.filter(c=>!c.due)}
function reviewQueue(){const due=dueCards();const room=Math.max(0,settings.newPerDay-newToday());return [...due.sort((a,b)=>a.due<b.due?-1:1),...newCards().slice(0,room)]}
function nextLabel(c){if(!c.due)return "新字";const n=daysBetween(today(),c.due);return n<=0?"今天到期":n===1?"明天複習":`${n} 天後複習`}
function grade(c,g){const t=today();const wasNew=!c.due;const s=c.step||0;
  if(g===2){c.due=addDays(t,INT[Math.min(s,6)]);c.step=Math.min(s+1,6)}
  else if(g===1){c.due=addDays(t,INT[Math.max(s-1,0)])}
  else{c.step=0;c.due=addDays(t,1)}
  c.reps=(c.reps||0)+1;c.last=t;if(wasNew)logToday("newLearned");logToday("reviewed");saveCards()}
function gradeLabel(c,g){const s=c.step||0;const n=g===2?INT[Math.min(s,6)]:g===1?INT[Math.max(s-1,0)]:1;return n===1?"明天":`${n} 天後`}

/* ========== cards helpers ========== */
function findCard(w,lessonId){const k=w.toLowerCase();return cards.find(c=>c.w.toLowerCase()===k&&(!lessonId||c.lessonId===lessonId))||cards.find(c=>c.w.toLowerCase()===k)}
function addCard(o){const ex=findCard(o.w);if(ex)return ex;const c=Object.assign({id:uid(),created:today(),due:null,step:0,reps:0},o);cards.push(c);saveCards();if(!c.ipa||!c.def)fillFromDict(c);return c}
let lastRemoved=null;
function removeCard(id,after){const i=cards.findIndex(c=>c.id===id);if(i<0)return;const c=cards[i];cards.splice(i,1);saveCards();lastRemoved={c,i};
  toast(`已移除「${c.w}」`,()=>{cards.splice(Math.min(lastRemoved.i,cards.length),0,lastRemoved.c);saveCards();after&&after()});after&&after()}

/* free dictionary (dictionaryapi.dev) for phonetics + English definition */
const dictCache=DB.get("dict",{});
async function dict(word){
  const w=word.toLowerCase().trim();if(!w||!/^[a-z][a-z' -]*$/.test(w))return null;
  if(w in dictCache&&(dictCache[w]===null||"audio" in dictCache[w]))return dictCache[w];
  const tries=[w];if(w.endsWith("ies"))tries.push(w.slice(0,-3)+"y");if(w.endsWith("es"))tries.push(w.slice(0,-2));if(w.endsWith("s"))tries.push(w.slice(0,-1));if(w.endsWith("ed")){tries.push(w.slice(0,-2));tries.push(w.slice(0,-1))}if(w.endsWith("ing")){tries.push(w.slice(0,-3));tries.push(w.slice(0,-3)+"e")}
  for(const t of tries){
    try{const r=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(t));if(!r.ok)continue;const j=await r.json();const e=j[0];
      const ipa=(e.phonetic||(e.phonetics||[]).map(p=>p.text).find(Boolean)||"").replace(/^\/|\/$/g,"");
      const m=(e.meanings||[])[0]||{};const d=(m.definitions||[])[0]||{};
      const ex=(e.meanings||[]).flatMap(m=>m.definitions||[]).map(d=>d.example).find(Boolean)||"";
      const pos={noun:"n",verb:"v",adjective:"adj",adverb:"adv"}[m.partOfSpeech]||m.partOfSpeech||"";
      const ph=e.phonetics||[];const au2=(ph.find(p=>/-us\.mp3$/.test(p.audio||""))||ph.find(p=>p.audio)||{}).audio||"";
      const out={lemma:e.word,ipa,pos,def:d.definition||"",ex,audio:au2};dictCache[w]=out;if(e.word&&!dictCache[e.word.toLowerCase()])dictCache[e.word.toLowerCase()]=out;DB.set("dict",dictCache);return out}catch(e){return null}
  }
  dictCache[w]=null;DB.set("dict",dictCache);return null;
}
/* free English→Chinese dictionary, bundled with the app (ECDICT, MIT license), one file per first letter */
const zhShards={};
function zhShard(ch){ch=/[a-z]/.test(ch)?ch:"_";if(!zhShards[ch])zhShards[ch]=fetch(`${BETA?"../":""}dict/zh/${ch}.json`).then(r=>r.ok?r.json():{}).catch(()=>{delete zhShards[ch];return {}});return zhShards[ch]}
async function zhDict(word){
  const w=String(word||"").toLowerCase().replace(/’/g,"'").trim();if(!w||!/^[a-z]/.test(w))return null;
  const tries=[w];if(w.endsWith("'s"))tries.push(w.slice(0,-2));if(w.endsWith("ies"))tries.push(w.slice(0,-3)+"y");if(w.endsWith("es"))tries.push(w.slice(0,-2));if(w.endsWith("s"))tries.push(w.slice(0,-1));
  if(w.endsWith("ied"))tries.push(w.slice(0,-3)+"y");if(w.endsWith("ed")){tries.push(w.slice(0,-2));tries.push(w.slice(0,-1));tries.push(w.slice(0,-3))}if(w.endsWith("ing")){tries.push(w.slice(0,-3));tries.push(w.slice(0,-3)+"e");tries.push(w.slice(0,-4))}
  if(w.endsWith("ly"))tries.push(w.slice(0,-2));if(w.endsWith("er"))tries.push(w.slice(0,-2));if(w.endsWith("est"))tries.push(w.slice(0,-3));
  for(const t of tries){if(!t)continue;const d=await zhShard(t[0]);let v=d[t];
    if(typeof v==="string"&&v[0]==="="){const l=v.slice(1);v=(await zhShard(l[0]))[l];if(Array.isArray(v))return {lemma:l,ipa:v[0],zh:v[1]};continue}
    if(Array.isArray(v))return {lemma:t,ipa:v[0],zh:v[1]}}
  return null;
}
async function fillFromDict(c){if(!c.zh){const z=await zhDict(c.w);if(z){c.zh=z.zh;c.zhSrc="dict";saveCards()}}const d=await dict(c.w);if(!d)return;let ch=false;for(const k of ["ipa","pos","def"]){if(!c[k]&&d[k]){c[k]=d[k];ch=true;if(k==="def")c.defSrc="dict"}}if(!c.ex&&d.ex){c.ex=d.ex;ch=true}if(ch)saveCards()}

/* ========== router ========== */
let cleanup=null;
const ROUTES=[];
function route(re,fn,opts={}){ROUTES.push({re,fn,opts})}
function go(h){if(location.hash===h)render();else location.hash=h}
function render(){
  if(cleanup){try{cleanup()}catch(e){}cleanup=null}
  hideTip();
  const h=location.hash.replace(/^#/,"")||"/";
  for(const r of ROUTES){const m=h.match(r.re);if(m){
    document.body.classList.toggle("full",!!r.opts.full);
    $$("[data-nav]").forEach(a=>a.classList.toggle("on",a.dataset.nav===r.opts.nav));
    window.scrollTo(0,0);r.fn(...m.slice(1).map(decodeURIComponent));return}}
  go("#/");
}
window.addEventListener("hashchange",render);
const V=()=>$("#view");

/* ========== home ========== */
let homeFilter="全部";
function lessonBadge(l){const p=prog[l.id]||{};if(p.exPos>30&&!p.exDone)return `<span class="small muted">講解聽到 ${fmt(p.exPos)}</span>`;if(p.listened)return `<span class="small okc">✓ 聽過</span>`;return `<span class="tag">新課</span>`}
function lessonItem(l){const[y,m,d]=(l.date||"").split("-");
  return `<div class="box lrow"><a class="lsn" href="#/lesson/${encodeURIComponent(l.id)}/listen">
  <div class="d"><div class="small muted">${m?+m+" 月":""}</div><b>${d?+d:""}</b></div>
  <div class="t"><span class="en">${esc(l.title)}</span><span class="small muted">${esc(l.category||"")}${l.duration?"・"+fmt(l.duration):""}</span></div>
  ${lessonBadge(l)}</a><button class="more" data-more="${esc(l.id)}" aria-label="更多：${esc(l.title)}">⋯</button></div>`}
/* month folders on the home page: key = category|yyyy-mm */
const monthKey=l=>{const[y,m]=(l.issue||l.date||"").split("-");return y&&m?`${y}-${m.padStart(2,"0")}`:""};
const monthName=k=>{if(!k)return "未分月份";const[y,m]=k.split("-");return `${y} 年 ${+m} 月`};
function groupLessons(ls){const cats={};ls.forEach(l=>{const c=l.category||"其他",k=monthKey(l);((cats[c]=cats[c]||{})[k]=cats[c][k]||[]).push(l)});
  return Object.entries(cats).map(([c,ms])=>({cat:c,months:Object.entries(ms).sort((a,b)=>b[0].localeCompare(a[0])).map(([k,arr])=>({key:k,lessons:arr}))}))}
/* a small menu that slides up from the bottom */
function actionSheet(title,acts){const ov=document.createElement("div");ov.className="modal sheetm";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");
  ov.innerHTML=`<div class="sheet"><b style="font-size:calc(15px*var(--fs))">${esc(title)}</b>${acts.map((a,i)=>`<button class="${a.danger?"ghost danger":"ghost"}" data-a="${i}">${esc(a.label)}${a.beta?" "+BTAG:""}</button>`).join("")}<button class="mini" data-a="x" style="align-self:center">取消</button></div>`;
  document.body.appendChild(ov);const end=()=>ov.remove();
  ov.onclick=e=>{const b=e.target.closest("[data-a]");if(e.target===ov||b&&b.dataset.a==="x"){end();return}if(b){end();acts[+b.dataset.a].run()}};
  const f=ov.querySelector("[data-a]");if(f)f.focus()}
function lessonMenu(l){actionSheet(l.title,[
  {label:"編輯",run:()=>go(`#/lesson/${encodeURIComponent(l.id)}/edit`)},
  ...(l.source?[{label:"打開原始網頁 ↗",run:()=>window.open(l.source,"_blank","noopener")}]:[]),
  ...(l.source&&FEAT.sync?[{label:"重新抓取音檔和單字",beta:true,run:async()=>{if(await syncLesson(l))render()}}]:[]),
  {label:"匯出這課",run:()=>exportLessons([l])},
  {label:"刪除這課",danger:true,run:()=>delLessons([l])}])}
function monthMenu(cat,key,ls){actionSheet(`${cat}・${monthName(key)}（${ls.length} 課）`,[
  {label:"匯出整個月（一個檔）",run:()=>exportLessons(ls,`${cat}-${key||"其他"}`)},
  {label:"刪除整個月",danger:true,run:()=>delLessons(ls)}])}
function delLessons(ls){if(!ls.length)return false;const n=cards.filter(c=>ls.some(l=>l.id===c.lessonId)).length;
  if(!confirm(`刪除${ls.length>1?` ${ls.length} 課`:`「${ls[0].title}」`}？\n進度和書籤會一起刪掉${n?`（從這些課加入的 ${n} 張單字卡會保留）`:""}。刪了不能復原，建議先匯出或備份。`))return false;
  const ids=new Set(ls.map(l=>l.id));lessons=lessons.filter(x=>!ids.has(x.id));ls.forEach(l=>{delete prog[l.id];if((l.audio||"").startsWith("idb:"))IDB.del(l.audio.slice(4))});
  saveLessons();saveProg();toast(`刪掉了 ${ls.length} 課`);render();return true}
function weekHtml(){const t=new Date();const dow=(t.getDay()+6)%7;let h="";let days=0,words=0;
  for(let i=0;i<7;i++){const d=new Date(t);d.setDate(t.getDate()-dow+i);const k=dstr(d);const o=actLog[k];const on=o&&(o.listened||o.reviewed);if(on)days++;if(o)words+=o.newLearned||0;h+=`<div><i class="${on?"on":""}"></i>${"一二三四五六日"[i]}</div>`}
  return {h,days,words}}
function viewHome(){
  const q=reviewQueue();const due=dueCards().length;const nw=q.length-Math.min(due,q.length);
  const cats=[...new Set([...lessons.map(l=>l.category).filter(Boolean)])];
  const books=[...new Set(cards.filter(c=>c.kind==="book"&&!c.bk).map(c=>c.book))];
  if(homeFilter!=="全部"&&!cats.includes(homeFilter)&&!books.includes(homeFilter))homeFilter="全部";
  const d=new Date();
  const todayCard=`<div class="box today ${"mob"}"><div class="ic">${ICON.cards}</div><div style="flex:1;display:flex;flex-direction:column"><b style="font-size:calc(16px*var(--fs))">${due?`今天要複習 ${due} 張單字卡`:"今天沒有到期的卡片"}</b><span class="small muted">${nw?`另有 ${nw} 個新字可以學`:cards.length?"做得很好！":"在課文裡點單字就能加入"}</span></div>${q.length?`<a class="btn" href="#/review">開始</a>`:""}</div>`;
  let list="";
  const ls=lessons.filter(l=>homeFilter==="全部"||l.category===homeFilter).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.title<a.title?-1:1));
  const open=settings.openMonths||{};let first=true;
  for(const g of groupLessons(ls)){list+=`<h2 class="sec">${esc(g.cat)}</h2>`;
    for(const m of g.months){const id=g.cat+"|"+m.key;const isOpen=id in open?open[id]:first;first=false;const done=m.lessons.filter(l=>(prog[l.id]||{}).listened).length;
      list+=`<details class="mfold" data-mk="${esc(id)}" ${isOpen?"open":""}><summary><span class="fi" aria-hidden="true">📁</span><b>${esc(monthName(m.key))}</b><span class="small muted">${m.lessons.length} 課${done?`・聽過 ${done}`:""}</span><button class="more" data-mmore="${esc(id)}" aria-label="這個月的選項">⋯</button></summary><div class="lsgrid">${m.lessons.map(lessonItem).join("")}</div></details>`}}
  const bookList=books.filter(b=>homeFilter==="全部"||homeFilter===b);
  if(bookList.length)list+=`<h2 class="sec">書本單字</h2><div class="lsgrid">${bookList.map(b=>{const cs=cards.filter(c=>c.kind==="book"&&c.book===b);const units=[...new Set(cs.map(c=>c.unit).filter(Boolean))];return `<div class="box"><a class="lsn" href="#/cards/${encodeURIComponent(b)}"><div class="d"><b>📘</b></div><div class="t"><span style="font-size:calc(16px*var(--fs));font-weight:700">${esc(b)}</span><span class="small muted">${units.length?units.length+" 個章節・":""}${cs.length} 張卡</span></div></a></div>`}).join("")}</div>`;
  if(!lessons.length&&!books.length)list=`<div class="empty box" style="margin-top:12px">${mascot(96,"hi")}<b style="color:var(--text);font-size:calc(16px*var(--fs))">還沒有課程，加第一課吧！</b><span>匯入 Claude 整理好的課程檔，或自己新增一課。</span><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn" id="hImp">匯入課程檔</button><a class="ghost" href="#/add" style="text-decoration:none">新增課程</a></div></div>`;
  const w=weekHtml();const sk=streak();
  V().innerHTML=`<div class="wrap"><div class="home"><div>
   <header class="page-h"><span class="small muted">${d.getMonth()+1} 月 ${d.getDate()} 日・週${WK[d.getDay()]}</span><h1 class="brandh">${mascot(36)}Lemon Ear</h1></header>
   ${sk?`<div class="streak mob">${mascot(30)}<span>連續學習 <b>${sk}</b> 天，繼續加油！</span></div>`:""}
   ${backupDue()?`<div class="warn" id="bkWarn" style="margin-top:12px;align-items:center">${ICON.shield}<span style="flex:1">${backupDue()>=999?"還沒備份過課程":`已經 ${backupDue()} 天沒備份了`}，資料只存在這台裝置。</span><button class="btn" id="bkNow" style="padding:6px 14px">備份</button><button class="icon" id="bkLater" aria-label="今天先不要" style="width:30px;height:30px">${ICON.close}</button></div>`:""}
   ${todayCard}
   <div class="chips" style="margin-top:14px" role="group" aria-label="分類">${["全部",...cats,...books].map(c=>`<button class="chip ${c===homeFilter?"on":""}" data-f="${esc(c)}">${esc(c)}</button>`).join("")}</div>
   ${list}
  </div>
  <aside class="home-side">
   <div class="box" style="padding:20px;display:flex;flex-direction:column;gap:10px"><span class="small muted">今天</span><b style="font-size:calc(20px*var(--fs))">${due?`${due} 張單字卡要複習`:"沒有到期的卡片"}</b><span class="small muted">${nw?`另有 ${nw} 個新字可以學`:""}</span>${q.length?`<a class="btn block" href="#/review" style="padding:11px">開始複習</a>`:""}</div>
   <div class="box" style="padding:20px;display:flex;flex-direction:column;gap:8px"><span class="small muted">這週</span><div class="week">${w.h}</div><span style="font-size:calc(13px*var(--fs))">學了 ${w.days} 天・新學 ${w.words} 個字</span>${sk?`<div class="streak">${mascot(30)}<span>連續學習 <b>${sk}</b> 天</span></div>`:""}</div>
  </aside></div></div>
  <a class="btn fab" href="#/add">＋ 新增課程</a>`;
  $$("[data-f]").forEach(b=>b.onclick=()=>{homeFilter=b.dataset.f;viewHome()});
  $$("details.mfold").forEach(d=>d.addEventListener("toggle",()=>{settings.openMonths=Object.assign(settings.openMonths||{},{[d.dataset.mk]:d.open});saveSettings()}));
  $$("[data-more]").forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const l=lessons.find(x=>x.id===b.dataset.more);if(l)lessonMenu(l)});
  $$("[data-mmore]").forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const[c,k]=b.dataset.mmore.split("|");monthMenu(c,k,lessons.filter(l=>(l.category||"其他")===c&&monthKey(l)===k))});
  const hi=$("#hImp");if(hi)hi.onclick=importLessons;
  const bn=$("#bkNow");if(bn)bn.onclick=async()=>{if(await doBackup())viewHome()};
  const bl=$("#bkLater");if(bl)bl.onclick=()=>{settings.backupSnooze=today();saveSettings();$("#bkWarn").remove()};
}
route(/^\/$/,viewHome,{nav:"home"});

/* ========== import / export ========== */
function validLesson(o){return o&&Array.isArray(o.sentences)&&o.sentences.length&&o.title}
async function importLessons(){
  const files=await pickFiles(".json,application/json",true);if(!files.length)return;
  let n=0,bad=0,upd=0;
  for(const f of files){try{const o=JSON.parse(await f.text());
    if(o.format==="english-listening-backup"){await restoreBackup(o);continue}
    const arr=o.format==="english-listening-bundle"?o.lessons||[]:Array.isArray(o)?o:[o];
    for(const l of arr){if(!validLesson(l)){bad++;continue}if(!l.id)l.id=uid();delete l.myCards;const i=lessons.findIndex(x=>x.id===l.id);if(i>=0){lessons[i]=l;upd++}else lessons.push(l);if(l.category&&!settings.categories.includes(l.category))settings.categories.push(l.category);n++}
  }catch(e){bad++}}
  saveLessons();saveSettings();
  toast(n?`匯入了 ${n} 課${upd?`（其中 ${upd} 課是更新舊的）`:""}${bad?`，${bad} 個看不懂`:""}`:"這個檔案不是課程檔");
  render();
}
/* hand a file to the phone's share sheet (Files, Google Drive, LINE, AirDrop…); download it elsewhere */
async function shareFile(name,text,title){
  try{const f=new File([text],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|Android/i.test(navigator.userAgent)){await navigator.share({files:[f],title});return true}}
  catch(e){if(e&&e.name==="AbortError")return false}
  download(name,JSON.parse(text));return true}
const packLesson=l=>Object.assign({},l,{format:"english-listening-lesson",version:1,myCards:cards.filter(c=>c.lessonId===l.id).map(c=>c.w)});
const safeName=t=>String(t||"").replace(/[^\w一-鿿-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,50);
async function exportLessons(ls,label){if(!ls.length)return;
  if(ls.length===1){const l=ls[0];const ok=await shareFile(`lesson-${l.date||""}-${safeName(l.title)}.json`,JSON.stringify(packLesson(l),null,1),l.title);if(ok)toast("匯出好了");return}
  const name=`lemon-ear-${safeName(label||"lessons-"+today())}.json`;
  const ok=await shareFile(name,JSON.stringify({format:"english-listening-bundle",version:1,at:new Date().toISOString(),title:label||"",lessons:ls.map(packLesson)},null,1),label||"Lemon Ear 課程");
  if(ok)toast(`匯出了 ${ls.length} 課（一個檔）`)}
function exportLesson(l){const o=Object.assign({},l,{format:"english-listening-lesson",version:1,myCards:cards.filter(c=>c.lessonId===l.id).map(c=>c.w)});download(`lesson-${(l.date||"")}-${l.title.replace(/[^\w一-鿿-]+/g,"-").slice(0,40)}.json`,o)}
/* Backup: on phones, open the share sheet so the file can go to Files / iCloud; elsewhere, download it. */
async function doBackup(){
  const name=`lemon-ear-backup-${today()}.json`;const text=JSON.stringify(backupObj(),null,1);
  let ok=false;
  try{const f=new File([text],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|Android/i.test(navigator.userAgent)){await navigator.share({files:[f],title:"Lemon Ear 備份"});ok=true}}
  catch(e){if(e&&e.name==="AbortError"){toast("沒有備份");return false}}
  if(!ok){download(name,JSON.parse(text));ok=true}
  settings.lastBackup=new Date().toISOString();saveSettings();toast("備份好了");return true}
function backupDue(){const lb=settings.lastBackup;if(!lessons.length)return 0;const n=lb?daysBetween(lb.slice(0,10),today()):999;if(n<=7)return 0;if(settings.backupSnooze===today())return 0;return n}
function backupObj(){return {format:"english-listening-backup",version:1,at:new Date().toISOString(),lessons,cards,settings,prog,log:actLog,...(FEAT.book?{bkPlan:DB.get("bk.plan",null)}:{})}}
async function restoreBackup(o){
  if(!o||o.format!=="english-listening-backup"){toast("這不是備份檔");return}
  if(!confirm(`還原備份（${(o.at||"").slice(0,10)}）？\n會用備份裡的課程、單字卡和進度，取代這台裝置現有的資料。`))return;
  lessons=o.lessons||[];cards=o.cards||[];prog=o.prog||{};actLog=o.log||{};settings=Object.assign(settings,o.settings||{});
  if(FEAT.book&&o.bkPlan){DB.set("bk.plan",o.bkPlan);DB.set("bk.sess",null)}
  saveLessons();saveCards();saveProg();DB.set("log",actLog);saveSettings();applyTheme();toast("還原好了");FEAT.book&&o.bkPlan?setTimeout(()=>location.reload(),600):render();
}
