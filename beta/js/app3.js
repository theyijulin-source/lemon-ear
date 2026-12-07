"use strict";
/* ========== review ========== */
function viewReview(){if(!FEAT.cards){go("#/");return}
  const queue=reviewQueue().map(c=>c.id);const total=queue.length;let done=0,shown=false;
  const ac=new AbortController();cleanup=()=>{ac.abort();stopEngine()};
  const draw=()=>{
    const c=cards.find(x=>x.id===queue[0]);
    if(!c){V().innerHTML=`<div class="wrap rv"><div class="topbar"><a class="back" href="#/" aria-label="結束複習">${ICON.close}</a><h1>今日複習</h1></div>
      <div class="empty box" style="margin-top:20px">${mascot(total?116:88,total?"happy":"plain",total?"pop":"")}<b style="font-size:20px;color:var(--text)">${total?"今天複習完了！":"今天沒有要複習的卡片"}</b><span>${total?`複習了 ${done} 張。明天再見！`:"在課文裡點單字，或新增書本單字，就會有卡片可以複習。"}</span><a class="btn" href="#/">回課程庫</a></div></div>`;return}
    const l=c.lessonId?lessons.find(x=>x.id===c.lessonId):null;const s=l&&c.sent>=0?l.sentences[c.sent]:null;
    const pct=total?Math.round(done/total*100):0;
    V().innerHTML=`<div class="wrap rv">
     <div class="topbar"><a class="back" href="#/" aria-label="結束複習">${ICON.close}</a><div style="flex:1;display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;font-size:13px"><b>今日複習</b><span class="muted" style="font-variant-numeric:tabular-nums">${done} / ${total}</span></div><div class="track" style="height:6px;cursor:default"><i style="width:${pct}%"></i></div></div></div>
     <div class="box rcard">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="small muted">${esc(c.kind==="book"?`${c.book||"書本"}${c.unit?"・"+c.unit:""}`:`${c.cat?c.cat+"・":""}${c.from||""}`)}</span>${c.tag?`<span class="wbtag">${esc(c.tag)}</span>`:""}${!c.due?'<span class="tag">新字</span>':""}</div>
      <div class="rword"><span class="en">${esc(c.w)}</span><span class="muted" style="font-size:14px">${esc(c.pos?c.pos+". ":"")}${c.ipa?"["+esc(c.ipa)+"]":""}</span><button class="icon" id="rSay" aria-label="播放發音" style="margin-top:6px;width:44px;height:44px">${ICON.spk}</button></div>
      ${shown?`<div style="height:1px;background:var(--line)"></div>
      <span style="font-size:22px;font-weight:700;color:var(--acc);text-align:center">${c.zh?esc(c.zh):'<span class="miss-zh">缺中文</span>'} ${srcTag(c.src)}</span>
      ${c.def&&c.def!==c.ex?`<span class="small muted" style="text-align:center">${esc(c.def)}</span>`:""}
      ${exBlock(l,c)||(c.ex?`<span class="en" style="font-style:italic;font-size:17px;color:var(--muted);text-align:center">${esc(c.ex)}</span>`:"")}
      ${s?`<div class="src"><button class="icon big" id="rClip" aria-label="聽課文原句" style="width:32px;height:32px">${ICON.play}</button><span>${esc(s.t).replace(new RegExp("\\b("+c.w.split(/\s+/)[0].replace(/[^\w'-]/g,"").slice(0,Math.max(4,c.w.length-2))+"\\w*)","i"),"<b>$1</b>")}</span></div>`:""}`
      :`<div style="flex:1"></div><button class="btn block" id="rShow">看答案</button>`}
     </div>
     ${shown?`<div class="rbtns"><button class="no" data-g="0"><b>不會</b><span>${gradeLabel(c,0)}</span></button><button data-g="1"><b>模糊</b><span>${gradeLabel(c,1)}</span></button><button class="yes" data-g="2"><b>會</b><span>${gradeLabel(c,2)}</span></button></div>`:""}
    </div>`;
    $("#rSay").onclick=()=>sayWord(l,c.w);
    const xc=$("[data-exclip]");if(xc)xc.onclick=()=>{const b=wbOf(l,xc.dataset.exclip);if(b)playEx(l,b)};
    const sh=$("#rShow");if(sh)sh.onclick=()=>{shown=true;draw()};
    const cl=$("#rClip");if(cl)cl.onclick=()=>{L=l;startAt(c.sent,true)};
    $$("[data-g]").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;grade(c,g);queue.shift();if(g===0)queue.push(c.id);else done++;shown=false;draw()});
    if(!shown)sayWord(l,c.w);
  };
  document.addEventListener("keydown",e=>{if(e.code==="Space"&&$("#rShow")){e.preventDefault();$("#rShow").click()}else if(["1","2","3"].includes(e.key)&&$(`[data-g="${+e.key-1}"]`))$(`[data-g="${+e.key-1}"]`).click()},{signal:ac.signal});
  draw();
}
route(/^\/review$/,viewReview,{full:true,nav:"review"});

/* ========== my cards ========== */
let cardLooking=null;
function cardDetail(c){
  const l=c.lessonId?lessons.find(x=>x.id===c.lessonId):null;const s=l&&c.sent>=0?l.sentences[c.sent]:null;
  const defTag=c.defSrc?srcTag(c.defSrc):c.src==="ai"?AITAG:DICTTAG;
  return `<div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:6px">
   <span class="small muted">${esc(c.pos?c.pos+(/\.$/.test(c.pos)?"":".")+" ":"")}${c.ipa?"["+esc(c.ipa)+"]":""}${c.tag?` <span class="wbtag">${esc(c.tag)}</span>`:""}</span>
   <span style="font-size:17px;font-weight:700;color:var(--acc)">${c.zh?esc(c.zh):'<span class="miss-zh">缺中文</span>'} ${srcTag(c.src)}</span>
   ${c.def&&c.def!==c.ex?`<span style="font-size:13px">${defTag} ${esc(c.def)}</span>`:(cardLooking===c.id?'<span class="small muted">查字典中…</span>':"")}
   ${exBlock(l,c)||(c.ex?`<span class="wd-ex">${esc(c.ex)}</span>`:"")}
   ${s?`<div class="src"><button class="icon big" data-clip="${c.id}" aria-label="聽課文原句" style="width:32px;height:32px">${ICON.play}</button><span>${esc(s.t)}</span></div>`:""}
  </div>`;
}
function viewCards(filter){if(!FEAT.cards){go("#/");return}
  filter=filter||"全部";
  const books=[...new Set(cards.filter(c=>c.kind==="book").map(c=>c.book))];
  let open=null;cleanup=()=>stopEngine();
  const draw=()=>{
    const list=cards.filter(c=>filter==="全部"||(filter==="雜誌"?c.kind!=="book":c.book===filter)).sort((a,b)=>(a.due||"0")<(b.due||"0")?-1:1);
    $("#cl").innerHTML=list.length?list.map(c=>`<div><div class="crow"><div class="t" data-open="${c.id}" style="cursor:pointer" role="button" tabindex="0" aria-expanded="${open===c.id}"><span><span class="en">${esc(c.w)}</span>　<span style="font-size:14px">${c.zh?esc(c.zh):'<span class="miss-zh">缺中文</span>'}</span> ${srcTag(c.src)}</span><span class="small muted">${esc(c.kind==="book"?`${c.book||""}${c.unit?"・"+c.unit:""}`:(c.from||""))}・${nextLabel(c)}</span></div><button class="mini" data-say="${esc(c.w)}" aria-label="播放 ${esc(c.w)}">🔊</button><button class="mini" data-rm="${c.id}">移除</button></div>${open===c.id?cardDetail(c):""}</div>`).join(""):`<div class="empty">${mascot(80,"hi")}還沒有單字卡。在課文裡點單字，或新增書本單字。</div>`;
    $("#ch").textContent=`共 ${cards.length} 張・今天到期 ${dueCards().length} 張`;
  };
  V().innerHTML=`<div class="wrap"><header class="page-h"><h1>我的單字卡</h1><span class="small muted" id="ch"></span></header>
   <div class="chips" role="group" aria-label="來源">${["全部","雜誌",...books].map(f=>`<button class="chip ${f===filter?"on":""}" data-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>
   ${dueCards().length||newCards().length?`<a class="btn block" href="#/review" style="margin:10px 0">開始複習</a>`:""}
   <div class="box list" id="cl" style="margin-top:8px"></div>
   <p style="margin-top:14px"><a href="#/add/book">＋ 新增書本單字</a></p></div>`;
  draw();
  $$("[data-f]").forEach(b=>b.onclick=()=>go("#/cards"+(b.dataset.f==="全部"?"":"/"+encodeURIComponent(b.dataset.f))));
  $("#cl").onclick=async e=>{const r=e.target.closest("[data-rm]");if(r){removeCard(r.dataset.rm,draw);return}const s=e.target.closest("[data-say]");if(s){const c=cards.find(x=>x.w===s.dataset.say);sayWord(c&&lessons.find(x=>x.id===c.lessonId),s.dataset.say);return}
    const xc=e.target.closest("[data-exclip]");if(xc){const c=cards.find(x=>x.w.toLowerCase()===xc.dataset.exclip.toLowerCase());const l=c&&lessons.find(x=>x.id===c.lessonId);const b=wbOf(l,xc.dataset.exclip);if(b)playEx(l,b);return}
    const cl=e.target.closest("[data-clip]");if(cl){const c=cards.find(x=>x.id===cl.dataset.clip);L=lessons.find(x=>x.id===c.lessonId);if(L)startAt(c.sent,true);return}
    const o=e.target.closest("[data-open]");if(o){open=open===o.dataset.open?null:o.dataset.open;draw();const c=cards.find(x=>x.id===open);if(c&&(!c.ipa||!c.def||!(c.w.toLowerCase() in dictCache))){cardLooking=c.id;draw();await fillFromDict(c);cardLooking=null;if(open===c.id)draw()}}};
  $("#cl").onkeydown=e=>{if(e.key==="Enter"&&e.target.closest("[data-open]"))e.target.click()};
}
route(/^\/cards$/,()=>viewCards(),{nav:"cards"});
route(/^\/cards\/(.+)$/,f=>viewCards(f),{nav:"cards"});

/* ========== add: shared ========== */
function addHeader(kind){return `<div class="topbar" style="border-bottom:1px solid var(--line)"><a class="back" href="#/" aria-label="取消">${ICON.close}</a><h1>新增課程</h1><div class="seg" style="width:140px"><a href="#/add" class="${kind==="mag"?"on":""}">雜誌</a><a href="#/add/book" class="${kind==="book"?"on":""}">書本</a></div></div>`}
const ABBR=/\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|Mt|vs|etc|No|Vol|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K)\./gi;
function splitSentences(text){
  // drop page furniture Live Text picks up: section labels and dates in capitals, bylines, design credits, line numbers
  const junk=l=>{const t=l.trim();return /^(by\s+[A-Z]|page design|illustrated by|photo)/i.test(t)||/^\d{1,2}$/.test(t)||(t.length<40&&/[A-Z]/.test(t)&&!/[a-z]/.test(t))};
  // dialogue: a stage direction like "(in the coffee shop)" is not read; a name on its own line belongs to the next line;
  // each speaker turn and each "Conversation A" heading becomes its own paragraph
  text=String(text||"").replace(/\r/g,"");if(FEAT.dialog)text=text.split("\n").filter(l=>!/^\s*[(（][^)）]*[)）]\s*$/.test(l)).join("\n")
    .replace(/^(\s*[A-Z][A-Za-z.'’]{1,14}\s*[:：])\s*\n\s*/gm,"$1 ")
    .replace(/\n(?=\s*[A-Z][A-Za-z.'’]{1,14}\s*[:：]\s*\S)/g,"\n\n")
    .replace(/^\s*(Conversation\s+[A-Z0-9])\s*[.:]?\s*$/gim,"\n$1.\n");
  const raw=text.replace(/-\n(?=[a-z])/g,"").split(/\n\s*\n/).map(p=>p.split("\n").filter(l=>!junk(l)).join("\n").trim()).filter(Boolean);
  // a first paragraph whose first line is a Title Case heading is the title (+ subtitle): the recording reads it before the music
  const titleCase=l=>{const w=(l.match(/[A-Za-z][A-Za-z'’-]*/g)||[]).filter(x=>x.length>3);return w.length>=1&&w.filter(x=>/^[A-Z]/.test(x)).length>=Math.ceil(w.length*0.7)&&!/[.!?]["”]?$/.test(l.trim())&&l.trim().length<80};
  let title=null;if(raw.length>1&&raw[0].length<200&&titleCase(raw[0].split("\n")[0])){title=raw.shift().split("\n").map(x=>x.trim()).filter(Boolean).map(x=>/[.!?"”]$/.test(x)?x:x+".").join(" ")}
  // subtitle pasted as its own short paragraph right under the title
  if(title&&raw.length>1&&raw[0].length<110&&!(FEAT.dialog&&/^Conversation\s/i.test(raw[0]))&&raw[0].split("\n").length<=3&&raw[1].length>raw[0].length)title+=" "+raw.shift().split("\n").map(x=>x.trim()).filter(Boolean).join(" ");
  const paras=raw.map(p=>p.replace(/\s*\n\s*/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
  const out=[];if(title)out.push({t:title,p:-1});
  paras.forEach((p,pi)=>{
    const prot=p.replace(ABBR,m=>m.replace(/\./g,"\u2024")).replace(/(\d)\.(\d)/g,"$1\u2024$2");
    const chunks=prot.match(/[^.!?]+(?:[.!?]+["”’)]*|$)/g)||[prot];
    let buf="";
    chunks.forEach((c,i)=>{buf+=c;const nx=chunks[i+1];if(!nx||/^\s*["“‘(]?[A-Z0-9]/.test(nx)){const t=buf.trim().replace(/\u2024/g,".");if(t)out.push({t,p:pi});buf=""}});
  });
  if(!title&&out.length>1&&!/[.!?"”]$/.test(out[0].t)&&out[0].t.length<70&&out[0].p!==out[1].p)out[0].p=-1;
  return out;
}
function parseWordLines(text,tag){
  const dec=s=>s.replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n)).replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&nbsp;/g," ").replace(/&amp;/g,"&");
  const CJK=/[㐀-鿿（（《「]/;
  const POS={n:"n",v:"v",vt:"vt",vi:"vi",a:"a",adj:"adj",adv:"adv",prep:"prep",conj:"conj",phr:"phr",pron:"pron",aux:"aux",w:"vt",wt:"vt",wi:"vi"};
  const out=[],orphans=[];
  const balance=s=>(s.match(/[（(]/g)||[]).length-(s.match(/[）)]/g)||[]).length;
  for(let l of dec(text).split(/\n+/)){
    l=l.replace(/ /g," ").trim();if(!l)continue;
    if(sectOf(l))continue; // a section title, not a word
    // strip list numbers like "1." "12、" and OCR'd "n." / "I1." in front of a word
    l=l.replace(/^(?:\d{1,3}|[nlI]{1,2}|[nlI]?\d)\s*[.．、)）]\s*(?=[A-Za-z])/,"");
    // an English sentence under a word is that word's example; a Chinese line right after it is the example's translation
    const prev=out[out.length-1];
    if(prev&&!CJK.test(l)&&(l.match(/[A-Za-z’']+/g)||[]).length>=4&&/^["“‘]?[A-Z]/.test(l)&&/[.!?"”’]$/.test(l)){prev.ex=prev.ex?prev.ex+" "+l:l;prev._ex=true;continue}
    if(prev&&prev._ex&&!prev.exZh&&CJK.test(l)&&!/[A-Za-z]{3,}/.test(l)){prev.exZh=l;continue}
    if(prev)delete prev._ex;
    const m=/^([A-Za-z][A-Za-z'’\-]*(?:[ .\/][A-Za-z'’\-]+)*)/.exec(l);
    if(!m||/^[a-z]{1,4}\.$/i.test(m[1])){ // no English head: Chinese fragment from the page
      if(out.length&&CJK.test(l))orphans.push(l.replace(/[・•\s]+$/,""));continue}
    const w=m[1].replace(/[.\s]+$/,"").replace(/\s+/g," ");let rest=l.slice(m[0].length).replace(/^[.\s]+/,"");
    let ipa="";
    const br=rest[0]==="/"?/^\/\s*([^\/]*)\/?/.exec(rest):/^[\[［【]\s*([^\]］】]*)[\]］】]?/.exec(rest);
    if(br){let body=br[1];const cut=body.search(/[㐀-鿿（(]/);if(cut>=0)body=body.slice(0,cut);
      // OCR often turns the closing bracket into 1, J or l right before the part of speech
      const pm=/^(.*?)[\s1J\/\]］]*(n|v|vt|vi|adj|adv|a|phr|prep|conj|W|Wt)\.\s*$/i.exec(body);
      if(pm){ipa=pm[1];rest=pm[2]+"."+rest.slice(br[0].length-(br[1].length-body.length)).replace(/^[^㐀-鿿（(]*?(?=[㐀-鿿（(]|$)/,"")}
      else{ipa=body;rest=rest.slice(br[0].length-(br[1].length-body.length))}
      ipa=ipa.replace(/[\]］】]/g,"").trim()}
    let pos="";
    const pm2=/^\(?\s*([A-Za-z]{1,4})\s*\.?\s*\)?\s*/.exec(rest.replace(/^[\]］】\s]+/,""));
    if(pm2&&POS[pm2[1].toLowerCase()]){pos=POS[pm2[1].toLowerCase()];rest=rest.replace(/^[\]］】\s]+/,"").slice(pm2[0].length)}
    // magazine order "word (v) [ipa] 中文": the pronunciation comes after the part of speech
    if(!ipa){const b2=/^\s*[\[［【\/]\s*([^\]］】\/]*)[\]］】\/]/.exec(rest);if(b2&&!/[㐀-鿿]/.test(b2[1])){ipa=b2[1].trim();rest=rest.slice(b2[0].length)}}
    const zh=rest.replace(/^[\s:：,，\-–—]+/,"").trim();
    if(!w)continue;
    const esc2=w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    out.push({w,pos,ipa,zh:CJK.test(zh)?zh:"",ex:"",tag,match:"\\b"+esc2+"(?:s|es|d|ed|ing)?\\b"});
  }
  // Chinese-only lines (two-column pages copied out of order): open-paren tails go to a word with an unclosed paren, the rest fill words still missing Chinese, in order
  out.forEach(w=>delete w._ex);
  for(const o of orphans){
    if(balance(o)<0){const t=out.find(w=>balance(w.zh)>0);if(t){t.zh+=o;continue}}
    const t=out.find(w=>!w.zh);if(t)t.zh=o;
  }
  return out;
}

/* ========== timing: pause detection + alignment (runs on the phone, free) ========== */
async function analyzeTiming(src,sents,onStep){
  onStep&&onStep("下載音檔…");
  const r=await fetch(src);if(!r.ok)throw new Error("fetch");const buf=await r.arrayBuffer();
  onStep&&onStep("分析停頓…");
  const AC=window.AudioContext||window.webkitAudioContext;const ctx=new AC();
  const ab=await new Promise((res,rej)=>{const p=ctx.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)});
  try{ctx.close()}catch(e){}
  const ch=ab.getChannelData(0),sr=ab.sampleRate,hop=Math.round(sr*0.02),nF=Math.floor(ch.length/hop),dur=ab.duration;
  const db=new Float32Array(nF);
  for(let f=0;f<nF;f++){let s=0;for(let i=f*hop,e=i+hop;i<e;i++)s+=ch[i]*ch[i];db[f]=10*Math.log10(s/hop+1e-10)}
  const sorted=[...db].sort((a,b)=>a-b);const lo=sorted[Math.floor(nF*0.08)],hi=sorted[Math.floor(nF*0.92)];const thr=lo+(hi-lo)*0.3;
  const G=[{a:0,b:0,len:1}];let run=-1;
  for(let f=0;f<=nF;f++){const sil=f<nF&&db[f]<thr;if(sil&&run<0)run=f;if(!sil&&run>=0){const len=(f-run)*0.02;if(len>=0.16)G.push({a:run*0.02,b:f*0.02,len});run=-1}}
  G.push({a:dur,b:dur,len:1});
  // where the voice (or music) really starts: skipping audio after that costs a lot, so the first line can't drift to a later pause
  let on=0;for(let f=0;f<nF-15;f++){let ok=true;for(let g=f;g<f+15;g++)if(db[g]<thr){ok=false;break}if(ok){on=f*0.02;break}}
  const N=sents.length,M=G.length;
  const chars=sents.map(s=>Math.max(4,s.t.replace(/[^A-Za-z0-9]/g,"").length+s.t.split(/\s+/).length*0.6));
  let best=null;
  for(const slack of [2.3,4.5]){if(best)break;
  for(let rate=9;rate<=17;rate+=1){
    const dp=Array.from({length:N+1},()=>new Float64Array(M).fill(Infinity));const bk=Array.from({length:N+1},()=>new Int32Array(M).fill(-1));
    for(let j=0;j<M;j++)dp[0][j]=Math.max(0,G[j].b-on-0.5)*2;
    for(let k=0;k<N;k++){const d=chars[k]/rate;const sd=0.25*d+0.4;
      for(let j=0;j<M;j++){const base=dp[k][j];if(base===Infinity)continue;const st=G[j].b;
        for(let j2=j+1;j2<M;j2++){const act=G[j2].a-st;if(act<0.3)continue;if(act>d*slack+1.5)break;
          const z=(act-d)/sd;const c=base+z*z-0.9*Math.log(1+G[j2].len*4);
          if(c<dp[k+1][j2]){dp[k+1][j2]=c;bk[k+1][j2]=j}}}}
    let end=-1,bc=Infinity;for(let j=0;j<M;j++){const c=dp[N][j]+(dur-G[j].a)/dur*0.5;if(c<bc){bc=c;end=j}}
    if(end>=0&&(!best||bc<best.cost))best={cost:bc,end,bk,rate};
  }}
  if(!best)throw new Error("align");
  const ends=[];let j=best.end;for(let k=N;k>0;k--){ends[k]=j;j=best.bk[k][j]}ends[0]=j;
  return sents.map((s,k)=>({...s,s:+Math.max(0,G[ends[k]].b-0.08).toFixed(2),e:+Math.min(dur,G[ends[k+1]].a+0.12).toFixed(2)}));
}
/* ========== timing v2: syllable-aware alignment that knows the magazine audio layout (free, on the phone) ========== */
/* dialogue lines start with the speaker's name ("Emily: Hi, Zach."), which the recording does not read */
const SPK=/^\s*[A-Z][A-Za-z.'’]{1,14}\s*[:：]\s*/;
const said=t=>FEAT.dialog?String(t||"").replace(SPK,""):String(t||"");
function sylCount(t){
  t=said(t).replace(/(\d+):(\d\d)/g,"$1 $2").replace(/\b(1[89]|20)(\d\d)\b/g,"nineteen sixty").replace(/\d[\d,]*/g,m=>" one".repeat(Math.max(1,Math.round(m.replace(/,/g,"").length*1.2))))
    .replace(/\b[ap]\.m\./gi,"ay em").replace(/\bMr\./g,"mister").replace(/\bMrs\./g,"misses").replace(/\bDr\./g,"doctor");
  let n=0;for(let w of t.toLowerCase().match(/[a-z']+/g)||[]){w=w.replace(/'/g,"");let g=(w.match(/[aeiouy]+/g)||[]).length;
    if(g>1&&/e$/.test(w)&&!/(le|ee)$/.test(w))g--;if(g>1&&/ed$/.test(w)&&!/[td]ed$/.test(w))g--;n+=Math.max(1,g)}
  return n;
}
function envelopeDb(ch,sr){const hop=Math.round(sr/100),nF=Math.floor(ch.length/hop),db=new Float32Array(nF);
  for(let f=0;f<nF;f++){let s=0;for(let i=f*hop,e=i+hop;i<e;i++)s+=ch[i]*ch[i];db[f]=10*Math.log10(s/hop+1e-10)}return db}
/* syllable nuclei: smoothed energy peaks that stand out from their neighbourhood */
function sylPeaks(db){const n=db.length,s=new Float32Array(n);for(let i=0;i<n;i++){let t=0,c=0;for(let j=Math.max(0,i-3);j<=Math.min(n-1,i+3);j++){t+=db[j];c++}s[i]=t/c}
  const P=[];let last=-99;for(let i=2;i<n-2;i++){if(s[i]>=s[i-1]&&s[i]>s[i+1]&&s[i]>-45){let lm=s[i],rm=s[i];for(let j=i;j>=Math.max(0,i-25);j--)lm=Math.min(lm,s[j]);for(let j=i;j<Math.min(n,i+25);j++)rm=Math.min(rm,s[j]);if(s[i]-Math.max(lm,rm)>=3&&i-last>=9){P.push(i/100);last=i}}}return P}
/* pause candidates: frames clearly quieter than the speech around them (works with background music too) */
function pauseCands(db){const n=db.length,B=25,nb=Math.ceil(n/B),ref=new Float32Array(nb);
  for(let b=0;b<nb;b++){const lo=Math.max(0,b*B-150),hi=Math.min(n,b*B+150);const a=Array.from(db.subarray(lo,hi)).sort((x,y)=>x-y);ref[b]=a[Math.floor(a.length*0.75)]}
  const out=[];let st=-1,mn=0,rf=0;for(let i=0;i<=n;i++){const r=i<n?ref[Math.floor(i/B)]:0;const low=i<n&&db[i]<r-10;
    if(low&&st<0){st=i;mn=db[i];rf=r}if(low){mn=Math.min(mn,db[i]);rf=Math.max(rf,r)}
    if(!low&&st>=0){if(i-st>=6)out.push({s:st/100,e:i/100,str:(i-st)/100*Math.min(40,rf-mn)});st=-1}}
  return out}
/* units: [{t, syl, kind:"title"|"sent"|"head"|"w"|"ex"|"gap", skip:cost-or-null}]  ("gap" = audio we don't have text for: music, extra lines) */
function alignUnits(db,units){
  const P=sylPeaks(db),dur=db.length/100;
  const C=[{s:0,e:0,str:0},...pauseCands(db),{s:dur,e:dur,str:0}],M=C.length;
  const cum=new Int32Array(M+1);{let k=0;for(let j=0;j<M;j++){while(k<P.length&&P[k]<C[j].s)k++;cum[j]=k}}
  const pk=(q,j)=>{let a=0,b=P.length;while(a<b){const m=(a+b)>>1;if(P[m]<C[q].e)a=m+1;else b=m}return cum[j]-a};
  const N=units.length;let best=null;
  for(let sc=0.9;sc<=1.75;sc+=0.1){
    const dp=Array.from({length:N+1},()=>new Float64Array(M).fill(Infinity)),bk=Array.from({length:N+1},()=>new Int32Array(M).fill(-2));
    dp[0][0]=0;
    for(let u=0;u<N;u++){const U=units[u],e=U.syl*sc;const maxD=U.kind==="gap"?40:Math.max(3,U.syl*0.45+3),minD=U.kind==="w"||U.kind==="head"?0.15:0.25;
      for(let q=0;q<M;q++){const base=dp[u][q];if(base===Infinity)continue;
        if(U.skip!=null){const c=base+U.skip;if(c<dp[u+1][q]){dp[u+1][q]=c;bk[u+1][q]=-1}}
        for(let j=q+1;j<M;j++){const d=C[j].s-C[q].e;if(d<minD)continue;if(d>maxD)break;
          const cnt=pk(q,j);let c;
          if(U.kind==="gap")c=1+cnt*0.35;
          else{c=(cnt-e)*(cnt-e)/(0.15*e+1);if(U.kind==="w"&&d>2.2)c+=(d-2.2)*4}
          c+=base-(j<M-1?3*C[j].str:0);
          if(c<dp[u+1][j]){dp[u+1][j]=c;bk[u+1][j]=q}}}}
    let end=-1,bc=Infinity;for(let j=0;j<M;j++){const tail=pk(j,M-1);const c=dp[N][j]+(j===M-1?0:1+tail*0.5);if(c<bc){bc=c;end=j}}
    if(end>=0&&(!best||bc<best.cost))best={cost:bc,end,bk};
  }
  if(!best)throw new Error("align");
  const res=new Array(N);let j=best.end;
  for(let u=N;u>0;u--){const q=best.bk[u][j];if(q===-1){res[u-1]=null;continue}res[u-1]={s:+Math.max(0,C[q].e-0.08).toFixed(2),e:+Math.min(dur,C[j].s+0.12).toFixed(2)};j=q}
  for(let u=0;u<N-1;u++){if(res[u]&&res[u+1]&&res[u].e>res[u+1].s-0.02)res[u].e=+(res[u+1].s-0.02).toFixed(2)}
  return res;
}
/* the usual magazine layout: [title] [music] article [extra lines] ["Word Bank"] word/example … ["More Information"] words … */
function scUnits(sents,wb,more){
  const U=[];const art=sents.map((s,i)=>({...s,i}));
  const title=art.length&&art[0].p===-1?art.shift():null;
  if(title)U.push({kind:"title",syl:sylCount(title.t),skip:4,ref:["s",title.i]});
  U.push({kind:"gap",syl:0,skip:0});
  art.forEach(s=>U.push({kind:"sent",syl:sylCount(s.t),skip:null,ref:["s",s.i]}));
  if(wb.length||more.length)U.push({kind:"gap",syl:0,skip:0});
  if(wb.length){U.push({kind:"head",syl:2,skip:2});wb.forEach((w,k)=>{U.push({kind:"w",syl:sylCount(w.w),skip:6,ref:["w",k]});if(w.ex)U.push({kind:"ex",syl:sylCount(w.ex),skip:6+sylCount(w.ex)*0.5,ref:["ex",k]})})}
  if(more.length){U.push({kind:"head",syl:5,skip:2});more.forEach((w,k)=>U.push({kind:"w",syl:sylCount(w.w),skip:4,ref:["m",k]}))}
  return U;
}
const ABC={src:null,ab:null};
async function decodeSrc(src,onStep){
  if(ABC.src===src&&ABC.ab)return ABC.ab;
  onStep&&onStep("下載音檔…");
  const r=await fetch(src);if(!r.ok)throw new Error("fetch");const buf=await r.arrayBuffer();
  onStep&&onStep("分析停頓…");
  const AC=window.AudioContext||window.webkitAudioContext;const ctx=new AC();
  const ab=await new Promise((res,rej)=>{const p=ctx.decodeAudioData(buf,res,rej);if(p&&p.then)p.then(res,rej)});
  try{ctx.close()}catch(e){}
  ABC.src=src;ABC.ab=ab;return ab;
}
/* re-time a lesson from sentence i on, keeping sentence i's start where the user put it */
const DBC={id:null,db:null};
async function lessonAB(l,onStep){const u=l.audio||"";const src=/^(idb|gdrive):/.test(u)?await audioSrc(u):relayAudio(u);if(!src)throw new Error("noaudio");return decodeSrc(src,onStep)}
async function lessonDb(l,onStep){if(DBC.id===l.id&&DBC.db)return DBC.db;
  const ab=await lessonAB(l,onStep);const db=envelopeDb(ab.getChannelData(0),ab.sampleRate);DBC.id=l.id;DBC.db=db;return db}
async function realignFrom(l,D,i,onStep){
  const db=await lessonDb(l,onStep);onStep&&onStep("重新對齊後面的句子…");await new Promise(r=>setTimeout(r,30));
  const S=D.sentences,t0=Math.max(0,+S[i].s||0),f0=Math.round(t0*100);if(f0>=db.length-50)throw new Error("end");
  const sc=/studioclassroom/i.test(l.audio||"");
  const wb=sc?D.words.filter(w=>w.tag==="Word Bank"):[],more=sc?D.words.filter(w=>w.tag==="More"):[];
  const U=[];
  for(let k=i;k<S.length;k++){const t=(S[k].p??0)<0;U.push({kind:t?"title":"sent",syl:sylCount(S[k].t),skip:null,ref:["s",k]});if(t)U.push({kind:"gap",syl:0,skip:0})}
  if(wb.length||more.length)U.push({kind:"gap",syl:0,skip:0});
  if(wb.length){U.push({kind:"head",syl:2,skip:2});wb.forEach((w,k)=>{U.push({kind:"w",syl:sylCount(w.w),skip:6,ref:["w",k]});if(w.ex)U.push({kind:"ex",syl:sylCount(w.ex),skip:6+sylCount(w.ex)*0.5,ref:["ex",k]})})}
  if(more.length){U.push({kind:"head",syl:5,skip:2});more.forEach((w,k)=>U.push({kind:"w",syl:sylCount(w.w),skip:4,ref:["m",k]}))}
  const r=alignUnits(db.subarray(f0),U),T=x=>+(x+t0).toFixed(2);let moved=0;
  U.forEach((u,j)=>{if(!u.ref||!r[j])return;const [t,k]=u.ref,a=T(r[j].s),b=T(r[j].e);
    if(t==="s"){const x=S[k];if(k===i){x.e=b}else{if(Math.abs(x.s-a)>0.05)moved++;x.s=a;x.e=b}}
    else if(t==="w"){wb[k].wS=a;wb[k].wE=b}else if(t==="ex"){wb[k].exS=a;wb[k].exE=b}else if(t==="m"){more[k].wS=a;more[k].wE=b}});
  if(i>0&&S[i-1].e>t0-0.02)S[i-1].e=Math.max(S[i-1].s,+(t0-0.02).toFixed(2));
  return moved}
/* ===== speech recognition timing (test site): Whisper in the browser finds when each word is said ===== */
let asrW=null;
function asrWorker(){if(!asrW)asrW=new Worker("js/asr-worker.js",{type:"module"});return asrW}
async function to16k(ab){const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oc=new OC(1,Math.ceil(ab.duration*16000),16000);
  const s=oc.createBufferSource();s.buffer=ab;s.connect(oc.destination);s.start();const r=await oc.startRendering();return new Float32Array(r.getChannelData(0))}
function asrRun(pcm,onStep){return new Promise((res,rej)=>{const w=asrWorker();const t0=Date.now();let tick=null;const stop=()=>clearInterval(tick);
  w.onmessage=e=>{const m=e.data;
    if(m.type==="download")onStep(`下載語音辨識模型 ${Math.round(m.loaded/m.total*100)}%（只有第一次要下載）`);
    else if(m.type==="step"){if(!settings.asrModel){settings.asrModel=true;saveSettings()}onStep("語音辨識中…");tick=setInterval(()=>onStep(`語音辨識中，已經 ${Math.round((Date.now()-t0)/1000)} 秒（一課約 1 到 3 分鐘）`),1000)}
    else if(m.type==="done"){stop();res(m)}
    else if(m.type==="error"){stop();try{w.terminate()}catch(x){}asrW=null;rej(new Error(m.msg))}};
  w.onerror=e=>{stop();try{w.terminate()}catch(x){}asrW=null;rej(new Error(e.message||"worker"))};
  w.postMessage({audio:pcm,chunk:FEAT.asr2?20:30},[pcm.buffer])})}
const asrToks=t=>String(t||"").toLowerCase().replace(/[’‘`]/g,"'").match(/[a-z0-9]+(?:'[a-z]+)?/g)||[];
function asrSame(a,b){if(a===b)return true;const x=a.replace(/'s$|s$/,""),y=b.replace(/'s$|s$/,"");if(x===y&&x.length>2)return true;
  if(a.length<4||b.length<4||Math.abs(a.length-b.length)>1)return false;
  let i=0;while(i<a.length&&a[i]===b[i])i++;let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;return a.length-i-j<=1&&b.length-i-j<=1}
/* ask once before the first model download */
function asrConsent(){if(settings.asrModel)return true;return confirm("第一次使用要下載語音辨識模型（約 40 MB），建議連 Wi-Fi。模型只下載一次，之後辨識都在手機裡完成，音檔不會傳出去。要下載嗎？")}
async function asrRetime(ab,S,wb,more,onStep){
  let lock=null;try{lock=await navigator.wakeLock?.request("screen")}catch(e){}
  try{
  const r=await asrRun(await to16k(ab),onStep);onStep("把辨識結果對到課文…");await new Promise(z=>setTimeout(z,30));
  const H=[];for(const c of r.chunks){const ts=c.timestamp||[];const a=ts[0];if(a==null)continue;const b=ts[1]??a+0.3;const w=asrToks(c.text);w.forEach((x,i)=>H.push({w:x,s:a+(b-a)*i/w.length,e:a+(b-a)*(i+1)/w.length}))}
  const U=[];S.forEach((x,k)=>U.push({t:asrToks(said(x.t)),ref:["s",k]}));
  if(wb.length){wb.forEach((w,k)=>{U.push({t:asrToks(w.w),ref:["w",k]});if(w.ex)U.push({t:asrToks(w.ex),ref:["ex",k]})})}
  if(more.length){U.push({t:["more","information"]});more.forEach((w,k)=>U.push({t:asrToks(w.w),ref:["m",k]}))}
  const R=[];U.forEach((u,ui)=>u.t.forEach(w=>R.push({w,u:ui})));
  const n=R.length,m=H.length;if(!n||!m)throw new Error("empty");
  /* edit-distance alignment; extra recognised words before/after the text are free */
  const W=m+1,D=new Float32Array((n+1)*W),B=new Uint8Array((n+1)*W);
  for(let i=1;i<=n;i++){D[i*W]=i;B[i*W]=1}
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const sub=D[(i-1)*W+j-1]+(asrSame(R[i-1].w,H[j-1].w)?0:1),del=D[(i-1)*W+j]+1,ins=D[i*W+j-1]+(i===n?0:1);
    let v=sub,b=0;if(del<v){v=del;b=1}if(ins<v){v=ins;b=2}D[i*W+j]=v;B[i*W+j]=b}
  let i=n,j=0;{let bv=Infinity;for(let q=0;q<=m;q++)if(D[n*W+q]<bv){bv=D[n*W+q];j=q}}
  const hit=new Int32Array(n).fill(-1);
  while(i>0&&j>0){const b=B[i*W+j];if(b===0){if(asrSame(R[i-1].w,H[j-1].w))hit[i-1]=j-1;i--;j--}else if(b===1)i--;else j--}
  /* each line: first and last word that were heard */
  const db=envelopeDb(ab.getChannelData(0),ab.sampleRate),C=pauseCands(db);
  const snapS=t=>{let best=null,bd=0.36;for(const c of C){const d=Math.abs(c.e-t);if(c.e>=t-0.35&&c.e<=t+0.25&&d<bd){bd=d;best=c}}return best?best.e-0.06:t};
  const snapE=t=>{let best=null,bd=0.36;for(const c of C){const d=Math.abs(c.s-t);if(c.s>=t-0.25&&c.s<=t+0.35&&d<bd){bd=d;best=c}}return best?best.s+0.1:t};
  let off=0,ok=0,lines=0;const res=U.map(u=>{const idx=[];for(let q=0;q<u.t.length;q++)idx.push(off+q);off+=u.t.length;
    const h=idx.filter(q=>hit[q]>=0);if(!u.ref)return null;lines++;
    if(!h.length||h.length<Math.min(2,u.t.length)*0.5||h.length<u.t.length*0.3)return null;ok++;
    const lead=h[0]-idx[0],trail=idx[idx.length-1]-h[h.length-1];
    const s=Math.max(0,H[hit[h[0]]].s-lead*0.3),e=H[hit[h[h.length-1]]].e+trail*0.3;return {s:+snapS(s).toFixed(2),e:+snapE(e).toFixed(2)}});
  /* sentences: keep the old time where recognition found nothing, and keep the order */
  const old=S.map(x=>({s:x.s,e:x.e}));const heard=new Array(S.length).fill(false);
  U.forEach((u,ui)=>{const v=res[ui];if(!u.ref)return;const [t,k]=u.ref;
    if(!v){if(FEAT.asr2&&ok>=lines*0.5){if(t==="w"||t==="m"){const w=t==="w"?wb[k]:more[k];delete w.wS;delete w.wE}else if(t==="ex"){delete wb[k].exS;delete wb[k].exE}}return}
    if(t==="s"){S[k].s=v.s;S[k].e=Math.max(v.s+0.3,v.e);heard[k]=true}else if(t==="w"){wb[k].wS=v.s;wb[k].wE=v.e}else if(t==="ex"){wb[k].exS=v.s;wb[k].exE=v.e}else if(t==="m"){more[k].wS=v.s;more[k].wE=v.e}});
  if(FEAT.asr2)for(let k=0;k<S.length;k++){if(heard[k])continue;let a=k;while(a<S.length&&!heard[a])a++;
    if(k>0&&a<S.length){const t0=S[k-1].e+0.15,t1=S[a].s-0.15,run=[];for(let q=k;q<a;q++)run.push(sylCount(S[q].t)||1);const tot=run.reduce((x,y)=>x+y,0);
      if(t1-t0>0.3*run.length){let t=t0;run.forEach((n,q)=>{const d=(t1-t0)*n/tot;S[k+q].s=+t.toFixed(2);S[k+q].e=+(t+d-0.1).toFixed(2);t+=d});for(let q=k;q<a;q++)heard[q]=true}}
    k=a}
  for(let k=1;k<S.length;k++)if(S[k].s<=S[k-1].s+0.2){if(old[k].s>S[k-1].s+0.2){S[k].s=old[k].s;S[k].e=old[k].e}else{S[k].s=+(S[k-1].s+0.3).toFixed(2);S[k].e=Math.max(S[k].e,S[k].s+0.3)}}
  for(let k=0;k<S.length-1;k++){if(S[k].e>S[k+1].s-0.02)S[k].e=+(S[k+1].s-0.02).toFixed(2);if(S[k].e<S[k].s+0.2)S[k].e=+(S[k].s+0.2).toFixed(2)}
  return {ok,lines,coarse:r.coarse};
  }finally{try{lock&&lock.release()}catch(e){}}
}
/* magazine lessons: sentences, then the Word Bank and More Information reading */
async function analyzeSC(src,sents,wb,more,onStep){
  const ab=await decodeSrc(src,onStep);onStep&&onStep("對齊句子和單字…");
  await new Promise(r=>setTimeout(r,30));
  const db=envelopeDb(ab.getChannelData(0),ab.sampleRate);
  const U=scUnits(sents,wb,more),r=alignUnits(db,U);
  const at=new Array(sents.length).fill(null);
  U.forEach((u,i)=>{if(!u.ref||!r[i])return;const [t,k]=u.ref;
    if(t==="s")at[k]=r[i];else if(t==="w"){wb[k].wS=r[i].s;wb[k].wE=r[i].e}else if(t==="ex"){wb[k].exS=r[i].s;wb[k].exE=r[i].e}else if(t==="m"){more[k].wS=r[i].s;more[k].wE=r[i].e}});
  const body=sents.map((s,i)=>i).filter(i=>sents[i].p!==-1&&at[i]);if(!body.length)throw new Error("align");
  // keep the title line even when the opening could not be matched: it plays from the start up to the first sentence
  sents.forEach((s,i)=>{if(s.p===-1&&!at[i]){const f=at[body[0]].s;at[i]={s:0,e:Math.max(0.5,f-0.3)}}});
  const out=sents.map((s,i)=>at[i]?{...s,...at[i]}:null).filter(Boolean);
  // this magazine reads about 3 syllables a second; much faster means the text holds more than this recording (e.g. the next day's part)
  const syl=body.reduce((a,i)=>a+sylCount(sents[i].t),0),span=at[body[body.length-1]].e-at[body[0]].s;
  return {timed:out,tooLong:span>0&&syl/span>4.3};
}
/* one paste for the whole page: article first, then sections the magazine labels */
/* one paste for the whole page: article first, then sections the magazine labels (headings are matched loosely, OCR often bends them) */
function sectOf(line){const t=String(line||"").trim();if(!t||t.length>32||/[㐀-鿿]/.test(t))return null;const k=t.toLowerCase().replace(/[^a-z]/g,"");
  if(/^wordbank(boost|review)/.test(k))return "review";if(k==="wordbank"||k==="keyword"||k==="keywords")return "wb";if(/^moreinf/.test(k))return "more";if(/^focusonphrase/.test(k))return "phr";
  if(/^(usage|language)tips?$/.test(k))return "tip";if(/^keypoints?$/.test(k))return "key";if(k==="talkaboutit")return "talk";if(k==="testyourself"||k==="thinklikeadetective")return "skip";return null}
/* a pasted Usage Tip: "pick on + 人：表示…" → head "pick on + 人" (the app finds it in the article), Chinese explanation, English example lines.
   A blank line, or a new pattern line after the example, starts another tip. */
function parseTips(text){
  const CJ=/[㐀-鿿]/,out=[];let cur=null;
  const isEx=l=>!CJ.test(l)&&(l.match(/[A-Za-z’']+/g)||[]).length>=4&&/[.!?"”]$/.test(l);
  for(const raw of String(text||"").replace(/\r/g,"").split("\n")){const l=raw.replace(/^[•·●\-\s\d.]+(?=[A-Za-z])/,"").trim();
    if(!l){if(cur&&(cur.zh||cur.exs.length))cur=null;continue}
    const m=/^([A-Za-z][^：:㐀-鿿]{0,60}?)\s*(?:[：:]\s*|(?=[㐀-鿿]))(.*)$/.exec(l);
    if(m&&/[a-z]/i.test(m[1])&&!isEx(l)){cur={title:"Usage Tip",head:m[1].trim(),zh:m[2],ex:"",exs:[]};out.push(cur);continue}
    if(!cur){cur={title:"Usage Tip",head:"",zh:"",ex:"",exs:[]};out.push(cur)}
    if(isEx(l))cur.exs.push({en:l});else if(CJ.test(l)&&cur.exs.length&&!cur.exs[cur.exs.length-1].zh&&l.length<60)cur.exs[cur.exs.length-1].zh=l;else cur.zh=(cur.zh?cur.zh+" ":"")+l}
  return out.filter(n=>n.head||n.zh||n.exs.length).map(n=>({...n,ex:n.exs[0]?n.exs[0].en:""}));
}
function splitPage(text,first="article"){
  const o={article:[],wb:[],review:[],more:[],phr:[],tip:[],key:[],talk:[],skip:[]};let cur=first;
  for(const line of String(text||"").replace(/\r/g,"").split("\n")){const m=sectOf(line);if(m){cur=m;continue}o[cur].push(line)}
  const j=k=>o[k].join("\n").trim();
  return {article:j("article"),wb:j("wb"),review:j("review"),more:j("more"),phr:j("phr"),tip:j("tip"),key:j("key"),talk:j("talk")};
}
/* the main box plus the optional Word Bank box (which may hold several sections too) */
function readPage(){const a=splitPage($("#fText")?.value),b=splitPage($("#fWb")?.value||"","wb");const o={};for(const k in a)o[k]=k==="article"?a[k]:[a[k],b[k]].filter(Boolean).join("\n");return o}
function estimateTiming(sents,dur){
  const chars=sents.map(s=>s.t.length);const total=chars.reduce((a,b)=>a+b,0);
  let speak=total/13.5+sents.length*0.6;const start=1;const avail=Math.max(10,(dur||speak+2)-start-1);const k=Math.min(1,avail/speak);
  let t=start;return sents.map((s,i)=>{const d=(chars[i]/13.5)*k;const o={...s,s:+t.toFixed(2),e:+(t+d).toFixed(2)};t+=d+0.6*k;return o});
}

/* ========== add magazine lesson ========== */
const KNOWN={"studioclassroom.soyong.com.tw":true};
function parseLink(text){
  text=(text||"").trim();if(!text)return null;
  let u;try{u=new URL(text)}catch(e){return null}
  if(/\.(mp3|m4a|aac|wav|ogg)($|\?)/i.test(u.pathname))return {direct:text};
  const id=u.searchParams.get("File")||u.searchParams.get("file");
  const seg=u.pathname.split("/").filter(Boolean)[0];
  if(!id||!seg)return {page:text,host:u.hostname};
  return {page:text,origin:u.origin,host:u.hostname,seg,id};
}
function isIvy(h){return /(^|\.)ivy\.com\.tw$/i.test(h||"")}
async function relayOk(u){try{const r=await fetch(u+"/ping");const j=await r.json();return !!j.ok}catch(e){return false}}
/* Asks for the relay address the first time an Ivy link is pasted. Resolves true once a working address is saved. */
let relayAsk=null;
function askRelay(){return relayAsk||(relayAsk=new Promise(res=>{
  const ov=document.createElement("div");ov.className="modal";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-labelledby","mT");
  ov.innerHTML=`<div class="sheet"><b id="mT" style="font-size:18px">請填一次中繼站網址</b>
   <span class="small muted">雜誌網站不讓其他網站讀取它的網頁和音檔，要透過你自己的中繼站，App 才能自動填標題、對好每句時間、讓例句有聲音。請貼上你在 Cloudflare 架好的中繼站網址，只要填一次，之後會記住。</span>
   <label class="field">中繼站網址<input type="url" id="mRelay" placeholder="https://lemon-ear-relay.你的名稱.workers.dev" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
   <span class="small" id="mMsg"></span>
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="ghost" id="mLater">先不要</button><button class="btn" id="mSave">儲存並繼續</button></div></div>`;
  document.body.appendChild(ov);const inp=ov.querySelector("#mRelay");setTimeout(()=>inp.focus(),50);
  const end=v=>{ov.remove();res(v)};
  ov.querySelector("#mLater").onclick=()=>end(false);ov.onclick=e=>{if(e.target===ov)end(false)};
  ov.querySelector("#mSave").onclick=async()=>{const u=inp.value.trim().replace(/\/+$/,"");const m=ov.querySelector("#mMsg");
    if(!/^https:\/\//.test(u)){m.style.color="var(--err)";m.textContent="請貼 https:// 開頭的網址";return}
    m.style.color="";m.textContent="測試中…";
    if(!await relayOk(u)){m.style.color="var(--err)";m.textContent="連不上這個中繼站，請確認網址，或確認程式碼已經 Deploy";return}
    settings.relay=u;saveSettings();toast("中繼站設定好了");end(true)};
  inp.onkeydown=e=>{if(e.key==="Enter")ov.querySelector("#mSave").click()};
}).finally(()=>{relayAsk=null}))}
function relayBase(){return (settings.relay||"").trim().replace(/\/+$/,"")}
function relayAudio(u){return /^https:\/\/(media\.ivy(fly)?\.com\.tw|studioclassroom\.soyong\.com\.tw)\//i.test(u||"")&&relayBase()?`${relayBase()}/audio?url=${encodeURIComponent(u)}`:u}
async function relayPage(page){const r=await fetch(`${relayBase()}/page?url=${encodeURIComponent(page)}`);const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||("HTTP "+r.status));return j}
function ivyMeta(audio){const m=(audio||"").match(/Analytical(\d{3})(\d{2})/),f=(audio||"").match(/\/I-(\d\d)(\d\d)-/);if(!m)return {};
  const y=1911+ +m[1],mm=m[2];const o={issue:`${y}-${mm}`};if(f&&f[2]!=="00")o.date=`${y}-${f[1]}-${f[2]}`;return o}
/* Ivy page: words, phrases (with their audio) and article text */
function ivyParse(html){
  const d=new DOMParser().parseFromString(html,"text/html");
  const T=el=>(el?el.textContent:"").replace(/ /g," ").replace(/[ \t\r\n]+/g," ").trim();
  const CJ=/[㐀-鿿]/,POSRE=/^\.?\s*((?:(?:n|v|vt|vi|a|adj|adv|prep|conj|pron|aux|phr)\.\s*(?:[&＆/]\s*)?)+)\s*/i;
  const words=[];
  for(const b of d.querySelectorAll('[id$="_block"]')){
    if(!b.querySelector(".my-voca-word"))continue;
    const h=b.querySelector("h5,h4,h6");const tag=h?T(h):"";
    for(const we of b.querySelectorAll(".my-voca-word")){
      let entry=we;while(entry.parentElement&&entry.parentElement!==b)entry=entry.parentElement;
      let head="";for(const n of we.childNodes){if(n.nodeType===3)head+=n.textContent;else break}
      head=head.replace(/ /g," ").replace(/\s+/g," ").trim().replace(/[.…⋯\s]+$/,"");
      if(!head)continue;
      const all=T(we),sub=all.slice(all.indexOf(head)+head.length).replace(/^[.…⋯\s]+/,"");
      let ipa="",zh="",pos="";
      const im=/^\[([^\]]+)\]/.exec(sub);if(im)ipa=im[1].trim();else if(CJ.test(sub))zh=sub;
      const means=[...entry.querySelectorAll(".my-voca-mean-con")].map(T).map(x=>x.replace(/^[.\s]+/,"")).filter(x=>CJ.test(x));
      if(means.length){const m=POSRE.exec(means[0]);if(m)pos=m[1].replace(/\s+/g," ").trim().replace(/\.$/,"");
        zh=means.length===1?means[0].replace(POSRE,""):means.join("；");
        zh=zh.split("；").filter(x=>CJ.test(x)).join("；")||zh}
      const wa=we.querySelector("[data-sound-url]");
      const exs=[...entry.querySelectorAll(".my-voca-sentence-wraper")].map(sw=>{const p=sw.querySelector(".my-voca-sentence-con p")||sw.querySelector(".my-voca-sentence-con");if(!p)return null;
        const parts=p.innerHTML.split(/<br\s*\/?>/i).map(x=>T(new DOMParser().parseFromString(x,"text/html").body));
        const a=sw.querySelector("[data-sound-url]");return {en:parts[0]||"",zh:parts.slice(1).join(" ").trim(),audio:a?a.getAttribute("data-sound-url"):""}}).filter(x=>x&&x.en);
      if(words.some(x=>x.w.toLowerCase()===head.toLowerCase()))continue;
      const levels=[...new Set([...entry.querySelectorAll(".my-voca-level")].map(T).filter(Boolean))];
      words.push({w:head,pos,ipa,zh,ex:exs[0]?exs[0].en:"",exZh:exs[0]?exs[0].zh:"",tag,match:ivyMatch(head),wAudio:wa?wa.getAttribute("data-sound-url"):"",exAudio:exs[0]?exs[0].audio:"",more:exs.slice(1),levels});
    }
  }
  const rc=d.querySelector("#resource-content");
  const paras=rc?[...rc.querySelectorAll("p")].map(T).filter(t=>!/[\u3400-\u9fff]/.test(t)&&(t.match(/[A-Za-z]{2,}/g)||[]).length>=3&&!/__\d+__/.test(t)):[];
  return {words,paras};
}
/* re-read a lesson's magazine page (its QR address) and refresh what comes from the site:
   audio links, and for Ivy the words' examples, audio and level tags. Text, timing and the user's own edits stay. */
async function syncLesson(l){
  if(!l||!/^https:\/\//.test(l.source||"")){toast("這課沒有原始網址，可以到「編輯 → 基本資料」貼上 QR 網址");return false}
  if(!relayBase()&&!await askRelay())return false;
  const ov=document.createElement("div");ov.className="modal busy";ov.setAttribute("role","alertdialog");ov.setAttribute("aria-modal","true");
  ov.innerHTML=`<div class="sheet" style="align-items:center;text-align:center;gap:12px">${mascot(60,"listen")}<b>重新抓取中…</b><span class="small muted">從原始網頁讀音檔和單字</span></div>`;document.body.appendChild(ov);
  try{
    const j=await relayPage(l.source);const did=[];
    const a=(j.audio||[])[0],x=(j.explain||[])[0];
    if(a&&!/^(idb|gdrive):/.test(l.audio||"")&&a!==l.audio){l.audio=a;did.push("朗讀音檔")}
    if(x&&x!==l.explainAudio&&(isIvy(new URL(l.source).hostname)||await probe(relayAudio(x),15000))){l.explainAudio=x;did.push("講解音檔")}
    if(isIvy(new URL(l.source).hostname)&&j.html){
      const fresh=ivyParse(j.html).words;l.words=l.words||[];let up=0,add=0;
      for(const f of fresh){const w=l.words.find(y=>(y.w||"").toLowerCase()===f.w.toLowerCase());
        if(!w){l.words.push(f);add++;continue}
        const before=JSON.stringify(w);
        for(const k of ["pos","ipa","wAudio","more","levels","match"])if(f[k]!=null&&(Array.isArray(f[k])?f[k].length:f[k]!==""))w[k]=f[k];
        if(!w.zh)w.zh=f.zh;
        if(!w.ex||w.ex===f.ex){w.ex=f.ex;w.exZh=w.exZh||f.exZh;if(f.exAudio)w.exAudio=f.exAudio}
        if(JSON.stringify(w)!==before)up++}
      if(up)did.push(`${up} 個單字`);if(add)did.push(`新增 ${add} 個單字`)}
    if(!j.html&&isIvy(new URL(l.source).hostname))did.push("（中繼站是舊版，單字沒有更新）");
    l.synced=new Date().toISOString();saveLessons();
    toast(did.length?`已更新：${did.join("、")}`:"已經是最新的，沒有要更新的地方");return true}
  catch(e){toast("重新抓取失敗："+String(e.message||e));return false}
  finally{ov.remove()}
}
/* "peel away... / peel... away" -> one pattern that finds either form in the article */
function ivyMatch(head){
  const e=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return head.split(/\s*\/\s*/).map(v=>{const toks=v.replace(/[.…⋯]+/g," … ").trim().split(/\s+/);let out="",first=true;
    toks.forEach(t=>{if(t==="…"){out+="(?:\\s+[\\w'’-]+){0,3}";return}const art=/^(a|an|the)$/i.test(t);out+=(out?"\\s+":"")+e(t)+(first&&!art?"(?:s|es|d|ed|ing)?":"");if(!art)first=false});
    return out}).filter(Boolean).map(x=>"\\b"+x+"\\b").join("|");
}
function probe(src,ms=12000){return new Promise(res=>{const a=new Audio();let done=false;const fin=v=>{if(done)return;done=true;a.removeAttribute("src");try{a.load()}catch(e){}res(v)};a.preload="metadata";a.onloadedmetadata=()=>fin(a.duration||0);a.onerror=()=>fin(0);setTimeout(()=>fin(0),ms);a.src=src})}
function issueCode(seg,ym){const[y,m]=ym.split("-");return seg.toUpperCase()+y.slice(2)+m}
/* Studio Classroom's site serves several magazines; the audio folder names which one (SC2601, LT2612 …) */
const SOYONG={SC:"空中英語教室",LT:"大家說英語"};
function magOf(url){const m=String(url||"").match(/\/MP3(?:_More)?\/([A-Z]{2})(\d\d)(\d\d)\//i);return m?{code:m[1].toUpperCase(),cat:SOYONG[m[1].toUpperCase()]||"",issue:`20${m[2]}-${m[3]}`}:null}
function pickCat(cat){const sel=$("#fCat");if(!sel||!cat)return;
  if(![...sel.options].some(o=>o.value===cat||o.textContent===cat)){if(!settings.categories.includes(cat)){settings.categories.push(cat);saveSettings()}const o=document.createElement("option");o.textContent=cat;sel.insertBefore(o,sel.lastElementChild)}
  sel.value=cat}
function shiftMonth(ym,n){const[y,m]=ym.split("-").map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+"-"+pad(d.getMonth()+1)}
async function scanQR(){
  let detect;
  if("BarcodeDetector" in window){try{const bd=new BarcodeDetector({formats:["qr_code"]});detect=async src=>{const r=await bd.detect(src);return r[0]&&r[0].rawValue}}catch(e){}}
  if(!detect){
    if(!window.jsQR){await new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";s.onload=res;s.onerror=rej;document.head.appendChild(s)}).catch(()=>{})}
    if(!window.jsQR){toast("掃描工具載入失敗，請直接貼上網址");return null}
    const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
    detect=async src=>{const w=src.videoWidth||src.width,h=src.videoHeight||src.height;if(!w)return null;cv.width=w;cv.height=h;cx.drawImage(src,0,0,w,h);const r=jsQR(cx.getImageData(0,0,w,h).data,w,h);return r&&r.data};
  }
  return {detect};
}
async function scanFromCamera(){
  const s=await scanQR();if(!s)return null;
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}})}catch(e){toast("沒辦法開相機，可以改貼網址");return null}
  const ov=document.createElement("div");ov.id="cam";ov.innerHTML=`<video playsinline muted></video><p>把 QR code 對準畫面</p><button class="btn">取消</button>`;document.body.appendChild(ov);
  const v=ov.querySelector("video");v.srcObject=stream;await v.play().catch(()=>{});
  return new Promise(res=>{let stop=false;const end=val=>{stop=true;stream.getTracks().forEach(t=>t.stop());ov.remove();res(val)};
    ov.querySelector("button").onclick=()=>end(null);
    const loop=async()=>{if(stop)return;try{const r=await s.detect(v);if(r)return end(r)}catch(e){}setTimeout(loop,250)};loop()});
}
async function scanFromPhoto(){
  const [f]=await pickFiles("image/*");if(!f)return null;const s=await scanQR();if(!s)return null;
  const img=await createImageBitmap(f).catch(()=>null);if(!img){toast("讀不到這張相片");return null}
  const r=await s.detect(img).catch(()=>null);if(!r)toast("相片裡找不到 QR code");return r;
}
function viewAddMag(){
  const st={link:null,audio:"",explain:"",dur:0,exDur:0,local:null,checking:false};
  const cats=[...new Set([...settings.categories,...lessons.map(l=>l.category).filter(Boolean)])];
  const now=new Date();const ym=now.getFullYear()+"-"+pad(now.getMonth()+1);
  V().innerHTML=`<div class="wrap" style="max-width:640px">${addHeader("mag")}
   <section class="step"><h2><b>1</b>掃 QR code</h2>
    <div class="box qrbox"><div class="ic">${ICON.qr}</div><div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0"><b id="qSt" style="font-size:14px">還沒有音檔</b><span class="small muted" id="qSub">掃雜誌上的 QR code，或貼上網址</span></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="qCam">掃描 QR</button><button class="ghost" id="qPic" hidden>從相片讀</button><button class="ghost" id="qFile" hidden>選手機裡的音檔</button><button class="ghost fd" id="qDrv">從 Google Drive 選 ${BTAG}</button></div>
    <div class="box" id="drvBox" hidden style="padding:12px;display:flex;flex-direction:column;gap:8px"><div class="small muted" id="drvPath"></div><div class="list" id="drvList" style="max-height:300px;overflow:auto"></div></div>
    <label class="field">或貼上 QR 網址<input type="url" id="qUrl" placeholder="https://…" autocapitalize="off" autocomplete="off"></label>
   </section>
   <section class="step"><h2><b>2</b>課程資訊</h2>
    <label class="field">標題<input type="text" id="fTitle" placeholder="例如 The Case of the Vanishing Violin"></label>
    <label class="field">小標（選填）<input type="text" id="fSub" placeholder="例如 Who would want to make a violin disappear?"></label>
    <span class="small muted" style="margin-top:-4px">原音開頭會先唸標題和小標，填在這裡就不用貼進課文；連載第二天沒唸標題也沒關係，App 會自己略過。</span>
    <label class="field">分類<select id="fCat">${cats.map(c=>`<option>${esc(c)}</option>`).join("")}<option value="__new">＋ 新增分類</option></select></label>
    <div class="grid2">
     <label class="field">期別<input type="month" id="fIssue" value="${ym}"></label>
     <label class="field">日期<input type="date" id="fDate" value="${today()}"></label>
    </div>
    <span class="small muted" id="fAuto" hidden></span>
   </section>
   <section class="step"><h2><b>3</b>貼上課文</h2>
    <p class="small muted" style="margin:0">iPhone：用相機對著課文，按「原況文字」選取整段 → 拷貝 → 貼在下面。段落之間空一行。<br>Word Bank、More Information、Focus on Phrases、Usage Tip、Talk About It 可以接在課文後面一起貼，每一區前面放一行標題（例如「Word Bank」），App 會自己分開。跨兩天的文章只要貼這天的段落（雜誌上這天的 QR code 到下一個 QR code 之間）。</p>
    <label class="sr" for="fText">課文</label><textarea class="in" id="fText" rows="8" placeholder="Paste the article here…"></textarea>
    <span class="small okc" id="fCount"></span>
    <span class="small okc" id="wbAuto" hidden></span>
    <button class="ghost" id="wbTog" style="border-style:dashed;border-radius:12px;text-align:left;color:var(--dark)">＋ 貼上 Word Bank（選填）</button>
    <div id="wbBox" hidden style="display:flex;flex-direction:column;gap:8px"><label class="field" for="fWb">Word Bank 和單字區</label>
     <div class="small muted" style="line-height:1.6">・Word Bank：一行一個字，後面接詞性、音標和中文；下一行放例句。<br>・也可以接著貼 Word Bank Boost、More Information、Focus on Phrases，沒有例句也可以。每一區的標題自己一行，標題不會被當成單字；沒有的區塊不用貼。<br>・Word Bank 的單字和例句、More Information 的單字，會自動對到原音，點了就聽得到（要勾下面的選項）。</div>
     <textarea class="in" id="fWb" rows="9" placeholder="engross (v) [ɛnˈgros] 使全神貫注&#10;My brother was engrossed in a comic book when I walked into his room.&#10;disbelief (n) [ˌdɪsbɪˈlif] 不相信，懷疑&#10;Frank stared at his mother in disbelief when she said they were moving.&#10;&#10;More Information&#10;fluster (v) [ˈflʌstɚ] 使慌亂&#10;&#10;Focus on Phrases&#10;lay eyes on 第一次看見&#10;carry out 進行；實行"></textarea>
     <label class="small" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="fWbAudio" checked style="margin-top:3px"><span>原音在課文後面會唸這些單字和例句（空中英語教室是這樣），幫我對好單字和例句的原音</span></label></div>
   </section>
   <label class="small" style="display:flex;gap:8px;align-items:flex-start;margin-top:14px"><input type="checkbox" id="fAsr" ${settings.asr?"checked":""} style="margin-top:3px"><span>用語音辨識對時間（測試中，比較準）。第一次要下載約 40 MB 的模型，辨識一課約 1 到 3 分鐘，辨識都在手機裡完成。</span></label>
   <button class="btn block" id="fGo" style="margin-top:14px">建立課程</button>
   <p class="note" id="fMsg">課程只存在這支手機</p></div>`;
  const setSt=(a,b,ok)=>{if(!$("#qSt"))return;$("#qSt").textContent=a;$("#qSt").style.color=ok?"var(--green)":"";$("#qSub").textContent=b||""};
  const resolveIvy=async k=>{
    if(st.ivyPage===k.page&&st.audio)return;st.ivyPage="";
    st.audio="";st.explain="";
    if(!relayBase()){setSt("常春藤的網址要透過中繼站","");if(!await askRelay()){setSt("常春藤的網址要透過中繼站","之後可以到「設定 → 中繼站」填入網址");return}}
    setSt("透過中繼站找原音中…","");
    let j;try{j=await relayPage(k.page)}catch(e){setSt("中繼站讀不到這一頁",String(e.message||e));return}
    if(!j.audio||!j.audio.length){setSt("這一頁找不到音檔","可能是訂閱限定的文章，或不是課程頁");return}
    st.audio=j.audio[0];st.explain=(j.explain||[])[0]||"";st.dur=await probe(st.audio,20000);st.exDur=st.explain?await probe(st.explain,20000):0;if(!st.exDur)st.explain="";
    if(!st.dur){st.audio="";setSt("讀不到原音","中繼站有找到網址，但音檔播不出來");return}
    const en=((j.title||"").match(/[A-Za-z0-9][A-Za-z0-9 ,.'’:;!?&()\-]*$/)||[])[0];if($("#fTitle")&&!$("#fTitle").value)$("#fTitle").value=(en||j.title||"").trim();
    const meta=ivyMeta(st.audio);if(meta.issue)$("#fIssue").value=meta.issue;if(meta.date)$("#fDate").value=meta.date;
    st.ivyWords=[];let got="";
    if(j.html){try{const r=ivyParse(j.html);st.ivyWords=r.words;
      if(r.paras.length>=2&&!$("#fText").value.trim()){$("#fText").value=[(en||j.title||"").trim(),...r.paras].filter(Boolean).join("\n\n");$("#fText").oninput();got="課文"}}catch(e){}}
    const wn=st.ivyWords.length;if(wn)got+=(got?"和 ":"")+wn+" 個單字片語";
    $("#wbTog").hidden=!!wn;$("#wbAuto").hidden=!wn;if(wn)$("#wbAuto").textContent=`已從常春藤網頁抓到 ${wn} 個單字和片語（含發音、例句和音檔），Word Bank 不用貼。`;
    st.ivyNote=got?`・已抓到${got}`:(j.html===undefined?"・中繼站是舊版，更新程式碼後就能自動抓單字":"");
    const cat="常春藤解析英語",sel=$("#fCat");if(sel&&![...sel.options].some(o=>o.value===cat||o.textContent===cat)){if(!settings.categories.includes(cat)){settings.categories.push(cat);saveSettings()}const o=document.createElement("option");o.textContent=cat;sel.insertBefore(o,sel.lastElementChild)}if(sel)sel.value=cat;
    st.ivyPage=k.page;    setSt("已讀到原音",`朗讀 ${fmt(st.dur)}${st.exDur?"・講解 "+fmt(st.exDur):""}${st.ivyNote||""}`,true)};
  const resolve=async()=>{
    if(st.local)return;const k=st.link;if(!k){setSt("還沒有音檔","掃雜誌上的 QR code，或貼上網址");return}
    if(k.direct){setSt("檢查音檔中…");st.dur=await probe(k.direct);st.audio=st.dur?k.direct:"";setSt(st.dur?"已讀到原音":"讀不到這個音檔",st.dur?`朗讀 ${fmt(st.dur)}`:"請確認網址",!!st.dur);return}
    if(isIvy(k.host)){await resolveIvy(k);return}
    if(!k.id){setSt("看不懂這個網址","請確認是雜誌 QR code 的網址");return}
    setSt("找原音中…","");
    if(!relayBase()&&/studioclassroom\.soyong\.com\.tw$/i.test(k.host))await askRelay();
    if(relayBase()&&/studioclassroom\.soyong\.com\.tw$/i.test(k.host)){
      try{const j=await relayPage(k.page);
        if(j&&j.audio&&j.audio.length){const d=await probe(j.audio[0]);
          if(d){st.audio=j.audio[0];st.dur=d;st.explain=(j.explain||[])[0]||"";st.exDur=st.explain?await probe(st.explain):0;if(!st.exDur)st.explain="";
            const got=[];if(j.date){$("#fDate").value=j.date;$("#fIssue").value=j.date.slice(0,7);got.push("日期")}if(j.issue&&!j.date){$("#fIssue").value=j.issue}
            if(j.title){$("#fTitle").value=j.title;got.push("標題")}
            const mg=magOf(j.audio[0]);if(mg){pickCat(mg.cat);if(!j.date&&mg.issue)$("#fIssue").value=mg.issue}
            const a=$("#fAuto");if(a&&got.length){a.hidden=false;a.textContent=`已從 QR 網頁自動填好${got.join("和")}，需要的話可以改`}
            setSt("已讀到原音",`朗讀 ${fmt(d)}${st.exDur?"・講解 "+fmt(st.exDur):"・沒有講解"}`,true);return}}}
      catch(e){}}const base=$("#fIssue").value||ym;
    const pref=Object.keys(SOYONG).find(c=>SOYONG[c]===$("#fCat").value);
    const mags=/soyong/i.test(k.host)?[...new Set([pref,"SC","LT"].filter(Boolean))]:[k.seg.toUpperCase()];
    for(const off of [0,-1,1,-2])for(const mc of mags){const code=issueCode(mc,shiftMonth(base,off));
      const a=`${k.origin}/${k.seg}/MP3/${code}/${k.id}.mp3`;const d=await probe(a);
      if(d){st.audio=a;st.dur=d;st.explain=`${k.origin}/${k.seg}/MP3_More/${code}/${k.id}.mp3`;st.exDur=await probe(st.explain);if(!st.exDur)st.explain="";
        if(off){$("#fIssue").value=shiftMonth(base,off)}if(SOYONG[mc])pickCat(SOYONG[mc]);
        setSt("已讀到原音",`朗讀 ${fmt(d)}${st.exDur?"・講解 "+fmt(st.exDur):"・沒有講解"}`,true);return}}
    st.audio="";setSt("讀不到原音","請確認「期別」選對月份");
  };
  const useLink=t=>{st.link=parseLink(t);st.local=null;st.gid=null;$("#qUrl").value=t||"";resolve()};
  $("#qCam").onclick=async()=>{const r=await scanFromCamera();if(r)useLink(r)};
  $("#qPic").onclick=async()=>{const r=await scanFromPhoto();if(r)useLink(r)};
  $("#qUrl").onchange=()=>useLink($("#qUrl").value);
  $("#qFile").onclick=async()=>{const [f]=await pickFiles("audio/*,.mp3,.m4a");if(!f)return;st.local=f;st.gid=null;const u=URL.createObjectURL(f);st.dur=await probe(u);st.audio=u;st.explain="";setSt(st.dur?"已選好音檔":"讀不到這個音檔",`${f.name}${st.dur?"・"+fmt(st.dur):""}`,!!st.dur);if(!$("#fTitle").value)$("#fTitle").value=f.name.replace(/\.\w+$/,"")};
  const drvStack=[];
  const drvOpen=async(id,name,push)=>{const box=$("#drvBox");box.hidden=false;$("#drvList").innerHTML='<span class="small muted">讀取中…</span>';
    if(push!==false)drvStack.push({id,name});
    $("#drvPath").innerHTML=(drvStack.length>1?'<button class="mini" id="drvUp">← 上一層</button> ':"")+esc(drvStack.map(x=>x.name).join(" / "));
    const up=$("#drvUp");if(up)up.onclick=()=>{drvStack.length=drvStack.length-1;const p=drvStack[drvStack.length-1];drvOpen(p.id,p.name,false)};
    try{const fs=await driveList(id);if(!$("#drvList"))return;
      $("#drvList").innerHTML=fs.length?fs.map(f=>`<button class="srow" data-gid="${esc(f.id)}" data-gname="${esc(f.name)}" data-gdir="${f.mimeType.endsWith("folder")?1:""}" style="padding:10px 4px"><span class="t"><b style="font-size:14px">${f.mimeType.endsWith("folder")?"📁 ":"🎧 "}${esc(f.name)}</b></span></button>`).join(""):'<span class="small muted">這個資料夾裡沒有音檔</span>';
      $$("#drvList [data-gid]").forEach(b=>b.onclick=async()=>{const g=b.dataset.gid,n=b.dataset.gname;if(b.dataset.gdir){drvOpen(g,n);return}
        st.local=null;st.link=null;st.explain="";st.gid=g;setSt("檢查音檔中…",n);const u=driveUrl(g);st.dur=await probe(u,20000);st.audio=st.dur?u:"";
        setSt(st.dur?"已選好 Drive 音檔":"讀不到這個音檔",st.dur?`${n}・${fmt(st.dur)}`:"請確認資料夾分享設成「知道連結的任何人」",!!st.dur);
        if(st.dur){$("#drvBox").hidden=true;if(!$("#fTitle").value)$("#fTitle").value=n.replace(/\.\w+$/,"")}})}
    catch(e){if($("#drvList"))$("#drvList").innerHTML=`<span class="small" style="color:var(--err)">${esc(driveErr(e))}</span>`}};
  $("#qDrv").onclick=()=>{const id=driveId(settings.driveFolder);
    if(!settings.driveKey||!id){toast("先到「設定」填 Google Drive 金鑰和資料夾連結");return}
    drvStack.length=0;drvOpen(id,"我的音檔")};
  $("#fIssue").onchange=()=>{if(st.link&&st.link.id&&!isIvy(st.link.host))resolve()};
  $("#fCat").onchange=()=>{if($("#fCat").value==="__new"){const n=(prompt("新分類的名稱（例如：大家說英語）")||"").trim();if(n){if(!settings.categories.includes(n)){settings.categories.push(n);saveSettings()}const o=document.createElement("option");o.textContent=n;$("#fCat").insertBefore(o,$("#fCat").lastElementChild);$("#fCat").value=n}else $("#fCat").selectedIndex=0}};
  $("#fText").oninput=()=>{const pg=readPage();const n=splitSentences(pg.article).length;const w=parseWordLines(pg.wb,"Word Bank").length,m=parseWordLines(pg.more,"More").length,ph=parseWordLines(pg.phr,"Phrase").length;
    $("#fCount").textContent=n?`已切成 ${n} 句${w?`・Word Bank ${w} 個`:""}${m?`・More Information ${m} 個`:""}${ph?`・片語 ${ph} 個`:""}`:""};
  $("#wbTog").onclick=()=>{$("#wbBox").hidden=false;$("#wbTog").hidden=true;$("#fWb").focus()};
  $("#fWb").oninput=()=>$("#fText").oninput();
  $("#fAsr").onchange=e=>{settings.asr=e.target.checked;saveSettings()};
  $("#fGo").onclick=async()=>{let lock=null;
    try{try{lock=await navigator.wakeLock?.request("screen")}catch(e){}await createLesson()}
    catch(e){toast("建立失敗："+String(e&&e.message||e).slice(0,60))}
    finally{const o=$("#busyOv");if(o)o.remove();const b=$("#fGo");if(b)b.disabled=false;try{lock&&lock.release()}catch(e){}}};
  const createLesson=async()=>{
    const pg=readPage();const sents=splitSentences(pg.article);const title=$("#fTitle").value.trim();
    // the recording opens with the title (and subtitle): give the aligner that line even when it isn't pasted
    const sub=($("#fSub")?.value||"").trim();
    if(title&&sents.length&&sents[0].p!==-1){const end=x=>/[.!?"”]$/.test(x)?x:x+".";sents.unshift({t:[title.replace(/\s*[-–—:(（]?\s*(day|part)\s*\d+\s*[)）]?\s*$/i,""),sub].filter(Boolean).map(end).join(" "),p:-1})}
    if(!st.audio){toast("先掃 QR code 或選音檔");return}if(!sents.length){toast("先貼上課文");return}if(!title){toast("請填標題");$("#fTitle").focus();return}
    const btn=$("#fGo");btn.disabled=true;
    const ov=document.createElement("div");ov.className="modal busy";ov.id="busyOv";ov.setAttribute("role","alertdialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-live","polite");
    ov.innerHTML=`<div class="sheet" style="align-items:center;text-align:center;gap:14px">${mascot(72,"listen")}<b style="font-size:19px">正在建立課程</b><div class="busybar"><i></i></div><span id="busyT" style="font-size:14px">準備中…</span><span class="small muted">請停在這個畫面，不要關掉 App、切換頁面或鎖螢幕。</span></div>`;
    ov.addEventListener("click",e=>e.stopPropagation());document.body.appendChild(ov);
    const msg=t=>{const e=$("#busyT");if(e)e.textContent=t};
    const id="l-"+uid();let audio=st.audio;
    if(st.local){await IDB.put(id,st.local);audio="idb:"+id}
    else if(st.gid&&st.audio===driveUrl(st.gid))audio="gdrive:"+st.gid;
    let timed,timing="auto",tooLong=false;
    const wbW=parseWordLines(pg.wb,"Word Bank");
    const moreW=parseWordLines(pg.more,"More"),otherW=[...parseWordLines(pg.review,"Review"),...parseWordLines(pg.phr,"Phrase")];
    const ivy=!!(st.link&&isIvy(st.link.host));
    const readWb=!ivy&&$("#fWbAudio")?.checked!==false;
    const src=st.local?URL.createObjectURL(st.local):relayAudio(st.audio);
    const step=t=>msg("正在對每句的時間："+t);
    try{
      if(!ivy){const r=await analyzeSC(src,sents,readWb?wbW:[],readWb?moreW:[],step);timed=r.timed;tooLong=r.tooLong}
      else timed=await analyzeTiming(src,sents,step)}
    catch(e){try{timed=await analyzeTiming(src,sents,step)}catch(e2){timed=estimateTiming(sents,st.dur);timing="estimated"}}
    let asrNote="";
    if($("#fAsr")?.checked&&timing!=="estimated"&&asrConsent()){
      try{const ab=await decodeSrc(src,step);const r=await asrRetime(ab,timed,readWb?wbW:[],readWb?moreW:[],t=>msg(t));if(r.ok)timing="asr";asrNote=r.ok?`（語音辨識對到 ${r.ok}/${r.lines} 行）`:"（語音辨識沒對到課文，先用一般的自動對時間）"}
      catch(e){asrNote="（語音辨識沒有成功，先用一般的自動對時間）"}}
    const notes=[...(pg.tip?(FEAT.tips?parseTips(pg.tip):[{title:"Usage Tip",zh:pg.tip.replace(/\s*\n\s*/g," "),ex:""}]):[]),...(pg.key?[{title:"Key Point",zh:"",ex:pg.key.replace(/\s*\n\s*/g," ")}]:[])];
    const talk=pg.talk?pg.talk.split(/\n+/).map(x=>x.replace(/^[•●○◎\-–\s]+/,"").trim()).filter(Boolean):[];
    const l={format:"english-listening-lesson",version:1,id,category:$("#fCat").value,issue:$("#fIssue").value,date:$("#fDate").value,title,audio,explainAudio:st.explain||"",duration:+(st.dur||0).toFixed(2),timing,
      sentences:timed,gloss:{},words:[...(ivy?st.ivyWords||[]:[]),...wbW,...moreW,...otherW],notes,practice:talk.length?{talk}:null,source:st.link&&st.link.page||""};
    for(const w of l.words){if(!w.zh){const z=await zhDict(w.w.replace(/[.…⋯].*$/,"").trim());if(z){w.zh=z.zh;w.dict=true}}}
    [...new Set(sents.map(s=>s.t).join(" ").toLowerCase().match(/\b[a-z]/g)||[])].forEach(c=>zhShard(c));
    lessons.push(l);if(!saveLessons()){lessons.pop();btn.disabled=false;return}
    toast(timing==="estimated"?(!relayBase()&&/studioclassroom/i.test(st.audio)?"建好了，但句子時間是估計的：空英的音檔要透過中繼站才能分析，請到「設定」填中繼站網址":"建好了！句子時間是估計的"):tooLong?"建好了，但課文好像比音檔長很多，可能貼到另一天的段落。可以到編輯頁刪掉多的句子，或重新只貼這天的部分":"建好了！"+asrNote);go(`#/lesson/${encodeURIComponent(id)}/listen`);
  };
}
route(/^\/add$/,viewAddMag,{full:true,nav:"add"});

/* ========== add book words ========== */
function viewAddBook(){if(!FEAT.cards){go("#/add");return}
  let items=[];let timer=null;let gen=0;
  const books=settings.books.length?settings.books:[];
  V().innerHTML=`<div class="wrap" style="max-width:640px">${addHeader("book")}
   <div class="grid2" style="margin-top:14px">
    <label class="field">書<select id="bBook">${books.map(b=>`<option>${esc(b)}</option>`).join("")}<option value="__new">＋ 新增一本書</option></select></label>
    <label class="field">章節<input type="text" id="bUnit" placeholder="例如 Unit 3"></label>
   </div>
   <section class="step"><h2>貼上單字清單</h2><p class="small muted" style="margin:0">一行一個字，後面可以接音標、詞性和中文，例如「negotiate 協商」或「1. trailer ［trela］n. 預告片」。用「原況文字」從書上複製最快，前面的編號會自動去掉。</p>
    <label class="sr" for="bList">單字清單</label><textarea class="in" id="bList" rows="6" style="font-size:16px;line-height:1.6"></textarea></section>
   <section class="step"><h2 id="bCount">預覽</h2><div class="box prev"><ul id="bPrev"><li class="muted small">貼上單字後會出現在這裡</li></ul></div>
    <span class="small muted">音標和英英解釋由免費線上字典自動補上；缺中文的字可以先空著，之後匯出給 Claude 補齊。</span></section>
   <button class="btn block" id="bGo" style="margin-top:18px">加入單字卡，開始複習</button></div>`;
  const sel=$("#bBook");
  const askBook=()=>{const n=(prompt("書名（例如：我的多益單字書）")||"").trim();if(n){if(!settings.books.includes(n)){settings.books.push(n);saveSettings()}const o=document.createElement("option");o.textContent=n;sel.insertBefore(o,sel.lastElementChild);sel.value=n}else if(sel.options.length>1)sel.selectedIndex=0};
  sel.onchange=()=>{if(sel.value==="__new")askBook()};
  const draw=()=>{if(!$("#bPrev"))return;$("#bCount").textContent=items.length?`預覽・${items.length} 個字`:"預覽";
    $("#bPrev").innerHTML=items.length?items.map(w=>`<li><span><span class="en" style="font-size:17px;font-weight:600">${esc(w.w)}</span> <span class="small muted">${w.ipa?"["+esc(w.ipa)+"]":""}</span>　${w.zh?esc(w.zh):'<span class="miss-zh">缺中文</span>'}${findCard(w.w)?' <span class="small muted">（已經有這張卡）</span>':""}</span>${w.def?`<span class="small muted">${esc(w.def)}</span>`:w.looking?'<span class="small muted">查字典中…</span>':""}</li>`).join(""):'<li class="muted small">貼上單字後會出現在這裡</li>'};
  $("#bList").oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const my=++gen;items=parseWordLines($("#bList").value,"").map(w=>({...w,looking:true}));draw();
    for(const w of items){if(my!==gen)return;if(!w.zh){const z=await zhDict(w.w);if(my!==gen)return;if(z){w.zh=z.zh;w.zhDict=true;draw()}}const d=await dict(w.w);if(my!==gen)return;w.looking=false;if(d){w.ipa=w.ipa||d.ipa;w.pos=w.pos||d.pos;w.def=d.def;w.ex=d.ex||""}draw()}},600)};
  $("#bGo").onclick=()=>{
    if(sel.value==="__new"||!sel.value){askBook();if(sel.value==="__new"||!sel.value)return}
    if(!items.length){toast("先貼上單字");return}
    const book=sel.value,unit=$("#bUnit").value.trim();let n=0;
    items.forEach(w=>{if(findCard(w.w))return;addCard({w:w.w,pos:w.pos||"",ipa:w.ipa||"",zh:w.zh||"",def:w.def||"",ex:w.ex||"",tag:"",src:w.zh&&!w.zhDict?"":"dict",kind:"book",book,unit});n++});
    toast(`加入了 ${n} 張單字卡${items.length-n?`（${items.length-n} 張本來就有）`:""}`);go("#/cards/"+encodeURIComponent(book));
  };
}
route(/^\/add\/book$/,viewAddBook,{full:true,nav:"add"});

/* ========== settings ========== */
function viewSettings(){
  const lb=settings.lastBackup;const old=!lb||daysBetween(lb.slice(0,10),today())>7;
  V().innerHTML=`<div class="wrap" style="max-width:640px"><header class="page-h"><h1>設定</h1></header>
   <div class="warn">${ICON.shield}<span>課程、單字卡和學習進度只存在這台裝置。刪掉 App 或清除瀏覽器資料會一起消失，請定期備份。${/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone?"<br>iPhone 建議用 Safari 的「分享 → 加入主畫面」，資料比較不會被系統清掉。":""}</span></div>
   <h2 class="sec">介面風格</h2>
   <div class="sw" role="group" aria-label="介面風格">${Object.entries(THEMES).map(([k,t])=>`<button data-theme="${k}" aria-pressed="${settings.theme===k}" style="background:${t.v[1]};color:${t.v[10]}"><span class="pv" style="background:${t.v[0]}"><i style="background:${t.v[14]}"></i><u style="background:${t.v[4]}"></u></span>${t.name}</button>`).join("")}</div>
   ${FEAT.files?`<h2 class="sec">課程檔案</h2>
   <div class="box list">
    <a class="srow" href="#/files" style="text-decoration:none;color:inherit"><span class="t"><b>匯入、匯出、備份</b><span style="${old?"color:var(--err)":""}">${lessons.length} 課・${lb?`上次備份 ${md(lb.slice(0,10))}${old?"，已超過 7 天":""}`:"還沒備份過"}</span></span><span aria-hidden="true" style="font-size:20px;color:var(--muted)">›</span></a>
   </div>
`:`   <h2 class="sec">課程</h2>
   <div class="box list">
    <button class="srow" id="sImp"><span class="t"><b>匯入課程檔</b><span>選 Claude 整理好的課程檔（.json），可以一次選很多個</span></span></button>
    <div class="srow"><span class="t"><b>匯出一課給 Claude 補內容</b><span>補單字解說、練習題、精修每句時間</span></span></div>
    <div style="padding:0 14px 14px;display:flex;gap:8px"><select id="sExpL" aria-label="選一課" style="flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--paper);padding:8px">${lessons.map(l=>`<option value="${esc(l.id)}">${esc(l.title)}</option>`).join("")||"<option value=''>還沒有課程</option>"}</select><button class="mini" id="sExp">匯出</button><button class="mini" id="sDel" style="color:var(--err)">刪除</button></div>
   </div>
   <h2 class="sec">備份</h2>
   <div class="box list">
    <div class="srow"><span class="t"><b>匯出全部資料</b><span style="${old?"color:var(--err)":""}">${lb?`上次備份：${md(lb.slice(0,10))}${old?"，已超過 7 天":""}`:"還沒備份過"}</span></span><button class="btn" id="sBak">備份</button></div>
    <button class="srow" id="sRes"><span class="t"><b>從備份還原</b><span>換手機、或手機和電腦之間搬資料時用</span></span></button>
   </div>`}
   <details class="box fold"><summary><b>中繼站</b><span class="small ${settings.relay?"okc":"muted"}">${settings.relay?"已設定":"未設定"}</span></summary>
   <div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:10px">
    <span class="small muted">雜誌網站不讓其他網站讀取它的網頁和音檔。填入你在 Cloudflare 架好的中繼站網址後，掃 QR code 就能自動填標題和日期、找到音檔、對好每句時間，單字的例句也會有聲音。</span>
    <label class="field">中繼站網址<input type="url" id="sRelay" value="${esc(settings.relay||"")}" placeholder="https://lemon-ear-relay.你的名稱.workers.dev" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" id="sRel">儲存並測試</button><span class="small" id="sRelMsg"></span></div>
   </div></details>
   <details class="box fold" id="asrFold"><summary><b>語音辨識模型</b><span class="small muted" id="asrSz">查看中…</span></summary>
   <div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:10px">
    <span class="small muted">「用語音辨識對時間」用的模型，存在這支手機的 Lemon Ear 資料裡，測試站和正式站共用。刪掉後課程不受影響，下次要用時會再問一次要不要下載。</span>
    <div><button class="ghost" id="asrDel" disabled>刪除語音辨識模型</button></div></div></details>
   <details class="box fold fd"><summary><b>Google Drive 音檔 ${BTAG}</b><span class="small ${settings.driveKey&&settings.driveFolder?"okc":"muted"}">${settings.driveKey&&settings.driveFolder?"已設定":"未設定"}</span></summary>
   <div style="padding:0 14px 14px;display:flex;flex-direction:column;gap:10px">
    <span class="small muted">書本音檔放在自己的 Google Drive，資料夾設成「知道連結的任何人可檢視」，再填入你申請的 API 金鑰。金鑰只存在這台裝置。</span>
    <label class="field">API 金鑰<input type="text" id="sKey" value="${esc(settings.driveKey||"")}" placeholder="AIza…" autocapitalize="off" autocomplete="off" spellcheck="false"></label>
    <label class="field">音檔資料夾連結<input type="url" id="sFolder" value="${esc(settings.driveFolder||"")}" placeholder="https://drive.google.com/drive/folders/…" autocapitalize="off" autocomplete="off"></label>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" id="sDrv">儲存並測試</button><span class="small" id="sDrvMsg"></span></div>
   </div></details>
   <h2 class="sec fc">單字卡</h2>
   <div class="box srow fc"><span class="t"><b>每天新學幾個字</b></span><div class="stepper"><button id="nMinus" aria-label="減少">−</button><b id="nVal">${settings.newPerDay}</b><button id="nPlus" aria-label="增加">＋</button></div></div>
   ${BETA?`<h2 class="sec">測試站</h2><div class="box" style="padding:14px;display:flex;flex-direction:column;gap:10px"><span class="small muted">這裡是測試站，資料和正式站分開。按下面的按鈕，會把正式站目前的課程、單字和設定複製一份過來（會蓋掉測試站原本的資料，正式站不受影響）。</span><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" id="sCopy">複製正式站的資料</button><span class="small" id="sCopyMsg"></span></div></div>`:""}
   ${BETA?bkSettingsHtml():""}
   ${BETA?`<a class="box srow" href="#/locktest" style="text-decoration:none;color:inherit;margin-bottom:10px"><span class="t"><b>鎖螢幕播放測試 ${BTAG}</b><span class="small muted">測試 iPhone 關螢幕後會不會繼續播</span></span><span aria-hidden="true">›</span></a>`:""}
   ${BETA?`<details class="box fold"><summary><b>只在測試站的功能 ${BTAG}</b><span class="small muted">${BETA_ONLY.length} 項</span></summary><ul class="small" style="margin:6px 0 2px;padding-left:20px;line-height:1.7">${BETA_ONLY.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><span class="small muted">說「上正式站」後才會出現在正式站。</span></details>`:""}
   <p class="note" style="margin-top:20px">Lemon Ear ${BETA?"v1.43.1":"v1.41"}${BETA?"（測試站）":""}・${lessons.length} 課${FEAT.cards?`・${cards.length} 張單字卡`:""}</p></div>`;
  const cp=$("#sCopy");if(cp)cp.onclick=()=>{if(!confirm("用正式站的資料蓋掉測試站的資料？"))return;
    Object.keys(localStorage).filter(k=>k.startsWith("elb.")&&!k.startsWith("elb.bk.")).forEach(k=>localStorage.removeItem(k)); /* the book (token, plan, content) stays */
    let n=0;Object.keys(localStorage).filter(k=>k.startsWith("el.")).forEach(k=>{localStorage.setItem("elb."+k.slice(3),localStorage.getItem(k));n++});
    toast("複製好了");setTimeout(()=>location.reload(),600)};
  (async()=>{const el=$("#asrSz"),btn=$("#asrDel");let n=0;
    try{if(await caches.has("transformers-cache")){const c=await caches.open("transformers-cache");for(const r of await c.keys()){const res=await c.match(r);const h=+res.headers.get("content-length");n+=h>0?h:(await res.blob()).size}}}catch(e){}
    if(!el)return;el.textContent=n?`約 ${(n/1048576).toFixed(0)} MB`:"沒有下載";btn.disabled=!n;
    btn.onclick=async()=>{if(!confirm(`刪除語音辨識模型（約 ${(n/1048576).toFixed(0)} MB）？課程不受影響。`))return;
      try{if(asrW){asrW.terminate();asrW=null}await caches.delete("transformers-cache")}catch(e){}
      settings.asrModel=false;saveSettings();el.textContent="沒有下載";btn.disabled=true;toast("語音辨識模型已刪除")}})();
  $("#sRel").onclick=async()=>{settings.relay=$("#sRelay").value.trim().replace(/\/+$/,"");saveSettings();const m=$("#sRelMsg");m.style.color="";
    if(!settings.relay){m.textContent="已清除";return}m.textContent="測試中…";
    if(await relayOk(settings.relay)){m.style.color="var(--green)";m.textContent="可以用！"}
    else{m.style.color="var(--err)";m.textContent="連不上中繼站，請確認網址是 https:// 開頭的 workers.dev 網址"}};
  $("#sDrv").onclick=async()=>{settings.driveKey=$("#sKey").value.trim();settings.driveFolder=$("#sFolder").value.trim();saveSettings();
    const m=$("#sDrvMsg");m.style.color="";m.textContent="測試中…";const id=driveId(settings.driveFolder);
    if(!settings.driveKey){m.textContent="已儲存（沒有金鑰）";return}if(!id){m.textContent="已儲存金鑰。資料夾連結看不懂，請貼 Google Drive 資料夾的分享連結";return}
    try{const fs=await driveList(id);const n=fs.filter(f=>!f.mimeType.endsWith("folder")).length,d=fs.length-n;m.style.color="var(--green)";m.textContent=`可以用！看到 ${n} 個音檔${d?`、${d} 個子資料夾`:""}`}
    catch(e){m.style.color="var(--err)";m.textContent=driveErr(e)}};
  $$("[data-theme]").forEach(b=>b.onclick=()=>{settings.theme=b.dataset.theme;saveSettings();applyTheme();$$("[data-theme]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
  if(BETA)bkSettingsBind();
  if($("#sImp")){
  $("#sImp").onclick=importLessons;
  $("#sExp").onclick=()=>{const l=lessons.find(x=>x.id===$("#sExpL").value);if(l)exportLesson(l)};
  $("#sDel").onclick=async()=>{const l=lessons.find(x=>x.id===$("#sExpL").value);if(!l)return;const n=cards.filter(c=>c.lessonId===l.id).length;
    if(!confirm(`刪除「${l.title}」？\n這課的進度和書籤會一起刪掉${n?`（從這課加入的 ${n} 張單字卡會保留）`:""}。刪了不能復原。`))return;
    lessons=lessons.filter(x=>x!==l);delete prog[l.id];saveLessons();saveProg();if(l.audio.startsWith("idb:"))IDB.del(l.audio.slice(4));toast("刪掉了");viewSettings()};
  $("#sBak").onclick=async()=>{if(await doBackup())setTimeout(viewSettings,300)};
  $("#sRes").onclick=async()=>{const [f]=await pickFiles(".json,application/json");if(!f)return;try{await restoreBackup(JSON.parse(await f.text()))}catch(e){toast("讀不懂這個檔案")}};}
  const setN=v=>{settings.newPerDay=Math.max(0,Math.min(50,v));saveSettings();$("#nVal").textContent=settings.newPerDay};
  $("#nMinus").onclick=()=>setN(settings.newPerDay-1);$("#nPlus").onclick=()=>setN(settings.newPerDay+1);
}
/* ========== lesson files: import, pick lessons to export or delete, backup ========== */
function viewFiles(){
  const sel=new Set();const lb=settings.lastBackup;const old=!lb||daysBetween(lb.slice(0,10),today())>7;
  const G=groupLessons([...lessons].sort((a,b)=>(b.date||"").localeCompare(a.date||"")));
  const ck=(attr,label)=>`<input type="checkbox" ${attr} aria-label="${esc(label)}">`;
  V().innerHTML=`<div class="wrap" style="max-width:640px"><header class="page-h" style="flex-direction:row;align-items:center;gap:8px"><a class="back" href="#/settings" aria-label="返回設定">${ICON.back}</a><h1 style="flex:1">課程檔案</h1></header>
   <p class="small muted" style="margin:0 2px 4px">匯出時會跳出手機的分享選單，可以存到「檔案」、LINE 或 AirDrop，存哪裡由你選。</p>
   <h2 class="sec">匯入</h2>
   <div class="box list"><button class="srow" id="fImp"><span class="t"><b>匯入課程檔</b><span>可以一次選很多個，或選整個月的檔。</span></span><span aria-hidden="true" style="font-size:20px;color:var(--muted)">›</span></button></div>
   <h2 class="sec" style="display:flex;align-items:center"><span style="flex:1">匯出或刪除</span>${lessons.length?`<button class="mini" id="fAll">全選</button>`:""}</h2>
   ${lessons.length?`<div class="box" id="fTree" style="padding:6px 0">${G.map((g,gi)=>`<div class="ft-cat"><label class="ft-row ft-c">${ck(`data-c="${gi}"`,g.cat)}<b>${esc(g.cat)}</b><span class="small muted">${g.months.reduce((n,m)=>n+m.lessons.length,0)} 課</span></label>
      ${g.months.map((m,mi)=>`<div class="ft-m"><div class="ft-row ft-mh">${ck(`data-m="${gi}.${mi}"`,monthName(m.key))}<button class="ft-open" data-open="${gi}.${mi}" aria-expanded="false"><span>📁 ${esc(monthName(m.key))}</span><span class="small muted">${m.lessons.length} 課</span><i aria-hidden="true"></i></button></div>
        <div class="ft-ls" id="ftl-${gi}-${mi}" hidden>${m.lessons.map(l=>`<label class="ft-row ft-l">${ck(`data-l="${esc(l.id)}" data-gm="${gi}.${mi}"`,l.title)}<span class="en" style="flex:1;min-width:0">${esc(l.title)}</span><span class="small muted">${esc((l.date||"").slice(5).replace("-","/"))}</span></label>`).join("")}</div></div>`).join("")}</div>`).join("")}</div>`
     :`<div class="empty box">還沒有課程</div>`}
   <h2 class="sec">備份全部資料</h2>
   <div class="box list">
    <div class="srow"><span class="t"><b>備份</b><span style="${old?"color:var(--err)":""}">課程、單字卡、進度和設定一起存成一個檔。${lb?`上次備份：${md(lb.slice(0,10))}${old?"，已超過 7 天":""}`:"還沒備份過"}</span></span><button class="btn" id="fBak">備份</button></div>
    <button class="srow" id="fRes"><span class="t"><b>從備份還原</b><span>換手機、或手機和電腦之間搬資料時用</span></span></button>
   </div><div style="height:90px"></div></div>
   <div class="fbar" id="fBar" hidden><span id="fN" style="flex:1"></span><button class="ghost danger" id="fDel">刪除</button><button class="btn" id="fExp">匯出</button></div>`;
  const all=()=>$$("#fTree [data-l]");
  const sync=()=>{
    $$("#fTree [data-m]").forEach(b=>{const xs=$$(`#fTree [data-gm="${b.dataset.m}"]`);const n=xs.filter(x=>x.checked).length;b.checked=n===xs.length&&n>0;b.indeterminate=n>0&&n<xs.length});
    $$("#fTree [data-c]").forEach(b=>{const xs=$$(`#fTree [data-gm^="${b.dataset.c}."]`);const n=xs.filter(x=>x.checked).length;b.checked=n===xs.length&&n>0;b.indeterminate=n>0&&n<xs.length});
    sel.clear();all().forEach(x=>{if(x.checked)sel.add(x.dataset.l)});
    $("#fBar").hidden=!sel.size;$("#fN").textContent=`已選 ${sel.size} 課`;const fa=$("#fAll");if(fa)fa.textContent=sel.size===all().length?"全不選":"全選"};
  const tree=$("#fTree");
  if(tree)tree.addEventListener("change",e=>{const t=e.target;
    if(t.dataset.m)$$(`#fTree [data-gm="${t.dataset.m}"]`).forEach(x=>x.checked=t.checked);
    if(t.dataset.c)$$(`#fTree [data-gm^="${t.dataset.c}."]`).forEach(x=>x.checked=t.checked);sync()});
  if(tree)tree.addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(!b)return;const box=$("#ftl-"+b.dataset.open.replace(".","-"));box.hidden=!box.hidden;b.setAttribute("aria-expanded",!box.hidden)});
  const fa=$("#fAll");if(fa)fa.onclick=()=>{const on=sel.size!==all().length;all().forEach(x=>x.checked=on);sync()};
  const picked=()=>lessons.filter(l=>sel.has(l.id));
  const label=()=>{const ls=picked();const ks=new Set(ls.map(l=>(l.category||"其他")+"-"+(monthKey(l)||"其他")));
    if(ks.size===1){const[k]=ks;const[c,m]=[ls[0].category||"其他",monthKey(ls[0])||"其他"];const whole=lessons.filter(l=>(l.category||"其他")===c&&monthKey(l)===monthKey(ls[0])).length===ls.length;return whole?`${c}-${m}`:`${c}-${m}-${ls.length}課`}
    return ls.length===lessons.length?`全部課程-${today()}`:`${ls.length}課-${today()}`};
  $("#fExp").onclick=()=>exportLessons(picked(),label());
  $("#fDel").onclick=()=>{if(delLessons(picked()))go("#/files")};
  $("#fImp").onclick=importLessons;
  $("#fBak").onclick=async()=>{if(await doBackup())setTimeout(viewFiles,300)};
  $("#fRes").onclick=async()=>{const [f]=await pickFiles(".json,application/json");if(!f)return;try{await restoreBackup(JSON.parse(await f.text()))}catch(e){toast("讀不懂這個檔案")}};
}
/* ========== lock-screen playback test (test site only) ========== */
const LT={key:(BETA?"elb.":"el.")+"locktest",a:10,b:40,
  load(){try{return JSON.parse(localStorage.getItem(this.key))||null}catch(e){return null}},
  save(r){localStorage.setItem(this.key,JSON.stringify(r))}};
function ltWav(buf,a,b){const sr=buf.sampleRate,s=Math.floor(a*sr),e=Math.floor(b*sr),n=e-s,d=buf.getChannelData(0).subarray(s,e);
  const v=new DataView(new ArrayBuffer(44+n*2));const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,"RIFF");v.setUint32(4,36+n*2,true);w(8,"WAVE");w(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);return new Blob([v],{type:"audio/wav"})}
function viewLockTest(){
  const au=$("#au");let rec=null,timer=null,lastT=0;
  const tm=t=>new Date(t).toLocaleTimeString("zh-TW",{hour12:false});
  const summary=r=>{if(!r)return "還沒測過。";const end=r.end||Date.now();
    const hid=r.ev.filter(e=>e.k==="hide"),hidMs=r.ev.reduce((s,e,i,arr)=>e.k==="hide"?s+((arr.slice(i+1).find(x=>x.k==="show")||{t:end}).t-e.t):s,0);
    const loopsHidden=r.ev.filter((e,i)=>e.k==="loop"&&r.ev.slice(0,i).filter(x=>x.k==="hide"||x.k==="show").pop()?.k==="hide").length;
    const lastPlay=r.ev.filter(e=>e.k==="tick").pop();
    return `<b>${r.mode==="js"?"方法 1：程式跳回":"方法 2：剪好的片段重複"}</b>・開始 ${tm(r.start)}<br>螢幕關著（或在別的 app）共 ${Math.round(hidMs/60000*10)/10} 分鐘，期間跳回開頭 ${loopsHidden} 次${hid.length?"":"（還沒鎖過螢幕）"}。<br>總共重複 ${r.ev.filter(e=>e.k==="loop").length} 次・最後一次確認還在播：${lastPlay?tm(lastPlay.t):"—"}${r.ev.some(e=>e.k==="stop")?"<br>⚠️ 播放曾被系統停下來："+r.ev.filter(e=>e.k==="stop").map(e=>tm(e.t)).join("、"):""}`};
  const draw=()=>{const r=LT.load();V().innerHTML=`<div class="wrap" style="max-width:640px"><header class="page-h" style="flex-direction:row;align-items:center;gap:8px"><a class="back" href="#/settings" aria-label="返回設定">${ICON.back}</a><h1 style="flex:1">鎖螢幕播放測試 ${BTAG}</h1></header>
   <div class="box" style="padding:14px;display:flex;flex-direction:column;gap:8px;line-height:1.7">
   <span>測試整天連續播在 iPhone 關螢幕後會不會停。測試音是一串由低到高的「嗶嗶」聲，每 5 秒升高一階；只重複中間 30 秒，所以聽到音高掉回低音，就是跳回開頭了。</span>
   <ol style="margin:0;padding-left:20px"><li>請從主畫面的「Lemon 測試」圖示打開（不是 Safari）。${navigator.standalone?'<span class="okc">✓ 現在是從主畫面打開的</span>':'<span style="color:#C2410C">現在不是從主畫面打開的</span>'}</li>
   <li>按「方法 1」開始，聽到嗶嗶聲後按側邊鍵鎖螢幕，放著約 5 分鐘。</li><li>打開手機回到這頁，看下面的結果，也告訴我聽到什麼。</li><li>再用「方法 2」做一次。</li></ol></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button class="btn" id="lt1">方法 1：程式跳回</button><button class="btn" id="lt2">方法 2：剪好的片段重複</button><button class="ghost" id="ltS">停止</button></div>
   <div class="box" style="padding:14px;line-height:1.7" id="ltR">${summary(r)}</div>
   <p class="small muted">鎖定畫面上也可以試試暫停、播放和上一個、下一個按鈕。</p></div>`;
   $("#lt1").onclick=()=>start("js");$("#lt2").onclick=()=>start("loop");$("#ltS").onclick=stop};
  const log=k=>{if(!rec)return;rec.ev.push({k,t:Date.now()});if(rec.ev.length>3000)rec.ev.splice(1,500);LT.save(rec)};
  const onTime=()=>{if(!rec)return;const t=au.currentTime;
    if(rec.mode==="js"&&t>=LT.b){au.currentTime=LT.a;log("loop")}
    else if(rec.mode==="loop"&&t+0.5<lastT)log("loop");lastT=t};
  const onVis=()=>{log(document.visibilityState==="hidden"?"hide":"show");if(document.visibilityState==="visible"){const el=$("#ltR");if(el)el.innerHTML=summary(LT.load())}};
  const onPause=()=>{if(rec&&!rec.userStop)log("stop")};
  async function start(mode){stop(true);rec={mode,start:Date.now(),ev:[]};LT.save(rec);
    if(mode==="js"){au.loop=false;au.src="locktest.mp3";au.currentTime=0;await au.play().catch(e=>toast("播不出來："+e.message));au.currentTime=LT.a}
    else{au.muted=true;au.src="locktest.mp3";au.play().catch(()=>{});/* unlock the player inside the tap, iPhone blocks play() later */
      try{const r0=await fetch("locktest.mp3");if(!r0.ok)throw new Error("HTTP "+r0.status);const ab=await r0.arrayBuffer();const ctx=new (window.AudioContext||window.webkitAudioContext)();
      const buf=await new Promise((ok,no)=>ctx.decodeAudioData(ab,ok,no));ctx.close&&ctx.close();
      au.pause();au.muted=false;au.src=URL.createObjectURL(ltWav(buf,LT.a,LT.b));au.loop=true;await au.play()}catch(e){au.muted=false;toast("準備片段失敗："+e.message);return}}
    if("mediaSession" in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:"鎖螢幕播放測試",artist:"Lemon Ear 測試站",album:mode==="js"?"方法 1":"方法 2"});
      const ms=navigator.mediaSession;ms.setActionHandler("play",()=>{au.play();log("lsplay")});ms.setActionHandler("pause",()=>{rec.userStop=1;au.pause();log("lspause");rec.userStop=0});
      try{ms.setActionHandler("previoustrack",()=>{au.currentTime=mode==="js"?LT.a:0;log("lsprev")});ms.setActionHandler("nexttrack",()=>{au.currentTime=mode==="js"?LT.a+15:15;log("lsnext")})}catch(e){}}
    clearInterval(timer);timer=setInterval(()=>{if(!au.paused)log("tick")},20000);log("tick");draw()}
  function stop(silent){if(rec){rec.userStop=1;au.pause();rec.end=Date.now();log("end");rec=null}clearInterval(timer);au.loop=false;if(silent!==true)draw()}
  au.addEventListener("timeupdate",onTime);au.addEventListener("pause",onPause);document.addEventListener("visibilitychange",onVis);
  cleanup=()=>{stop(true);au.removeEventListener("timeupdate",onTime);au.removeEventListener("pause",onPause);document.removeEventListener("visibilitychange",onVis);au.removeAttribute("src")};
  draw()}
if(BETA)route(/^\/locktest$/,viewLockTest,{nav:"settings"});
if(FEAT.files)route(/^\/files$/,viewFiles,{nav:"settings"});
route(/^\/settings$/,viewSettings,{nav:"settings"});

/* ========== start ========== */
applyTheme();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if("speechSynthesis" in window)speechSynthesis.getVoices();
{const b=document.getElementById("brandM");if(b)b.innerHTML=mascot(30)}
render();
/* first visit: a short how-to */
if(settings.welcomed||lessons.length)setTimeout(installTip,400);
else setTimeout(()=>{
  const ov=document.createElement("div");ov.className="modal";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-labelledby","wT");
  ov.innerHTML=`<div class="sheet"><div style="display:flex;align-items:center;gap:10px">${mascot(44,"hi")}<b id="wT" style="font-size:19px">歡迎來到 Lemon Ear</b></div>
   <div style="display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.6">
    <div><b>新增課程</b><br>按「＋ 新增課程」，掃雜誌上的 QR code 或貼上網址，App 會找到原音。再貼上課文，就會自動對好每一句的時間。</div>
    <div><b>中繼站</b><br>第一次掃 QR code 時，會請你填一次自己的中繼站網址。有了它，App 才能自動填標題、對好每句時間、讓例句有聲音。</div>
    <div><b>設定</b><br>可以換介面顏色、匯入課程檔、備份與還原。課程只存在這台裝置，記得偶爾到設定按「備份」。</div>
   </div>
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="ghost" id="wOk">知道了</button><button class="btn" id="wAdd">新增第一課</button></div></div>`;
  document.body.appendChild(ov);
  const done=h=>{settings.welcomed=true;saveSettings();ov.remove();if(h)go(h);setTimeout(installTip,300)};
  ov.querySelector("#wOk").onclick=()=>done();ov.querySelector("#wAdd").onclick=()=>done("#/add");ov.onclick=e=>{if(e.target===ov)done()};
},400);
/* first visit on a phone: how to add Lemon Ear to the home screen */
function installTip(){
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua);
  const standalone=navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);
  if(settings.a2hsTip||standalone||!(ios||android))return;
  const share=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px" aria-label="分享"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
  const steps=ios?`<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px"><li>點 Safari 下方的分享按鈕 ${share}（Chrome 在網址列右邊）</li><li>往下滑，選「加入主畫面」</li><li>右上角按「新增」</li></ol>`
    :`<ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px"><li>點 Chrome 右上角的 ⋮ 選單</li><li>選「加到主畫面」或「安裝應用程式」</li><li>按「新增」或「安裝」</li></ol>`;
  const ov=document.createElement("div");ov.className="modal";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-labelledby","iT");
  ov.innerHTML=`<div class="sheet"><div style="display:flex;align-items:center;gap:10px">${mascot(44,"hi")}<b id="iT" style="font-size:19px">把 Lemon Ear 放到手機桌面</b></div>
   <div style="font-size:14px;line-height:1.6">加到主畫面後，點圖示就能直接打開，畫面比較大，用起來就像一般 App。</div>
   <div style="font-size:14px;line-height:1.6">${steps}</div>
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" id="iOk">知道了</button></div></div>`;
  document.body.appendChild(ov);
  const done=()=>{settings.a2hsTip=true;saveSettings();ov.remove()};
  ov.querySelector("#iOk").onclick=done;ov.onclick=e=>{if(e.target===ov)done()};
}
if("serviceWorker" in navigator&&location.protocol==="https:"){
  const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(hadSW&&!reloaded){reloaded=true;location.reload()}});
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")r.update().catch(()=>{})})}).catch(()=>{});
}
