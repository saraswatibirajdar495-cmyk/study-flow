const KEY_USERS='sf:users', KEY_SESS='sf:session';
const COLORS=['#f2b25c','#e0894a','#c9a66b','#d98a6c','#b98b4e','#e8c48a'];
const ICONS={over:'<path d="M3 12l9-8 9 8v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',courses:'<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM8 7h6"/>',tasks:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',notes:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',lib:'<path d="M4 4h5v16H4zM11 4h5v16h-5zM18 5l3 .8-3.6 15.2-3-.8z"/>',stats:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',moon:'<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',play:'<path d="M7 5v14l12-7z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',book:'<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>'};
const ic=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||''}</svg>`;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
const dayDiff=d=>Math.round((new Date(d+'T00:00')-new Date(iso(0)+'T00:00'))/864e5);
const dueTxt=d=>{if(!d)return 'No due date';const n=dayDiff(d);return n<0?`Overdue by ${-n} day${n===-1?'':'s'}`:n===0?'Due today':n===1?'Due tomorrow':'Due '+new Date(d+'T00:00').toLocaleDateString('en',{month:'short',day:'numeric'})};
const ago=ts=>{const m=Math.max(0,Math.round((Date.now()-ts)/6e4));return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const hm=m=>m>=60?(m/60).toFixed(m%60?1:0)+' h':m+' min';
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const PRI={high:'High',med:'Medium',low:'Low'};
const C=552.92;
const hash=async s=>{try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sf|'+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return btoa('sf|'+s)}};

/* ---------- Accounts ---------- */
let me=null, D=null, view='today', openTask=null, cardIdx=0, flipped=false, deckKey='all';
const THEME_KEY='sf:theme';
function paintTheme(){
 const light=document.body.dataset.theme==='light';
 $$('[data-theme-toggle]').forEach(b=>{
  b.innerHTML=`${ic(light?'moon':'sun')}<span>${light?'Dark':'Light'} theme</span>`;
  b.setAttribute('aria-label',`Switch to ${light?'dark':'light'} theme`);
  b.title=`Switch to ${light?'dark':'light'} theme`;
 });
}
function setTheme(theme){
 document.body.dataset.theme=theme;
 try{localStorage.setItem(THEME_KEY,theme)}catch(e){toast('Theme could not be saved in this browser')}
 paintTheme();
}
const users=()=>JSON.parse(localStorage.getItem(KEY_USERS)||'[]');
const setUsers=u=>localStorage.setItem(KEY_USERS,JSON.stringify(u));
const dk=()=>'sf:data:'+me;
const blank=()=>({name:me,goal:300,focus:25,courses:[],tasks:[],notes:[],mats:[],cards:[],sessions:[],timer:null});
const save=()=>{try{localStorage.setItem(dk(),JSON.stringify(D))}catch(e){toast('Storage is full. Export a backup and remove old items.')}};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2800)};

async function signIn(e){
 e.preventDefault();
 const u=$('#lu').value.trim().toLowerCase(), pin=$('#lp').value.trim(), err=$('#lerr');
 err.textContent='';
 if(!/^[a-z0-9_.]{3,20}$/.test(u)){err.textContent='Use 3 to 20 letters, numbers, dots, or underscores.';return}
 if(pin&&!/^\d{4,8}$/.test(pin)){err.textContent='A PIN is 4 to 8 digits.';return}
 const list=users();let rec=list.find(x=>x.u===u);
 if(!rec){
  rec={u,pin:pin?await hash(pin):null,created:Date.now()};
  list.push(rec);setUsers(list);
  me=u;D=blank();save();
 }else if(rec.pin){
  if(!pin){err.textContent='This account is PIN-protected. Enter the PIN.';return}
  if(await hash(pin)!==rec.pin){err.textContent='That PIN does not match this account.';return}
 }
 enter(u);
 $('#authForm').reset();
}
function enter(u){
 me=u;localStorage.setItem(KEY_SESS,u);
 try{D=JSON.parse(localStorage.getItem(dk()))||blank()}catch(e){D=blank()}
 $('#auth').hidden=true;$('#app').hidden=false;
 paintMe();go('today');
}
function signOut(){
 localStorage.removeItem(KEY_SESS);me=null;D=null;
 $('#app').hidden=true;$('#auth').hidden=false;$('#lu').focus();
}
function paintMe(){
 const n=D.name||me;
 $('#meName').textContent=n;$('#meUser').textContent='@'+me;
 $('#avatar').textContent=n.split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
}

/* ---------- Derived data ---------- */
function dayMap(){const m={};D.sessions.forEach(s=>{const k=ymd(new Date(s.ts));m[k]=(m[k]||0)+s.mins});return m}
function sumDays(n,dm=dayMap()){let t=0;for(let i=0;i<n;i++)t+=dm[iso(-i)]||0;return t}
function streakOf(dm=dayMap()){let s=0,i=0;while(dm[iso(-i)]>0||i===0){if(dm[iso(-i)])s++;i++;if(i>730)break}return s}
const courseName=id=>D.courses.find(c=>c.id===id)?.name||'No course';
const courseMins=id=>D.sessions.filter(s=>s.course===id).reduce((a,s)=>a+s.mins,0);
const openTasks=()=>D.tasks.filter(t=>t.status!=='done');

/* ---------- Views ---------- */
const R={};
function go(v){
 view=v;
 $$('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
 $$('.rail button').forEach(b=>b.classList.toggle('act',b.dataset.go===v));
 refresh();closePal();window.scrollTo({top:0});
}
function refresh(){R[view]?.();renderPill();paintMe()}

R.today=()=>{
 const h=new Date().getHours();
 $('#greet').textContent=`${h<12?'Good morning':h<18?'Good afternoon':'Good evening'}, ${esc(D.name)}`;
 $('#todayDate').textContent=new Date().toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'});
 const dm=dayMap(),week=sumDays(7,dm),pct=Math.min(100,Math.round(week/D.goal*100));
 const due7=openTasks().filter(t=>t.due&&dayDiff(t.due)>=0&&dayDiff(t.due)<=7).length;
 const sk=streakOf(dm);
 $('#st1').innerHTML=`<span class="meta">Focus this week</span><b class="num">${hm(week)}</b><span class="meta">${pct}% of goal</span>`;
 $('#st2').innerHTML=`<span class="meta">Current streak</span><b class="num">${sk} ${sk===1?'day':'days'}</b><span class="meta">${sk?'Keep it going today':'Log a session to start'}</span>`;
 $('#st3').innerHTML=`<span class="meta">Due in 7 days</span><b class="num">${due7}</b><span class="meta">${due7?'Plan your week':'Nothing urgent'}</span>`;
 $('#st4').innerHTML=`<span class="meta">Open assignments</span><b class="num">${openTasks().length}</b><span class="meta">${D.courses.length} course${D.courses.length===1?'':'s'}</span>`;
 $('#goalBar').style.width=pct+'%';
 $('#goalTxt').textContent=`${hm(week)} / ${hm(D.goal)}`;

 const sel=$('#focusTask');const keep=sel.value;
 sel.innerHTML='<option value="">Free focus, no task</option>'+openTasks().map(t=>`<option value="${t.id}">${esc(t.title)}</option>`).join('');
 if([...sel.options].some(o=>o.value===keep))sel.value=keep;
 $('#focusNote').textContent=D.timer?'':(openTasks().length?`Each session runs ${D.focus} minutes and is logged automatically.`:'Add an assignment to focus on a specific task, or start a free session.');

 const t=D.timer;
 $('#focusBtns').innerHTML=!t
  ?`<button class="btn" data-act="tstart">Start ${D.focus}-minute session</button>`
  :`${t.paused?'<button class="btn" data-act="tresume">Resume</button>':'<button class="btn ghost" data-act="tpause">Pause</button>'}<button class="btn danger" data-act="tstop">End and log</button>`;
 updateRing();

 const due=openTasks().filter(t=>t.due&&dayDiff(t.due)<=7).sort((a,b)=>a.due<b.due?-1:1).slice(0,6);
 $('#dueList').innerHTML=due.length?due.map(t=>`<li><span class="dot" style="background:${courseColor(t.course)}"></span><div class="grow"><b>${esc(t.title)}</b><span class="meta">${esc(courseName(t.course))}</span></div><span class="${dayDiff(t.due)<0?'pri high':'chip none'}">${dueTxt(t.due)}</span></li>`).join(''):emptyHTML('Nothing due this week','Tasks with a due date within 7 days appear here.','Add an assignment','tasks');
 const rec=[...D.sessions].sort((a,b)=>b.ts-a.ts).slice(0,6);
 $('#recent').innerHTML=rec.length?rec.map(s=>{const tk=D.tasks.find(x=>x.id===s.task);return `<li><span class="dot" style="background:${courseColor(s.course)}"></span><div class="grow"><b>${s.mins} min of focus${tk?' on '+esc(tk.title):''}</b><span class="meta">${esc(courseName(s.course))} · ${ago(s.ts)}</span></div></li>`}).join(''):emptyHTML('No sessions yet','Start a focus session above. Each completed block is logged here and in Analytics.');
};
function courseColor(id){return D.courses.find(c=>c.id===id)?.color||'rgba(255,232,200,.3)'}
function emptyHTML(t,p,btn,go){return `<div class="empty" style="width:100%"><b>${t}</b><p>${p}</p>${btn?`<button class="btn ghost sm" data-go="${go}">${btn}</button>`:''}</div>`}

function timerLeft(){const t=D.timer;if(!t)return 0;return t.paused?t.left:Math.max(0,Math.round((t.endAt-Date.now())/1000))}
function updateRing(){
 const t=D.timer, total=t?t.total:D.focus*60, left=t?timerLeft():total;
 $('#ringTime').textContent=fmt(left);
 const p=total?1-left/total:0;
 $('#arc').style.strokeDashoffset=(C*(1-p)).toFixed(1);
 $('#pillTime').textContent=fmt(left);
}
R.courses=()=>{
 const g=$('#courseGrid');
 g.innerHTML=D.courses.length?D.courses.map(c=>{
  const ot=D.tasks.filter(t=>t.course===c.id&&t.status!=='done').length;
  const nn=D.notes.filter(n=>n.course===c.id).length, mm=D.mats.filter(m=>m.course===c.id).length;
  return `<article class="card course" style="--c:${c.color}">
   <div class="row space"><h3>${esc(c.name)}</h3><button class="x" data-del="course:${c.id}" aria-label="Delete ${esc(c.name)}">×</button></div>
   <div class="kv"><div><b class="num">${hm(courseMins(c.id))}</b>studied</div><div><b class="num">${ot}</b>open tasks</div><div><b class="num">${nn}</b>notes</div></div>
   <div><div class="row space"><span class="meta">Self-rated mastery</span><span class="meta num">${c.mastery}%</span></div><input type="range" min="0" max="100" value="${c.mastery}" data-mastery="${c.id}" aria-label="Mastery for ${esc(c.name)}"></div>
   <div class="row"><button class="btn ghost sm" data-act="cfocus" data-id="${c.id}">Focus here</button><button class="btn ghost sm" data-go="library">${mm} material${mm===1?'':'s'}</button></div>
  </article>`}).join(''):`<div class="card s12" style="grid-column:1/-1">${emptyHTML('No courses yet','Add the subjects you are studying. Tasks, notes, materials, and focus time attach to a course, so you can see where your time goes.')}</div>`;
 const opts='<option value="">No course</option>'+D.courses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
 ['#tCourse','#mCourse','#cCourse'].forEach(s=>{const el=$(s),k=el.value;el.innerHTML=opts;if([...el.options].some(o=>o.value===k))el.value=k});
};

R.tasks=()=>{
 const cols={todo:'To do',doing:'In progress',done:'Done'};
 $('#kan').innerHTML=Object.entries(cols).map(([k,lab])=>{
  const ts=D.tasks.filter(t=>t.status===k);
  const body=ts.map(t=>{
   const done=t.subs.filter(s=>s.done).length, tot=t.subs.length;
   const exp=openTask===t.id;
   const next=k==='todo'?['Start','doing']:k==='doing'?['Mark done','done']:['Reopen','todo'];
   return `<article class="tk">
    <div class="row space" style="align-items:flex-start"><h4 class="grow">${esc(t.title)}</h4><button class="x" data-del="task:${t.id}" aria-label="Delete task">×</button></div>
    <div class="row"><span class="pri ${t.priority}">${PRI[t.priority]}</span><span class="chip none">${esc(courseName(t.course))}</span></div>
    <div class="meta">${dueTxt(t.due)}${tot?` · ${done}/${tot} subtasks`:''}</div>
    ${tot?`<div class="pbar"><i style="width:${Math.round(done/tot*100)}%"></i></div>`:''}
    <div class="row"><button class="btn ghost sm" data-act="tmove" data-id="${t.id}" data-to="${next[1]}">${next[0]}</button>${k!=='done'?`<button class="btn ghost sm" data-act="tfocus" data-id="${t.id}">Focus</button>`:''}<button class="tog" data-act="texp" data-id="${t.id}" aria-expanded="${exp}">${exp?'Hide subtasks':'Subtasks'}</button></div>
    ${exp?`<div class="subs">${t.subs.map((s,i)=>`<label class="sub ${s.done?'done':''}"><input type="checkbox" data-sub="${t.id}:${i}" ${s.done?'checked':''}><span class="grow">${esc(s.t)}</span></label>`).join('')}
     <form class="row" data-form="sub" data-id="${t.id}" style="margin-top:4px"><input placeholder="Add a subtask" maxlength="120" aria-label="New subtask" style="flex:1"><button class="btn ghost sm" type="submit">Add</button></form></div>`:''}
   </article>`}).join('');
  return `<section class="col" aria-label="${lab}"><h3>${lab}<span class="meta num">${ts.length}</span></h3>${body||`<p class="meta" style="padding:8px 4px">${k==='todo'?'Add an assignment above to start.':k==='doing'?'Move a task here when you begin it.':'Finished work appears here.'}</p>`}</section>`;
 }).join('');
};

R.notes=()=>{
 const q=($('#nq').value||'').toLowerCase();
 const list=D.notes.filter(n=>(n.title+' '+n.body+' '+n.tags).toLowerCase().includes(q)).sort((a,b)=>(b.pinned-a.pinned)||(b.ts-a.ts));
 if(!D.notes.some(n=>n.id===openNote))openNote=list[0]?.id??null;
 $('#nlist').innerHTML=list.map(n=>`<button class="nitem ${n.id===openNote?'on':''}" data-act="nsel" data-id="${n.id}"><b>${n.pinned?'★ ':''}${esc(n.title||'Untitled')}</b><small>${esc(courseName(n.course))} · ${ago(n.ts)}</small></button>`).join('')||'<p class="meta" style="padding:6px">No notes match.</p>';
 const n=D.notes.find(x=>x.id===openNote);
 if(!n){$('#edWrap').innerHTML=emptyHTML('No note selected','Create a note to write in Markdown, link it to a course, and turn key lines into flashcards.','New note','');$('#edWrap').querySelector('button')?.setAttribute('data-act','nnew');return}
 const back=D.notes.filter(x=>x.id!==n.id&&n.title&&x.body.includes(`[[${n.title}]]`));
 const wc=n.body.trim()?n.body.trim().split(/\s+/).length:0;
 $('#edWrap').innerHTML=`<div class="ed">
  <input class="title" id="nTitle" value="${esc(n.title)}" aria-label="Note title" maxlength="120">
  <div class="trow">
   <select id="nCourse" aria-label="Course">${'<option value="">No course</option>'+D.courses.map(c=>`<option value="${c.id}" ${c.id===n.course?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
   <input id="nTags" value="${esc(n.tags)}" placeholder="Tags, comma separated" aria-label="Tags" maxlength="120">
  </div>
  <textarea id="nBody" aria-label="Body in Markdown">${esc(n.body)}</textarea>
  <div class="prev" id="nPrev">${md(n.body)||'<p class="meta">The preview appears here as you write.</p>'}</div>
  <div class="foot"><span class="meta num">${wc} word${wc===1?'':'s'}</span>
   <div class="row"><button class="tog" aria-pressed="${!!n.pinned}" data-act="npin">${n.pinned?'★ Pinned':'Pin'}</button><button class="btn ghost sm" data-act="nflash">Make flashcards</button><button class="btn danger sm" data-del="note:${n.id}">Delete</button></div>
  </div>
  <div><p class="meta" style="margin-bottom:8px">Linked from</p><div class="row">${back.length?back.map(x=>`<button class="chipbtn" data-act="nsel" data-id="${x.id}">${esc(x.title)}</button>`).join(''):'<span class="meta">No links yet. Write [[this title]] in another note.</span>'}</div></div>
 </div>`;
};
let openNote=null;
function md(s){return esc(s).split('\n').map(l=>{if(/^# /.test(l))return`<h3>${l.slice(2)}</h3>`;if(/^- /.test(l))return`<li>${l.slice(2)}</li>`;return l.trim()?`<p>${l}</p>`:''}).join('').replace(/(<li>[\s\S]*?<\/li>)+/g,m=>`<ul>${m}</ul>`).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[\[(.+?)\]\]/g,'<span class="ref">$1</span>')}

R.library=()=>{
 const groups=[...D.courses.map(c=>({id:c.id,name:c.name})),{id:'',name:'No course'}];
 $('#mats').innerHTML=D.mats.length?groups.map(g=>{
  const items=D.mats.filter(m=>(m.course||'')===g.id);
  if(!items.length)return'';
  return `<h4 class="grp">${esc(g.name)}</h4>`+items.map(m=>`<div class="mat ${m.reviewed?'done':''}"><span class="kind">${esc(m.kind.slice(0,3).toUpperCase())}</span><div class="grow"><b>${esc(m.title)}</b>${m.url?`<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" class="meta">Open link</a>`:'<span class="meta">Reference</span>'}</div><button class="tog" aria-pressed="${!!m.reviewed}" data-act="mrev" data-id="${m.id}">${m.reviewed?'Reviewed':'Mark reviewed'}</button><button class="x" data-del="mat:${m.id}" aria-label="Remove ${esc(m.title)}">×</button></div>`).join('');
 }).join(''):emptyHTML('Your library is empty','Add lecture slides, PDFs, video links, or reference pages. Group them by course.');
 const ds=$('#deckSel');const k=ds.value||'all';
 ds.innerHTML='<option value="all">All cards</option>'+D.courses.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
 ds.value=[...ds.options].some(o=>o.value===k)?k:'all';
 const cards=dueCards();
 $('#dueCount').textContent=cards.length?`${cards.length} due`:'';
 const deckEl=$('#deck');
 if(!D.cards.length){$('#deckInner').innerHTML='<div class="face"><p class="meta">No cards yet. Add one below, or generate cards from a note.</p></div>';$('#gradeRow').innerHTML='';deckEl.classList.remove('flip');return}
 if(!cards.length){$('#deckInner').innerHTML='<div class="face"><div><b>All caught up</b><p class="meta" style="margin-top:6px">No cards are due in this deck. Come back tomorrow or add more cards.</p></div></div>';$('#gradeRow').innerHTML='';deckEl.classList.remove('flip');return}
 cardIdx=cardIdx%cards.length;const c=cards[cardIdx];
 $('#deckInner').innerHTML=`<div class="face front">${esc(c.front)}</div><div class="face back">${esc(c.back)}</div>`;
 deckEl.classList.toggle('flip',flipped);
 $('#gradeRow').innerHTML=flipped?`<button class="btn ghost" data-act="cgrade" data-g="again">Again</button><button class="btn ghost" data-act="cgrade" data-g="good">Good</button><button class="btn" data-act="cgrade" data-g="easy">Easy</button>`:`<button class="btn ghost" style="grid-column:1/-1" data-act="cflip">Show answer</button>`;
};
const INTERVALS=[0,1,3,7,14];
function dueCards(){return D.cards.filter(c=>(deckKey==='all'||c.course===deckKey)&&(c.due||iso(0))<=iso(0)&&(deckKey!=='all'||true)).filter(c=>deckKey==='all'||c.course===deckKey)}

R.analytics=()=>{
 const dm=dayMap();
 let h='';for(let i=83;i>=0;i--){const k=iso(-i),m=dm[k]||0,lv=m===0?0:m<30?1:m<60?2:m<120?3:4;h+=`<i class="hc l${lv}" title="${k}: ${m} min"></i>`}
 $('#heat').innerHTML=h;
 const days=[...Array(30)].map((_,i)=>iso(i-29)), vals=days.map(d=>dm[d]||0), mx=Math.max(...vals,30);
 $('#cols').innerHTML=vals.map((v,i)=>`<div style="height:${Math.max(2,v/mx*100)}%;animation-delay:${i*20}ms" title="${v} min"></div>`).join('');
 $('#colsAxis').innerHTML='<span>30 days ago</span><span>Today</span>';
 const tot=Math.max(...D.courses.map(c=>courseMins(c.id)),1);
 $('#hb').innerHTML=D.courses.length?D.courses.map(c=>`<div><div class="row space"><span>${esc(c.name)}</span><span class="meta num">${hm(courseMins(c.id))}</span></div><div class="bar"><i style="width:${courseMins(c.id)/tot*100}%;background:${c.color}"></i></div></div>`).join(''):emptyHTML('No study time by course yet','Link a focus session to a course to see the breakdown here.');
 $('#gradeRows').innerHTML=D.courses.length?D.courses.map(c=>`<div class="card" style="padding:12px;display:grid;gap:8px;box-shadow:none;background:var(--tile)"><b style="font-weight:600">${esc(c.name)}</b><label class="meta">Grade out of 10<input type="number" min="0" max="10" step="0.5" value="${c.grade??''}" data-grade="${c.id}"></label><label class="meta">Credits<input type="number" min="1" max="6" step="1" value="${c.credits??3}" data-credits="${c.id}"></label></div>`).join(''):`<div style="grid-column:1/-1">${emptyHTML('No courses to project','Add courses, then enter grades to see your weighted average.')}</div>`;
 gpa();
};
function gpa(){
 const g=D.courses.filter(c=>c.grade!=null&&c.grade!==''&&!isNaN(c.grade));
 const cr=g.reduce((a,c)=>a+(+c.credits||0),0);
 $('#gpaOut').textContent=cr?`Projected ${(g.reduce((a,c)=>a+(+c.grade)*(+c.credits||0),0)/cr).toFixed(2)} / 10`:'';
}

R.settings=()=>{
 $('#sName').value=D.name;$('#sGoal').value=D.goal;$('#sFocus').value=String(D.focus);
 $('#delName').value='';
};

/* ---------- Focus timer ---------- */
function startTimer(taskId){
 if(D.timer){toast('A focus session is already running');return}
 const t=D.tasks.find(x=>x.id===taskId)||null;
 D.timer={endAt:Date.now()+D.focus*60000,total:D.focus*60,task:t?.id||null,course:t?.course||null,paused:false,left:0};
 if(t&&t.status==='todo')t.status='doing';
 save();toast(`Focus started · ${D.focus} minutes`);refresh();
}
function finishTimer(complete){
 const t=D.timer;if(!t)return;
 const left=timerLeft();
 const mins=complete?Math.round(t.total/60):Math.floor((t.total-left)/60);
 if(mins>=1)D.sessions.push({id:Date.now(),ts:Date.now(),mins,course:t.course,task:t.task});
 D.timer=null;save();
 toast(complete?`Session complete · ${mins} min logged`:mins?`Session ended · ${mins} min logged`:'Session ended');
 refresh();
}
function tick(){
 if(!D||!D.timer)return;
 if(!D.timer.paused&&timerLeft()<=0){finishTimer(true);return}
 updateRing();
}
setInterval(tick,1000);
function renderPill(){
 const show=D&&D.timer&&view!=='today';
 $('#pill').hidden=!show;
 if(!D?.timer)return;
 const t=D.timer;
 $('#pillLbl').textContent=t.paused?'Paused':'Focus';
 $('#pillPause').innerHTML=ic(t.paused?'play':'pause');
 $('#pillPause').setAttribute('aria-label',t.paused?'Resume':'Pause');
 $('#pillStop').innerHTML=ic('stop');
 $('#pillStop').setAttribute('aria-label','End session');
}

/* ---------- Actions ---------- */
function setTaskStatus(id,to){
 const t=D.tasks.find(x=>x.id===id);if(!t)return;
 t.status=to;
 if(to==='done'){t.subs.forEach(s=>s.done=true);toast('Marked done')}else toast(to==='doing'?'Moved to In progress':'Moved to To do');
 save();refresh();
}
const pending={};
function delItem(kind,id){
 if(kind==='course'){
  D.courses=D.courses.filter(c=>c.id!==id);
  D.tasks.forEach(t=>{if(t.course===id)t.course=null});
  D.notes.forEach(n=>{if(n.course===id)n.course=null});
  D.mats.forEach(m=>{if(m.course===id)m.course=null});
  D.cards.forEach(c=>{if(c.course===id)c.course=null});
  toast('Course deleted. Linked items were kept without a course.');
 }
 if(kind==='task'){D.tasks=D.tasks.filter(t=>t.id!==id);toast('Task deleted')}
 if(kind==='note'){D.notes=D.notes.filter(n=>n.id!==id);openNote=null;toast('Note deleted')}
 if(kind==='mat'){D.mats=D.mats.filter(m=>m.id!==id);toast('Material removed')}
 save();refresh();
}
function gradeCard(g){
 const cards=dueCards();if(!cards.length)return;
 const c=cards[cardIdx%cards.length];
 const step=g==='again'?0:g==='good'?1:2;
 c.box=g==='again'?0:Math.min(4,(c.box||0)+step);
 c.due=iso(g==='again'?0:INTERVALS[c.box]||1);
 flipped=false;save();refresh();
}
function makeCards(){
 const n=D.notes.find(x=>x.id===openNote);if(!n)return;
 let added=0;
 n.body.split('\n').map(l=>l.replace(/^- /,'').replace(/\*\*/g,'')).forEach(l=>{
  const m=l.match(/^([^:#]{2,80}):\s*(.{2,})$/);
  if(m&&!D.cards.some(c=>c.front===m[1].trim())){D.cards.push({id:Date.now()+added,front:m[1].trim(),back:m[2].trim(),course:n.course||null,box:0,due:iso(0)});added++}
 });
 save();refresh();
 toast(added?`Added ${added} card${added>1?'s':''} to the library`:'Write lines like "Term: meaning" to create cards');
}

document.addEventListener('click',e=>{
 const t=e.target;
 const theme=t.closest('[data-theme-toggle]');
 if(theme){setTheme(document.body.dataset.theme==='light'?'dark':'light');return}
 const g=t.closest('[data-go]');if(g){go(g.dataset.go);return}
 const d=t.closest('[data-del]');
 if(d){
  const [kind,id]=d.dataset.del.split(':');
  if(d.dataset.armed){delItem(kind,kind==='note'||kind==='task'||kind==='mat'||kind==='course'?(isNaN(+id)?id:+id):id);return}
  d.dataset.armed='1';const old=d.innerHTML;d.innerHTML='Confirm';d.style.width='auto';d.style.padding='0 10px';d.style.borderRadius='999px';
  setTimeout(()=>{if(d.isConnected){delete d.dataset.armed;d.innerHTML=old;d.removeAttribute('style')}},3000);
  return;
 }
 if(t.closest('#pal')&&!t.closest('.palbox')){closePal();return}
 const pl=t.closest('[data-p]');if(pl){const it=palList[+pl.dataset.p];closePal();it?.fn();return}
 const a=t.closest('[data-act]');if(!a)return;
 const act=a.dataset.act, id=a.dataset.id?(isNaN(+a.dataset.id)?a.dataset.id:+a.dataset.id):null;
 if(act==='signout'){signOut();return}
 if(act==='tstart'){startTimer(+$('#focusTask').value||null);return}
 if(act==='tfocus'){startTimer(+id);go('today');return}
 if(act==='cfocus'){startTimer(null);D.timer.course=id;save();go('today');return}
 if(act==='tpause'){D.timer.left=timerLeft();D.timer.paused=true;save();refresh();return}
 if(act==='tresume'){D.timer.endAt=Date.now()+D.timer.left*1000;D.timer.paused=false;save();refresh();return}
 if(act==='tstop'){finishTimer(false);return}
 if(act==='tmove'){setTaskStatus(id,a.dataset.to);return}
 if(act==='texp'){openTask=openTask===id?null:id;R.tasks();return}
 if(act==='nnew'){const n={id:Date.now(),title:'',course:null,tags:'',body:'',pinned:false,ts:Date.now()};D.notes.unshift(n);openNote=n.id;save();R.notes();setTimeout(()=>$('#nTitle')?.focus(),0);return}
 if(act==='nsel'){openNote=id;R.notes();return}
 if(act==='npin'){const n=D.notes.find(x=>x.id===openNote);if(n){n.pinned=!n.pinned;save();R.notes()}return}
 if(act==='nflash'){makeCards();return}
 if(act==='mrev'){const m=D.mats.find(x=>x.id===id);if(m){m.reviewed=!m.reviewed;save();R.library()}return}
 if(act==='cflip'){flipped=true;R.library();return}
 if(act==='cgrade'){gradeCard(a.dataset.g);return}
 if(act==='export'){$('#ioText').value=JSON.stringify(D,null,2);$('#ioText').select();toast('Export ready. Copy it to keep a backup.');return}
 if(act==='importGo'){importBackup();return}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.sub){const [tid,i]=t.dataset.sub.split(':');const task=D.tasks.find(x=>x.id===+tid);if(task){task.subs[+i].done=t.checked;if(task.subs.every(s=>s.done)&&task.subs.length&&task.status!=='done')toast('All subtasks done. Mark the task complete when ready.');save();R.tasks()}return}
 if(t.dataset.mastery){const c=D.courses.find(x=>x.id===t.dataset.mastery);if(c){c.mastery=+t.value;save();R.courses()}return}
 if(t.dataset.grade){const c=D.courses.find(x=>x.id===t.dataset.grade);if(c){c.grade=t.value===''?null:+t.value;save();gpa()}return}
 if(t.dataset.credits){const c=D.courses.find(x=>x.id===t.dataset.credits);if(c){c.credits=+t.value||3;save();gpa()}return}
 if(t.id==='nCourse'){const n=D.notes.find(x=>x.id===openNote);if(n){n.course=t.value||null;save();R.notes()}return}
 if(t.id==='deckSel'){deckKey=t.value;cardIdx=0;flipped=false;R.library();return}
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='nTitle'){const n=D.notes.find(x=>x.id===openNote);if(n){n.title=t.value;n.ts=Date.now();save();$$('.nitem.on b').forEach(b=>b.textContent=(n.pinned?'★ ':'')+(n.title||'Untitled'))}return}
 if(t.id==='nBody'){const n=D.notes.find(x=>x.id===openNote);if(n){n.body=t.value;n.ts=Date.now();save();$('#nPrev').innerHTML=md(n.body)||'<p class="meta">The preview appears here as you write.</p>'}return}
 if(t.id==='nTags'){const n=D.notes.find(x=>x.id===openNote);if(n){n.tags=t.value;save()}return}
 if(t.id==='nq'){R.notes();return}
 if(t.id==='palIn'){palRender();return}
});
document.addEventListener('submit',e=>{
 const f=e.target;
 if(f.id==='authForm'){signIn(e);return}
 e.preventDefault();
 if(f.id==='cForm'){
  const name=$('#cName').value.trim();if(!name)return;
  if(D.courses.some(c=>c.name.toLowerCase()===name.toLowerCase())){toast('A course with that name already exists');return}
  D.courses.push({id:'c'+Date.now(),name,color:COLORS[D.courses.length%COLORS.length],mastery:50,grade:null,credits:3});
  $('#cName').value='';save();refresh();toast('Course added');return;
 }
 if(f.id==='tForm'){
  const title=$('#tTitle').value.trim();if(!title)return;
  D.tasks.unshift({id:Date.now(),title,course:$('#tCourse').value||null,due:$('#tDue').value||null,priority:$('#tPri').value,status:'todo',subs:[]});
  $('#tTitle').value='';$('#tDue').value='';save();refresh();toast('Assignment added to To do');return;
 }
 if(f.dataset.form==='sub'){
  const v=f.querySelector('input').value.trim();if(!v)return;
  const t=D.tasks.find(x=>x.id===+f.dataset.id);if(t){t.subs.push({t:v,done:false});save();R.tasks();}return;
 }
 if(f.id==='mForm'){
  const title=$('#mTitle').value.trim();if(!title)return;
  D.mats.unshift({id:Date.now(),title,course:$('#mCourse').value||null,kind:$('#mKind').value,url:$('#mUrl').value.trim(),reviewed:false});
  $('#mTitle').value='';$('#mUrl').value='';save();refresh();toast('Material added');return;
 }
 if(f.id==='cardForm'){
  const front=$('#cFront').value.trim(),back=$('#cBack').value.trim();if(!front||!back)return;
  D.cards.push({id:Date.now(),front,back,course:$('#cCourse').value||null,box:0,due:iso(0)});
  $('#cFront').value='';$('#cBack').value='';save();refresh();toast('Card added to review');return;
 }
 if(f.id==='setForm'){
  const name=$('#sName').value.trim();if(!name)return;
  D.name=name;D.goal=Math.max(30,+$('#sGoal').value||300);D.focus=+$('#sFocus').value||25;
  save();refresh();toast('Changes saved');return;
 }
 if(f.id==='pinForm'){
  const p=$('#sPin').value.trim();
  if(p&&!/^\d{4,8}$/.test(p)){toast('A PIN is 4 to 8 digits');return}
  const list=users();const rec=list.find(x=>x.u===me);

  (async()=>{rec.pin=p?await hash(p):null;setUsers(list);$('#sPin').value='';toast(p?'PIN updated':'PIN removed')})();
  return;
 }
 if(f.id==='delForm'){
  if($('#delName').value.trim().toLowerCase()!==me){toast('Type your username exactly to delete this account');return}
  localStorage.removeItem('sf:data:'+me);setUsers(users().filter(x=>x.u!==me));
  toast('Account deleted');signOut();return;
 }
});
function importBackup(){
 const raw=$('#ioText').value.trim();
 if(!raw){toast('Paste a backup first');return}
 try{
  const v=JSON.parse(raw);
  if(!Array.isArray(v.tasks)||!Array.isArray(v.courses))throw 0;
  v.name=v.name||me;D=Object.assign(blank(),v);save();toast('Backup restored');refresh();
 }catch(e){toast('That text is not a valid Study-Flow backup')}
}

/* ---------- Quick search ---------- */
let palList=[];
function openPal(){$('#pal').hidden=false;$('#palIn').value='';$('#palIn').focus();palRender()}
function closePal(){$('#pal').hidden=true}
function palRender(){
 const q=$('#palIn').value.trim().toLowerCase();
 const items=[];
 [['today','Today'],['courses','Courses'],['tasks','Assignments'],['notes','Notes'],['library','Library'],['analytics','Analytics'],['settings','Settings']].forEach(([v,n])=>items.push({label:n,meta:'Section',fn:()=>go(v)}));
 D.courses.forEach(c=>items.push({label:c.name,meta:'Course',fn:()=>go('courses')}));
 D.tasks.forEach(t=>items.push({label:t.title,meta:'Assignment',fn:()=>go('tasks')}));
 D.notes.forEach(n=>items.push({label:n.title||'Untitled',meta:'Note',fn:()=>{openNote=n.id;go('notes')}}));
 D.mats.forEach(m=>items.push({label:m.title,meta:'Material',fn:()=>go('library')}));
 palList=items.filter(i=>(i.label+' '+i.meta).toLowerCase().includes(q)).slice(0,12);
 $('#palList').innerHTML=palList.map((it,i)=>`<li><button data-p="${i}" class="${i===0?'sel':''}"><b>${esc(it.label)}</b><span class="meta">${esc(it.meta)}</span></button></li>`).join('')||'<li class="meta" style="padding:10px 12px">Nothing matches that search.</li>';
}
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&me){e.preventDefault();$('#pal').hidden?openPal():closePal();return}
 if(e.key==='Escape')closePal();
 if(e.target.id==='palIn'&&e.key==='Enter'){e.preventDefault();const it=palList[0];closePal();it?.fn()}
 if(e.target.id==='deck'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();flipped=true;R.library()}
});
$('#deck').addEventListener('click',()=>{if(!flipped){flipped=true;R.library()}});

/* ---------- Boot ---------- */
try{document.body.dataset.theme=localStorage.getItem(THEME_KEY)==='light'?'light':'dark'}catch(e){document.body.dataset.theme='dark'}
paintTheme();
$$('[data-ic]').forEach(el=>el.innerHTML=ic(el.dataset.ic));
$('#pillPause').addEventListener('click',()=>{if(!D.timer)return;if(D.timer.paused){D.timer.endAt=Date.now()+D.timer.left*1000;D.timer.paused=false}else{D.timer.left=timerLeft();D.timer.paused=true}save();refresh()});
$('#pillStop').addEventListener('click',()=>finishTimer(false));
const last=localStorage.getItem(KEY_SESS);
if(last&&users().some(u=>u.u===last)){enter(last)}
