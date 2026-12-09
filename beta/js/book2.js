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
function bkUnsure(day,w){if(!BETA)return [];if(bkEd[bkEdKey(day,w.n)]&&bkEd[bkEdKey(day,w.n)].ok)return [];const r=[];
  const us=Array.isArray(w.unsure)?w.unsure:w.unsure?[w.unsure]:[];for(const x of us)r.push(String(x));if(w.tNote)r.push("單字的原音時間由程式比對，可能要微調");
  (w.ex||[]).forEach((x,i)=>{if(x.tNote)r.push(`第 ${i+1} 個例句的原音時間由程式比對，可能要微調`)});return r}
const bkFullUnsure=(day,i,it)=>BETA&&it.tNote&&!(bkEd[bkEdKey(day,"f"+i)]||{}).ok?["原音時間由程式比對，可能要微調"]:[];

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
  return `<div class="box bkstory"><span class="small muted">Day ${D.day}・${esc(D.title||"")}</span><b style="font-size:calc(17px*var(--fs))">${esc(D.storyTitle||"單字小故事")}</b>
   <p>${parts.map((p,i)=>i%2?`<span class="bkw bkst en" data-w="${esc(p)}">${esc(p)}</span>`:esc(p)).join("")}</p></div>`}
function viewStory(s,onGo,back){document.body.classList.add("full");cleanup=()=>{try{hideTip()}catch(e){}};
  const Ds=s.days.map(bkDay).filter(D=>D&&D.story);
  if(!Ds.length){onGo();return}
  V().innerHTML=`<div class="wrap rv"><div class="topbar"><a class="back" href="${back}" aria-label="結束">${ICON.close}</a><div style="flex:1"><b style="font-size:calc(13px*var(--fs))">今天・單字小故事</b></div></div>
   <p class="small muted" style="margin:4px 0 10px">先讀一段小故事暖身。<span class="bkst">綠色的字</span>是這個 Day 的單字，點一下可以看意思和聽發音。</p>
   ${Ds.map(bkStoryHtml).join("")}
   <button class="btn block" id="stGo" style="margin:14px 0 30px">開始學新字 ›</button></div>`;
  $$(".bkw").forEach(el=>el.onclick=e=>{e.stopPropagation();bkWordPop(el)});
  $("#stGo").onclick=()=>{try{hideTip()}catch(e){}onGo()}}

/* ---------- 瀏覽頁 (UI 規畫第 9、10 張): #/browse = 選 Day，#/browse/N = 那個 Day ---------- */
const BR={shown:new Set(),day:0,tab:"main",part:"all",star:false,st:"all",q:"",open:null,edit:null,hideZh:false,play:null,ans:false};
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
const brDue=c=>{if(!c.due)return "";const n=daysBetween(today(),c.due);return n<=0?"今天複習":n===1?"明天":`${n} 天後`};
/* 狀態那一行：學習中・明天／今天新字／第二輪才學／還沒學 */
function brStLine(day,w){const c=bkCardOf(day,w.n);
  if(c)return `${(c.step||0)>=3?"熟了":"學習中"}${brDue(c)?"・"+brDue(c):""}`;
  if(w.part==="full")return "還沒學";
  const s=bkCur();if(s.days.includes(day)&&bkNewWords(s).some(x=>x.day===day&&x.w.n===w.n))return "今天新字";
  if(!s.st.cards.includes(w.part)){const st=bkStages().find(x=>x.cards.includes(w.part));if(st)return `${st.name||"之後"}才學`}
  return "還沒學"}
function brLearned(day){const D=bkDay(day);return D?D.words.filter(w=>bkCardOf(day,w.n)).length:0}
function brMainRow(r,showDay){const {day,w}=r;const k=bkEdKey(day,w.n);const open=BR.open===k;const un=bkUnsure(day,w);const c=bkCardOf(day,w.n);
  const head=`<div class="brow ${open?"open":""}" data-k="${k}">
   <button class="brmain" data-open="${k}" aria-expanded="${open}"><span class="t"><span><b class="en brw">${esc(w.w)}</b> <span class="brpart">${w.part==="56"?"●":"○"}${w.star?" "+"★".repeat(w.star):""}</span>${showDay?` <span class="wbtag">Day ${day}</span>`:""}</span><span class="brzh">${esc(w.pos||"")} <span class="zh ${BR.shown.has(k)?"shown":""}" data-zh="${k}">${esc(w.zh)}</span></span>
    <span class="brsl">${brStLine(day,w)}${un.length?`・<span class="brunt">${un[0].includes("原音")?"原音時間待確認":"待確認"}</span>`:""}</span></span></button>
   <button class="brbtn" data-say="${k}" aria-label="播放 ${esc(w.w)}">${ICON.spk}</button>
   ${c?"":`<button class="brbtn" data-add="${k}" aria-label="加入複習">＋</button>`}</div>`;
  if(!open)return head;
  if(BR.edit===k)return head+brEditForm(day,w);
  return head+`<div class="brdet">
   ${w.ipa?`<span class="small muted">[${esc(w.ipa)}]${w.ipaUK?`　英 [${esc(w.ipaUK)}]`:""}</span>`:""}
   ${(w.ex||[]).map((x,i)=>`<div class="bkex"><button class="icon" data-ex="${k}:${i}" aria-label="唸例句">${ICON.spk}</button><span><i class="en">${bkWrapEn(x.en)}</i><br><span class="small muted">${esc(x.zh)}</span></span></div>`).join("")}
   ${bkRelHtml(w.rel)}${bkTipHtml(w.tip)}
   ${un.length?`<div class="brnote"><b>待確認</b>${un.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:""}
   <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="mini" data-edit="${k}">${ICON.edit} 編輯</button>${bkEdited(day,w.n)?`<span class="small muted">已改過</span>`:""}</div></div>`}
function brEditForm(day,w){const o=w._o||w;const f=(id,lab,v,big)=>`<label class="small">${lab}${big?`<textarea id="${id}" class="inp" rows="3">${esc(v)}</textarea>`:`<input id="${id}" class="inp" value="${esc(v)}">`}</label>`;
  return `<div class="brdet bredit">
   ${f("eZh","中文",w.zh)}${f("ePos","詞性",w.pos||"")}${f("eIpa","音標",w.ipa||"")}
   ${(w.ex||[]).map((x,i)=>f("eEn"+i,`例句 ${i+1}`,x.en,true)+f("eExZh"+i,`例句 ${i+1} 中譯`,x.zh)).join("")}
   ${f("eTip","出題重點（一行一則）",(w.tip||[]).join("\n"),true)}
   <span class="small muted">原本：${esc(o.zh)}</span>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="eSave">儲存</button><button class="ghost" id="eCancel">取消</button>${bkEdited(day,w.n)?`<button class="ghost danger" id="eReset">還原原本內容</button>`:""}</div></div>`}
function brFullRow(r,showDay){const {day,i,it}=r;const k=bkEdKey(day,"f"+i);const un=bkFullUnsure(day,i,it);const c=bkCardOf(day,"f"+i);
  return `<div class="brow ${BR.play&&BR.play.cur===k?"on":""}" data-k="${k}">
   <button class="brmain" data-open="${k}"><span class="t"><span><b class="en brw">${esc(it.w)}</b>${showDay?` <span class="wbtag">Day ${day}</span>`:""}</span><span class="brzh">${esc(it.pos)} <span class="zh ${BR.shown.has(k)?"shown":""}" data-zh="${k}">${esc(it.zh)}</span></span>
    <span class="brsl">${c?`${(c.step||0)>=3?"熟了":"學習中"}${brDue(c)?"・"+brDue(c):""}`:"還沒學"}${un.length?`・<span class="brunt">原音時間待確認</span>`:""}</span></span></button>
   <button class="brbtn" data-fsay="${k}" aria-label="播放 ${esc(it.w)}">${ICON.spk}</button>
   ${c?"":`<button class="brbtn" data-fadd="${k}" aria-label="加入複習">＋</button>`}</div>
   ${BR.open===k&&un.length?`<div class="brdet"><div class="brnote"><b>待確認</b>${un.map(x=>`<span>${esc(x)}</span>`).join("")}</div></div>`:""}`}

/* 第 9 張：選 Day */
function viewBrowse(){cleanup=()=>{brStop()};document.body.classList.remove("full");
  const days=brDays();const learned=cards.filter(x=>x.kind==="book"&&x.bk&&typeof x.bk.n==="number").length;
  const meta=Object.fromEntries((bkBook&&bkBook.days||[]).map(x=>[x.day,x]));const N=(bkBook&&bkBook.dayCount)||30;
  const tests=(bkBook&&bkBook.tests)||[];const q=BR.q.trim();
  let body;
  if(q){const r=brSearch(q);
    body=`<p class="small muted" style="margin:4px 2px 6px">在 Day ${days[0]}–${days[days.length-1]} 找到 ${r.main.length+r.full.length} 個</p>
     ${r.main.length?`<b class="brgh">主題單字 ${r.main.length}</b><div class="brlist">${r.main.slice(0,80).map(x=>brMainRow(x,true)).join("")}</div>`:""}
     ${r.full.length?`<b class="brgh">${esc(BK.fullName)} ${r.full.length}</b><div class="brlist">${r.full.slice(0,80).map(x=>brFullRow(x,true)).join("")}</div>`:""}`}
  else{let g="";
    for(let d=1;d<=N;d++){const D=bkDay(d);const t=(D&&D.title)||(meta[d]&&meta[d].title)||"";
      if(D){const n=D.words.length,l=brLearned(d);const cur=bkCur().days.includes(d);
        g+=`<a class="brday ${cur?"cur":""}" href="#/browse/${d}"><b>Day ${d}</b><span class="brdt">${esc(t)}</span><span class="brpb"><i style="width:${Math.round(l/n*100)}%"></i></span><span class="brdn">已學 ${l} / ${n}</span></a>`}
      else g+=`<div class="brday off"><b>Day ${d}</b><span class="brdt">${esc(t)}</span><span class="brdn">還沒加入</span></div>`;
      const ts=tests.find(x=>x.after===d);if(ts)g+=`<div class="brtest"><span>${esc(ts.title)}（讀完 Day ${d} 後）</span><span>記錄分數・之後開放</span></div>`}
    body=`<div class="brgrid">${g}</div>`}
  V().innerHTML=`<div class="wrap" style="max-width:640px">
   <header class="brhead"><a class="back" href="#/book" aria-label="回書本">${ICON.back}</a><h1>書本 ${BTAG}</h1></header>
   <span class="small muted">${esc(BK.name)}・已學 ${learned} / ${BK.total}</span>
   <a class="brplan" href="#/settings" id="brPlan"><span>進度計畫</span><span class="muted">${esc(bkPlanShort())}・第 ${Math.min(BK.days,bkPlan.step+(bkPlan.last===today()?0:1))} / ${BK.days} 天 ›</span></a>
   <label class="brsearch">${'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'}<input id="brQ" type="search" placeholder="搜尋所有 Day 的單字（英文或中文）" value="${esc(BR.q)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
   ${body}<div style="height:30px"></div></div>`;
  const qi=$("#brQ");let tq=null;qi.oninput=()=>{clearTimeout(tq);tq=setTimeout(()=>{BR.q=qi.value;BR.open=null;viewBrowse();const n=$("#brQ");n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
  $("#brPlan").onclick=()=>setTimeout(()=>{const f=$("#bkFold");if(f){f.open=true;f.scrollIntoView({block:"start"})}},60);
  brBind()}

/* 第 10 張：一個 Day */
function viewBrowseDay(n){cleanup=()=>{brStop()};document.body.classList.remove("full");
  const day=+n;const D=bkDay(day);if(!D){go("#/browse");return}
  if(BR.day!==day){BR.shown.clear();BR.day=day;BR.open=null;BR.edit=null;BR.st="all";BR.part="all";BR.star=false;BR.ans=false}
  const tabs=[["story","小故事"],["main","主題單字"],["checkup","Checkup"],["full",BK.fullName.replace(/^多益/,"")]];
  let body="";
  if(BR.tab==="story")body=bkStoryHtml(D)||`<div class="box empty">這個 Day 沒有小故事</div>`;
  else if(BR.tab==="checkup")body=brCheckup(D);
  else if(BR.tab==="full"){const all=brFullRows(day);const groups=[...new Set(all.map(x=>x.g))];const unN=bkFullItems(day).filter(x=>bkFullUnsure(day,x.i,x.it).length).length;
    body=!bkFullItems(day).length?`<div class="box empty">這個 Day 的${esc(BK.fullName)}還沒加入</div>`:
     brUnBar(unN)+`<div class="brhz"><span class="small muted">先想意思，再點模糊的中文看答案</span><button class="chip ${BR.hideZh?"on":""}" id="hz" aria-pressed="${BR.hideZh}">遮住中文</button></div>`+
     groups.map(g=>{const rs=all.filter(x=>x.g===g);const playing=BR.play&&BR.play.g===g&&BR.play.day===day;
      return `<div class="brgrp"><b class="brgh">${esc(g)} <span class="small muted">${rs.length} 個</span></b><button class="mini" data-gplay="${esc(g)}">${playing?ICON.stop+" 停止":ICON.play+" 聽這一組"}</button></div><div class="brlist ${BR.hideZh?"hidezh":""}">${rs.map(x=>brFullRow(x)).join("")}</div>`}).join("")+
     (all.length?"":`<div class="box empty small">沒有符合的字</div>`)}
  else{const rows=brMainRows(day);const unN=D.words.filter(w=>bkUnsure(day,w).length).length;
    const chip=(on,attr,l)=>`<button class="chip ${on?"on":""}" ${attr} aria-pressed="${on}">${l}</button>`;
    body=`<div class="chips brchips" role="group" aria-label="篩選">${chip(BR.part==="all"&&!BR.star&&BR.st==="all","data-fall","全部")}${chip(BR.part==="56","data-part=\"56\"","● Part 5/6")}${chip(BR.part==="7","data-part=\"7\"","○ Part 7")}${chip(BR.star,"id=\"brStar\"","★ 常考")}${chip(BR.st==="new","data-st=\"new\"","還沒學")}${chip(BR.st==="learning","data-st=\"learning\"","學習中")}${chip(BR.st==="known","data-st=\"known\"","熟了")}</div>
     ${brUnBar(unN)}${BR.st==="unsure"&&(D.unsure||[]).length?`<div class="brnote" style="margin-bottom:8px"><b>這個 Day 整體</b>${D.unsure.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`:""}
     <div class="brhz"><span class="small muted">先想意思，再點模糊的中文看答案</span><button class="chip ${BR.hideZh?"on":""}" id="hz" aria-pressed="${BR.hideZh}">遮住中文</button></div>
     <div class="brlist ${BR.hideZh?"hidezh":""}">${rows.length?rows.map(x=>brMainRow(x)).join(""):`<div class="empty small">沒有符合的字</div>`}</div>`}
  V().innerHTML=`<div class="wrap" style="max-width:640px">
   <header class="brhead"><a class="back" href="#/browse" aria-label="回選 Day">${ICON.back}</a><div style="flex:1"><h1>Day ${day}・${esc(D.title||"")}</h1><span class="small muted">${D.words.length} 個主題單字・已學 ${brLearned(day)}</span></div><button class="brplay" id="brPlayDay" aria-label="連續播 Day ${day}">${ICON.play}</button></header>
   <div class="brseg" role="tablist">${tabs.map(([v,l])=>`<button role="tab" aria-selected="${BR.tab===v}" class="${BR.tab===v?"on":""}" data-tab="${v}">${esc(l)}</button>`).join("")}</div>
   ${body}
   <p class="note" style="margin:14px 0 30px">${BR.tab==="main"||BR.tab==="full"?"點字可以看例句、出題重點和編輯。＋ 加入複習：今天就會出現在複習裡。":""}</p></div>`;
  $$("[data-tab]").forEach(b=>b.onclick=()=>{BR.tab=b.dataset.tab;BR.open=null;BR.edit=null;BR.st="all";brStop();viewBrowseDay(day)});
  $("#brPlayDay").onclick=()=>{brStop();const s=bkCur();PL.day=day;PL.scope="day";PL.ver=s.st.ver==="deep"?"deep":"basic";PL.started=false;plLoad(false);go("#/player")};
  const fa=$("[data-fall]");if(fa)fa.onclick=()=>{BR.part="all";BR.star=false;BR.st="all";viewBrowseDay(day)};
  $$("[data-part]").forEach(b=>b.onclick=()=>{BR.part=BR.part===b.dataset.part?"all":b.dataset.part;viewBrowseDay(day)});
  $$("[data-st]").forEach(b=>b.onclick=()=>{BR.st=BR.st===b.dataset.st?"all":b.dataset.st;viewBrowseDay(day)});
  const st=$("#brStar");if(st)st.onclick=()=>{BR.star=!BR.star;viewBrowseDay(day)};
  const ub=$("#brUn");if(ub)ub.onclick=()=>{BR.st=BR.st==="unsure"?"all":"unsure";viewBrowseDay(day)};
  const hz=$("#hz");if(hz)hz.onclick=()=>{BR.hideZh=!BR.hideZh;BR.shown.clear();brRedraw()};
  const ca=$("#ckAns");if(ca)ca.onclick=()=>{BR.ans=!BR.ans;brRedraw()};
  brBind()}
function brUnBar(n){if(!n&&BR.st!=="unsure")return "";
  return `<button class="brunbar" id="brUn"><span>${BR.st==="unsure"?`只看待確認的 ${n} 個`:`有 ${n} 個地方待確認，請對照書本`}</span><b>${BR.st==="unsure"?"顯示全部":"查看"}</b></button>`}
function brCheckup(D){const ck=D.checkup;if(!ck)return `<div class="box empty">這個 Day 還沒有 Daily Checkup</div>`;const A=BR.ans;
  const m=ck.match;let h=`<div class="box brck"><b>配對：選出意思相符的中文</b><ol>${m.items.map((w,i)=>`<li><span class="en">${esc(w)}</span>　${A?`<b class="okc">${esc(m.choices[m.ans[i]])}</b>`:"＿＿＿"}</li>`).join("")}</ol><span class="small muted">選項：${m.choices.map(esc).join("・")}</span></div>`;
  for(const f of ck.fill||[])h+=`<div class="box brck"><b>填空</b><span class="small muted">選項：<span class="en">${f.choices.map(esc).join("・")}</span></span><ol>${f.items.map(([s,a])=>`<li class="en">${esc(s).replace("___",A?`<b class="okc">${esc(f.choices[a])}</b>`:"＿＿＿")}</li>`).join("")}</ol></div>`;
  return h+`<button class="ghost block" id="ckAns">${A?"藏起答案":"看答案"}</button><p class="note">先看書上的題目自己作答，再按「看答案」對答案。之後會做成可以直接作答、記分數。</p>`}
function brBind(){const re=()=>brRedraw();
  /* 遮住中文 (same as the magazine word list): the Chinese is blurred; tapping it shows that one only */
  $$("[data-zh]").forEach(z=>z.addEventListener("click",e=>{if(!BR.hideZh||z.classList.contains("shown"))return;e.stopPropagation();e.preventDefault();z.classList.add("shown");BR.shown.add(z.dataset.zh)},true));
  const parse=k=>{const [d,n]=k.split(":");return {day:+d,n:n[0]==="f"?n:+n}};
  const wOf=k=>{const {day,n}=parse(k);return {day,w:bkDay(day).words.find(x=>x.n===n)}};
  $$("[data-open]").forEach(b=>b.onclick=()=>{const k=b.dataset.open;BR.open=BR.open===k?null:k;BR.edit=null;re()});
  $$("[data-say]").forEach(b=>b.onclick=()=>{const {day,w}=wOf(b.dataset.say);brStop();bkSay(day,w)});
  $$("[data-ex]").forEach(b=>b.onclick=()=>{const [d,n,i]=b.dataset.ex.split(":");const w=bkDay(+d).words.find(x=>x.n===+n);brStop();bkSayEx(+d,w,+i)});
  $$(".bkw").forEach(el=>el.onclick=e=>{e.stopPropagation();bkWordPop(el)});
  $$("[data-add]").forEach(b=>b.onclick=()=>{const {day,w}=wOf(b.dataset.add);const c=bkMakeCard(day,w);c.due=today();saveCards();bkBadge();toast(`已加入複習：${w.w}`);re()});
  $$("[data-fsay]").forEach(b=>b.onclick=()=>{const {day,n}=parse(b.dataset.fsay);const w=bkFullWord(day,+n.slice(1));brStop();bkSay(day,w,true)});
  $$("[data-fadd]").forEach(b=>b.onclick=()=>{const {day,n}=parse(b.dataset.fadd);const c=bkMakeFullCard(day,+n.slice(1));bkBadge();toast(`已加入複習：${c.w}`);re()});
  $$("[data-edit]").forEach(b=>b.onclick=()=>{BR.edit=b.dataset.edit;re()});
  $$("[data-gplay]").forEach(b=>b.onclick=()=>{const g=b.dataset.gplay;if(BR.play&&BR.play.g===g&&BR.play.day===BR.day){brStop();re();return}brPlayGroup(BR.day,g)});
  const es=$("#eSave");if(es){const {day,w}=wOf(BR.edit);const o=w._o||w;
    es.onclick=()=>{const e=Object.assign({},bkEd[BR.edit]||{});const v=id=>$("#"+id).value.trim();
      const set=(k,val,orig)=>{if(val!==orig)e[k]=val;else delete e[k]};
      set("zh",v("eZh"),o.zh);set("pos",v("ePos"),o.pos);set("ipa",v("eIpa"),o.ipa||"");
      const tip=v("eTip").split("\n").map(x=>x.trim()).filter(Boolean);if(tip.join("\n")!==o.tip.join("\n"))e.tip=tip;else delete e.tip;
      const ex=(w.ex||[]).map((x,i)=>{const en=v("eEn"+i),zh=v("eExZh"+i);const y={};if(en!==o.ex[i].en)y.en=en;if(zh!==o.ex[i].zh)y.zh=zh;return Object.keys(y).length?y:null});
      if(ex.some(Boolean))e.ex=ex;else delete e.ex;
      bkSaveEdit(day,w.n,Object.keys(e).length?e:null);
      const c=bkCardOf(day,w.n);if(c){c.zh=w.zh;c.pos=w.pos;c.ipa=w.ipa||"";c.ex=(w.ex[0]||{}).en||"";saveCards()}
      BR.edit=null;toast("已儲存（重新下載內容也會保留）");re()};
    $("#eCancel").onclick=()=>{BR.edit=null;re()};
    const er=$("#eReset");if(er)er.onclick=()=>{if(!confirm("還原成原本的內容？你改過的地方會清掉。"))return;const e=bkEd[BR.edit];bkSaveEdit(day,w.n,e&&e.ok?{ok:true}:null);
      const c=bkCardOf(day,w.n);if(c){c.zh=w.zh;c.pos=w.pos;c.ipa=w.ipa||"";saveCards()}BR.edit=null;re()}}}
function brRedraw(){const y=window.scrollY;const m=location.hash.match(/^#\/browse\/(\d+)/);if(m)viewBrowseDay(m[1]);else viewBrowse();window.scrollTo(0,y)}

/* 聽這一組: one continuous range of the MP3 (US, UK, 中文 for every word), so it keeps going with the screen locked */
function brPlayGroup(day,g){const its=bkFullItems(day).filter(x=>x.g===g);if(!its.length)return;const p=bkFullPath(day);
  if(!p){toast("這個 Day 還沒有原音");return}
  const a=its[0].it.t[0],b=its[its.length-1].it.tZh[1];
  const go=u=>{brStop();BR.play={day,g,items:its,cur:null};bkPlayRange(u,a,b);BR.play.iv=setInterval(brTick,250);bkAu.addEventListener("timeupdate",brTick);brRedraw()};
  const u=bkUrls[p];if(u){go(u);return}
  toast("下載原音中…");bkUrl(p).then(v=>{if(v)toast("原音準備好了，請再按一次");else toast("沒有網路，原音還沒存到手機")})}
function brTick(){const P=BR.play;if(!P)return;
  const t=bkAu.currentTime;const x=P.items.find(x=>t>=x.it.t[0]-0.3&&t<x.it.tZh[1]+0.3);const k=x?bkEdKey(P.day,"f"+x.i):null;
  if(k!==P.cur){P.cur=k;$$(".brow").forEach(el=>el.classList.toggle("on",el.dataset.k===k));const el=k&&$(`.brow[data-k="${k}"]`);if(el)el.scrollIntoView({block:"center",behavior:"smooth"})}
  if(!bkEnd){brStop();if(location.hash.startsWith("#/browse"))brRedraw()}}
function brStop(){if(!BR.play)return;clearInterval(BR.play.iv);bkAu.removeEventListener("timeupdate",brTick);BR.play=null;bkStopClip()}

if(BETA){
  route(/^\/browse$/,(...a)=>{if(!bkOn()){go("#/");return}return viewBrowse(...a)},{nav:"book"});
  route(/^\/browse\/(\d+)$/,(...a)=>{if(!bkOn()){go("#/");return}return viewBrowseDay(...a)},{nav:"book"});
}
