"use strict";
/* ========== lesson ========== */
const au=$("#au"),ex=$("#ex");
let L=null; // current lesson
const ENG={on:false,idx:-1,rep:0,timer:null,raf:0,once:false,pauseAfter:false};
const SS=()=>L.sentences;
const curRate=()=>+($("#rate")?.value||1);
const curMode=()=>$("#mode")?.value||"flow";

function mkDecor(l){
  const gl=l.gloss||{};
  const phrases=Object.keys(gl).filter(k=>/\s/.test(k)).sort((a,b)=>b.length-a.length);
  const wbRes=(l.words||[]).map(w=>{try{return new RegExp("^(?:"+(w.match||("\\b"+w.w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b"))+")$","i")}catch(e){return null}});
  const wbIdx=surf=>wbRes.findIndex(r=>r&&r.test(surf));
  const look=w=>{const k=w.toLowerCase().replace(/’/g,"'");for(const c of [k,k.replace(/'s$/,""),k.replace(/s$/,""),k.replace(/es$/,""),k.replace(/ed$/,""),k.replace(/d$/,"")])if(gl[c])return c;return null};
  const fn=t=>{
    let out="",i=0;const low=t.toLowerCase();
    while(i<t.length){
      const prevOk=i===0||!/[a-z]/i.test(t[i-1]);
      let hit=null;
      if(prevOk)for(const p of phrases){if(low.startsWith(p,i)&&!/[a-z]/i.test(t[i+p.length]||"")){hit=p;break}}
      if(hit){const surf=t.substr(i,hit.length);const wb=wbIdx(surf);out+=`<span data-g="${esc(hit)}"${wb>=0?` data-wb="${wb}" class="wb"`:""}>${esc(surf)}</span>`;i+=hit.length;continue}
      const m=/^[A-Za-z][A-Za-z'’-]*/.exec(t.slice(i));
      if(m&&prevOk){const w=m[0].replace(/['’-]+$/,"");const k=look(w);const wb=wbIdx(w);
        out+=`<span ${k?`data-g="${esc(k)}"`:`data-w="${esc(w)}"`}${wb>=0?` data-wb="${wb}" class="wb"`:""}>${esc(w)}</span>`;i+=w.length;continue}
      out+=esc(t[i]);i++;
    }
    return out;
  };
  fn.wbIdx=wbIdx;return fn;
}
let decor=null;

async function loadLessonAudio(l){
  if(au.dataset.lid!==l.id){const s=await audioSrc(l.audio);au.src=s;au.dataset.lid=l.id;if(!s)return false}
  return !!au.src;
}
function setPlayIcon(){const b=$("#play");if(b){b.innerHTML=ENG.on?ICON.pause:ICON.play;b.setAttribute("aria-label",ENG.on?"暫停":"播放")}}
function markSent(i,scroll=true){
  ENG.idx=i;
  $$(".sent").forEach(e=>{const k=+e.dataset.i;e.classList.toggle("now",k===i);e.classList.toggle("done",i>=0&&k<i)});
  if(scroll&&i>=0){const el=$(`.sent[data-i="${i}"]`);if(el)el.scrollIntoView({block:"center",behavior:"smooth"})}
  if(L&&i>=0){P(L.id).lastIdx=i;saveProg()}
  updateBar();
}
/* drag (or tap) a progress track to move through the recording */
function makeSeek(tr,getDur,onMove,onDone){if(!tr)return;tr.classList.add("seek");tr.setAttribute("role","slider");tr.setAttribute("aria-label","播放進度");tr.tabIndex=0;
  if(!tr.querySelector("b"))tr.appendChild(document.createElement("b"));
  const at=e=>{const r=tr.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*(getDur()||0)};
  let drag=false;
  tr.addEventListener("pointerdown",e=>{if(!getDur())return;drag=true;tr.classList.add("drag");try{tr.setPointerCapture(e.pointerId)}catch(x){}onMove(at(e));e.preventDefault()});
  tr.addEventListener("pointermove",e=>{if(drag)onMove(at(e))});
  const end=e=>{if(!drag)return;drag=false;tr.classList.remove("drag");onDone(at(e))};
  tr.addEventListener("pointerup",end);tr.addEventListener("pointercancel",()=>{drag=false;tr.classList.remove("drag")});
  tr.addEventListener("keydown",e=>{const d=getDur();if(!d)return;const cur=tr._t||0;if(e.key==="ArrowRight"){onDone(Math.min(d,cur+5));e.preventDefault()}if(e.key==="ArrowLeft"){onDone(Math.max(0,cur-5));e.preventDefault()}});
  tr.dataset.seek="1"}
function paintTrack(tr,t,d){if(!tr)return;const pc=d?Math.min(100,t/d*100):0;tr._t=t;tr.firstElementChild.style.width=pc+"%";const b=tr.querySelector("b");if(b)b.style.left=pc+"%"}
function updateBar(){
  const tr=$("#trk");if(!tr||!L||tr.classList.contains("drag"))return;const dur=L.duration||au.duration||1;const t=au.currentTime||0;
  paintTrack(tr,t,dur);$("#tNow").textContent=fmt(t);$("#tDur").textContent=fmt(dur);
}
/* phones (iPhone especially) drop the first ~0.2 s after a jump: start a little early, inside the pause before the sentence, and only press play once the jump has landed */
function leadIn(i){const S=SS(),s=S[i];if(!s)return 0;const prev=S[i-1];const room=prev?s.s-prev.e:s.s;return Math.max(0,Math.min(0.3,room-0.02))}
function seekPlay(a,t,onErr){const go=()=>{a.play().catch(e=>{onErr&&onErr(e)})};
  if(Math.abs(a.currentTime-t)<0.01){go();return}
  let done=false;const fin=()=>{if(done)return;done=true;go()};a.addEventListener("seeked",fin,{once:true});setTimeout(fin,400);a.currentTime=Math.max(0,t)}
async function startAt(i,once=false){
  if(!L)return;
  if(!await loadLessonAudio(L)){toast("找不到這課的音檔");return}
  span=null;clearTimeout(ENG.timer);ENG.timer=null;ENG.rep=0;ENG.on=true;ENG.once=once;ENG.pauseAfter=false;ex.pause();
  au.playbackRate=curRate();
  const s=SS()[i];if(!s)return;
  const sp=()=>seekPlay(au,s.s-leadIn(i),()=>{ENG.on=false;setPlayIcon();toast("音檔播不出來，請確認網路連線")});
  if(au.readyState>=1)sp();else au.addEventListener("loadedmetadata",sp,{once:true});
  markSent(i,!once);setPlayIcon();tick();
}
function check(){
  if(!ENG.on||ENG.timer||au.paused)return;
  const s=SS()[ENG.idx];if(s&&(au.currentTime>=s.e-0.02||au.ended))onSentEnd();
}
function tick(){cancelAnimationFrame(ENG.raf);const f=()=>{if(!ENG.on)return;check();updateBar();ENG.raf=requestAnimationFrame(f)};f()}
au.addEventListener("timeupdate",()=>{check();updateBar()});
au.addEventListener("ended",()=>{if(ENG.on&&!ENG.timer)onSentEnd()});
function onSentEnd(){
  const S=SS(),s=S[ENG.idx],mode=curMode(),r=curRate();au.pause();
  if(ENG.once){stopEngine();return}
  if(ENG.pauseAfter){const n=ENG.idx+1;stopEngine();if(n<S.length)markSent(n,false);return}
  let next=ENG.idx+1,delay,seek=null;
  if(mode==="loop"&&ENG.rep<2){ENG.rep++;next=ENG.idx;seek=s.s-leadIn(ENG.idx);delay=900}
  else if(mode==="shadow"){ENG.rep=0;delay=((s.e-s.s)/r*1.2+0.8)*1000;seek=S[next]?S[next].s-leadIn(next):null}
  else{ENG.rep=0;delay=500;if(S[next]&&(mode==="loop"||au.currentTime>S[next].s+0.05))seek=S[next].s-leadIn(next)}
  if(next>=S.length){
    if(!settings.loopAll){finishLesson();return}
    if(L){const p=P(L.id);if(!p.listened){p.listened=true;saveProg()}logToday("listened")}
    next=0;seek=S[0].s;delay=1500}
  ENG.timer=setTimeout(()=>{ENG.timer=null;if(!ENG.on)return;if(seek!=null)seekPlay(au,seek);else au.play().catch(()=>{});markSent(next)},delay);
}
let span=null;
function wbOf(l,word){return l?(l.words||[]).find(x=>x.w.toLowerCase()===String(word||"").toLowerCase()):null}
async function playSpan(l,s,e){
  stopEngine();ex.pause();L=l;
  if(!await loadLessonAudio(l)){toast("找不到這課的音檔");return}
  span={s,e};au.playbackRate=1;
  const go=()=>seekPlay(au,s-0.2,()=>{span=null;toast("音檔播不出來，請確認網路連線")});
  if(au.readyState>=1)go();else au.addEventListener("loadedmetadata",go,{once:true});
  const f=()=>{if(!span)return;if(au.currentTime>=span.e){au.pause();span=null;return}requestAnimationFrame(f)};requestAnimationFrame(f);
}
const clipAu=new Audio();
function playUrl(u){stopEngine();ex.pause();const err=()=>toast("音檔播不出來，請確認網路連線");if(clipAu.src===u){clipAu.pause();seekPlay(clipAu,0,err)}else{clipAu.src=u;clipAu.play().catch(err)}}
function playEx(l,b){if(b.exAudio)playUrl(b.exAudio);else playSpan(l,b.exS,b.exE)}
function sayWord(l,word){const w=wbOf(l,word);if(w&&w.wAudio){playUrl(w.wAudio);return}if(w&&w.wS!=null){playSpan(l,w.wS,w.wE);return}say(word)}
const exBlock=(l,w,label)=>{const wb=wbOf(l,w.w||w.head);if(!w.ex)return "";
  if(wb&&(wb.exS!=null||wb.exAudio)&&wb.ex===w.ex)return `<div class="src" style="font-size:calc(14px*var(--fs))"><button class="icon big" data-exclip="${esc(wb.w)}" aria-label="聽例句原音" style="width:30px;height:30px">${ICON.play}</button><span><span class="small muted" style="font-family:var(--sans)">${label||"例句・原音"}</span><br><i>${esc(w.ex)}</i></span></div>`;
  return "";};
/* Ivy words come with more examples (each with its own audio) and level tags */
const lvTags=b=>b&&b.levels&&b.levels.length?b.levels.map(x=>`<span class="lvtag">${esc(x)}</span>`).join(""):"";
const exRow=x=>`<div class="src" style="font-size:calc(14px*var(--fs))">${x.audio?`<button class="icon big" data-exurl="${esc(x.audio)}" aria-label="聽例句原音" style="width:30px;height:30px">${ICON.play}</button>`:""}<span><i>${esc(x.en)}</i>${x.zh?`<br><span class="small muted">${esc(x.zh)}</span>`:""}</span></div>`;
function moreEx(l,w,fold){const b=wbOf(l,w.w||w.head);const xs=b&&b.more||[];if(!xs.length)return "";
  const rows=xs.map(exRow).join("");return fold?`<details class="moreex"><summary class="small">還有 ${xs.length} 個例句</summary>${rows}</details>`:rows}
const levelsOf=w=>{const b=wbOf(L,w.w||w.head);return b&&b.levels?b.levels.slice():[]};
function stopEngine(){span=null;ENG.on=false;ENG.pauseAfter=false;clearTimeout(ENG.timer);ENG.timer=null;cancelAnimationFrame(ENG.raf);au.pause();setPlayIcon()}
function finishLesson(){stopEngine();if(!L)return;const p=P(L.id);if(!p.listened){p.listened=true;saveProg()}logToday("listened");const n=streak();celebrate("整課聽完了！",n>1?`已經連續學習 ${n} 天`:"今天的耳朵有運動到")}
function mediaSession(l){
  if(!("mediaSession" in navigator))return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:l.title,artist:l.category||"Lemon Ear"});
    navigator.mediaSession.setActionHandler("play",()=>{if(!ENG.on&&L)startAt(Math.max(ENG.idx,0));else au.play()});
    navigator.mediaSession.setActionHandler("pause",()=>{stopEngine();ex.pause()});
    navigator.mediaSession.setActionHandler("previoustrack",()=>startAt(Math.max(0,ENG.idx-1)));
    navigator.mediaSession.setActionHandler("nexttrack",()=>startAt(Math.min(SS().length-1,ENG.idx+1)));
  }catch(e){}
}

/* tips and phrases marked in the article: a Usage Tip / Language Tip (note.head or note.match),
   and every word entry made of more than one word (Focus on Phrases …). Each gets a highlight; tap opens its explanation. */
function tipMatch(head){
  const e=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/['’]/g,"['’]");
  const PH=/^(?:[A-Z]\d?(?:-?(?:ed|ing))?|sb|sth|sb's|someone|something|one's|ving|v-ing|to-v|adj|adv|n|v|s|o|be|clause|pp|p\.p\.?)$/i;
  const IRR={lay:"laid",catch:"caught",think:"thought",take:"took|taken",get:"got|gotten",give:"gave|given",make:"made",come:"came",go:"went|gone|goes",see:"saw|seen",run:"ran",find:"found",keep:"kept",hold:"held",bring:"brought",buy:"bought",fall:"fell|fallen",feel:"felt",leave:"left",lose:"lost",tell:"told",stand:"stood",break:"broke|broken",speak:"spoke|spoken",begin:"began|begun",do:"did|done|does",have:"has|had",be:"is|am|are|was|were|been"};
  const first=t=>{const k=t.toLowerCase();if(/^(a|an|the|no|not|if|as|i|i'm|you|he|she|it|we|they)$/.test(k))return e(t);return "(?:"+e(t)+(/e$/.test(k)?"(?:s|d)?":"(?:s|es|ed|ing)?")+(/e$/.test(k)?"|"+e(t.slice(0,-1))+"ing":"")+(IRR[k]?"|"+IRR[k]:"")+")"};
  return String(head||"").split(/\s+\/\s+|\s+or\s+/).map(v=>{
    const parts=v.replace(/[+…⋯]|\.{2,}/g," … ").replace(/[()（）\[\]?!.,:;：，？！]/g," ").trim().split(/\s+/);const gs=[[]];let ph=false;
    for(const t of parts){const alts=t.split("/").filter(x=>x&&!PH.test(x)&&/[a-z]/i.test(x));
      if(t==="…"||!alts.length){ph=true;if(gs[gs.length-1].length)gs.push([]);continue}
      gs[gs.length-1].push(alts.length>1?"(?:"+alts.map(e).join("|")+")":alts[0])}
    const g=gs.filter(x=>x.length);if(!g.length)return "";
    const body=g.map((x,gi)=>x.map((t,ti)=>gi===0&&ti===0&&!t.startsWith("(?:")?first(t):t.startsWith("(?:")?t:e(t)).join("[\\s,;:—–\"“”]+")).join("(?:\\W+[\\w'’-]+){0,10}?\\W+");
    return (ph&&g.length===1&&g[0].length===1?"^[\"“‘]?(?:[A-Z][a-z]+:\\s*)?":"\\b")+body;
  }).filter(Boolean).map(x=>x+"\\b").join("|");
}
function tipsOf(l){
  const re=src=>{try{return src?new RegExp(src,"gi"):null}catch(e){return null}};
  const out=[];
  (l.notes||[]).forEach((n,i)=>{const r=re(n.match)||re(tipMatch(n.head));if(r)out.push({kind:"note",i,re:r})});
  (l.words||[]).forEach((w,i)=>{if(!/\s/.test((w.w||"").trim()))return;const rs=[re(w.match),re(tipMatch(w.w))].filter(Boolean);if(rs.length)out.push({kind:"phr",i,res:rs})});
  return out;
}
function tipRanges(t,it){const out=[];for(const r of it.res||[it.re]){r.lastIndex=0;let m;while((m=r.exec(t))){if(!m[0]){r.lastIndex++;continue}out.push([m.index,m.index+m[0].length])}if(out.length)break}return out}
/* mark the word spans of the article that fall inside a tip or phrase */
function markTips(root,l){
  const list=tipsOf(l);root._tips=list;if(!list.length)return;
  root.querySelectorAll(".sent").forEach(p=>{const t=l.sentences[+p.dataset.i].t;let off=0;const spans=[];
    p.childNodes.forEach(n=>{const len=n.textContent.length;if(n.nodeType===1&&(n.dataset.g||n.dataset.w))spans.push([n,off,off+len]);off+=len});
    list.forEach((it,k)=>{for(const [a,b] of tipRanges(t,it))for(const [n,s,e] of spans)if(s<b&&e>a&&n.dataset.tp==null){n.dataset.tp=k;n.classList.add("tp")}});
  });
}
function sentWithTip(t,it){let out="",at=0;for(const [a,b] of tipRanges(t,it).sort((x,y)=>x[0]-y[0])){if(a<at)continue;out+=esc(t.slice(at,a))+"<b>"+esc(t.slice(a,b))+"</b>";at=b}return out+esc(t.slice(at))}
function tipSentIdx(l,it){return l.sentences.findIndex(s=>tipRanges(s.t,it).length)}

/* word popup */
const tip=$("#tip");let tipEl=null;
function hideTip(){tip.hidden=true;if(tipEl)tipEl.classList.remove("sel");$$(".tp.sel").forEach(x=>x.classList.remove("sel"));tipEl=null}
function wordInfo(el){
  const gl=L.gloss||{};const wbI=el.dataset.wb!=null?+el.dataset.wb:-1;const wb=wbI>=0?L.words[wbI]:null;
  const surf=el.textContent;
  if(el.dataset.g){const g=gl[el.dataset.g]||[];return {head:wb?wb.w:el.dataset.g,surf,pos:wb?wb.pos:g[0],ipa:wb?wb.ipa:"",zh:wb?wb.zh:g[1],note:wb?"":(g[2]||""),ex:wb?(wb.ex||""):(g[3]||""),wb:!!wb,ready:true,src:wb?(wb.ai?"ai":"mag"):"ai",noteAi:true,exAi:!(wb&&wb.ex)}}
  if(wb)return {head:wb.w,surf,pos:wb.pos,ipa:wb.ipa,zh:wb.zh,note:"",ex:wb.ex,wb:true,ready:true,src:wb.ai?"ai":"mag"};
  const c=findCard(surf);if(c)return {head:c.w,surf,pos:c.pos,ipa:c.ipa,zh:c.zh,note:c.def||"",ex:c.ex,wb:false,ready:true,src:c.src||""};
  return {head:surf.toLowerCase(),surf,pos:"",ipa:"",zh:"",note:"",ex:"",wb:false,ready:false,src:"dict"};
}
function tipHtml(w,sentIdx){
  const has=findCard(w.head);
  return `<div class="wd-h"><span class="en">${esc(w.head)}</span><span class="small muted">${esc(w.pos?w.pos+(/\.$/.test(w.pos)||/[^\x00-\x7f]/.test(w.pos)?"":"."):"")} ${w.ipa?"["+esc(w.ipa)+"]":""}</span>${w.wb?'<span class="wbtag">Word Bank</span>':""}${w.src!=="mag"?srcTag(w.src):""}${w.wb?lvTags(wbOf(L,w.head)):""}<button class="icon wd-say" data-say="${esc(w.head)}" aria-label="播放發音">${ICON.spk}</button></div>
  ${w.zh?`<span class="wd-zh">${esc(w.zh)}</span>`:w.ready?"":`<span class="small muted">查字典中…</span>`}
  ${w.note&&w.note!==w.ex?`<span style="font-size:calc(13px*var(--fs))">${w.noteAi&&w.src==="mag"?AITAG+" ":""}${esc(w.note)}</span>`:""}
  ${exBlock(L,w)||(w.ex?`<span class="wd-ex">${w.exAi&&w.src==="mag"?AITAG+" ":""}${esc(w.ex)}</span>`:"")}${w.wb?moreEx(L,w,true):""}
  ${!w.zh&&w.ready?`<span class="small muted">還沒有中文，可以先加入，之後匯出給 Claude 補。</span>`:""}
  ${sentIdx>=0&&L.sentences[sentIdx]?`<div class="src" style="font-size:calc(14px*var(--fs))"><button class="icon big" data-tclip aria-label="聽課文原句" style="width:30px;height:30px">${ICON.play}</button><span><span class="small muted" style="font-family:var(--sans)">課文原句</span><br>${esc(L.sentences[sentIdx].t).replace(new RegExp("\\b("+w.surf.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")\\b","i"),"<b>$1</b>")}</span></div>`:""}
  ${!FEAT.magcards?"":has?`<button class="mini" data-rmcard="${has.id}" style="align-self:flex-start">✓ 已在單字卡・移除</button>`:`<button class="btn" data-addcard="${sentIdx}" style="border-radius:10px;margin-top:4px">＋ 加入單字卡</button>`}`;
}
function placeTip(el){
  const r=el.getBoundingClientRect();tip.style.left="0px";tip.style.top="0px";tip.hidden=false;
  const tw=tip.offsetWidth,th=tip.offsetHeight;let x=Math.min(Math.max(12,r.left+r.width/2-tw/2),innerWidth-tw-12);
  let y=r.bottom+8;if(y+th>innerHeight-12)y=Math.max(12,r.top-th-8);tip.style.left=x+"px";tip.style.top=y+"px";
}
async function showWord(el){
  if(tipEl)tipEl.classList.remove("sel");tipEl=el;el.classList.add("sel");
  const sentIdx=+(el.closest(".sent")?.dataset.i??-1);
  const w=wordInfo(el);
  const panel=$("#panel");const wide=panel&&getComputedStyle(panel.parentNode).display!=="none";
  const paint=()=>{const h=tipHtml(w,sentIdx);if(wide){panel.innerHTML=h;bindTip(panel,w,sentIdx);tip.hidden=true}else{tip.innerHTML=h;bindTip(tip,w,sentIdx);placeTip(el)}};
  paint();
  if(!w.zh){const z=await zhDict(w.surf);if(tipEl!==el)return;if(z){w.zh=z.zh;if(!w.ready||w.src==="dict")w.head=z.lemma;w.zhDict=true;if(!w.ready)w.src="dict";paint()}}
  if(!w.ready||!w.ipa){const d=await dict(w.surf);if(tipEl!==el)return;if(d){if(!w.ready){w.head=d.lemma||w.head;w.note=d.def}w.ipa=w.ipa||d.ipa;w.pos=w.pos||d.pos;w.ex=w.ex||d.ex}w.ready=true;paint()}
}
function noteHtml(n,it,sentIdx){
  const s=L.sentences[sentIdx];
  return `<div class="wd-h"><span class="tptag">${esc(n.title||"重點")}</span>${n.ai?AITAG:""}</div>
  ${n.head?`<span class="en" style="font-size:calc(18px*var(--fs));font-weight:700">${esc(n.head)}</span>`:""}
  ${n.zh?`<span style="font-size:calc(14px*var(--fs));line-height:1.6;white-space:pre-line">${esc(n.zh)}</span>`:""}
  ${(n.exs&&n.exs.length?n.exs:n.ex?[{en:n.ex}]:[]).map(x=>`<span class="wd-ex">${esc(x.en)}${x.zh?`<br><span class="small muted" style="font-style:normal">${esc(x.zh)}</span>`:""}</span>`).join("")}
  ${s?`<div class="src" style="font-size:calc(14px*var(--fs))"><button class="icon big" data-tclip aria-label="聽課文原句" style="width:30px;height:30px">${ICON.play}</button><span><span class="small muted" style="font-family:var(--sans)">課文原句</span><br>${sentWithTip(s.t,it)}</span></div>`:""}`;
}
function showTipNote(el){
  hideTip();tipEl=el;const sent=el.closest(".sent");const sentIdx=+(sent?.dataset.i??-1);
  const k=el.dataset.tp,it=($("#art")._tips||[])[+k];if(!it){showWord(el);return}
  sent.querySelectorAll(`[data-tp="${k}"]`).forEach(x=>x.classList.add("sel"));
  const look=`<button class="mini" data-lookword style="align-self:flex-start">查單字：${esc(el.textContent)}</button>`;
  const panel=$("#panel");const wide=panel&&getComputedStyle(panel.parentNode).display!=="none";
  const host=wide?panel:tip;
  if(it.kind==="note"){host.innerHTML=noteHtml(L.notes[it.i],it,sentIdx)+look;
    const tc=host.querySelector("[data-tclip]");if(tc)tc.onclick=e=>{e.stopPropagation();startAt(sentIdx,true)}}
  else{const wb=L.words[it.i];const s=L.sentences[sentIdx];
    const w={head:wb.w,surf:wb.w,pos:wb.pos,ipa:wb.ipa,zh:wb.zh,note:"",ex:wb.ex||"",wb:false,ready:true,src:wb.ai?"ai":"mag"};
    host.innerHTML=`<div class="wd-h" style="margin-bottom:-4px"><span class="tptag">${esc(wb.tag||"片語")}</span></div>`+tipHtml(w,-1)+(s?`<div class="src" style="font-size:calc(14px*var(--fs))"><button class="icon big" data-tclip aria-label="聽課文原句" style="width:30px;height:30px">${ICON.play}</button><span><span class="small muted" style="font-family:var(--sans)">課文原句</span><br>${sentWithTip(s.t,it)}</span></div>`:"")+look;
    bindTip(host,w,sentIdx);const tc=host.querySelector("[data-tclip]");if(tc)tc.onclick=e=>{e.stopPropagation();startAt(sentIdx,true)}}
  host.querySelector("[data-lookword]").onclick=e=>{e.stopPropagation();$$(".tp.sel").forEach(x=>x.classList.remove("sel"));showWord(el)};
  if(wide)tip.hidden=true;else placeTip(el);
}
function bindTip(root,w,sentIdx){
  const s=root.querySelector("[data-say]");if(s)s.onclick=e=>{e.stopPropagation();sayWord(L,w.head)};
  const xc=root.querySelector("[data-exclip]");if(xc)xc.onclick=e=>{e.stopPropagation();const b=wbOf(L,xc.dataset.exclip);if(b)playEx(L,b)};
  root.querySelectorAll("[data-exurl]").forEach(x=>x.onclick=e=>{e.stopPropagation();playUrl(x.dataset.exurl)});
  const tc=root.querySelector("[data-tclip]");if(tc)tc.onclick=e=>{e.stopPropagation();startAt(sentIdx,true)};
  const a=root.querySelector("[data-addcard]");if(a)a.onclick=e=>{e.stopPropagation();
    addCard({w:w.head,pos:w.pos||"",ipa:w.ipa||"",zh:w.zh||"",def:w.note||"",ex:w.ex||"",tag:w.wb?"Word Bank":"",levels:w.wb?levelsOf(w):[],src:w.src||"",defSrc:w.note?(w.src==="dict"?"dict":"ai"):"",kind:"mag",lessonId:L.id,sent:sentIdx,cat:L.category||"",from:L.title});
    toast(`已加入「${w.head}」`);root.innerHTML=tipHtml(w,sentIdx);bindTip(root,w,sentIdx);renderAdded()};
  const r=root.querySelector("[data-rmcard]");if(r)r.onclick=e=>{e.stopPropagation();removeCard(r.dataset.rmcard,()=>{renderAdded()});root.innerHTML=tipHtml(w,sentIdx);bindTip(root,w,sentIdx)};
}
document.addEventListener("click",e=>{if(tip.hidden)return;if(e.target.closest("#tip")||e.target.closest("[data-g],[data-w]"))return;hideTip()});
window.addEventListener("scroll",()=>{if(!tip.hidden&&tipEl){const r=tipEl.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)hideTip();else placeTip(tipEl)}},{passive:true});
function renderAdded(){const el=$("#added");if(!el||!L)return;const cs=cards.filter(c=>c.lessonId===L.id);
  el.innerHTML=`<span class="small muted">這課加入的單字・${cs.length}</span>`+(cs.length?cs.map(c=>`<span style="font-size:calc(14px*var(--fs))"><b class="en" style="font-size:calc(16px*var(--fs))">${esc(c.w)}</b>　${esc(c.zh||"")}</span>`).join(""):`<span class="small muted">點課文裡的單字就能加入</span>`)}

/* views */
function lessonHeader(l,tab,extra=""){
  const T=[["listen","聽讀"],["explain","講解"],["words","單字"],["practice","練習"]].filter(([k])=>k!=="explain"||l.explainAudio||(l.notes||[]).length);
  return `<div class="lhead"><div class="ttl"><a class="back" href="#/" aria-label="返回課程庫">${ICON.back}</a><div style="flex:1;min-width:0;display:flex;flex-direction:column"><span class="en">${esc(l.title)}</span><span class="small muted">${esc(l.category||"")}${l.date?"・"+l.date.replace(/-/g,"/"):""}</span></div>${/^https:\/\//.test(l.source||"")?`<a class="icon" href="${esc(l.source)}" target="_blank" rel="noopener" aria-label="打開原始網頁" title="打開原始網頁"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>`:""}<a class="icon" href="#/lesson/${encodeURIComponent(l.id)}/edit" aria-label="編輯課程" title="編輯課程">${ICON.edit}</a></div>
  <nav class="seg" aria-label="課程內容">${T.map(([k,n])=>`<a href="#/lesson/${encodeURIComponent(l.id)}/${k}" class="${k===tab?"on":""}" ${k===tab?'aria-current="page"':""}>${n}</a>`).join("")}</nav>${extra}</div>`;
}
function viewLesson(id,tab){
  L=lessons.find(x=>x.id===id);if(!L){go("#/");return}
  decor=mkDecor(L);mediaSession(L);
  const ac=new AbortController();
  cleanup=()=>{ac.abort();stopEngine();ex.pause();hideTip()};
  if(tab==="explain")return viewExplain(ac);
  if(tab==="words")return viewWords(ac);
  if(tab==="practice")return viewPractice(ac);
  const saved=JSON.parse(sessionStorage.getItem("el.ctl")||"{}");
  const ctl=`<div class="ctl">
   <button class="icon" id="prev" aria-label="上一句">${ICON.prev}</button>
   <button class="icon big" id="play" aria-label="播放">${ICON.play}</button>
   <button class="icon" id="next" aria-label="下一句">${ICON.next}</button>
   <button class="icon" id="stop" aria-label="停止">${ICON.stop}</button>
   <button class="icon" id="rptAll" aria-pressed="${!!settings.loopAll}" aria-label="全部循環播放" title="全部循環播放／播一次">${settings.loopAll?ICON.rep:ICON.rep1}</button>
   <span class="sep"></span>
   <label class="sr" for="mode">播放模式</label><select id="mode" style="flex:1" title="連續：整課順順播（每句後多停 0.5 秒）／跟讀：每句後停下來讓你跟著唸／重複×3：每句播三次"><option value="flow">連續</option><option value="shadow">跟讀</option><option value="loop">重複×3</option></select>
   <label class="sr" for="rate">速度</label><select id="rate"><option value="0.75">0.75×</option><option value="0.9">0.9×</option><option value="1" selected>1.0×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select>
   <button class="icon" id="blind" aria-pressed="false" aria-label="隱藏字幕（盲聽）">${ICON.eye}</button>
  </div>
  <div class="bar"><span id="tNow">0:00</span><div class="track" id="trk"><i></i></div><span id="tDur">${fmt(L.duration||0)}</span></div>`;
  let paras="",cur=null,html="";
  SS().forEach((s,i)=>{const p=s.p??0;if(p!==cur){if(cur!==null)paras+=`<div class="para">${html}</div>`;html="";cur=p}
    html+=`<p class="sent ${p<0?"title":""}" data-i="${i}">${decor(s.t)}</p>`});
  paras+=`<div class="para">${html}</div>`;
  V().innerHTML=`<div class="wrap">${lessonHeader(L,"listen",ctl)}
   <div class="lgrid"><div class="lmain">
   ${L.timing==="estimated"?`<div class="warn" style="margin-top:12px">${ICON.shield}<span>這課的句子時間是估計的，字幕可能會快一點或慢一點。到「設定」匯出這課給 Claude，就能精修時間。</span></div>`:""}
   <div class="article" id="art">${paras}</div>
   <p class="note">點句子從那句開始播・點單字看解說（播放中點單字，這句唸完會暫停）${matchMedia("(min-width:900px)").matches?"・空白鍵播放／暫停，← → 換句":""}</p></div>
   <aside class="lside"><div class="box" id="panel"><span class="small muted">點課文裡的單字，解說會出現在這裡。</span></div><div class="box" id="added" style="padding:16px;display:flex;flex-direction:column;gap:8px"></div></aside></div></div>`;
  if(FEAT.tips)markTips($("#art"),L);
  if(saved.mode)$("#mode").value=saved.mode;if(saved.rate)$("#rate").value=saved.rate;
  const saveCtl=()=>sessionStorage.setItem("el.ctl",JSON.stringify({mode:$("#mode").value,rate:$("#rate").value}));
  renderAdded();loadLessonAudio(L);
  const last=P(L.id).lastIdx;if(last>=0&&last<SS().length){markSent(last,false)}
  $("#play").onclick=()=>{if(ENG.on){stopEngine()}else startAt(Math.max(ENG.idx,0))};
  { // progress bar: drag to a spot; playback picks up from the sentence there
    const sentAt=t=>{const S=SS();let k=0;for(let i=0;i<S.length;i++)if(S[i].s<=t+0.05)k=i;return k};
    const d=()=>L.duration||au.duration||0;
    makeSeek($("#trk"),d,t=>{paintTrack($("#trk"),t,d());$("#tNow").textContent=fmt(t)},t=>{const k=sentAt(t);
      if(ENG.on)startAt(k);else{au.currentTime=SS()[k]?SS()[k].s:t;markSent(k);ENG.idx=k;P(L.id).lastIdx=k;saveProg();updateBar()}});}
  $("#stop").onclick=()=>{stopEngine();au.currentTime=0;markSent(-1,false);P(L.id).lastIdx=-1;saveProg()};
  $("#prev").onclick=()=>{const i=Math.max(0,ENG.idx-1);if(ENG.on)startAt(i);else markSent(i)};
  $("#next").onclick=()=>{const i=Math.min(SS().length-1,ENG.idx+1);if(ENG.on)startAt(i);else markSent(i)};
  $("#mode").onchange=()=>{saveCtl();if(ENG.on)startAt(Math.max(0,ENG.idx))};
  $("#rate").onchange=()=>{saveCtl();au.playbackRate=curRate()};
  $("#rptAll").onclick=()=>{settings.loopAll=!settings.loopAll;saveSettings();const b=$("#rptAll");b.setAttribute("aria-pressed",settings.loopAll);b.innerHTML=settings.loopAll?ICON.rep:ICON.rep1;toast(settings.loopAll?"全部循環播放":"整課播一次就停")};
  $("#blind").onclick=()=>{const v=$("#blind").getAttribute("aria-pressed")!=="true";$("#blind").setAttribute("aria-pressed",v);$("#art").classList.toggle("blind",v)};
  $("#trk").onclick=e=>{const r=e.currentTarget.getBoundingClientRect();const t=(e.clientX-r.left)/r.width*(L.duration||au.duration||0);let i=0;SS().forEach((s,k)=>{if(s.s<=t)i=k});startAt(i)};
  $("#art").addEventListener("click",e=>{const w=e.target.closest("[data-g],[data-w]");if(w&&!$("#art").classList.contains("blind")){if(ENG.on&&!ENG.once)ENG.pauseAfter=true;if(FEAT.tips&&w.dataset.tp!=null)showTipNote(w);else showWord(w);return}const s=e.target.closest(".sent");if(s)startAt(+s.dataset.i)});
  document.addEventListener("keydown",e=>{if(e.target.closest("input,textarea,select"))return;if(e.code==="Space"){e.preventDefault();$("#play").click()}else if(e.key==="ArrowLeft")$("#prev").click();else if(e.key==="ArrowRight")$("#next").click()},{signal:ac.signal});
  setPlayIcon();updateBar();
  if(FEAT.tips){ // came from "在課文裡" on 今天的重點: go to that sentence and open the tip
    let j=null;try{j=JSON.parse(sessionStorage.getItem("el.jump")||"null")}catch(e){}sessionStorage.removeItem("el.jump");
    if(j&&j.id===L.id){const it=($("#art")._tips||[]).findIndex(x=>x.kind===j.kind&&x.i===j.i);const el=it>=0&&$(`#art [data-tp="${it}"]`);
      if(el){markSent(+el.closest(".sent").dataset.i);setTimeout(()=>showTipNote(el),450)}}}
}
route(/^\/lesson\/([^/]+)\/(listen|explain|words|practice)$/,viewLesson,{full:true,nav:"home"});

/* explain */
async function viewExplain(ac){
  const p=P(L.id);p.bm=p.bm||[];
  const words=L.words||[];
  V().innerHTML=`<div class="wrap">${lessonHeader(L,"explain")}
  ${L.explainAudio?`<div class="box player">
    <div style="display:flex;justify-content:space-between;font-size:calc(12px*var(--fs))" class="muted"><span>老師講解・<span id="xDur">--:--</span></span>${p.exPos>5?`<span class="okc">從上次 ${fmt(p.exPos)} 繼續</span>`:""}</div>
    <div class="track" id="xTrk" style="flex:none;margin:10px 6px"><i></i></div>
    <div style="display:flex;justify-content:space-between;font-size:calc(11px*var(--fs));font-variant-numeric:tabular-nums" class="muted"><span id="xNow">0:00</span><span id="xAB"></span></div>
    <div class="row"><button class="icon" id="xBack" aria-label="倒退 10 秒">−10</button><button class="icon big" id="xPlay" aria-label="播放">${ICON.play}</button><button class="icon" id="xFwd" aria-label="快轉 10 秒">+10</button>
    <select id="xRate" aria-label="速度" style="height:38px;border:1px solid var(--line);border-radius:999px;background:var(--paper);font-size:calc(13px*var(--fs));padding:0 8px"><option value="0.9">0.9×</option><option value="1" selected>1.0×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select>
    <button class="icon" id="xLoop" aria-pressed="${!!settings.exLoop}" aria-label="循環播放講解" title="循環播放／播一次">${settings.exLoop?ICON.rep:ICON.rep1}</button>
    <button class="icon" id="xAb" aria-label="A-B 段落重複" aria-pressed="false">A‑B</button></div>
    <button class="ghost" id="xBm" style="border-style:dashed;border-radius:12px;display:flex;justify-content:center;gap:6px;font-weight:700;color:var(--dark)">${ICON.bm}在這裡加書籤</button>
  </div>
  <h2 class="sec">我的書籤（點時間跳過去）</h2><div class="box list" id="bms"></div>`:`<div class="empty box" style="margin-top:14px">這課沒有講解音檔</div>`}
  ${(L.notes||[]).length||words.length?`<h2 class="sec">邊聽邊看・今天的重點</h2><div class="box list" id="kws">${(L.notes||[]).map((n,i)=>FEAT.tips?noteRow(n,i):`<div class="kw" style="flex-direction:column;align-items:flex-start;gap:2px"><span class="small muted">${esc(n.title||"重點")}</span><span style="font-size:calc(14px*var(--fs));font-weight:700">${esc(n.zh||"")}</span>${n.ex?`<span class="wd-ex">${esc(n.ex)}</span>`:""}</div>`).join("")}${words.map((w,i)=>kwRow(w,i)).join("")}</div>`:""}
  <p class="note" style="margin-top:14px">鎖螢幕也能繼續聽・自動記住聽到哪裡</p></div>`;
  if(!L.explainAudio)return bindKw();
  const src=await audioSrc(L.explainAudio);
  if(ex.dataset.lid!==L.id){ex.src=src;ex.dataset.lid=L.id;ex.addEventListener("loadedmetadata",()=>{if(p.exPos)ex.currentTime=p.exPos},{once:true})}
  let A=null,B=null,lastSave=0;
  const dur=()=>ex.duration||L.explainDuration||0;
  const paint=()=>{const d=dur();$("#xDur").textContent=d?fmt(d):"--:--";$("#xNow").textContent=fmt(ex.currentTime);if(!$("#xTrk").classList.contains("drag"))paintTrack($("#xTrk"),ex.currentTime,d);
    $("#xPlay").innerHTML=ex.paused?ICON.play:ICON.pause;$("#xAB").textContent=A!=null?`A ${fmt(A)}${B!=null?" → B "+fmt(B):" → 按一下設 B"}`:"";
    const tr=$("#xTrk");$$("u",tr).forEach(u=>u.remove());if(d)p.bm.forEach(b=>{const u=document.createElement("u");u.style.left=(b.t/d*100)+"%";tr.appendChild(u)})};
  const renderBm=()=>{const el=$("#bms");p.bm.sort((a,b)=>a.t-b.t);el.innerHTML=p.bm.length?p.bm.map((b,i)=>`<div class="bm"><b data-go="${i}">${fmt(b.t)}</b><input data-note="${i}" value="${esc(b.note||"")}" placeholder="寫一句筆記（選填）" aria-label="書籤筆記"><button data-del="${i}" aria-label="刪除書籤">×</button></div>`).join(""):`<div class="bm muted" style="font-size:calc(13px*var(--fs))">聽到重點時按「加書籤」</div>`;paint()};
  renderBm();
  ex.addEventListener("timeupdate",()=>{if(B!=null&&A!=null&&ex.currentTime>=B)ex.currentTime=A;p.exPos=ex.currentTime;if(dur()&&ex.currentTime>dur()-5)p.exDone=true;if(Date.now()-lastSave>3000){saveProg();lastSave=Date.now()}paint()},{signal:ac.signal});
  ex.addEventListener("play",()=>{stopEngine();ex.playbackRate=+$("#xRate").value;paint()},{signal:ac.signal});
  ex.addEventListener("pause",()=>{saveProg();paint()},{signal:ac.signal});
  ex.addEventListener("loadedmetadata",paint,{signal:ac.signal});
  ex.addEventListener("error",()=>toast("講解音檔播不出來，請確認網路連線"),{signal:ac.signal});
  $("#xPlay").onclick=()=>{if(ex.paused){ex.play().catch(()=>toast("講解音檔播不出來"));logToday("listened")}else ex.pause()};
  $("#xBack").onclick=()=>{ex.currentTime=Math.max(0,ex.currentTime-10)};
  $("#xFwd").onclick=()=>{ex.currentTime=Math.min(dur()||1e9,ex.currentTime+10)};
  $("#xRate").onchange=()=>{ex.playbackRate=+$("#xRate").value};
  ex.loop=!!settings.exLoop;
  $("#xLoop").onclick=()=>{settings.exLoop=!settings.exLoop;saveSettings();ex.loop=settings.exLoop;const b=$("#xLoop");b.setAttribute("aria-pressed",settings.exLoop);b.innerHTML=settings.exLoop?ICON.rep:ICON.rep1;toast(settings.exLoop?"講解循環播放":"講解播一次就停")};
  $("#xAb").onclick=()=>{if(A==null){A=ex.currentTime}else if(B==null){B=ex.currentTime>A?ex.currentTime:null;if(B==null)A=null}else{A=B=null}$("#xAb").setAttribute("aria-pressed",A!=null);paint()};
  makeSeek($("#xTrk"),dur,t=>{paintTrack($("#xTrk"),t,dur());$("#xNow").textContent=fmt(t)},t=>{ex.currentTime=t;paint()});
  $("#xBm").onclick=()=>{p.bm.push({t:ex.currentTime,note:""});saveProg();renderBm();const i=p.bm.findIndex(b=>Math.abs(b.t-ex.currentTime)<.01);const inp=$(`[data-note="${i}"]`);if(inp)inp.focus()};
  $("#bms").addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){ex.currentTime=p.bm[+g.dataset.go].t;ex.play().catch(()=>{})}const d=e.target.closest("[data-del]");if(d){p.bm.splice(+d.dataset.del,1);saveProg();renderBm()}});
  $("#bms").addEventListener("input",e=>{const n=e.target.closest("[data-note]");if(n){p.bm[+n.dataset.note].note=n.value;saveProg()}});
  if("mediaSession" in navigator){try{navigator.mediaSession.setActionHandler("play",()=>ex.play());navigator.mediaSession.setActionHandler("pause",()=>ex.pause());navigator.mediaSession.setActionHandler("seekbackward",()=>$("#xBack").click());navigator.mediaSession.setActionHandler("seekforward",()=>$("#xFwd").click())}catch(e){}}
  paint();bindKw();
}
function noteRow(n,i){const it=tipsOf(L).find(x=>x.kind==="note"&&x.i===i);const has=it&&tipSentIdx(L,it)>=0;
  return `<div class="kw" style="flex-direction:column;align-items:flex-start;gap:3px"><span style="display:flex;gap:6px;align-items:center;width:100%"><span class="tptag">${esc(n.title||"重點")}</span>${n.ai?AITAG:""}<span style="flex:1"></span>${has?`<button class="mini" data-tjump="${i}">在課文裡 ▸</button>`:""}</span>
  ${n.head?`<span class="en" style="font-weight:700">${esc(n.head)}</span>`:""}<span style="font-size:calc(14px*var(--fs));${n.head?"":"font-weight:700;"}white-space:pre-line">${esc(n.zh||"")}</span>
  ${(n.exs&&n.exs.length?n.exs:n.ex?[{en:n.ex}]:[]).map(x=>`<span class="wd-ex">${esc(x.en)}${x.zh?`<br><span class="small muted" style="font-style:normal">${esc(x.zh)}</span>`:""}</span>`).join("")}</div>`}
function kwRow(w,i){const c=findCard(w.w);return `<div class="kw"><span style="flex:1;min-width:0"><span class="en">${esc(w.w)}</span>　<span style="font-size:calc(13px*var(--fs))">${esc(w.zh||"")}</span>${w.ai?" "+AITAG:""}</span>${!FEAT.magcards?"":c?`<span class="small okc">已加入</span>`:`<button class="mini" data-kadd="${i}">＋單字卡</button>`}</div>`}
function sentOf(w){let re;try{re=new RegExp(w.match||("\\b"+w.w+"\\b"),"i")}catch(e){return -1}return L.sentences.findIndex(s=>re.test(s.t))}
function cardFromWord(w){return addCard({w:w.w,pos:w.pos||"",ipa:w.ipa||"",zh:w.zh||"",def:"",ex:w.ex||"",tag:w.tag||"",levels:w.levels||[],src:w.ai?"ai":"mag",kind:"mag",lessonId:L.id,sent:sentOf(w),cat:L.category||"",from:L.title})}
function bindKw(){const k=$("#kws");if(!k)return;k.onclick=e=>{const j=e.target.closest("[data-tjump]");if(j){sessionStorage.setItem("el.jump",JSON.stringify({id:L.id,kind:"note",i:+j.dataset.tjump}));go(`#/lesson/${encodeURIComponent(L.id)}/listen`);return}const b=e.target.closest("[data-kadd]");if(!b)return;const w=L.words[+b.dataset.kadd];cardFromWord(w);toast(`已加入「${w.w}」`);b.outerHTML=`<span class="small okc">已加入</span>`}}

/* words tab */
function viewWords(ac){
  const ws=(L.words||[]).map(w=>({...w,src:sentOf(w),own:false}));
  const known=new Set(ws.map(w=>w.w.toLowerCase()));
  cards.filter(c=>c.lessonId===L.id&&!known.has(c.w.toLowerCase())).forEach(c=>ws.push({w:c.w,pos:c.pos,ipa:c.ipa,zh:c.zh,ex:c.ex,tag:"我加的",src:c.sent,own:true,ai:c.src==="ai",dict:c.src==="dict"}));
  const draw=()=>{
    $("#wl").innerHTML=ws.length?ws.map((w,i)=>{const c=findCard(w.w);const s=w.src>=0?L.sentences[w.src]:null;
     return `<div class="wcard"><div class="top"><span class="en">${esc(w.w)}</span><span class="small muted">${esc(w.pos||"")} ${w.ipa?"["+esc(w.ipa)+"]":""}</span>${w.tag?`<span class="wbtag">${esc(w.tag)}</span>`:""}${w.own?"":lvTags(w)}</div>
     <span class="zh" style="font-size:calc(16px*var(--fs));font-weight:700;color:var(--acc)">${w.zh?esc(w.zh):'<span class="miss-zh">缺中文</span>'} ${w.ai?AITAG:w.dict?DICTTAG:""}</span>
     ${exBlock(L,w)||(w.ex?`<span class="wd-ex">${esc(w.ex)}</span>`:"")}${w.exZh?`<span class="small muted">${esc(w.exZh)}</span>`:""}${w.own?"":moreEx(L,w)}
     ${s?`<span class="en" style="font-size:calc(15px*var(--fs));color:var(--muted)">${esc(s.t)}</span>`:""}
     <div class="acts">${s?`<button class="mini" data-clip="${w.src}">▶ 聽課文原句</button>`:""}<button class="mini" data-say="${esc(w.w)}">🔊 單字</button>${!FEAT.magcards?"":c?`<button class="mini" data-rm="${c.id}">✓ 已在單字卡・移除</button>`:`<button class="mini" data-add="${i}" style="background:var(--btn);border-color:var(--btn);color:var(--btntxt);font-weight:700">＋ 加入單字卡</button>`}</div></div>`}).join(""):`<div class="empty">這課還沒有單字。到「聽讀」點課文裡的單字就能加入。</div>`;
  };
  V().innerHTML=`<div class="wrap">${lessonHeader(L,"words")}
   <div style="display:flex;align-items:center;gap:8px;margin:14px 0 8px"><span class="small muted" style="flex:1">Word Bank、Review 和你自己加的字</span><button class="chip" id="hz" aria-pressed="false">遮住中文</button></div>
   <div class="box list" id="wl"></div></div>`;
  draw();
  $("#hz").onclick=()=>{const v=!$("#hz").classList.contains("on");$("#hz").classList.toggle("on",v);$("#wl").classList.toggle("hidezh",v)};
  $("#wl").onclick=e=>{
    const z=e.target.closest(".zh");if(z&&$("#wl").classList.contains("hidezh")){z.style.filter="none";return}
    const c=e.target.closest("[data-clip]");if(c){startAt(+c.dataset.clip,true);return}
    const s=e.target.closest("[data-say]");if(s){sayWord(L,s.dataset.say);return}
    const xc=e.target.closest("[data-exclip]");if(xc){const b=wbOf(L,xc.dataset.exclip);if(b)playEx(L,b);return}
    const xu=e.target.closest("[data-exurl]");if(xu){playUrl(xu.dataset.exurl);return}
    const a=e.target.closest("[data-add]");if(a){const w=ws[+a.dataset.add];if(w.own)addCard({w:w.w,pos:w.pos,ipa:w.ipa,zh:w.zh,ex:w.ex,src:w.ai?"ai":w.dict?"dict":"",kind:"mag",lessonId:L.id,sent:w.src,cat:L.category,from:L.title});else cardFromWord(w);toast(`已加入「${w.w}」`);draw();return}
    const r=e.target.closest("[data-rm]");if(r){removeCard(r.dataset.rm,draw)}
  };
}

/* practice tab */
const norm=s=>String(s).toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9' ]/g," ").replace(/\s+/g," ").trim();
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function viewPractice(ac){
  const pr=L.practice||{};const p=P(L.id);p.talk=p.talk||{};
  let h="";
  (pr.fill||[]).forEach((g,gi)=>{h+=`<h2 class="sec">${esc(g.title||"填空")} ${g.ai?AITAG:""}</h2><div class="box list">${g.items.map((q,i)=>`<div class="q" data-fill="${gi}:${i}"><div class="stem">${esc(q.stem).replace("___","<b>______</b>")}</div>${q.zh?`<span class="small muted">${esc(q.zh)}</span>`:""}<div class="row"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="輸入答案" aria-label="答案"><button class="mini" data-ck>檢查</button><button class="mini" data-ans>看答案</button></div><div class="fb"></div></div>`).join("")}</div>`});
  if((pr.order||[]).length)h+=`<h2 class="sec">Key Points 句子重組</h2><div class="box list" id="ord"></div>`;
  if((pr.choice||[]).length)h+=`<h2 class="sec">閱讀理解 ${pr.choiceAi?AITAG:""}</h2><div class="box list">${pr.choice.map((c,i)=>`<div class="q" data-ch="${i}"><div class="stem">${i+1}. ${esc(c.q)}</div><div class="opts">${c.o.map((o,j)=>`<button class="pill" data-o="${j}">${esc(o)}</button>`).join("")}</div><div class="fb"></div></div>`).join("")}</div>`;
  h+=`<h2 class="sec">聽寫</h2><div class="box" id="dict"></div>`;
  if((pr.talk||[]).length)h+=`<h2 class="sec">Talk About It（自動存在手機）</h2><div class="box list">${pr.talk.map((t,i)=>`<div class="q"><div class="stem">${esc(t)}</div><textarea rows="3" data-talk="${i}" aria-label="回答">${esc(p.talk[i]||"")}</textarea></div>`).join("")}</div>`;
  if(!pr.fill&&!pr.order&&!pr.choice)h=`<div class="warn" style="margin-top:14px">${ICON.shield}<span>這課還沒有練習題。到「設定」匯出這課給 Claude，就能補上片語、文法和閱讀理解題。先試試聽寫吧！</span></div>`+h;
  V().innerHTML=`<div class="wrap">${lessonHeader(L,"practice")}${h}</div>`;
  const view=V();
  view.addEventListener("click",e=>{
    const f=e.target.closest("[data-fill]");
    if(f&&e.target.closest("button")){const[gi,i]=f.dataset.fill.split(":").map(Number);const q=pr.fill[gi].items[i];const fb=f.querySelector(".fb");
      if(e.target.closest("[data-ans]")){fb.className="fb";fb.textContent="答案："+q.a[0]+(q.why?"　"+q.why:"");return}
      const ok=q.a.some(a=>norm(a)===norm(f.querySelector("input").value));fb.className="fb "+(ok?"ok":"no");fb.textContent=ok?"✓ 正確"+(q.why?"　"+q.why:""):"✗ 再想想（可以按「看答案」）";return}
    const c=e.target.closest("[data-ch]");const o=e.target.closest("[data-o]");
    if(c&&o){const q=pr.choice[+c.dataset.ch];const ok=+o.dataset.o===q.a;$$(".pill",c).forEach(x=>x.classList.remove("on"));o.classList.add("on");const fb=c.querySelector(".fb");fb.className="fb "+(ok?"ok":"no");fb.textContent=ok?"✓ 正確":"✗ 再看一次課文"}
  },{signal:ac.signal});
  view.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.closest("[data-fill]"))e.target.closest("[data-fill]").querySelector("[data-ck]").click()},{signal:ac.signal});
  view.addEventListener("input",e=>{const t=e.target.closest("[data-talk]");if(t){p.talk[t.dataset.talk]=t.value;saveProg()}},{signal:ac.signal});
  const ord=$("#ord");
  const drawOrd=()=>{ord.innerHTML=pr.order.map((k,i)=>`<div class="q" data-k="${i}"><div class="out" data-out></div><div class="opts" data-in>${shuffle(k.parts.map((x,j)=>[x,j])).map(([x,j])=>`<button class="pill" data-j="${j}">${esc(x)}</button>`).join("")}</div><div class="row"><button class="mini" data-reset>重來</button><button class="mini" data-show>看答案</button></div><div class="fb"></div></div>`).join("")};
  if(ord){drawOrd();ord.onclick=e=>{const box=e.target.closest("[data-k]");if(!box)return;const k=pr.order[+box.dataset.k];const fb=box.querySelector(".fb");const ans=k.ans||k.parts.join(" ");
    const chip=e.target.closest("[data-j]");if(chip){const out=box.querySelector("[data-out]"),inn=box.querySelector("[data-in]");(chip.parentNode===inn?out:inn).appendChild(chip);
      if(!inn.children.length){const ok=norm([...out.children].map(c=>c.textContent).join(" "))===norm(ans);fb.className="fb "+(ok?"ok":"no");fb.textContent=ok?"✓ 正確！":"✗ 順序不太對，點片段可以退回去"}else{fb.textContent=""}}
    if(e.target.closest("[data-reset]"))drawOrd();
    if(e.target.closest("[data-show]")){fb.className="fb";fb.textContent=ans}}}
  let dIdx=null;
  const drawDict=()=>{const cand=L.sentences.map((s,i)=>[s,i]).filter(([s])=>(s.p??0)>=0&&s.t.length>25);if(!cand.length){$("#dict").innerHTML='<div class="q muted">沒有適合聽寫的句子</div>';return}
    if(dIdx===null)dIdx=cand[Math.floor(Math.random()*cand.length)][1];
    $("#dict").innerHTML=`<div class="q"><div class="row"><button class="btn" id="dPlay">▶ 播放這一句</button><button class="mini" id="dNext">換一句</button><span class="small muted">第 ${dIdx+1} 句</span></div><input type="text" id="dIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="打出你聽到的句子" aria-label="聽寫"><div class="row"><button class="mini" id="dCk">比對</button></div><div class="fb" id="dFb"></div></div>`;
    $("#dPlay").onclick=()=>startAt(dIdx,true);$("#dNext").onclick=()=>{dIdx=null;drawDict()};
    $("#dCk").onclick=()=>{const ref=L.sentences[dIdx].t;const a=norm(ref).split(" "),b=norm($("#dIn").value).split(" ").filter(Boolean);const m=a.length,n=b.length,T=Array.from({length:m+1},()=>new Array(n+1).fill(0));
      for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)T[i][j]=a[i]===b[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
      let i=0,j=0;const out=[];while(i<m||j<n){if(i<m&&j<n&&a[i]===b[j]){out.push(`<span class="okw">${esc(a[i])}</span>`);i++;j++}else if(j<n&&(i>=m||T[i][j+1]>=T[i+1][j])){out.push(`<span class="add">${esc(b[j])}</span>`);j++}else{out.push(`<span class="miss">${esc(a[i])}</span>`);i++}}
      $("#dFb").innerHTML=`<span class="en" style="font-size:calc(17px*var(--fs))">${out.join(" ")}</span><br><span class="small muted">原文：${esc(ref)}<br>綠色＝對，刪除線＝漏掉，紅字＝多打或拼錯</span>`}};
  drawDict();
}

/* ========== edit lesson ========== */
function viewEdit(id){
  const orig=lessons.find(x=>x.id===id);if(!orig){go("#/");return}
  L=orig;const D=JSON.parse(JSON.stringify(orig));D.sentences=D.sentences||[];D.words=D.words||[];
  const fromP=()=>D.sentences.forEach((s,i)=>{const pv=D.sentences[i-1];s._np=!!(pv&&(s.p??0)>=0&&(pv.p??0)>=0&&s.p!==pv.p)});
  const toP=()=>{let c=0,first=true;D.sentences.forEach(s=>{if((s.p??0)<0){delete s._np;return}if(!first&&s._np)c++;s.p=c;first=false;delete s._np})};
  fromP();
  let tab=sessionStorage.getItem("el.etab")||"basic",dirty=false;
  cleanup=()=>{stopEngine();ex.pause();au.pause()};
  const T=[["basic","基本資料"],["sent","聽讀句子"],["words","單字"],["adv","進階"]];
  const n2=v=>v==null||v===""?"":(+v).toFixed(2);
  const ft=v=>{v=+v||0;const m=Math.floor(v/60),x=(v-m*60).toFixed(1);return m+":"+(x<10?"0":"")+x};
  let tapI=-1,openT=-1;
  /* sentence i now starts where the user wants: re-time everything after it */
  const realign=async(i,oldS)=>{const S=D.sentences;openT=i;
    const pv=S[i-1];
    if(pv&&S[i].s<=pv.s+0.2){if(oldS!=null)S[i].s=oldS;draw();toast("這個時間比上一句還早，請再試一次");return}
    if(S[i].e<=S[i].s)S[i].e=+(S[i].s+0.5).toFixed(2);
    const ov=document.createElement("div");ov.className="modal";ov.innerHTML=`<div class="sheet" style="align-items:center;text-align:center"><div class="notes-anim">${mascot(54,"listen")}</div><b id="raT">重新對齊中…</b><span class="small muted" id="raS">準備音檔</span></div>`;document.body.appendChild(ov);
    try{const n=await realignFrom(L,D,i,t=>{const e=$("#raS");if(e)e.textContent=t});dirty=true;toast(`已從第 ${i+1} 句往後重新對齊（${n} 句有調整），記得按「儲存」`)}
    catch(e){const d=oldS==null?0:(+S[i].s)-oldS;
      if(d){for(let k=i+1;k<S.length;k++){S[k].s=+(S[k].s+d).toFixed(2);S[k].e=+(S[k].e+d).toFixed(2)}S[i].e=+(S[i].e+d).toFixed(2);dirty=true}
      toast(/studioclassroom/i.test(L.audio||"")&&!relayBase()?"讀不到音檔來分析（空英要設中繼站），先把後面的句子一起往後推":d?"這次沒辦法重新分析，先把後面的句子一起平移":"這次沒辦法重新分析音檔")}
    finally{ov.remove()}
    draw()};
  const back=`#/lesson/${encodeURIComponent(id)}/listen`;
  V().innerHTML=`<div class="wrap"><div class="lhead"><div class="ttl"><a class="back" href="${back}" id="eBack" aria-label="返回">${ICON.back}</a><div style="flex:1;min-width:0;display:flex;flex-direction:column"><span class="en">編輯課程</span><span class="small muted">${esc(orig.title)}</span></div><button class="btn" id="eSave">儲存</button></div>
   <nav class="seg" id="eTabs">${T.map(([k,n])=>`<a href="javascript:void 0" data-et="${k}">${n}</a>`).join("")}</nav></div><div id="eBody" style="padding:14px 0 40px;display:flex;flex-direction:column;gap:10px"></div></div>`;
  const cats=()=>[...new Set([...settings.categories,...lessons.map(l=>l.category).filter(Boolean),D.category].filter(Boolean))];
  const row=(s,i)=>{const isT=(s.p??0)<0;const np=!!s._np;
    return `<div class="box" data-si="${i}" style="padding:12px;display:flex;flex-direction:column;gap:8px">
     <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b class="small">第 ${i+1} 句${isT?"・標題":""}</b>${!isT&&i>0?`<label class="small" style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-k="np" ${np?"checked":""}>另起一段</label>`:""}<span style="flex:1"></span><button class="icon" data-play aria-label="聽這句" style="width:32px;height:32px">${ICON.play}</button></div>
     <textarea class="in en" data-k="t" rows="2" style="font-size:calc(16px*var(--fs))">${esc(s.t)}</textarea>
     <details ${openT===i?"open":""}><summary class="small muted">時間 ${ft(s.s)} – ${ft(s.e)}</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
      <span class="small muted">數字是這句在整個音檔裡從第幾秒開始、到第幾秒結束（例如 75.30 就是 1 分 15.3 秒）。</span>
      <div style="display:flex;gap:8px"><label class="field" style="flex:1">開始（秒）<input type="number" step="0.01" inputmode="decimal" data-k="s" value="${n2(s.s)}"></label><label class="field" style="flex:1">結束（秒）<input type="number" step="0.01" inputmode="decimal" data-k="e" value="${n2(s.e)}"></label></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="mini" data-tap>${tapI===i?"聽到這句開頭就按我":"邊聽邊抓開始時間"}</button><button class="mini" data-realign>從這句往後重新對齊</button></div>
      <span class="small muted">改了開始時間，這句之後的句子和單字會自動重新對齊。</span></div></details>
     <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="mini" data-ins>＋ 下面加一句</button>${i<D.sentences.length-1?`<button class="mini" data-merge>和下一句合併</button>`:""}<button class="mini" data-del style="color:var(--err)">刪除這句</button></div></div>`};
  const wrow=(w,i)=>`<div class="box" data-wi="${i}" style="padding:12px;display:flex;flex-direction:column;gap:8px">
     <div style="display:flex;gap:8px"><label class="field" style="flex:2">單字／片語<input data-k="w" value="${esc(w.w||"")}" autocapitalize="off" spellcheck="false"></label><label class="field" style="flex:1">詞性<input data-k="pos" value="${esc(w.pos||"")}" autocapitalize="off"></label></div>
     <div style="display:flex;gap:8px"><label class="field" style="flex:1">音標<input data-k="ipa" value="${esc(w.ipa||"")}" autocapitalize="off" spellcheck="false"></label><label class="field" style="flex:1">分類<input data-k="tag" value="${esc(w.tag||"")}" list="eTags"></label></div>
     <label class="field">中文${w.ai?" "+AITAG:""}<input data-k="zh" value="${esc(w.zh||"")}"></label>
     <label class="field">例句<textarea class="in en" data-k="ex" rows="2">${esc(w.ex||"")}</textarea></label>
     <label class="field">例句中文<input data-k="exZh" value="${esc(w.exZh||"")}"></label>
     <div><button class="mini" data-wdel style="color:var(--err)">刪除這個字</button></div></div>`;
  const draw=()=>{
    sessionStorage.setItem("el.etab",tab);
    $$("#eTabs [data-et]").forEach(a=>{a.classList.toggle("on",a.dataset.et===tab)});
    const b=$("#eBody");
    if(tab==="basic"){b.innerHTML=`<div class="box" style="padding:14px;display:flex;flex-direction:column;gap:10px">
      <label class="field">標題<input id="eTitle" value="${esc(D.title||"")}"></label>
      <label class="field">分類<select id="eCat">${cats().map(c=>`<option ${c===D.category?"selected":""}>${esc(c)}</option>`).join("")}<option value="__new">＋ 新增分類</option></select></label>
      <div style="display:flex;gap:8px"><label class="field" style="flex:1">期數<input type="month" id="eIssue" value="${esc(D.issue||"")}"></label><label class="field" style="flex:1">日期<input type="date" id="eDate" value="${esc(D.date||"")}"></label></div>
      <label class="field">原始網頁（QR code 網址）<input type="url" id="eSrc" value="${esc(D.source||"")}" placeholder="https://…" autocapitalize="off" spellcheck="false"></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="mini" id="eOpen" target="_blank" rel="noopener" ${/^https:\/\//.test(D.source||"")?`href="${esc(D.source)}"`:'aria-disabled="true" style="opacity:.5;pointer-events:none"'}>打開原始網頁 ↗</a>${FEAT.sync?`<button class="mini" id="eSync">重新抓取音檔和單字 ${BTAG}</button>`:""}</div>
      ${FEAT.sync?`<span class="small muted">重新抓取會更新音檔網址；常春藤的課也會更新單字的例句、原音和分級標籤。課文、時間和你改過的中文不會動。</span>`:""}</div>
      <p class="note">要改練習題或註解，到「進階」直接改。</p>`;
      $("#eTitle").oninput=e=>{D.title=e.target.value;dirty=true};
      $("#eSrc").onchange=e=>{D.source=e.target.value.trim();dirty=true;draw()};
      if($("#eSync"))$("#eSync").onclick=async()=>{if(dirty){toast("請先按「儲存」，再重新抓取");return}const l=lessons.find(x=>x.id===id);if(l&&await syncLesson(l))render()};
      $("#eIssue").onchange=e=>{D.issue=e.target.value;dirty=true};$("#eDate").onchange=e=>{D.date=e.target.value;dirty=true};
      $("#eCat").onchange=e=>{let v=e.target.value;if(v==="__new"){v=(prompt("新分類的名稱")||"").trim();if(!v){e.target.value=D.category;return}if(!settings.categories.includes(v)){settings.categories.push(v);saveSettings()}}D.category=v;dirty=true;draw()};
    }else if(tab==="sent"){
      b.innerHTML=`<button class="ghost" id="eAsr">用語音辨識重新對時間（測試中）</button><p class="small muted">改錯字、加減句子或分段。整課的音檔不會變，只會改字幕。</p>`+D.sentences.map(row).join("")+`<button class="ghost" id="eAddS">＋ 在最後加一句</button>`;
      $("#eAsr").onclick=async()=>{if(!asrConsent())return;
        const ov=document.createElement("div");ov.className="modal";ov.innerHTML=`<div class="sheet" style="align-items:center;text-align:center">${mascot(54,"listen")}<b>重新對時間中…</b><span class="small muted" id="raS">準備音檔</span></div>`;document.body.appendChild(ov);
        const st=t=>{const e=$("#raS");if(e)e.textContent=t};
        try{const ab=await lessonAB(L,st);const sc=/studioclassroom/i.test(L.audio||"");
          const r=await asrRetime(ab,D.sentences,sc?D.words.filter(w=>w.tag==="Word Bank"):[],sc?D.words.filter(w=>w.tag==="More"):[],st);
          D.timing="asr";dirty=true;toast(`對好了（語音辨識對到 ${r.ok}/${r.lines} 行），記得按「儲存」`)}
        catch(e){toast(/studioclassroom/i.test(L.audio||"")&&!relayBase()?"讀不到音檔（空英要設中繼站）":"語音辨識沒有成功："+String(e.message||e).slice(0,60))}
        finally{ov.remove()}draw()};
      $("#eAddS").onclick=()=>{const l=D.sentences[D.sentences.length-1];const t=l?l.e:0;D.sentences.push({t:"",s:t,e:t,p:l?Math.max(0,l.p??0):0,_np:false});dirty=true;draw()};
    }else if(tab==="words"){
      const tags=[...new Set(D.words.map(w=>w.tag).filter(Boolean))];
      b.innerHTML=`<datalist id="eTags">${tags.map(t=>`<option value="${esc(t)}">`).join("")}</datalist><button class="ghost" id="eAddW">＋ 新增單字</button>`+(D.words.length?D.words.map(wrow).join(""):`<div class="empty">這課還沒有單字</div>`);
      $("#eAddW").onclick=()=>{D.words.unshift({w:"",pos:"",ipa:"",zh:"",ex:"",exZh:"",tag:"我加的"});dirty=true;draw();const f=$('[data-wi="0"] [data-k="w"]');if(f)f.focus()};
    }else{
      b.innerHTML=`<div class="warn">${ICON.shield}<span>這裡是整課的原始資料（練習題、註解都在裡面）。改錯格式會存不了，改之前可以先到「設定」匯出備份。</span></div>
       <textarea class="in" id="eJson" rows="22" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:calc(13px*var(--fs))"></textarea>
       <div style="display:flex;gap:8px;align-items:center"><button class="btn" id="eApply">套用</button><span class="small" id="eJMsg"></span></div>`;
      toP();$("#eJson").value=JSON.stringify(D,null,1);fromP();
      $("#eApply").onclick=()=>{let o;try{o=JSON.parse($("#eJson").value)}catch(e){$("#eJMsg").style.color="var(--err)";$("#eJMsg").textContent="格式有錯："+e.message;return}
        if(!o||!Array.isArray(o.sentences)){$("#eJMsg").style.color="var(--err)";$("#eJMsg").textContent="缺少 sentences";return}
        Object.keys(D).forEach(k=>delete D[k]);Object.assign(D,o,{id});D.words=D.words||[];fromP();dirty=true;$("#eJMsg").style.color="var(--green)";$("#eJMsg").textContent="套用了，記得按「儲存」"};
    }
  };
  const esc2=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  $("#eTabs").onclick=e=>{const a=e.target.closest("[data-et]");if(!a)return;e.preventDefault();tab=a.dataset.et;draw()};
  $("#eBody").addEventListener("input",e=>{const k=e.target.dataset.k;if(!k)return;
    const sr=e.target.closest("[data-si]"),wr=e.target.closest("[data-wi]");dirty=true;
    if(sr){const s=D.sentences[+sr.dataset.si];if(k==="t")s.t=e.target.value;else if(k==="s"||k==="e"){const v=parseFloat(e.target.value);if(!isNaN(v))s[k]=v}
      else if(k==="np")s._np=e.target.checked}
    if(wr){const w=D.words[+wr.dataset.wi];if(k==="w"&&w.w!==e.target.value){w.w=e.target.value;w.match="\\b"+esc2(w.w.trim())+"\\b";delete w.wS;delete w.wE;delete w.exS;delete w.exE;delete w.wAudio;delete w.exAudio}
      else{if(k==="zh"&&w.ai)delete w.ai;if(k==="ex"){delete w.exS;delete w.exE;delete w.exAudio}w[k]=e.target.value}}});
  $("#eBody").addEventListener("click",e=>{const sr=e.target.closest("[data-si]"),wr=e.target.closest("[data-wi]");
    if(sr){const i=+sr.dataset.si,S=D.sentences,s=S[i];
      if(e.target.closest("[data-play]")){if(s.e>s.s)playSpan(L,s.s,s.e);else toast("這句還沒有時間");return}
      if(e.target.closest("[data-tap]")){
        if(tapI!==i){(async()=>{stopEngine();ex.pause();span=null;if(!await loadLessonAudio(L)){toast("找不到這課的音檔");return}au.playbackRate=1;tapI=i;openT=i;draw();seekPlay(au,Math.max(0,(+s.s||0)-4),()=>toast("音檔播不出來"));toast("從這句前 4 秒開始播，聽到這句第一個字就按")})();return}
        const old=+s.s||0;const t=Math.max(0,+(au.currentTime-0.2).toFixed(2));au.pause();tapI=-1;s.s=t;if(s.e<=t)s.e=t+0.5;realign(i,old);return}
      if(e.target.closest("[data-realign]")){realign(i,null);return}
      if(e.target.closest("[data-ins]")){const m=+(((s.s||0)+(s.e||0))/2).toFixed(2);const old=s.e;s.e=m;S.splice(i+1,0,{t:"",s:m,e:old,p:Math.max(0,s.p??0),_np:false});dirty=true;draw();const f=$(`[data-si="${i+1}"] [data-k="t"]`);if(f)f.focus();toast("新的一句先用這句後半段的時間");return}
      if(e.target.closest("[data-merge]")){const n=S[i+1];s.t=(s.t+" "+n.t).trim();s.e=n.e;S.splice(i+1,1);dirty=true;draw();return}
      if(e.target.closest("[data-del]")){if(!confirm("刪除這句？"))return;S.splice(i,1);dirty=true;draw();return}}
    if(wr&&e.target.closest("[data-wdel]")){const w=D.words[+wr.dataset.wi];if(!confirm(`刪除「${w.w||"這個字"}」？`))return;D.words.splice(+wr.dataset.wi,1);dirty=true;draw()}});
  $("#eBody").addEventListener("focusin",e=>{const t=e.target;if(t.dataset&&t.dataset.k==="s")t.dataset.old=t.value});
  $("#eBody").addEventListener("change",e=>{const t=e.target;if(t.dataset.k!=="s")return;const sr=t.closest("[data-si]");if(!sr)return;const v=parseFloat(t.value),o=parseFloat(t.dataset.old);if(isNaN(v)||v===o)return;realign(+sr.dataset.si,isNaN(o)?null:o)});
  $("#eBack").onclick=e=>{if(dirty&&!confirm("還沒儲存，確定要離開嗎？"))e.preventDefault()};
  $("#eSave").onclick=()=>{
    D.sentences=D.sentences.filter(s=>String(s.t||"").trim());D.sentences.forEach(s=>{s.t=s.t.trim();s.s=+s.s||0;s.e=+s.e||0;if(s.e<s.s)s.e=s.s});
    D.words=D.words.filter(w=>String(w.w||"").trim());D.words.forEach(w=>{w.w=w.w.trim()});
    if(!D.title||!D.title.trim()){toast("標題不能空白");tab="basic";draw();return}
    if(!D.sentences.length){toast("至少要有一句");return}
    toP();
    const i=lessons.indexOf(orig);lessons[i]=D;
    if(!saveLessons()){lessons[i]=orig;toast("存不了，手機空間可能不夠");return}
    dirty=false;au.dataset.lid="";toast("儲存好了");go(back)};
  draw();
}
route(/^\/lesson\/([^/]+)\/edit$/,viewEdit,{full:true,nav:"home"});
