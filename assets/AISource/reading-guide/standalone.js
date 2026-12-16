/* ============================================================
   如何读论文 · 独立交互课件（全宽页 / standalone）
   数据/素材源自 Moonlight 原课程；本站为学习目的整理还原。
   ============================================================ */
const AV = new URL(import.meta.url).searchParams.get('v') || '';
const VS = (p) => p + (AV ? '?v=' + AV : '');
const ROOT = '/assets/AISource/reading-guide/';
const app = document.getElementById('rg-app');
let LANG = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';

const I18N = {
  zh: { brand:'如何读论文', sub:'交互课件 · 6 课 11 节', choose:'选择课程',
    next:'下一步', prev:'上一步', guide:'Moonlight', me:'我', step:'进度',
    drag:'拖动论文页可上下移动 · 滚轮缩放', source:'内容整理自 Moonlight',
    replay:'重学本课', nextLesson:'下一讲 →', quizHint:'选择一个答案',
    correct:'答对了', wrong:'再想想', terms:'学到的术语', hint:'点「下一步」跟着学',
    zoomIn:'放大', zoomOut:'缩小', reset:'复位' },
  en: { brand:'How to Read Papers', sub:'Interactive course · 6 lessons', choose:'Choose lesson',
    next:'Next', prev:'Previous', guide:'Moonlight', me:'Me', step:'Progress',
    drag:'Drag the paper to pan · scroll to zoom', source:'Content adapted from Moonlight',
    replay:'Replay lesson', nextLesson:'Next lesson →', quizHint:'Choose an answer',
    correct:'Correct', wrong:'Not quite — try again', terms:'Key terms', hint:'Click Next to follow along',
    zoomIn:'Zoom in', zoomOut:'Zoom out', reset:'Reset' },
};
let T = I18N[LANG];

let course=null, paperHTML={zh:'',en:''}, charMap={};
let lessonIdx=0, stepIdx=0;
let videoEl=null, videoRaf=null;
// 论文相机状态（可拖动/缩放）
let cam = { x:0, y:0, scale:1 };
let dragging=false, dragStart=null;

/* ---------- 工具 ---------- */
const esc=(s)=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(s){
  if(s==null) return '';
  let out=esc(s).replace(/\*([^*]+)\*/g,'<em>$1</em>');
  return out;
}

/* ---------- 加载 ---------- */
async function load(){
  const [cZ,cE,pZ,pE,ch]=await Promise.all([
    fetch(VS(ROOT+'data/course-zh.json')).then(r=>r.json()),
    fetch(VS(ROOT+'data/course-en.json')).then(r=>r.json()),
    fetch(ROOT+'data/paper-zh.html').then(r=>r.text()),
    fetch(ROOT+'data/paper-en.html').then(r=>r.text()),
    fetch(ROOT+'data/characters.json').then(r=>r.json()),
  ]);
  window.__course={zh:cZ,en:cE};
  course=window.__course[LANG]; paperHTML={zh:pZ,en:pE}; charMap=ch;
  renderShell(); goLesson(0,0);
}

/* ---------- 外壳（三行布局） ---------- */
function renderShell(){
  document.body.classList.toggle('dark', false);
  app.innerHTML=`
    <div class="rg-top">
      <span class="rg-brand">${T.brand}<small>${T.sub}</small></span>
      <select id="rg-select" aria-label="${T.choose}"></select>
      <button class="rg-btn" id="rg-theme">◐</button>
      <button class="rg-btn" id="rg-lang">${LANG==='zh'?'EN':'中文'}</button>
      <a class="rg-btn" href="/tools/reading-guide/">↩ ${LANG==='zh'?'返回博客':'Back'}</a>
    </div>
    <div class="rg-progress"><span id="rg-pos">1 / 1</span>
      <div class="rg-progress-track"><div class="rg-progress-fill" id="rg-fill"></div></div>
      <span id="rg-lesson-title"></span></div>
    <div class="rg-chips" id="rg-chips"></div>
    <div id="rg-main"></div>
    <p class="rg-foot">${T.source} · <a href="${LANG==='zh'?'https://www.themoonlight.io/zh/reading-guide':'https://www.themoonlight.io/en/reading-guide'}" target="_blank" rel="noopener">themoonlight.io ↗</a></p>
  `;
  course.lessons.forEach((l,i)=>{
    const o=document.createElement('option'); o.value=i; o.textContent=`${l.no} · ${l.title}`;
    document.getElementById('rg-select').appendChild(o);
  });
  document.getElementById('rg-select').onchange=e=>goLesson(+e.target.value,0);
  document.getElementById('rg-lang').onclick=()=>{
    LANG=LANG==='zh'?'en':'zh'; T=I18N[LANG]; course=window.__course[LANG];
    document.body.classList.remove('dark'); renderShell(); goLesson(lessonIdx,stepIdx);
    history.replaceState(null,'',location.pathname+'?lang='+LANG);
  };
  document.getElementById('rg-theme').onclick=()=>document.body.classList.toggle('dark');
  document.addEventListener('keydown',onKey);
}
function onKey(e){
  if(['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if(e.key==='ArrowRight'){e.preventDefault();step(1);}
  else if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}
}
function buildStage(){
  document.getElementById('rg-main').innerHTML=`
    <div class="rg-reader" id="rg-reader">
      <div class="rg-viewer-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
        <span class="fname">Attention Is All You Need.pdf</span>
        <span class="zoom"><button id="rg-zout" title="${T.zoomOut}">−</button><button id="rg-zreset" title="${T.reset}">⤢</button><button id="rg-zin" title="${T.zoomIn}">+</button></span>
      </div>
      <div class="rg-viewport" id="rg-viewport"><div id="rg-paper"></div></div>
      <div class="rg-paper-hint">${T.drag}</div>
    </div>
    <div class="rg-stage-bottom">
      <div class="rg-me-fixed" id="rg-me-fixed"></div>
      <div class="rg-actor-zone" id="rg-actor-zone"></div>
      <div class="rg-navpad" id="rg-navpad">
        <div class="rg-pad-grid">
          <button class="rg-pad-up" data-pan="up" aria-label="up">▲</button>
          <button class="rg-pad-left" data-pan="left" aria-label="left">◀</button>
          <button class="rg-pad-down" data-pan="down" aria-label="down">▼</button>
          <button class="rg-pad-right" data-pan="right" aria-label="right">▶</button>
        </div>
        <div class="rg-pad-tip">${LANG==='zh'?'用键盘方向键翻页':'Use arrow keys to navigate'}</div>
      </div>
    </div>
    <div class="rg-controls">
      <button class="rg-btn" id="rg-prev">← ${T.prev}</button>
      <button class="rg-btn rg-btn-primary" id="rg-next">${T.next} →</button>
      <span class="rg-pos" id="rg-stepno"></span>
    </div>`;
  document.getElementById('rg-prev').onclick=()=>step(-1);
  document.getElementById('rg-next').onclick=()=>step(1);
  document.getElementById('rg-zin').onclick=()=>zoomBy(1.2);
  document.getElementById('rg-zout').onclick=()=>zoomBy(1/1.2);
  document.getElementById('rg-zreset').onclick=()=>renderStep();
  document.querySelectorAll('#rg-navpad button').forEach(b=>{
    b.onclick=()=>pan(b.dataset.pan);
  });
  setupDrag();
}
/* 方向键平移论文 */
function pan(dir){
  const d=90, s=cam.scale;
  if(dir==='up') cam.y+=d; else if(dir==='down') cam.y-=d;
  else if(dir==='left') cam.x+=d; else if(dir==='right') cam.x-=d;
  applyCam(false);
}

/* ---------- 论文页拖动 / 滚轮缩放 ---------- */
function setupDrag(){
  const vp=document.getElementById('rg-viewport');
  if(!vp) return;
  vp.onpointerdown=(e)=>{
    dragging=true; dragStart={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y};
    vp.classList.add('dragging'); vp.setPointerCapture(e.pointerId);
    const layer=vp.querySelector('.lesson_camera__PmkKC'); if(layer) layer.classList.add('no-anim');
  };
  vp.onpointermove=(e)=>{
    if(!dragging||!dragStart) return;
    cam.x=dragStart.cx+(e.clientX-dragStart.x);
    cam.y=dragStart.cy+(e.clientY-dragStart.y);
    applyCam(true);
  };
  const end=()=>{dragging=false;dragStart=null;vp.classList.remove('dragging');};
  vp.onpointerup=end; vp.onpointercancel=end;
  vp.onwheel=(e)=>{
    e.preventDefault();
    const vpRect=vp.getBoundingClientRect();
    const mx=e.clientX-vpRect.left, my=e.clientY-vpRect.top;
    zoomAt(mx,my, e.deltaY<0?1.12:1/1.12);
  };
}
function applyCam(instant){
  const layer=document.querySelector('#rg-paper .lesson_camera__PmkKC');
  if(!layer) return;
  layer.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.scale})`;
  if(instant) layer.classList.add('no-anim');
}
function zoomBy(f){
  const vp=document.getElementById('rg-viewport');
  zoomAt(vp.clientWidth/2, vp.clientHeight/2, f);
}
function zoomAt(mx,my,f){
  const old=cam.scale, nw=Math.min(5,Math.max(0.5,old*f));
  cam.x=mx-(mx-cam.x)*(nw/old); cam.y=my-(my-cam.y)*(nw/old); cam.scale=nw;
  applyCam(true);
}

/* ---------- 导航 ---------- */
function goLesson(i,s){ stopVideo(); lessonIdx=i; stepIdx=s;
  document.getElementById('rg-select').value=i; renderStep(); }
function step(d){
  const steps=course.lessons[lessonIdx].steps, n=stepIdx+d;
  if(n<0) return;
  if(n>=steps.length){
    if(lessonIdx<course.lessons.length-1) goLesson(lessonIdx+1,0);
    return;
  }
  stepIdx=n; renderStep();
}

let prevKey=null;   // 记录上一步 kind|lesson，判断是否复用 DOM
function renderStep(){
  const L=course.lessons[lessonIdx], s=L.steps[stepIdx];
  const key=s.kind+'|'+lessonIdx;
  const reuse = (prevKey===key && s.kind==='paper' && document.getElementById('rg-paper'));
  if(!reuse) buildStage();
  document.getElementById('rg-pos').textContent=`${stepIdx+1} / ${L.steps.length}`;
  document.getElementById('rg-stepno').textContent=`${T.step} ${stepIdx+1} / ${L.steps.length}`;
  document.getElementById('rg-fill').style.width=((stepIdx+1)/L.steps.length*100)+'%';
  document.getElementById('rg-lesson-title').textContent=`${L.no} · ${L.title}`;
  renderChips(L,s);
  renderCharacters(s);
  const main=document.getElementById('rg-main');
  const reader=main.querySelector('.rg-reader');
  if(s.kind==='paper' && s.hidden){
    // 开场特写：论文隐藏，角色放大居中对话
    reader.innerHTML=`<div class="rg-feature" id="rg-feature"></div>`;
    renderFeature(reader,s);
  }
  else if(s.kind==='paper' && reuse){
    // 论文页已存在：只更新高亮/圈注/相机，平滑过渡，不重建、不闪回
    updatePaper(reader,s,true);
  }
  else if(s.kind==='paper'){ renderPaper(reader,s,true); }
  else if(s.kind==='cover'){ reader.innerHTML=coverView(s,L); }
  else if(s.kind==='break'){ reader.innerHTML=`<div class="rg-break-stage">
      <div class="rg-break-bg"><div id="rg-paper">${paperHTML[LANG]}</div></div>
      <div class="rg-break-card"><div class="eyebrow">${esc(s.eyebrow||'')}</div><h2>${esc(s.title||'')}</h2><p>${fmt(s.body||'')}</p>
        <div class="rg-break-dots">● ○ ○</div></div>
    </div>`; }
  else if(s.kind==='quiz'){ reader.innerHTML=centerView(renderQuizInner(s)); bindQuiz(s); }
  else if(s.kind==='summary'){ reader.innerHTML=centerView(renderSummaryInner(s,L)); bindSummary(s,L); }
  else if(s.kind==='board'){ reader.innerHTML=`<div class="rg-board" style="border-radius:0">${renderBoard(L)}</div>`; }
  else if(s.kind==='study'){ reader.innerHTML=`<div class="rg-study${s.dark?' dark':''}" id="rg-study" data-token="${lessonIdx}:${stepIdx}"><div class="rg-study-loading">…</div></div>`; mountStudy(s); }
  else if(s.kind==='demo'){ reader.innerHTML=`<div class="rg-demo">${renderDemo(s)}</div>`; bindDemo(s); }
  else { renderPaper(reader,s,true); }
  prevKey=key;
}
/* 开场特写：论文隐藏，角色居中对话（气泡在头顶） */
function renderFeature(reader,s){
  const box=reader.querySelector('#rg-feature');
  if(!box) return;
  let mood='neutral', who='me';
  if(s.guide){ who='guide'; }
  else if(s.me&&typeof s.me==='object'){ mood=s.me.mood||'neutral'; }
  const text=s.guide || (typeof s.me==='string'?s.me:(s.me?.text||''));
  // 提到 Moonlight 的 me 步骤：兔子 + Orb 同框（原站 step6）
  const withOrb = who==='me' && /moonlight/i.test(text||'');
  if(who==='guide'){
    box.innerHTML=`<div class="rg-feature-actor">
      <div class="rg-bubble-wrap"><div class="rg-bubble guide">${fmt(text)}</div></div>
      ${orbSVG(true)}
    </div>`;
  }else{
    box.innerHTML=`<div class="rg-feature-actor${withOrb?' with-orb':''}">
      <div class="rg-bubble-wrap"><div class="rg-bubble me"><span class="who">${T.me}</span>${fmt(text)}</div></div>
      <div class="rg-feature-rabbit">${charSVG(mood)}</div>
      ${withOrb?`<div class="rg-feature-orb">${orbSVG(true)}</div>`:''}
    </div>`;
  }
}
function coverView(s,L){
  return `<div class="rg-cover">
    <div class="rg-cover-sheet"><div id="rg-paper">${paperHTML[LANG]}</div></div>
    <div class="rg-cover-text">
      <div class="eyebrow">如何读论文 · ${esc(L.no)} · AI · ${LANG==='zh'?'工学篇':'Engineering'}</div>
      <h1>${esc(s.title||L.title)}</h1>
      <div class="rg-cover-sub">${LANG==='zh'?'ATTENTION IS ALL YOU NEED · 约':'ATTENTION IS ALL YOU NEED · About'} ${esc(String(L.min).replace('约 ',''))}</div>
    </div></div>`;
}
function centerView(inner){ return `<div class="rg-center">${inner}</div>`; }

function renderChips(L,s){
  const box=document.getElementById('rg-chips'); box.innerHTML='';
  const seen=new Set();
  L.steps.forEach(x=>{ if(x.chip&&!seen.has(x.chip)){seen.add(x.chip);
    const b=document.createElement('span'); b.className='rg-chip'; b.textContent=x.chip;
    b.onclick=()=>{const idx=L.steps.findIndex(y=>y.chip===x.chip); if(idx>=0){stepIdx=idx;renderStep();}};
    box.appendChild(b);
  }});
}

/* ---------- 角色：左下固定兔子 + 浮动对话角色（Orb/兔子）+ 头顶气泡 ---------- */
function charSVG(key){
  const id=charMap[key]||charMap.neutral;
  return `<img class="rg-rabbit" src="${ROOT}characters/${id}.svg" alt="">`;
}
// Moonlight 引导者：紫色渐变 Orb + 两只白眼睛（含眨眼动画）
function orbSVG(big){
  return `<div class="rg-orb${big?' rg-orb-big':''}"><div class="rg-orb-face"><span class="rg-orb-eye"></span><span class="rg-orb-eye"></span></div></div>`;
}
function renderCharacters(s){
  const fixed=document.getElementById('rg-me-fixed');
  const zone=document.getElementById('rg-actor-zone');
  if(!fixed||!zone) return;
  // 左下固定兔子：表情跟随 me.mood
  let mood='neutral';
  if(s.me&&typeof s.me==='object'&&s.me.mood) mood=s.me.mood;
  fixed.innerHTML=charSVG(mood);

  // 浮动对话角色：气泡在角色头顶；guide=Orb+黑气泡，me=兔子+白气泡
  let html='';
  if(s.guide){
    const onPaper=!!s.guideOnPaper;
    html=`<div class="rg-actor actor-guide${onPaper?' on-paper':''}">
      <div class="rg-bubble-wrap"><div class="rg-bubble guide">${fmt(s.guide)}</div></div>
      ${orbSVG()}
    </div>`;
  } else if(s.me){
    const text=typeof s.me==='string'?s.me:(s.me.text||'');
    const m=typeof s.me==='object'?(s.me.mood||'neutral'):'neutral';
    html=`<div class="rg-actor actor-me">
      <div class="rg-bubble-wrap"><div class="rg-bubble me"><span class="who">${T.me}</span>${fmt(text)}</div></div>
      ${charSVG(m)}
    </div>`;
  }
  zone.innerHTML=html;
}

/* ---------- 论文页渲染（含聚焦/高亮/圈注） ---------- */
function renderPaper(reader,s){
  reader.innerHTML=`
    <div class="rg-viewer-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
      <span class="fname">Attention Is All You Need.pdf</span>
      <span class="zoom"><button id="rg-zout">−</button><button id="rg-zreset">⤢</button><button id="rg-zin">+</button></span></div>
    <div class="rg-viewport" id="rg-viewport"><div id="rg-paper">${paperHTML[LANG]}</div></div>
    <div class="rg-paper-hint">${T.drag}</div>`;
  document.getElementById('rg-zin').onclick=()=>zoomBy(1.2);
  document.getElementById('rg-zout').onclick=()=>zoomBy(1/1.2);
  document.getElementById('rg-zreset').onclick=()=>renderStep();
  setupDrag();
  updatePaper(reader,s,false);
}

// 更新高亮/标签/圈注/相机；animate=false 时从整页视图起步（进入论文区），不再闪回
function updatePaper(reader,s,animate){
  const paper=reader.querySelector('#rg-paper');
  if(!paper) return;
  const marks=s.marks||[];
  paper.querySelectorAll('[data-mark]').forEach(el=>{
    el.setAttribute('data-active', marks.includes(el.getAttribute('data-mark'))?'true':'false');
  });
  if(s.chip) paper.querySelectorAll('[data-tag]').forEach(el=>{
    const tag=el.getAttribute('data-tag');
    if(tag&&String(s.chip).includes(tag)){el.setAttribute('data-attached','true');el.classList.remove('invisible');}
  });
  paper.querySelectorAll('.rg-ring').forEach(el=>el.classList.remove('rg-ring'));
  const circles=s.circle?(Array.isArray(s.circle)?s.circle:[s.circle]):[];
  circles.forEach(c=>{const el=paper.querySelector(`[data-region="${c}"]`);if(el)el.classList.add('rg-ring');});
  if(s.hidden) paper.style.opacity='.25'; else paper.style.opacity='1';

  const vp=reader.querySelector('#rg-viewport');
  const layer=paper.querySelector('.lesson_camera__PmkKC');
  const sheet=layer?.firstElementChild;
  if(!layer||!sheet) return;
  const ft=(s.focus&&s.focus!=='page'&&s.focus!=='whole')?paper.querySelector(`[data-region="${s.focus}"]`):null;
  // 读取 region 相对纸张的原始坐标：仅在需要测量时临时归零 transform，测完立即恢复，避免视觉跳变
  const savedCam={...cam};
  layer.classList.add('no-anim');
  layer.style.transform='translate(0,0) scale(1)';
  void layer.offsetWidth;
  const sr=sheet.getBoundingClientRect();
  const pw=sheet.offsetWidth;
  let target;
  if(ft){
    const r=ft.getBoundingClientRect();
    const x=r.left-sr.left, y=r.top-sr.top;
    const scale=Math.min(2.6,Math.max(0.8,(vp.clientWidth*0.86)/Math.max(60,r.width)));
    target={x:vp.clientWidth/2-(x+r.width/2)*scale, y:vp.clientHeight/2-(y+r.height/2)*scale, scale};
  }else{
    const scale=Math.min(1,(vp.clientWidth-40)/pw);
    target={x:(vp.clientWidth-pw*scale)/2, y:20, scale};
  }
  // 关键：先恢复当前相机，再在下一帧平滑过渡到目标，杜绝"从左滑到中间"
  if(animate){
    layer.style.transform=`translate(${savedCam.x}px,${savedCam.y}px) scale(${savedCam.scale})`;
    void layer.offsetWidth;
    requestAnimationFrame(()=>{ layer.classList.remove('no-anim'); cam=target; applyCam(false); });
  }else{
    cam=target;
    requestAnimationFrame(()=>{ layer.classList.remove('no-anim'); applyCam(false); });
  }
}

/* ---------- 各类型 ---------- */
function renderQuizInner(s){
  return `<div class="eyebrow">${LANG==='zh'?'小测验':'Quiz'}</div>
    ${s.setup?`<p>${fmt(s.setup)}</p>`:''}
    ${s.quote?`<p style="font-size:1.1rem">${fmt(s.quote)}</p>`:''}
    <h2 style="font-size:1.15rem">${fmt(s.question||T.quizHint)}</h2>
    <div class="rg-quiz-opts">${(s.options||[]).map((o,i)=>`<button class="rg-quiz-opt" data-i="${i}">${String.fromCharCode(65+i)}. ${fmt(o)}</button>`).join('')}</div>
    <div class="rg-quiz-note" id="rg-quiz-note"></div>`;
}
function bindQuiz(s){
  document.querySelectorAll('.rg-quiz-opt').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i, ok=i===s.answerIndex;
    document.querySelectorAll('.rg-quiz-opt').forEach(x=>x.classList.remove('correct','wrong'));
    b.classList.add(ok?'correct':'wrong');
    document.getElementById('rg-quiz-note').innerHTML=`<strong>${ok?T.correct:T.wrong}</strong><br>${fmt(ok?(s.correctNote||s.wrongNote):(s.wrongNote||s.correctNote))}`;
  });
}
function renderSummaryInner(s,L){
  const terms=s.terms||(s.termGroups||[]).flatMap(g=>g.terms||[]);
  return `<div class="rg-complete">
    <div class="rg-complete-inner">
      <div class="rg-complete-badge rc-rise1">${LANG==='zh'?'课程完成':'LESSON COMPLETE'}</div>
      <div class="rg-complete-shout rc-rise2">${fmt(s.shout||'')}</div>
      <h2 class="rc-rise2">${esc(s.title||'')}</h2>
      ${s.completeImage?`<div class="rg-complete-pic rc-pop">${Array.from({length:4},(_,i)=>`<img src="${s.completeImage}" alt="" class="rc-confetti c${i}">`).join('')}<img class="rg-done-img" src="${s.completeImage}" alt="${esc(s.shout||'')}"></div>`:''}
      <ul class="rg-complete-points rc-rise3">${(s.points||[]).map(p=>`<li>${fmt(p)}</li>`).join('')}</ul>
      ${terms.length?`<div class="rg-complete-terms rc-rise3">${terms.map(t=>`<span class="rg-term">${fmt(t)}</span>`).join('')}</div>`:''}
      ${s.achievement?`<p class="rg-complete-ach rc-rise3">${fmt(s.achievement)}</p>`:''}
      <div class="rg-complete-actions rc-rise3">
        ${lessonIdx<course.lessons.length-1?`<button class="rg-complete-btn" id="rg-sum-next">${T.nextLesson}</button>`:''}
        <button class="rg-complete-btn ghost" id="rg-sum-replay">${T.replay}</button>
      </div>
    </div>
  </div>`;
}
function bindSummary(s,L){
  const n=document.getElementById('rg-sum-next'); if(n) n.onclick=()=>goLesson(lessonIdx+1,0);
  document.getElementById('rg-sum-replay').onclick=()=>goLesson(lessonIdx,0);
}
function renderBoard(L){
  const writes=[];
  for(let i=0;i<=stepIdx;i++){const s=L.steps[i];
    if(s.kind==='board'&&s.write){if(s.fresh)writes.length=0;writes.push(s.write);}}
  const one=(w)=>{
    if(w.kind==='title') return `<h3>${fmt(w.text)}</h3>`;
    if(w.kind==='stat') return `<div class="rg-write stat"><b>${esc(w.value)}</b> ${fmt(w.label)}
      ${w.note?`<div style="font-size:.8rem;opacity:.7">${fmt(w.note)}</div>`:''}
      ${w.source?`<div style="font-size:.8rem"><a style="color:#a5b4fc" href="${w.source.url}" target="_blank">${esc(w.source.label)} ↗</a></div>`:''}</div>`;
    if(w.kind==='line') return `<div class="rg-write${w.follows?' follows':''}">${fmt(w.text)}</div>`;
    return `<div class="rg-write">${fmt(w.text||'')}</div>`;
  };
  return writes.map(one).join('')||`<p style="opacity:.6">${T.hint}</p>`;
}
/* ---------- study 演示组件：加载原站模板，按 lit 设置高亮 ---------- */
const studyTemplates=['sketch','legend','legendCompare','equationBuild','equationCompare','equationPhrases','legendChart'];
let studyCache={};
async function mountStudy(s){
  const host=document.getElementById('rg-study');
  if(!host) return;
  const t=s.target||'';
  const lit=Array.isArray(s.lit)?s.lit:(s.lit?[s.lit]:[]);
  const litSet=new Set(lit.map(String));
  const token=(lessonIdx+':'+stepIdx);
  // 自己画的草图单独组装（SVG 已在 sketch 模板里）
  if(t==='sketch') return mountSketch(host,s,litSet,token);
  if(t==='sketchCompare') return mountSketchCompare(host,s,litSet,token);
  if(t==='equationFamiliar') return mountEquationFamiliar(host,s,litSet,token);
  if(t==='equationBuild') return mountEquationBuild(host,s,token);
  if(t==='tablePlain') return mountTablePlain(host,s,litSet,token);
  if(t==='figure'){ host.innerHTML=`<div class="rg-study-cap">Figure 1 · The Transformer model architecture</div><img class="rg-figure-img" src="${ROOT}images/attention-figure1.avif" alt="Figure 1: The Transformer model architecture">`; return; }
  // 组件模板
  const file=studyTemplates.find(x=>t===x) || studyTemplates.filter(x=>t.startsWith(x)).sort((a,b)=>b.length-a.length)[0];
  if(!file){ host.innerHTML=`<div style="font-weight:600">${esc(t)}</div>`; return; }
  try{
    if(!studyCache[file]) studyCache[file]=await fetch(ROOT+'study/'+file+'.html').then(r=>r.text());
    if(host.dataset.token!==token) return; // 已切步
    host.innerHTML=studyCache[file];
    applyTone(host,litSet);
  }catch(e){ host.innerHTML=`<div style="color:#c00">${esc(e.message)}</div>`; }
}
// 按 lit 设置 data-piece 元素的 data-tone
function applyTone(host,litSet){
  host.querySelectorAll('[data-piece]').forEach(el=>{
    const ids=(el.getAttribute('data-piece')||'').split(/\s+/);
    const on=ids.some(id=>litSet.has(id));
    el.setAttribute('data-tone', on?'lit':(litSet.size?'dim':'plain'));
  });
}
// 手绘草图：从 sketch 模板提取手绘 SVG，按 d1..d5 显隐
async function mountSketch(host,s,litSet,token){
  try{
    if(!studyCache.sketch) studyCache.sketch=await fetch(ROOT+'study/sketch.html').then(r=>r.text());
    if(host.dataset.token!==token) return;
    const m=studyCache.sketch.match(/<svg viewBox="0 0 340 284"[\s\S]*?<\/svg>/);
    let svg=m?m[0]:'';
    // 原模板里 lit 组的 data-tone 可能是 chalkLate；按 lit 重设显隐
    svg=svg.replace(/class="lesson_chalk__sbUv9"/g,'class="lesson_chalk__sbUv9"');
    host.innerHTML=`<div class="rg-study-cap">${LANG==='zh'?'只读文字，亲手画出的图':'Draw it from the text alone'}</div>
      <div class="rg-sketch-paper">${svg}</div>`;
    host.querySelectorAll('[data-sketch-stroke]').forEach(g=>{
      const id=g.getAttribute('data-sketch-stroke');
      g.style.opacity=litSet.has(id)?'1':(litSet.size?'0.12':'1');
    });
  }catch(e){host.innerHTML=`<div style="color:#c00">${esc(e.message)}</div>`;}
}
// 草图 vs Figure1 对比
async function mountSketchCompare(host,s,litSet,token){
  try{
    if(!studyCache.sketch) studyCache.sketch=await fetch(ROOT+'study/sketch.html').then(r=>r.text());
    if(host.dataset.token!==token) return;
    const m=studyCache.sketch.match(/<svg viewBox="0 0 340 284"[\s\S]*?<\/svg>/);
    const svg=m?m[0]:'';
    const on=(id)=>litSet.has(id)?' outline:3px solid #f59e0b;outline-offset:2px;':'';
    host.innerHTML=`<div class="rg-compare">
      <div class="rg-compare-col"><div class="rg-study-cap">${LANG==='zh'?'我画的草图':'My sketch'}</div>
        <div class="rg-sketch-paper">${svg}</div></div>
      <div class="rg-compare-col"><div class="rg-study-cap">Figure 1</div>
        <div class="rg-compare-fig">
          <img src="${ROOT}images/attention-figure1.avif" alt="Figure 1">
          <div class="rg-hot" style="top:6%;left:8%;width:84%;height:12%;${on('frame')}"></div>
          <div class="rg-hot" style="top:78%;left:6%;width:22%;height:10%;${on('inputs')}"></div>
          <div class="rg-hot" style="top:2%;right:4%;width:26%;height:9%;${on('outputProbabilities')}"></div>
          <div class="rg-hot" style="top:78%;right:6%;width:26%;height:10%;${on('outputs')}"></div>
        </div></div></div>`;
    host.querySelectorAll('[data-sketch-stroke]').forEach(g=>{g.style.opacity='1';});
  }catch(e){host.innerHTML=`<div style="color:#c00">${esc(e.message)}</div>`;}
}
// 公式逐步构建：按当前步的 lit[0] 选 reading 快照，按步骤选 side 快照
async function mountEquationBuild(host,s,token){
  try{
    const lit=s.lit||[];
    const tKey=lit.find(x=>/^t[A-Z]/.test(x))||'tName';
    // reading：按 tXxx key；me 步(eX)沿用同一 key
    const readUrl=ROOT+'study/eqsnap/read_'+tKey+'.html';
    // side：取最接近的已抓步骤快照（guide 步直接用本步，me 步用前一步）
    const sideSteps=[17,19,21,23,25,27,29];
    let sideStep=sideSteps.reduce((a,b)=>Math.abs(b-(stepIdx+1))<Math.abs(a-(stepIdx+1))?b:a,17);
    const sideUrl=ROOT+'study/eqsnap/side_'+sideStep+'.html';
    const [read,side]=await Promise.all([
      fetch(readUrl).then(r=>r.text()).catch(()=>''),
      fetch(sideUrl).then(r=>r.text()).catch(()=>''),
    ]);
    if(host.dataset.token!==token) return;
    const readHTML=read||`<div data-equation-reading="true"></div>`;
    const sideHTML=side||`<div data-equation-side="true"></div>`;
    host.innerHTML=`<div class="eq-stage">${readHTML}${sideHTML}</div>`;
  }catch(e){host.innerHTML=`<div style="color:#c00">${esc(e.message)}</div>`;}
}
// 熟悉的式子：距离 = 速度 × 时间 → d = v · t
function mountEquationFamiliar(host,s,litSet,token){
  const on=(id)=>litSet.has(id)?' rg-on':(litSet.size?' rg-dim':'');
  host.innerHTML=`<div class="rg-study-cap">${LANG==='zh'?'句子与式子':'Sentences and equations'}</div>
    <div class="rg-fam">
      <div class="rg-fam-row${on('famDistance')}"><span>${LANG==='zh'?'距离':'distance'}</span><b>=</b><span>${LANG==='zh'?'速度':'speed'}</span><b>×</b><span>${LANG==='zh'?'时间':'time'}</span></div>
      <div class="rg-fam-row rg-fam-eq${on('famTime')}"><i>d</i> <b>=</b> <i>v</i> <b>·</b> <i>t</i></div>
      <div class="rg-fam-row${on('famDivide')}"><span>${LANG==='zh'?'速度':'speed'}</span><b>=</b><span>${LANG==='zh'?'距离':'distance'}</span><b>÷</b><span>${LANG==='zh'?'时间':'time'}</span></div>
    </div>`;
}
// Table 2 原表
function mountTablePlain(host,s,litSet,token){
  const rows=[
    ['ByteNet [18]','23.75','—','—'],
    ['Deep-Att + PosUnk [39]','—','39.2','1.0 · 10²⁰'],
    ['GNMT + RL [38]','24.6','39.92','2.3 · 10¹⁹'],
    ['ConvS2S [9]','25.16','40.46','9.6 · 10¹⁸'],
    ['MoE [32]','26.03','40.56','2.0 · 10¹⁹'],
    ['Transformer (base)','27.3','38.1','3.3 · 10¹⁸'],
    ['Transformer (big)','28.4','41.8','2.3 · 10¹⁹'],
  ];
  host.innerHTML=`<div class="rg-study-cap">${LANG==='zh'?'第 8 页 · Table 2':'Page 8 · Table 2'}</div>
    <div class="rg-table-wrap"><table class="rg-paper-table">
      <thead><tr><th>Model</th><th>BLEU EN-DE</th><th>BLEU EN-FR</th><th>Training Cost (FLOPs)</th></tr></thead>
      <tbody>${rows.map(r=>`<tr${r[0].includes('Transformer (big)')?' class="hl"':''}>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}
function renderDemo(s){
  const v=s.video||{}, actions=s.actions||[];
  stopVideo();
  return `<div style="font-size:.8rem;color:var(--ink-mute);margin-bottom:.4rem">${T.drag}</div>
    <div class="rg-demo-rel"><video id="rg-video" src="${v.src||''}" poster="${v.poster||''}" controls playsinline preload="auto" referrerpolicy="no-referrer"></video>
      <div class="rg-demo-spot" id="rg-spot" hidden></div></div>
    <div class="rg-demo-actions" id="rg-actions">${actions.map((a,i)=>`<div class="rg-demo-action" data-i="${i}">${fmt(a.text)}</div>`).join('')}</div>`;
}
function bindDemo(s){
  videoEl=document.getElementById('rg-video');
  const actions=s.actions||[], spot=document.getElementById('rg-spot');
  const acts=document.querySelectorAll('.rg-demo-action');
  acts.forEach(el=>el.onclick=()=>{if(videoEl){videoEl.currentTime=actions[+el.dataset.i].at;videoEl.play().catch(()=>{});}});
  const update=()=>{
    if(!videoEl) return; const t=videoEl.currentTime; let a=-1;
    actions.forEach((x,i)=>{if(t>=x.at)a=i;});
    acts.forEach((el,i)=>el.classList.toggle('active',i===a));
    const cur=actions[a];
    if(cur&&cur.spot&&videoEl.videoWidth){
      const vw=videoEl.clientWidth,vh=videoEl.clientHeight,vr=videoEl.getBoundingClientRect(),pr=document.querySelector('.rg-demo-rel').getBoundingClientRect();
      spot.hidden=false;
      spot.style.left=(vr.left-pr.left+vw*cur.spot.x)+'px';
      spot.style.top=(vr.top-pr.top+vh*cur.spot.y)+'px';
      spot.style.width=(vw*cur.spot.width)+'px'; spot.style.height=(vh*cur.spot.height)+'px';
    } else spot.hidden=true;
    videoRaf=requestAnimationFrame(update);
  };
  videoEl.onplay=()=>{if(videoRaf)cancelAnimationFrame(videoRaf);update();};
  videoEl.onpause=()=>{if(videoRaf)cancelAnimationFrame(videoRaf);};
}
function stopVideo(){if(videoRaf){cancelAnimationFrame(videoRaf);videoRaf=null;}if(videoEl){try{videoEl.pause();}catch(e){}videoEl=null;}}

load().catch(err=>{app.innerHTML=`<p style="color:#c00;padding:2rem">${esc(err.message)}</p>`;console.error(err);});
