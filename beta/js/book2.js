"use strict";
/* ========== 書本: 單字小故事、瀏覽頁、編輯、待確認、延伸單字表 (test site only) ==========
   No book name in this file either: everything shown comes from the private data. */

/* ---------- edits: kept apart from the downloaded Day, so a new download never loses them ---------- */
let bkEd=DB.get("bk.edit",{});
const bkEdKey=(day,n)=>day+":"+n;
function bkEdits(D){if(!D||!D.words)return D;
  for(const w of D.words){const e=bkEd[bkEdKey(D.day,w.n)];
    if(!w._o)w._o={zh:w.zh,pos:w.pos,ipa:w.ipa||"",tip:(w.tip||[]).slice(),ex:(w.ex||[]).map(x=>({en:x.en,zh:x.zh}))};
    const o=w._o;w.zh=o.zh;w.pos=o.pos;w.ipa=o.ipa;w.tip=o.tip.slice();(w.ex||[]).forEach((x,i)=>{x.en=o.ex[i].en;x.zh=o.ex[i].zh});
    if(!e)continue;
    for(const k of ["zh","pos","ipa"])if(e[k]!=null)w[k]=e[k];
    if(e.tip!=null)w.tip=e.tip;
    if(e.ex)(w.ex||[]).forEach((x,i)=>{const y=e.ex[i];if(y){if(y.en!=null)x.en=y.en;if(y.zh!=null)x.zh=y.zh}})}
  return D}
function bkSaveEdit(day,n,e){const k=bkEdKey(day,n);if(e)bkEd[k]=e;else delete bkEd[k];DB.set("bk.edit",bkEd);bkEdits(bkDay(day))}
const bkEdited=(day,n)=>{const e=bkEd[bkEdKey(day,n)];return !!e&&Object.keys(e).some(k=>k!=="ok")};
/* 待確認: spots marked unsure when the book pages and the MP3 were turned into data */
function bkUnsure(day,w){if(bkEd[bkEdKey(day,w.n)]&&bkEd[bkEdKey(day,w.n)].ok)return [];const r=[];
  if(w.unsure)r.push(String(w.unsure));if(w.tNote)r.push("單字的原音時間由程式比對，可能要微調");
  (w.ex||[]).forEach((x,i)=>{if(x.tNote)r.push(`第 ${i+1} 個例句的原音時間由程式比對，可能要微調`)});return r}
const bkFullUnsure=(day,i,it)=>it.tNote&&!(bkEd[bkEdKey(day,"f"+i)]||{}).ok?["原音時間由程式比對，可能要微調"]:[];

/* ---------- extra word list (book.json fullName) items ---------- */
function bkFullItems(day){const D=bkDay(day);if(!D||!D.full||!D.full.groups)return [];let i=0;
  return D.full.groups.flatMap(g=>g.items.map(it=>({g:g.name,i:i++,it})))}
function bkFullWord(day,i){const x=bkFullItems(day)[i];if(!x)return null;const it=x.it;
  return {n:"f"+i,w:it.w,pos:it.pos,zh:it.zh,part:"full",star:0,ipa:"",ex:[],rel:[],tip:[],src:"full",g:x.g,
    t:{us:it.t,usuk:[it.t[0],it.tUK[1]],w3:[it.t[0],it.tUK[1]],all:[it.t[0],it.tZh[1]]}}}
function bkMakeFullCard(day,i){const w=bkFullWord(day,i);if(!w)return null;let c=bkCardOf(day,w.n);if(c)return c;
  c={id:uid(),w:w.w,kind:"book",book:BK.name,unit:"Day "+day,bk:{day,n:w.n},zh:w.zh,pos:w.pos,ipa:"",ex:"",created:today(),due:today(),step:0,reps:0,tag:BK.fullName};
  cards.push(c);saveCards();return c}
function bkFullPath(day){const D=bkDay(day);return D&&D.audio&&D.audio.full&&D.audio.full.path}
function bkPlayPath(p,seg,txt){if(!p||!seg){tts(txt);return}const u=bkUrls[p];if(u){bkPlayRange(u,seg[0],seg[1]);return}
  toast("下載原音中…");bkUrl(p).then(v=>{if(v)toast("原音準備好了，請再按一次");else tts(txt)})}

/* ---------- card status ---------- */
function bkStatus(day,n){const c=bkCardOf(day,n);if(!c)return "new";return (c.step||0)>=3?"known":"learning"}
const BK_ST={new:"未學",learning:"學習中",known:"熟了"};

/* ---------- 單字小故事 ---------- */
function bkStoryHtml(D){if(!D||!D.story)return "";
  const ws=(D.storyWords||[]).slice().sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  const parts=ws.length?D.story.split(new RegExp(`(?<![A-Za-z])(${ws.join("|")})(?![A-Za-z])`,"g")):[D.story];
  return `<div class="box bkstory"><span class="small muted">Day ${D.day}・${esc(D.title||"")}</span><b style="font-size:17px">${esc(D.storyTitle||"單字小故事")}</b>
   <p>${parts.map((p,i)=>i%2?`<span class="bkw bkst en" data-w="${esc(p)}">${esc(p)}</span>`:esc(p)).join("")}</p></div>`}
function viewStory(s,onGo,back){document.body.classList.add("full");cleanup=()=>{try{hideTip()}catch(e){}};
  const Ds=s.days.map(bkDay).filter(D=>D&&D.story);
  if(!Ds.length){onGo();return}
  V().innerHTML=`<div class="wrap rv"><div class="topbar"><a class="back" href="${back}" aria-label="結束">${ICON.close}</a><div style="flex:1"><b style="font-size:13px">今天・單字小故事</b></div></div>
   <p class="small muted" style="margin:4px 0 10px">先讀一段小故事暖身。<span class="bkst">綠色的字</span>是這個 Day 的單字，點一下可以看意思和聽發音。</p>
   ${Ds.map(bkStoryHtml).join("")}
   <button class="btn block" id="stGo" style="margin:14px 0 30px">開始學新字 ›</button></div>`;
  $$(".bkw").forEach(el=>el.onclick=e=>{e.stopPropagation();bkWordPop(el)});
  $("#stGo").onclick=()=>{try{hideTip()}catch(e){}onGo()}}

/* ---------- 瀏覽頁 ---------- */
const BR={day:0,tab:"main",part:"all",star:false,st:"all",q:"",open:null,edit:null,hideZh:false,play:null};
function brDays(){return (bkBook&&bkBook.days||[]).map(x=>x.day).filter(d=>bkDay(d))}
function brMainRows(day){const D=bkDay(day);if(!D)return [];
  return D.words.filter(w=>{if(BR.part==="56"&&w.part!=="56")return false;if(BR.part==="7"&&w.part!=="7")return false;if(BR.star&&!w.star)return false;
    if(BR.st==="unsure")return bkUnsure(day,w).length>0;if(BR.st!=="all"&&bkStatus(day,w.n)!==BR.st)return false;return true}).map(w=>({day,w}))}
function brFullRows(day){return bkFullItems(day).filter(x=>{if(BR.st==="unsure")return bkFullUnsure(day,x.i,x.it).length>0;if(BR.st!=="all"&&bkStatus(day,"f"+x.i)!==BR.st)return false;return true}).map(x=>({day,...x}))}
function brSearch(q){q=q.trim().toLowerCase();if(!q)return {main:[],full:[]};const main=[],full=[];
  for(const d of brDays()){const D=bkDay(d);
    for(const w of D.words)if(w.w.toLowerCase().includes(q)||(w.zh||"").includes(q))main.push({day:d,w});
    for(const x of bkFullItems(d))if(x.it.w.toLowerCase().includes(q)||x.it.zh.includes(q))full.push({day:d,...x})}
  return {main,full}}
const brStPill=(day,n)=>{const s=bkStatus(day,n);return `<span class="brst ${s}">${BK_ST[s]}</span>`};
function brMainRow(r,showDay){const {day,w}=r;const k=bkEdKey(day,w.n);const open=BR.open===k;const un=bkUnsure(day,w);const c=bkCardOf(day,w.n);
  const head=`<div class="brow ${open?"open":""}" data-k="${k}">
   <button class="brmain" data-open="${k}" aria-expanded="${open}"><span class="small muted brn">${w.n}</span><span class="t"><b class="en">${esc(w.w)}${un.length?` <span class="brun" title="待確認">待確認</span>`:""}</b><span>${esc(w.pos||"")} ${esc(w.zh)}</span></span>
    <span class="small muted brmeta">${showDay?`<span class="wbtag">Day ${day}</span> `:""}${w.part==="56"?"●":"○"}${w.star?"<span class=\"brstar\">"+"★".repeat(w.star)+"</span>":""}<br>${brStPill(day,w.n)}</span></button>
   <button class="icon" data-say="${k}" aria-label="唸 ${esc(w.w)}">${ICON.spk}</button>
   ${c?`<span class="bradd done" aria-label="已在複習裡">✓</span>`:`<button class="icon bradd" data-add="${k}" aria-label="加入複習">＋</button>`}</div>`;
  if(!open)return head;
  if(BR.edit===k)return head+brEditForm(day,w);
  return head+`<div class="brdet">
   ${w.ipa?`<span class="small muted">[${esc(w.ipa)}]${w.ipaUK?`　英 [${esc(w.ipaUK)}]`:""}</span>`:""}
   ${(w.ex||[]).map((x,i)=>`<div class="bkex"><button class="icon" data-ex="${k}:${i}" aria-label="唸例句">${ICON.spk}</button><span><i class="en">${bkWrapEn(x.en)}</i><br><span class="small muted">${esc(x.zh)}</span></span></div>`).join("")}
   ${(w.rel||[]).length?`<div class="small muted">${w.rel.map(esc).join("・")}</div>`:""}
   ${(w.tip||[]).map(t=>`<div class="bktip"><b>出題重點</b> ${esc(t)}</div>`).join("")}
   ${un.length?`<div class="brnote"><b>待確認</b>${un.map(x=>`<span>${esc(x)}</span>`).join("")}<button class="mini" data-ok="${k}">確認沒問題</button></div>`:""}
   <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="mini" data-edit="${k}">${ICON.edit} 編輯</button>${bkEdited(day,w.n)?`<span class="small muted">已改過</span>`:""}${c?`<span class="small muted">${nextLabel(c)}</span>`:""}</div></div>`}
function brEditForm(day,w){const o=w._o||w;const f=(id,lab,v,big)=>`<label class="small">${lab}${big?`<textarea id="${id}" class="inp" rows="3">${esc(v)}</textarea>`:`<input id="${id}" class="inp" value="${esc(v)}">`}</label>`;
  return `<div class="brdet bredit">
   ${f("eZh","中文",w.zh)}${f("ePos","詞性",w.pos||"")}${f("eIpa","音標",w.ipa||"")}
   ${(w.ex||[]).map((x,i)=>f("eEn"+i,`例句 ${i+1}`,x.en,true)+f("eExZh"+i,`例句 ${i+1} 中譯`,x.zh)).join("")}
   ${f("eTip","出題重點（一行一則）",(w.tip||[]).join("\n"),true)}
   <span class="small muted">原本：${esc(o.zh)}</span>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="eSave">儲存</button><button class="ghost" id="eCancel">取消</button>${bkEdited(day,w.n)?`<button class="ghost danger" id="eReset">還原原本內容</button>`:""}</div></div>`}
function brFullRow(r,showDay){const {day,i,it}=r;const k=bkEdKey(day,"f"+i);const un=bkFullUnsure(day,i,it);const c=bkCardOf(day,"f"+i);
  const zhShow=!BR.hideZh||BR.open===k;
  return `<div class="brow ${BR.play&&BR.play.cur===k?"on":""}" data-k="${k}">
   <button class="brmain" data-open="${k}"><span class="t"><b class="en">${esc(it.w)}${un.length?` <span class="brun">待確認</span>`:""}</b><span>${esc(it.pos)} ${zhShow?esc(it.zh):`<span class="brhide">點一下看中文</span>`}</span></span>
    <span class="small muted brmeta">${showDay?`<span class="wbtag">Day ${day}</span><br>`:""}${brStPill(day,"f"+i)}</span></button>
   <button class="icon" data-fsay="${k}" aria-label="唸 ${esc(it.w)}">${ICON.spk}</button>
   ${c?`<span class="bradd done" aria-label="已在複習裡">✓</span>`:`<button class="icon bradd" data-fadd="${k}" aria-label="加入複習">＋</button>`}</div>
   ${BR.open===k&&un.length?`<div class="brdet"><div class="brnote"><b>待確認</b>${un.map(x=>`<span>${esc(x)}</span>`).join("")}<button class="mini" data-ok="${k}">確認沒問題</button></div></div>`:""}`}
function viewBrowse(){cleanup=()=>{brStop()};document.body.classList.remove("full");
  const days=brDays();if(!days.length){V().innerHTML=`<div class="wrap"><div class="box empty">還沒有 Day 的內容</div></div>`;return}
  if(!days.includes(BR.day))BR.day=bkCur().day&&days.includes(bkCur().day)?bkCur().day:days[0];
  const D=bkDay(BR.day);const q=BR.q.trim();
  let body;
  if(q){const r=brSearch(q);
    body=`<p class="small muted" style="margin:10px 2px 6px">在 Day ${days[0]}–${days[days.length-1]} 找到 ${r.main.length+r.full.length} 個</p>
     ${r.main.length?`<b class="brgh">主題單字 ${r.main.length}</b><div class="box list">${r.main.slice(0,80).map(x=>brMainRow(x,true)).join("")}</div>`:""}
     ${r.full.length?`<b class="brgh">${esc(BK.fullName)} ${r.full.length}</b><div class="box list">${r.full.slice(0,80).map(x=>brFullRow(x,true)).join("")}</div>`:""}`}
  else if(BR.tab==="main"){const rows=brMainRows(BR.day);
    body=`${BR.st==="unsure"&&(D.unsure||[]).length?`<div class="brnote" style="margin-top:8px"><b>這個 Day 整體</b>${D.unsure.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:""}
     <div class="box list" style="margin-top:8px">${rows.length?rows.map(x=>brMainRow(x)).join(""):`<div class="empty small">沒有符合的字</div>`}</div>`}
  else{const all=brFullRows(BR.day);const groups=[...new Set(all.map(x=>x.g))];
    body=!bkFullItems(BR.day).length?`<div class="box empty" style="margin-top:8px">這個 Day 的${esc(BK.fullName)}還沒加入</div>`:
     `<label class="brtog"><input type="checkbox" id="brHide" ${BR.hideZh?"checked":""}> 遮住中文（點字才顯示，自己考自己）</label>`+
     groups.map(g=>{const rs=all.filter(x=>x.g===g);const playing=BR.play&&BR.play.g===g&&BR.play.day===BR.day;
      return `<div class="brgrp"><b class="brgh">${esc(g)} <span class="small muted">${rs.length} 個</span></b><button class="mini" data-gplay="${esc(g)}">${playing?ICON.stop+" 停止":ICON.play+" 聽這一組"}</button></div><div class="box list">${rs.map(x=>brFullRow(x)).join("")}</div>`}).join("")+
     (all.length?"":`<div class="box empty small" style="margin-top:8px">沒有符合的字</div>`)}
  const chip=(attr,v,cur,l)=>`<button class="chip ${String(v)===String(cur)?"on":""}" ${attr}="${v}" aria-pressed="${String(v)===String(cur)}">${l}</button>`;
  const nFull=bkFullItems(BR.day).length;
  V().innerHTML=`<div class="wrap" style="max-width:640px">
   <header style="display:flex;align-items:center;gap:8px;padding:8px 0 4px"><a class="back" href="#/book" aria-label="回書本">${ICON.back}</a><h1 style="flex:1;font-size:19px;margin:0">瀏覽單字 ${BTAG}</h1></header>
   <input id="brQ" class="inp" type="search" placeholder="搜尋英文或中文（全部 Day）" value="${esc(BR.q)}" autocomplete="off" autocapitalize="off" spellcheck="false">
   ${q?"":`<div class="chips" role="group" aria-label="Day">${days.map(d=>chip("data-day",d,BR.day,"Day "+d)).join("")}</div>
   <div class="chips" role="group" aria-label="內容">${chip("data-tab","main",BR.tab,`主題單字 ${D.words.length}`)}${chip("data-tab","full",BR.tab,`${BK.fullName}${nFull?" "+nFull:""}`)}</div>
   <div class="brfil">${BR.tab==="main"?`${chip("data-part","all",BR.part,"全部")}${chip("data-part","56",BR.part,"● Part 5/6")}${chip("data-part","7",BR.part,"○ Part 7")}<button class="chip ${BR.star?"on":""}" id="brStar" aria-pressed="${BR.star}">★</button>`:""}
    <select id="brSt" class="plsel sm" aria-label="狀態">${[["all","全部狀態"],["new","未學"],["learning","學習中"],["known","熟了"],["unsure","待確認"]].map(([v,l])=>`<option value="${v}" ${v===BR.st?"selected":""}>${l}</option>`).join("")}</select></div>
   <span class="small muted">${esc(D.title||"")}</span>`}
   ${body}
   <p class="note" style="margin:14px 0 30px">＋ 加入複習：今天就會出現在複習裡；之後的進度不會再把它當新字。點字可以看例句、出題重點和編輯。</p></div>`;
  const qi=$("#brQ");let tq=null;qi.oninput=()=>{clearTimeout(tq);tq=setTimeout(()=>{BR.q=qi.value;BR.open=null;viewBrowse();const n=$("#brQ");n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
  $$("[data-day]").forEach(b=>b.onclick=()=>{BR.day=+b.dataset.day;BR.open=null;BR.edit=null;brStop();viewBrowse()});
  $$("[data-tab]").forEach(b=>b.onclick=()=>{BR.tab=b.dataset.tab;BR.open=null;BR.edit=null;brStop();viewBrowse()});
  $$("[data-part]").forEach(b=>b.onclick=()=>{BR.part=b.dataset.part;viewBrowse()});
  const st=$("#brStar");if(st)st.onclick=()=>{BR.star=!BR.star;viewBrowse()};
  const ss=$("#brSt");if(ss)ss.onchange=e=>{BR.st=e.target.value;viewBrowse()};
  const hz=$("#brHide");if(hz)hz.onchange=e=>{BR.hideZh=e.target.checked;viewBrowse()};
  const parse=k=>{const [d,n]=k.split(":");return {day:+d,n:n[0]==="f"?n:+n}};
  const wOf=k=>{const {day,n}=parse(k);return {day,w:bkDay(day).words.find(x=>x.n===n)}};
  $$("[data-open]").forEach(b=>b.onclick=()=>{const k=b.dataset.open;BR.open=BR.open===k?null:k;BR.edit=null;brRedraw(k)});
  $$("[data-say]").forEach(b=>b.onclick=()=>{const {day,w}=wOf(b.dataset.say);brStop();bkSay(day,w)});
  $$("[data-ex]").forEach(b=>b.onclick=()=>{const [d,n,i]=b.dataset.ex.split(":");const w=bkDay(+d).words.find(x=>x.n===+n);brStop();bkSayEx(+d,w,+i)});
  $$(".bkw").forEach(el=>el.onclick=e=>{e.stopPropagation();bkWordPop(el)});
  $$("[data-add]").forEach(b=>b.onclick=()=>{const {day,w}=wOf(b.dataset.add);const c=bkMakeCard(day,w);c.due=today();saveCards();bkBadge();toast(`已加入複習：${w.w}`);brRedraw(b.dataset.add)});
  $$("[data-fsay]").forEach(b=>b.onclick=()=>{const {day,n}=parse(b.dataset.fsay);const w=bkFullWord(day,+n.slice(1));brStop();bkSay(day,w,true)});
  $$("[data-fadd]").forEach(b=>b.onclick=()=>{const {day,n}=parse(b.dataset.fadd);const c=bkMakeFullCard(day,+n.slice(1));bkBadge();toast(`已加入複習：${c.w}`);brRedraw(b.dataset.fadd)});
  $$("[data-ok]").forEach(b=>b.onclick=()=>{const k=b.dataset.ok;const e=bkEd[k]||{};e.ok=true;bkEd[k]=e;DB.set("bk.edit",bkEd);toast("已確認");viewBrowse()});
  $$("[data-edit]").forEach(b=>b.onclick=()=>{BR.edit=b.dataset.edit;brRedraw(BR.edit)});
  $$("[data-gplay]").forEach(b=>b.onclick=()=>{const g=b.dataset.gplay;if(BR.play&&BR.play.g===g&&BR.play.day===BR.day){brStop();viewBrowse();return}brPlayGroup(BR.day,g)});
  const es=$("#eSave");if(es){const {day,w}=wOf(BR.edit);const o=w._o||w;
    es.onclick=()=>{const e=Object.assign({},bkEd[BR.edit]||{});const v=id=>$("#"+id).value.trim();
      const set=(k,val,orig)=>{if(val!==orig)e[k]=val;else delete e[k]};
      set("zh",v("eZh"),o.zh);set("pos",v("ePos"),o.pos);set("ipa",v("eIpa"),o.ipa||"");
      const tip=v("eTip").split("\n").map(x=>x.trim()).filter(Boolean);if(tip.join("\n")!==o.tip.join("\n"))e.tip=tip;else delete e.tip;
      const ex=(w.ex||[]).map((x,i)=>{const en=v("eEn"+i),zh=v("eExZh"+i);const y={};if(en!==o.ex[i].en)y.en=en;if(zh!==o.ex[i].zh)y.zh=zh;return Object.keys(y).length?y:null});
      if(ex.some(Boolean))e.ex=ex;else delete e.ex;
      bkSaveEdit(day,w.n,Object.keys(e).length?e:null);
      const c=bkCardOf(day,w.n);if(c){c.zh=w.zh;c.pos=w.pos;c.ipa=w.ipa||"";c.ex=(w.ex[0]||{}).en||"";saveCards()}
      BR.edit=null;toast("已儲存（重新下載內容也會保留）");brRedraw(BR.open)};
    $("#eCancel").onclick=()=>{BR.edit=null;brRedraw(BR.open)};
    const er=$("#eReset");if(er)er.onclick=()=>{if(!confirm("還原成原本的內容？你改過的地方會清掉。"))return;const e=bkEd[BR.edit];bkSaveEdit(day,w.n,e&&e.ok?{ok:true}:null);
      const c=bkCardOf(day,w.n);if(c){c.zh=w.zh;c.pos=w.pos;c.ipa=w.ipa||"";saveCards()}BR.edit=null;brRedraw(BR.open)}}}
function brRedraw(k){const y=window.scrollY;viewBrowse();window.scrollTo(0,y)}

/* 聽這一組: one continuous range of the MP3 (US, UK, 中文 for every word), so it keeps going with the screen locked */
function brPlayGroup(day,g){const its=bkFullItems(day).filter(x=>x.g===g);if(!its.length)return;const p=bkFullPath(day);
  if(!p){toast("這個 Day 還沒有原音");return}
  const a=its[0].it.t[0],b=its[its.length-1].it.tZh[1];
  const go=u=>{brStop();BR.play={day,g,items:its,cur:null};bkPlayRange(u,a,b);BR.play.iv=setInterval(brTick,250);bkAu.addEventListener("timeupdate",brTick);viewBrowse()};
  const u=bkUrls[p];if(u){go(u);return}
  toast("下載原音中…");bkUrl(p).then(v=>{if(v)toast("原音準備好了，請再按一次");else toast("沒有網路，原音還沒存到手機")})}
function brTick(){const P=BR.play;if(!P)return;
  const t=bkAu.currentTime;const x=P.items.find(x=>t>=x.it.t[0]-0.3&&t<x.it.tZh[1]+0.3);const k=x?bkEdKey(P.day,"f"+x.i):null;
  if(k!==P.cur){P.cur=k;$$(".brow").forEach(el=>el.classList.toggle("on",el.dataset.k===k));const el=k&&$(`.brow[data-k="${k}"]`);if(el)el.scrollIntoView({block:"center",behavior:"smooth"})}
  if(!bkEnd){brStop();if(location.hash==="#/browse")brRedraw()}}
function brStop(){if(!BR.play)return;clearInterval(BR.play.iv);bkAu.removeEventListener("timeupdate",brTick);BR.play=null;bkStopClip()}

if(BETA){
  route(/^\/browse$/,(...a)=>{if(!bkOn()){go("#/");return}return viewBrowse(...a)},{nav:"book"});
}
