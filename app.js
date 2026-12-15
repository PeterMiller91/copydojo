{
const {CRIT,COACHES,RANKS,BANDS,BRIEFS,PATHS,PHASES,WEEKS,FORMULAS,FRAMEWORKS,DRILLS,SWIPE,CAREER,BOOKS}=window.CD;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return ds(d)};
const fmtD=d=>d?d.slice(8)+'.'+d.slice(5,7)+'.':'';
const eur=n=>(Math.round(n*100)/100).toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const band=s=>{let b=BANDS[0][1];for(const [m,n] of BANDS)if(s>=m)b=n;return b};
const rank=x=>{let r=RANKS[0],nx=null;for(let i=0;i<RANKS.length;i++){if(x>=RANKS[i][0]){r=RANKS[i];nx=RANKS[i+1]||null}}return{r:r[1],nx}};
const PASS=70;

// ---------- Zustand ----------
const SAMPLE_DRAFT='Leser: Jana, 41, Sachbearbeiterin, 9 Stunden am Tag am Schreibtisch.\nSchmerzen: Ziehen im unteren Rücken beim Aufstehen, kann nicht mehr mit dem Sohn Fußball spielen, schläft schlecht, Ibuprofen hilft nur kurz, Angst vor Bandscheibenvorfall.\nWünsche: schmerzfrei aus dem Auto steigen, wieder joggen, nicht mehr „alt“ fühlen.\nSchon probiert: Yoga-App (nach 2 Wochen aufgehört), neuer Bürostuhl, Massage.\nIhre Worte: „Ich fühl mich wie 70.“ „Ich hab keine Zeit für noch einen Termin.“';
const SAMPLE_FB={score:56,krit:[68,52,60,40,62],staerke:'„Ich fühl mich wie 70“ ist Gold: echte Sprache der Leserin, die direkt in eine Headline passt.',rot:['Die Wünsche bleiben allgemein. Was genau will Jana am Samstag mit ihrem Sohn tun?','Der Einwand „keine Zeit“ steht da, aber nicht, wie viel Zeit sie wirklich hat. Finde die Zahl.','Es fehlt das echte Problem hinter dem Schmerz: Was verliert sie, wenn es so bleibt?'],neu:'Für alle, die sich mit 41 manchmal wie 70 fühlen, sobald sie aus dem Auto steigen.',next:'Interviewe morgen eine echte Person aus der Zielgruppe 10 Minuten lang und notiere 5 wörtliche Sätze.',beispiel:true};
let S={v:2,week:1,day:1,mode:'plan',drill:null,ai:null,coach:null,path:'alle',drafts:{w1d1:SAMPLE_DRAFT},fb:{w1d1:SAMPLE_FB},done:{},days:[],passed:{},quiz:{},xp:0,
 hist:[{d:ago(1),t:'Drill: Headline-Sprint',c:'Caples',s:52,k:[60,50,35,55,58],w:1,ex:1},{d:ago(2),t:'Drill: Hook-Remix',c:'Hormozi',s:47,k:[55,45,30,60,50],w:1,ex:1},{d:ago(3),t:'Drill: Feature-Nutzen-Leiter',c:'Ogilvy',s:41,k:[50,40,28,42,45],w:1,ex:1}],
 mySwipe:[],ms:{},earn:[],books:{},cwSrc:null,cwOwn:'',careerPath:'kunde',sel:1,drillF:'Alle'};
const INIT=JSON.stringify(S);
const fresh=()=>{const o=JSON.parse(INIT);o.hist=[];o.drafts={};o.fb={};o.sel=1;return o};
const SERVER=!window.claude?.use;
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}};
let TOKEN=null,ME=null,pending=false;
if(SERVER)S=fresh();
if(!SERVER)try{const raw=localStorage.getItem('copydojo');if(raw){const o=JSON.parse(raw);migrate(o);S=Object.assign(S,o)}}catch(e){}
function migrate(o){if(!o.v){o.v=2;o.mode='plan';o.day=Math.min(Math.max(1,o.day||1),5);o.coach=null;delete o.cur}if(o.coach&&!COACHES[o.coach])o.coach=null}
let docRef=null,saveT=null;
const API=p=>p.startsWith('/api/')?'api.php?r='+p.slice(5):p;
const api=(path,opt={})=>fetch(API(path),{...opt,headers:{'content-type':'application/json',...(TOKEN?{authorization:'Bearer '+TOKEN,'x-dojo-token':TOKEN}:{}),...(opt.headers||{})}});
function push(keep){if(!SERVER||!ME||!pending)return;pending=false;api('/api/me',{method:'PUT',body:JSON.stringify({state:S}),keepalive:!!keep}).then(r=>{if(r.status===401)logout('Deine Sitzung ist abgelaufen. Bitte melde dich neu an.');else if(!r.ok){pending=true;$('userBtn').title='Nicht gespeichert, neuer Versuch folgt'}else $('userBtn').title='Gespeichert'}).catch(()=>{pending=true})}
const save=()=>{if(SERVER){if(!ME)return;lsSet('copydojo:'+ME.id,JSON.stringify(S));pending=true;clearTimeout(saveT);saveT=setTimeout(push,1200);return}
 try{localStorage.setItem('copydojo',JSON.stringify(S))}catch(e){}clearTimeout(saveT);saveT=setTimeout(()=>{if(docRef)docRef.set(JSON.parse(JSON.stringify(S))).catch(()=>{})},800)};
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')push(true)});
const netSample=async prompt=>{let r;try{r=await api('/api/coach',{method:'POST',body:JSON.stringify({prompt})})}catch(e){throw{code:'offline'}}
 if(r.status===401){logout('Deine Sitzung ist abgelaufen. Bitte melde dich neu an.');throw{code:'auth'}}if(r.status===429)throw{code:'rate_limited'};if(r.status===503)throw{code:'no_ai'};if(r.status===422)throw{code:'refusal'};if(!r.ok)throw{code:'server'};
 const j=await r.json();return{text:String(j.text||'')}};
const getSample=async()=>{if(window.claude?.use){try{const s=await window.claude.use('sample');if(s)return s}catch(e){}return null}return netSample};
async function askJSON(prompt){const sample=await getSample();if(!sample)throw{code:'unavailable'};
 if(typeof sample.json==='function'){try{return await sample.json(prompt)}catch(x){if(x&&x.code)throw x}}
 const r=await sample(prompt);const t=r.text||'';return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}
const errMsg=x=>x&&x.code==='refusal'?'Der Coach hat diesen Text nicht bewertet. Formuliere ihn etwas anders und versuch es noch einmal.':x&&x.code==='auth'?'Bitte melde dich erneut an.':x&&x.code==='no_ai'?'Der KI-Coach ist auf dem Server noch nicht eingerichtet: ANTHROPIC_API_KEY fehlt in der Konfiguration.':x&&x.code==='offline'?'Keine Verbindung. Prüf dein Internet und versuch es noch mal.':x&&x.code==='unavailable'?'Der KI-Coach ist in dieser Ansicht nicht verfügbar. Öffne die App auf claude.ai.':x&&x.code==='rate_limited'?'Kurz zu viele Anfragen. Warte eine Minute und versuch es noch mal.':x&&x.code==='not_granted'?'Der Coach braucht deine Erlaubnis. Klick noch mal und bestätige.':'Das hat nicht geklappt. Versuch es noch einmal.';

// ---------- Aufgaben ----------
function briefs(){const l=S.path==='alle'?BRIEFS:BRIEFS.filter(b=>b.w===S.path);return l.length?l:BRIEFS}
function pickBrief(n){const l=briefs();return l[((n%l.length)+l.length)%l.length]}
function cur(){
 if(S.mode==='ai'&&S.ai)return{...S.ai,key:S.ai.key,kind:'KI-Aufgabe',test:false};
 if(S.mode==='drill'&&S.drill){const d=DRILLS.find(x=>x.id===S.drill);if(d){const b=pickBrief(DRILLS.indexOf(d)+S.week*3);return{t:d.t,aufgabe:d.a,tip:d.tip,min:d.min,c:d.c,p:b.p,zg:b.zg,f:b.f,key:'drill-'+d.id,kind:'Drill',test:false}}}
 const W=WEEKS[S.week-1],test=S.day===5,b=pickBrief((S.week-1)*5+S.day);
 return{t:test?'Wochentest: '+W.t:W.t,aufgabe:test?W.test:W.tasks[S.day-1],tip:W.regeln[(S.day-1)%4],min:test?30:20,c:W.c,p:b.p,zg:b.zg,f:b.f,key:'w'+S.week+'d'+S.day,kind:test?'Wochentest':'Tag '+S.day,test};
}
const coachOf=e=>S.coach&&COACHES[S.coach]?S.coach:e.c;

// ---------- Kopfzeile ----------
function activeDays(){return new Set([...S.hist.map(h=>h.d),...S.days])}
function streak(){const d=activeDays();let n=0;for(let i=d.has(today())?0:1;d.has(ago(i));i++)n++;return n}
function avg10(){const a=S.hist.slice(0,10);return a.length?Math.round(a.reduce((x,h)=>x+h.s,0)/a.length):null}
function stats(){renderPbar();$('sStreak').textContent=streak();$('sWeek').textContent=S.week;const a=avg10();$('sAvg').textContent=a??'–';$('sXp').textContent=S.xp.toLocaleString('de-DE');$('sRank').textContent=rank(S.xp).r}
function addXp(n){S.xp+=n}

// ---------- Heute ----------
function renderToday(){
 const e=cur(),W=WEEKS[S.week-1],ph=PHASES.find(p=>S.week>=p.w[0]&&S.week<=p.w[1]);
 $('dTitle').textContent=e.t;
 $('dSub').textContent=(S.mode==='plan'?`Woche ${S.week} · ${e.kind} von 5 · Phase ${PHASES.indexOf(ph)+1}: ${ph.t}. `:`${e.kind} · außerhalb des Lehrplans. `)+'Heute rund 35 Minuten: aufwärmen, Lektion lesen, dann die Hauptübung mit Feedback.';
 const dn=S.done[today()]||[];
 const blocks=[['Aufwärmen','Headline-Sprint, 8 Min','warm'],['Video & Lektion',`„${W.t}“, 7 Min`,'lesson'],['Hauptübung',(S.mode==='plan'?e.kind:'Tag '+S.day)+', '+(S.day===5?'30':'20')+' Min','main']];
 $('strip').innerHTML=blocks.map((b,i)=>`<div class="blk${dn.includes(i)?' done':''}"><button class="ck" data-ck="${i}" aria-label="${esc(b[0])} abhaken">${dn.includes(i)?'✓':i+1}</button><button class="t" data-go="${b[2]}"><b>${esc(b[0])}</b><br><span class="m">${esc(b[1])}</span></button></div>`).join('');
 const V=window.Video;if(V)$('dVid').innerHTML=(S.week===1&&!V.hooks.watched('intro')?V.poster('intro',true):'')+V.poster('m'+S.week,true);
 $('brief').innerHTML=`<dt>Produkt</dt><dd>${esc(e.p)}</dd><dt>Zielgruppe</dt><dd>${esc(e.zg)}</dd>${e.f?`<dt>Fakten</dt><dd>${esc(e.f)}</dd>`:''}<dt>Aufgabe</dt><dd><span class="task">${esc(e.aufgabe)}</span></dd><dt>Tipp</dt><dd>${esc(e.tip)}</dd>`;
 $('draft').value=S.drafts[e.key]||'';count();
 const ck=coachOf(e);$('coachSel').innerHTML=Object.entries(COACHES).map(([k,c])=>`<option value="${k}"${k===ck?' selected':''}>Coach: ${c.n}${k===e.c?' (empfohlen)':''}</option>`).join('');
 $('pathSel').innerHTML=`<option value="alle">Alle Geldwege</option>`+Object.entries(PATHS).map(([k,n])=>`<option value="${k}"${k===S.path?' selected':''}>${n}</option>`).join('');
 $('backPlan').hidden=S.mode==='plan';
 $('rate').textContent=e.test?'Wochentest abgeben':'Vom Coach bewerten lassen';
 if(!tInt){tLeft=e.min*60;tick()}
 renderFb($('fb'),S.fb[e.key]);renderDayAct();$('pro').innerHTML='';
 renderQuizBox($('todayQuiz'),S.week,S.mode==='plan'&&S.day===5);
}
function count(){const w=$('draft').value.trim().split(/\s+/).filter(Boolean).length;$('count').textContent=w+' Wörter · wird automatisch gespeichert'}
function renderFb(el,f,msg){
 if(msg){el.innerHTML=msg;return}
 if(!f){el.innerHTML='<p class="note">Noch keine Bewertung. Schreib deinen Entwurf und lass ihn bewerten. Du bekommst einen Score, deine Werte in 5 Fähigkeiten, drei Rotstift-Anmerkungen, eine verbesserte Version und eine Übung für morgen.</p>';return}
 el.innerHTML=`<div class="score"><b>${esc(f.score)}</b><span>von 100</span><span class="band">${esc(band(f.score))}</span></div>
 <div class="crit">${CRIT.map((c,i)=>`<span>${c}</span><span class="tr"><i style="width:${Math.max(0,Math.min(100,+f.krit[i]||0))}%"></i></span><span class="v">${esc(f.krit[i])}</span>`).join('')}</div>
 <p class="lab">Was funktioniert</p><p>${esc(f.staerke)}</p>
 <p class="lab">Rotstift</p><ul class="marks">${(f.rot||[]).map(r=>`<li>${esc(r)}</li>`).join('')}</ul>
 <p class="lab">So könnte es aussehen</p><div class="rew">${esc(f.neu)}</div>
 <p class="lab">Nächster Schritt</p><p>${esc(f.next)}</p>
 ${f.beispiel?'<p class="note">Beispiel-Bewertung zum Zeigen der App.</p>':''}`;
}
function renderDayAct(){
 const e=cur(),f=S.fb[e.key],el=$('dayAct');
 if(!f){el.innerHTML='';return}
 let h='';
 if(S.mode==='plan'&&e.test){
  h=f.score>=PASS?`<div class="verdict pass">Bestanden mit ${esc(f.score)} Punkten.</div>${S.week<24?`<button class="pri" id="nextWeek">Weiter zu Woche ${S.week+1}</button>`:'<p class="okc">Du hast alle 24 Wochen geschafft.</p>'}`
   :`<div class="verdict fail">Noch nicht bestanden: ${esc(f.score)} von ${PASS} Punkten. Überarbeite deinen Text mit den Rotstift-Anmerkungen und gib ihn erneut ab.</div>`;
 }else if(S.mode==='plan'&&!f.beispiel){h=`<button class="pri" id="nextDay">Tag abschließen, weiter zu ${S.day===4?'Wochentest':'Tag '+(S.day+1)}</button>`}
 else if(S.mode==='plan'&&f.beispiel){h=`<p class="note">Schreib deinen eigenen Entwurf und lass ihn bewerten, um den Tag abzuschließen.</p>`}
 el.innerHTML=h+`<div class="bar"><button class="ghost sm" id="proBtn">Profi-Version mit Erklärung zeigen</button></div>`;
}
async function rate(){
 const e=cur(),txt=$('draft').value.trim(),c=COACHES[coachOf(e)];
 if(txt.length<10){renderFb($('fb'),null,'<p class="err">Schreib erst ein paar Zeilen, dann kann der Coach bewerten.</p>');return}
 $('rate').disabled=true;renderFb($('fb'),null,'<p class="note">Der Coach liest deinen Text …</p>');$('dayAct').innerHTML='';
 const W=WEEKS[S.week-1];
 try{
  const f=await review({coach:c,thema:e.t,lektion:S.mode==='plan'?W.kern+' Regeln: '+W.regeln.join(' '):'',produkt:e.p+(e.f?' ('+e.f+')':''),zg:e.zg,aufgabe:e.aufgabe,text:txt,test:e.test});
  S.fb[e.key]=f;S.hist.unshift({d:today(),t:(S.mode==='plan'?'W'+S.week+' '+e.kind+': ':e.kind+': ')+e.t.replace('Wochentest: ',''),c:c.n,s:f.score,k:f.krit,w:S.week});
  addXp(f.score);const dn=S.done[today()]||[];if(!dn.includes(2))dn.push(2);S.done[today()]=dn;
  if(e.test&&f.score>=PASS&&!S.passed[S.week]){S.passed[S.week]=f.score;addXp(200)}
  save();renderToday();stats();renderProg();renderPlan();
 }catch(x){renderFb($('fb'),null,`<p class="err">${errMsg(x)}</p>`)}finally{$('rate').disabled=false}
}
async function review(o){
 const f=await askJSON(`Du bist ein strenger, aber ermutigender Copywriting-Coach. Bewerte nach diesen Prinzipien: ${o.coach.p}
Der Schüler hat als Anfänger begonnen und will das Niveau der besten Texter der Welt erreichen. Sei ehrlich, konkret und zitiere Stellen aus seinem Text. Gib nicht vor, die genannte Person zu sein.
${o.lektion?'AKTUELLE LEKTION: '+o.lektion+'\n':''}ÜBUNG/TEXTART: ${o.thema}
${o.produkt?'PRODUKT: '+o.produkt+'\n':''}${o.zg?'ZIELGRUPPE: '+o.zg+'\n':''}${o.aufgabe?'AUFGABE: '+o.aufgabe+'\n':''}${o.test?'Dies ist ein Wochentest. Ab 70 Punkten gilt er als bestanden. Bewerte streng: 70 heißt, die Lektion ist sicher beherrscht.\n':''}TEXT DES SCHÜLERS:
"""${o.text}"""
Antworte NUR mit JSON auf Deutsch in genau diesem Format:
{"score":0-100,"krit":[Klarheit,Nutzen,Spezifität,Neugier,Zielgruppen-Fit als Zahlen 0-100],"staerke":"ein Satz, was gut ist","rot":["3 konkrete Kritikpunkte, je ein Satz"],"neu":"die beste Zeile bzw. eine kurze Passage, verbessert umgeschrieben","next":"eine konkrete Übung für morgen, ein Satz"}
Skala: 0-39 Anfänger, 40-59 solide, 60-74 Profi-Niveau, 75-89 Elite, 90+ Meister-Niveau wie die besten Texter der Geschichte. Bewerte realistisch.`);
 f.score=Math.max(0,Math.min(100,Math.round(+f.score||0)));f.krit=CRIT.map((_,i)=>Math.max(0,Math.min(100,Math.round(+(f.krit||[])[i]||0))));f.rot=(f.rot||[]).slice(0,5);return f;
}
async function proVersion(){
 const e=cur(),c=COACHES[coachOf(e)],el=$('pro');$('proBtn').disabled=true;el.innerHTML='<p class="note">Die Profi-Version wird geschrieben …</p>';
 try{const r=await askJSON(`Du bist ein Weltklasse-Werbetexter und arbeitest nach diesen Prinzipien: ${c.p}
Löse diese Übung auf Meister-Niveau, auf Deutsch, damit ein Schüler daraus lernt. Gib nicht vor, die genannte Person zu sein. Erfinde keine Kundenstimmen oder Zahlen über die Fakten hinaus; markiere Platzhalter in eckigen Klammern.
ÜBUNG: ${e.t}
PRODUKT: ${e.p}${e.f?' ('+e.f+')':''}
ZIELGRUPPE: ${e.zg}
AUFGABE: ${e.aufgabe}
Antworte NUR mit JSON: {"text":"deine Lösung","techniken":["4 bis 6 Techniken, die du benutzt hast, je ein Satz mit Bezug auf eine Stelle im Text"]}`);
  S.pro=S.pro||{};S.pro[e.key]={t:e.t,text:String(r.text||'')};save();
  el.innerHTML=`<p class="lab" style="margin-top:16px">Profi-Version</p><div class="rew">${esc(r.text)}</div><p class="lab">Was sie stark macht</p><ul class="marks">${(r.techniken||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p class="note">Tipp: Schreib sie unter „Copywork“ einmal ab.</p>`;renderCwSrc();
 }catch(x){el.innerHTML=`<p class="err">${errMsg(x)}</p>`}finally{const b=$('proBtn');if(b)b.disabled=false}
}
async function aiTask(){
 const b=$('aiTask');b.disabled=true;const W=WEEKS[S.week-1];
 try{const r=await askJSON(`Erstelle eine neue, realistische Copywriting-Übungsaufgabe auf Deutsch für einen Schüler in Woche ${S.week} von 24. Thema der Woche: ${W.t}. ${W.kern}
Geldweg: ${S.path==='alle'?'beliebig (Kundenarbeit, eigenes Produkt, Social Media oder E-Commerce/Affiliate)':PATHS[S.path]}.
Erfinde ein glaubwürdiges Produkt oder Unternehmen mit konkreten Fakten (Preis, Zahlen, Besonderheit) und eine klar umrissene Zielgruppe. Die Aufgabe ist in 20 Minuten machbar.
Antworte NUR mit JSON: {"t":"kurzer Titel","p":"Produkt","zg":"Zielgruppe","f":"Fakten","aufgabe":"Aufgabe in 1-2 Sätzen","tip":"ein Tipp"}`);
  S.ai={t:String(r.t||'KI-Aufgabe'),p:String(r.p||''),zg:String(r.zg||''),f:String(r.f||''),aufgabe:String(r.aufgabe||''),tip:String(r.tip||''),min:20,c:W.c,key:'ai-'+Date.now()};S.mode='ai';save();renderToday();
 }catch(x){renderFb($('fb'),null,`<p class="err">${errMsg(x)}</p>`)}finally{b.disabled=false}
}

// ---------- Quiz ----------
const quizState={};
function renderQuizBox(el,w,show){
 if(!show){el.innerHTML='';return}
 const W=WEEKS[w-1],q=quizState[w],best=S.quiz[w];
 let h=`<h2>Theorie-Quiz: ${esc(W.t)}</h2><p class="sub">5 Fragen zur Lektion, erstellt vom Coach.${best!=null?' Dein bestes Ergebnis: '+best+' von 5.':''}</p>`;
 if(!q)h+=`<div class="bar"><button class="ghost" data-quiz="${w}">Quiz starten</button></div>`;
 else if(q.loading)h+='<p class="note">Fragen werden erstellt …</p>';
 else if(q.err)h+=`<p class="err">${esc(q.err)}</p><div class="bar"><button class="ghost" data-quiz="${w}">Neu versuchen</button></div>`;
 else{h+='<div class="quiz">'+q.fragen.map((f,i)=>`<div class="qq"><b>${i+1}. ${esc(f.f)}</b><div class="opts">${f.o.map((o,j)=>`<button data-qa="${w}:${i}:${j}" class="${q.ans[i]!=null?(j===f.a?'right':j===q.ans[i]?'wrong':''):''}"${q.ans[i]!=null?' disabled':''}>${esc(o)}</button>`).join('')}</div>${q.ans[i]!=null?`<p class="note">${esc(f.e)}</p>`:''}</div>`).join('')+'</div>';
  const n=q.ans.filter(a=>a!=null).length;if(n===q.fragen.length){const r=q.fragen.filter((f,i)=>q.ans[i]===f.a).length;h+=`<div class="verdict ${r>=4?'pass':'fail'}">${r} von ${q.fragen.length} richtig.</div><div class="bar"><button class="ghost" data-quiz="${w}">Neues Quiz</button></div>`}}
 el.innerHTML=h;
}
async function startQuiz(w){
 const W=WEEKS[w-1];quizState[w]={loading:true};rerenderQuiz(w);
 try{const r=await askJSON(`Erstelle 5 Multiple-Choice-Fragen auf Deutsch zu dieser Copywriting-Lektion. Prüfe Verständnis und Anwendung, nicht Auswendiglernen. Jede Frage hat 4 Antworten, genau eine ist richtig.
LEKTION: ${W.t}. ${W.kern} Regeln: ${W.regeln.join(' ')} Schwach: "${W.schwach}" Stark: "${W.stark}" Typischer Fehler: ${W.fehler}
Antworte NUR mit JSON: {"fragen":[{"f":"Frage","o":["A","B","C","D"],"a":Index der richtigen Antwort 0-3,"e":"kurze Erklärung"}]}`);
  const fr=(r.fragen||[]).filter(f=>f&&Array.isArray(f.o)&&f.o.length>=2).slice(0,5).map(f=>({f:String(f.f),o:f.o.map(String),a:Math.max(0,Math.min(f.o.length-1,+f.a||0)),e:String(f.e||'')}));
  if(!fr.length)throw{};quizState[w]={fragen:fr,ans:fr.map(()=>null)};
 }catch(x){quizState[w]={err:errMsg(x)}}rerenderQuiz(w);
}
function answer(w,i,j){const q=quizState[w];if(!q||q.ans[i]!=null)return;q.ans[i]=j;if(j===q.fragen[i].a)addXp(20);
 if(q.ans.every(a=>a!=null)){const r=q.fragen.filter((f,k)=>q.ans[k]===f.a).length;S.quiz[w]=Math.max(S.quiz[w]||0,r)}save();stats();rerenderQuiz(w)}
function rerenderQuiz(w){if(w===S.week&&S.mode==='plan'&&S.day===5)renderQuizBox($('todayQuiz'),w,true);if(S.sel===w)renderQuizBox($('lessonQuiz'),w,true)}

// ---------- Lehrplan ----------
function renderPlan(){
 $('weeks').innerHTML=PHASES.map((p,pi)=>`<h3>${pi+1}. ${esc(p.t)}</h3>`+WEEKS.slice(p.w[0]-1,p.w[1]).map((W,k)=>{const n=p.w[0]+k;const cls=(S.passed[n]?' pass':'')+(n===S.week?' now':'')+(n===S.sel?' sel':'')+(n>S.week&&!S.passed[n]?' lock':'');
  return`<button class="wb${cls}" data-wk="${n}"><span class="n">${S.passed[n]?'✓':n}</span><span class="t">${esc(W.t)}</span></button>`}).join('')).join('');
 const n=S.sel,W=WEEKS[n-1],ph=PHASES.find(p=>n>=p.w[0]&&n<=p.w[1]);
 const locked=n>S.week&&!S.passed[n];
 $('lesson').innerHTML=`<p class="lab">Woche ${n} · Phase ${PHASES.indexOf(ph)+1}: ${esc(ph.t)} · ${esc(ph.z)}</p><h2 style="font-size:clamp(26px,3.4vw,36px)">${esc(W.t)}</h2>
 ${window.Video?`<div style="margin:16px 0 4px;max-width:720px">${Video.poster('m'+n)}</div>`:''}
 <p class="kern">${esc(W.kern)}</p>
 <h3>Die Regeln</h3><ol style="margin-top:8px">${W.regeln.map(r=>`<li>${esc(r)}</li>`).join('')}</ol>
 <div class="two"><div class="box bad"><p class="lab">Schwach</p><p class="ex">${esc(W.schwach)}</p></div><div class="box good"><p class="lab">Stark</p><p class="ex">${esc(W.stark)}</p></div></div>
 <p><b>Typischer Anfängerfehler:</b> ${esc(W.fehler)}</p>
 <p><b>Coach dieser Woche:</b> ${esc(COACHES[W.c].n)} · <b>Lesestoff:</b> ${esc(W.buch)}</p>
 <h3 style="margin-top:18px">Aufgaben der Woche</h3><ol style="margin-top:8px">${W.tasks.map((t,i)=>`<li>${esc(t)}${n<S.week||S.passed[n]||(n===S.week&&i+1<S.day)?' <span class="okc">✓</span>':''}</li>`).join('')}<li><b>Wochentest:</b> ${esc(W.test)} ${S.passed[n]?`<span class="okc">bestanden (${S.passed[n]})</span>`:''}</li></ol>
 <div class="bar">${n===S.week?'<button class="pri" data-go="main">Zur heutigen Aufgabe</button>':locked?`<span class="note">Gesperrt bis zum Wochentest von Woche ${n-1}.</span><button class="ghost sm" data-jump="${n}">Trotzdem springen</button>`:`<button class="ghost" data-jump="${n}">Diese Woche wiederholen</button>`}</div>
 <div class="sec" id="lessonQuiz"></div>`;
 renderQuizBox($('lessonQuiz'),n,true);
}

// ---------- Formeln, Drills, Swipe ----------
function renderStatic(){
 $('formulas').innerHTML=FORMULAS.map((f,i)=>`<div class="fx"><b>${esc(f[0])}</b><span>${esc(f[1])}</span><button class="ghost sm" data-fx="${i}">In Entwurf</button></div>`).join('');
 $('frameworks').innerHTML=FRAMEWORKS.map((f,i)=>`<div class="card"><h3>${esc(f.n)}</h3><div class="steps">${f.s.map(s=>`<span>${esc(s)}</span>`).join('')}</div><p class="q">Für: ${esc(f.u)}</p><button class="ghost sm" data-video="fw${i}">Video ansehen · ${window.Video?Video.duration('fw'+i):''} Min${window.Video&&Video.hooks.watched('fw'+i)?' · angesehen':''}</button></div>`).join('');
 if(window.Video)$('fxVid').innerHTML=Video.poster('formeln');
 $('swipe').innerHTML=SWIPE.map(s=>`<div class="card"><span class="who">${esc(s.who)}</span><blockquote>${esc(s.q)}</blockquote><p>${esc(s.w)}</p><p class="q">Frage: ${esc(s.f)}</p><button class="ghost sm" data-dr="${s.ex}">Passender Drill</button></div>`).join('');
 $('books').innerHTML=BOOKS.map((b,i)=>`<li><label><input type="checkbox" data-book="${i}"${S.books[i]?' checked':''}><span><b>${esc(b[0])}</b> · ${esc(b[1])}<br><span class="note" style="margin:0">Ab Woche ${b[2]}: ${esc(b[3])}</span></span></label></li>`).join('');
}
function renderDrills(){
 const types=['Alle',...new Set(DRILLS.map(d=>d.typ))];
 $('drillChips').innerHTML=types.map(t=>`<button class="${t===S.drillF?'on':''}" data-df="${esc(t)}">${esc(t)}</button>`).join('');
 $('drills').innerHTML=DRILLS.filter(d=>S.drillF==='Alle'||d.typ===S.drillF).map(d=>{const best=Math.max(0,...S.hist.filter(h=>h.t==='Drill: '+d.t).map(h=>h.s));
  return`<div class="card"><span class="who">${esc(d.typ)} · ${d.min} Min · Coach ${esc(COACHES[d.c].n)}</span><h3>${esc(d.t)}</h3><p>${esc(d.a)}</p>${best?`<p class="q">Bester Score: ${best}</p>`:''}<button data-dr="${d.id}">Üben</button></div>`}).join('');
}
function renderMySwipe(){
 $('mySwipe').innerHTML=S.mySwipe.length?S.mySwipe.map((m,i)=>`<div class="card"><span class="who">${esc(m.src||'Ohne Quelle')} · ${fmtD(m.d)}</span><p style="font:16px/1.5 'Courier Prime',monospace;white-space:pre-wrap">${esc(m.text)}</p>${m.why?`<p class="q">Warum: ${esc(m.why)}</p>`:''}<div class="bar" style="margin-top:4px"><button class="ghost sm" data-cwm="${i}">Abschreiben</button><button class="ghost sm" data-msdel="${i}">Löschen</button></div></div>`).join(''):'<p class="note">Noch leer. Speichere jeden Tag einen Text, der dich zum Klicken, Lesen oder Kaufen gebracht hat.</p>';
}

// ---------- Text-Check ----------
const TYPES=['Headline','Hook / Social-Post','E-Mail','Anzeige','Landingpage','Produkttext','Sales Letter / VSL','Kaltnachricht','Sonstiges'];
function renderCheck(){
 $('ckType').innerHTML=TYPES.map(t=>`<option>${t}</option>`).join('');
 $('ckCoach').innerHTML=Object.entries(COACHES).map(([k,c])=>`<option value="${k}">${c.n}</option>`).join('');
}
async function checkText(){
 const txt=$('ckText').value.trim();if(txt.length<10){$('ckFb').innerHTML='<p class="err">Füg zuerst einen Text ein.</p>';return}
 const c=COACHES[$('ckCoach').value],t=$('ckType').value;$('ckRate').disabled=true;$('ckFb').innerHTML='<p class="note">Der Coach liest …</p>';
 try{const f=await review({coach:c,thema:t,zg:$('ckZg').value.trim(),text:txt});renderFb($('ckFb'),f);
  S.hist.unshift({d:today(),t:'Text-Check: '+t,c:c.n,s:f.score,k:f.krit,w:S.week});addXp(Math.round(f.score/2));save();stats();renderProg();
 }catch(x){$('ckFb').innerHTML=`<p class="err">${errMsg(x)}</p>`}finally{$('ckRate').disabled=false}
}

// ---------- Copywork ----------
let cwStart=0;
function cwSources(){const l=[];Object.entries(S.pro||{}).forEach(([k,v])=>l.push({id:'pro:'+k,n:'Profi-Version: '+v.t,text:v.text}));
 Object.entries(S.fb).forEach(([k,f])=>{if(f&&f.neu)l.push({id:'fb:'+k,n:'Verbesserte Zeile ('+k+')',text:f.neu})});
 S.mySwipe.forEach((m,i)=>l.push({id:'ms:'+i,n:'Sammlung: '+m.text.slice(0,40),text:m.text}));
 if(S.cwOwn)l.unshift({id:'own',n:'Eigene Vorlage',text:S.cwOwn});return l}
function renderCwSrc(){const l=cwSources();if(!S.cwSrc&&l.length)S.cwSrc=l[0].id;
 $('cwSrc').innerHTML=l.length?l.map(s=>`<option value="${esc(s.id)}"${s.id===S.cwSrc?' selected':''}>${esc(s.n)}</option>`).join(''):'<option>Noch keine Vorlagen</option>';cwRender()}
function cwText(){const s=cwSources().find(x=>x.id===S.cwSrc);return s?s.text:''}
function cwRender(){
 const src=cwText(),typed=$('cwType').value;let h='',ok=0;
 for(let i=0;i<typed.length&&i<src.length;i++){const c=typed[i]===src[i];if(c)ok++;h+=`<span class="${c?'c':'x'}">${esc(src[i])}</span>`}
 h+=`<span class="cur"></span><span class="rest">${esc(src.slice(typed.length))}</span>`;
 $('cwView').innerHTML=src?h:'<span class="rest">Wähle oder füge eine Vorlage ein. Profi-Versionen vom Coach und deine Swipe-Sammlung erscheinen hier automatisch.</span>';
 $('cwAcc').textContent=typed.length?Math.round(ok/Math.min(typed.length,src.length||1)*100)+' %':'–';
 $('cwPct').textContent=src?Math.min(100,Math.round(typed.length/src.length*100))+' %':'0 %';
 const min=(Date.now()-cwStart)/60000;$('cwWpm').textContent=typed.length&&cwStart&&min>0.05?Math.round(typed.trim().split(/\s+/).length/min):'–';
 if(src&&typed.length>=src.length&&!cwRender.done){cwRender.done=true;addXp(30);S.days.push(today());save();stats()}
}

// ---------- Karriere ----------
function renderCareer(){
 $('pathChips').innerHTML=Object.entries(CAREER).map(([k,c])=>`<button class="${k===S.careerPath?'on':''}" data-cp="${k}">${esc(c.t)}</button>`).join('');
 const C=CAREER[S.careerPath];$('pathT').textContent=C.t;$('pathZ').textContent='Ziel: '+C.z;
 $('milestones').innerHTML=C.m.map((m,i)=>{const id=S.careerPath+i;return`<li><label><input type="checkbox" data-ms="${id}"${S.ms[id]?' checked':''}><span>${esc(m)}${S.ms[id]?` <span class="note" style="margin:0">· ${fmtD(S.ms[id])}</span>`:''}</span></label></li>`}).join('');
 $('ePath').innerHTML=Object.entries(PATHS).map(([k,n])=>`<option value="${k}"${k===S.careerPath?' selected':''}>${n}</option>`).join('');
 if(!$('eDate').value)$('eDate').value=today();
 const sum=S.earn.reduce((x,e)=>x+e.a,0),m=today().slice(0,7),ms=S.earn.filter(e=>e.d.slice(0,7)===m).reduce((x,e)=>x+e.a,0);
 $('earnSum').textContent=eur(sum);$('earnMonth').textContent=eur(ms);$('msDone').textContent=Object.keys(S.ms).length;
 $('earnList').innerHTML=S.earn.length?S.earn.map((e,i)=>`<tr><td style="white-space:nowrap">${fmtD(e.d)}</td><td>${esc(e.n||PATHS[e.p])}<br><span class="note" style="margin:0">${esc(PATHS[e.p]||'')}</span></td><td class="n">${eur(e.a)}</td><td><button class="ghost sm" data-edel="${i}" aria-label="Eintrag löschen">×</button></td></tr>`).join(''):'<tr><td colspan="4" class="note">Noch keine Einnahmen. Dein erster Meilenstein wartet.</td></tr>';
}

// ---------- Fortschritt ----------
function renderProg(){
 const h=S.hist,a=avg10(),rk=rank(S.xp);
 const avg=CRIT.map((_,i)=>h.length?Math.round(h.reduce((x,r)=>x+(r.k?.[i]||0),0)/h.length):0);
 $('kpis').innerHTML=`<div class="kpi"><div class="big">${esc(rk.r)}</div><div class="lab">${rk.nx?`Noch ${(rk.nx[0]-S.xp).toLocaleString('de-DE')} XP bis ${esc(rk.nx[1])}`:'Höchster Rang erreicht'}</div></div>
 <div class="kpi"><div class="big">${a??'–'}</div><div class="lab">Ø Score der letzten 10 Texte${a!=null?' · '+esc(band(a)):''}</div></div>
 <div class="kpi"><div class="big">${a!=null?Math.max(0,90-a):'–'}</div><div class="lab">Punkte bis Meister-Niveau (90)</div></div>
 <div class="kpi"><div class="big">${Object.keys(S.passed).length}/24</div><div class="lab">Wochentests bestanden</div></div>
 <div class="kpi"><div class="big">${Object.keys(S.videos||{}).length}/${window.Video?Video.ALL().length:40}</div><div class="lab">Erklärvideos angesehen</div></div>`;
 $('skills').innerHTML=CRIT.map((c,i)=>`<span>${c}</span><span class="tr"><i style="width:${avg[i]}%"></i></span><span class="v">${avg[i]}</span>`).join('');
 const wk={};h.forEach(r=>{if(r.w){(wk[r.w]=wk[r.w]||[]).push(r.s)}});
 const wl=Object.keys(wk).map(Number).sort((x,y)=>x-y);
 $('weekly').innerHTML=wl.length?wl.map(w=>{const v=Math.round(wk[w].reduce((x,y)=>x+y,0)/wk[w].length);return`<span>Woche ${w}</span><span class="tr"><i class="${v>=PASS?'':'r'}" style="width:${v}%"></i></span><span class="v">${v}</span>`}).join(''):'<span class="note" style="grid-column:1/-1">Noch keine Daten.</span>';
 const cnt={};[...h.map(r=>r.d),...S.days].forEach(d=>cnt[d]=(cnt[d]||0)+1);
 let cells='';for(let i=55;i>=0;i--){const n=cnt[ago(i)]||0;cells+=`<i class="${n>1?'l2':n?'l1':''}" title="${ago(i)}"></i>`}$('heat').innerHTML=cells;
 $('hist').innerHTML=h.length?h.slice(0,40).map(r=>`<tr><td style="white-space:nowrap">${fmtD(r.d)}</td><td>${esc(r.t)}${r.ex?' <span class="tag">Beispiel</span>':''}</td><td>${esc(r.c)}</td><td class="n"><b>${esc(r.s)}</b></td></tr>`).join(''):'<tr><td colspan="4" class="note">Noch keine bewerteten Texte. Starte mit der Übung von heute.</td></tr>';
 const hasS=h.some(r=>r.ex)||Object.values(S.fb).some(f=>f&&f.beispiel);$('sampleNote').style.display=h.some(r=>r.ex)?'':'none';$('reset').style.display=hasS?'':'none';
}

// ---------- Routing ----------
const VIEWS=['heute','lehrplan','formeln','drills','swipe','check','copywork','karriere','fortschritt','nutzer'];
function route(){const v=(location.hash||'#heute').slice(1),ok=VIEWS.includes(v)&&(v!=='nutzer'||ME?.admin)?v:'heute';
 document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+ok));
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+ok));
 if(ok==='copywork')renderCwSrc();if(ok==='nutzer')loadAdmin()}
const go=h=>{if(location.hash==='#'+h)route();else location.hash='#'+h;scrollTo(0,0)};

// ---------- Timer ----------
let tLeft=1200,tInt=null;
function tick(){$('timer').textContent=tLeft<=0?'Zeit!':String(Math.floor(tLeft/60)).padStart(2,'0')+':'+String(tLeft%60).padStart(2,'0')}
$('tbtn').addEventListener('click',()=>{if(tInt){clearInterval(tInt);tInt=null;$('tbtn').textContent='Weiter';return}
 if(tLeft<=0)tLeft=cur().min*60;$('tbtn').textContent='Pause';tInt=setInterval(()=>{tLeft--;tick();if(tLeft<=0){clearInterval(tInt);tInt=null;$('tbtn').textContent='Neu'}},1000)});

// ---------- Events ----------
$('draft').addEventListener('input',()=>{S.drafts[cur().key]=$('draft').value;count();save()});
$('coachSel').addEventListener('change',e=>{S.coach=e.target.value===cur().c?null:e.target.value;save()});
$('pathSel').addEventListener('change',e=>{S.path=e.target.value;save();renderToday()});
$('rate').addEventListener('click',rate);
$('aiTask').addEventListener('click',aiTask);
$('backPlan').addEventListener('click',()=>{S.mode='plan';save();renderToday()});
$('ckRate').addEventListener('click',checkText);
$('ckText').addEventListener('input',()=>{$('ckCount').textContent=$('ckText').value.trim().split(/\s+/).filter(Boolean).length+' Wörter'});
$('cwSrc').addEventListener('change',e=>{S.cwSrc=e.target.value;$('cwType').value='';cwStart=0;cwRender.done=false;save();cwRender()});
$('cwUse').addEventListener('click',()=>{S.cwOwn=$('cwOwn').value.trim();if(!S.cwOwn)return;S.cwSrc='own';$('cwType').value='';cwStart=0;cwRender.done=false;save();renderCwSrc()});
$('cwType').addEventListener('input',()=>{if(!cwStart)cwStart=Date.now();cwRender()});
$('mySwipeForm').addEventListener('submit',e=>{e.preventDefault();const t=$('msText').value.trim();if(!t)return;S.mySwipe.unshift({text:t,src:$('msSrc').value.trim(),why:$('msWhy').value.trim(),d:today()});addXp(10);
 $('msText').value=$('msSrc').value=$('msWhy').value='';save();renderMySwipe();stats()});
$('earnForm').addEventListener('submit',e=>{e.preventDefault();const a=parseFloat($('eAmt').value);if(!(a>0))return;S.earn.unshift({d:$('eDate').value||today(),a,p:$('ePath').value,n:$('eNote').value.trim()});S.earn.sort((x,y)=>y.d.localeCompare(x.d));
 $('eAmt').value=$('eNote').value='';save();renderCareer()});
$('reset').addEventListener('click',()=>{S.hist=S.hist.filter(r=>!r.ex);for(const k in S.fb)if(S.fb[k]&&S.fb[k].beispiel){delete S.fb[k];if(S.drafts[k]===SAMPLE_DRAFT)delete S.drafts[k]}save();renderAll()});
$('bkCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(S));$('bkMsg').textContent='Kopiert. Bewahre den Text an einem sicheren Ort auf.'}catch(e){$('bkIn').value=JSON.stringify(S);$('bkMsg').textContent='Kopieren nicht erlaubt: Der Stand steht unten im Feld, markiere und kopiere ihn.'}});
$('bkLoad').addEventListener('click',()=>{try{const o=JSON.parse($('bkIn').value);if(!o||!Array.isArray(o.hist))throw 0;migrate(o);S=Object.assign(S,o);save();renderAll();$('bkMsg').textContent='Stand wiederhergestellt.'}catch(e){$('bkMsg').textContent='Das ist kein gültiger Stand.'}});
addEventListener('hashchange',route);
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.ms!==undefined){if(t.checked){S.ms[t.dataset.ms]=today();addXp(100)}else delete S.ms[t.dataset.ms];save();renderCareer();stats()}
 if(t.dataset.book!==undefined){if(t.checked){S.books[t.dataset.book]=today();addXp(150)}else delete S.books[t.dataset.book];save();stats()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.ck!==undefined){const i=+d.ck,dn=S.done[today()]||[];S.done[today()]=dn.includes(i)?dn.filter(x=>x!==i):dn.concat(i);if(!dn.includes(i)&&!S.days.includes(today()))S.days.push(today());save();renderToday();stats()}
 else if(d.go==='warm'){S.mode='drill';S.drill='sprint';save();renderToday();go('heute')}
 else if(d.go==='lesson'){S.sel=S.week;const dn=S.done[today()]||[];if(!dn.includes(1))S.done[today()]=dn.concat(1);save();renderPlan();renderToday();go('lehrplan')}
 else if(d.go==='main'){S.mode='plan';save();renderToday();go('heute')}
 else if(d.dr){S.mode='drill';S.drill=d.dr;save();renderToday();go('heute')}
 else if(d.fx!==undefined){const k=cur().key,f=FORMULAS[+d.fx][0];S.drafts[k]=(S.drafts[k]?S.drafts[k].replace(/\s*$/,'')+'\n':'')+f;save();renderToday();go('heute');$('draft').focus()}
 else if(d.wk){S.sel=+d.wk;save();renderPlan()}
 else if(d.jump){S.week=+d.jump;S.day=1;S.mode='plan';S.sel=S.week;save();renderAll();go('heute')}
 else if(d.quiz){startQuiz(+d.quiz)}
 else if(d.qa){const [w,i,j]=d.qa.split(':').map(Number);answer(w,i,j)}
 else if(d.df){S.drillF=d.df;save();renderDrills()}
 else if(d.cp){S.careerPath=d.cp;save();renderCareer()}
 else if(d.edel!==undefined){S.earn.splice(+d.edel,1);save();renderCareer()}
 else if(d.msdel!==undefined){S.mySwipe.splice(+d.msdel,1);save();renderMySwipe()}
 else if(d.cwm!==undefined){S.cwSrc='ms:'+d.cwm;$('cwType').value='';cwStart=0;cwRender.done=false;save();go('copywork')}
 else if(b.id==='nextDay'){addXp(50);if(!S.days.includes(today()))S.days.push(today());S.day=Math.min(5,S.day+1);save();renderAll()}
 else if(b.id==='nextWeek'){S.week=Math.min(24,S.week+1);S.day=1;S.sel=S.week;save();renderAll()}
 else if(b.id==='proBtn'){proVersion()}
});


// ---------- Fortschrittsbalken ----------
const UNITS=WEEKS.length*5;
const unitsDone=st=>Math.min(UNITS,(st.week-1)*5+(st.passed&&st.passed[st.week]?5:st.day-1));
function renderPbar(){
 const done=unitsDone(S),pct=Math.round(done/UNITS*100),W=WEEKS[S.week-1],ph=PHASES.findIndex(p=>S.week>=p.w[0]&&S.week<=p.w[1]);
 $('pbTop').innerHTML=`<span><b>Modul ${S.week} von ${WEEKS.length}:</b> ${esc(W.t)} · ${S.day===5?'Wochentest':'Tag '+S.day+' von 5'} · Phase ${ph+1}: ${esc(PHASES[ph].t)}</span><span class="pct">${pct} % geschafft</span>`;
 $('pbTrack').innerHTML=PHASES.map((p,i)=>{const a=(p.w[0]-1)*5,b=p.w[1]*5,f=Math.max(0,Math.min(1,(done-a)/(b-a)));return`<span class="pb-seg" style="flex-grow:${p.w[1]-p.w[0]+1}"><i class="${i===ph?'cur':''}" style="width:${f*100}%"></i></span>`}).join('');
 $('pbTrack').setAttribute('aria-valuenow',pct);
 $('pbLabels').innerHTML=PHASES.map((p,i)=>`<span class="${i===ph?'on':''}" style="flex-grow:${p.w[1]-p.w[0]+1}">${i+1}. ${esc(p.t)}</span>`).join('');
}
const miniBar=st=>{const d=unitsDone(st);return`<span class="mini">${PHASES.map(p=>{const a=(p.w[0]-1)*5,b=p.w[1]*5;return`<i style="flex-grow:${p.w[1]-p.w[0]+1}"><b style="width:${Math.max(0,Math.min(1,(d-a)/(b-a)))*100}%"></b></i>`}).join('')}</span>`};

// ---------- Konten ----------
let authMode='login';
function setAuthMode(m){authMode=m;$('tabLogin').classList.toggle('on',m==='login');$('tabReg').classList.toggle('on',m==='register');
 $('invRow').hidden=m==='login';$('auInvL').textContent=m==='recover'?'Wiederherstellungscode':'Einladungscode';
 $('auPwL').textContent=m==='login'?'Passwort':m==='recover'?'Neues Passwort (mind. 6 Zeichen)':'Passwort';
 $('authT').textContent=m==='login'?'Willkommen zurück':m==='recover'?'Passwort zurücksetzen':'Neues Konto, Start bei Modul 1';
 $('authBtn').textContent=m==='login'?'Anmelden':m==='recover'?'Neues Passwort speichern':'Konto anlegen und starten';$('auPw').autocomplete=m==='login'?'current-password':'new-password';
 $('namesBtn').hidden=m!=='recover';$('namesList').innerHTML='';$('forgotBtn').textContent=m==='recover'?'Zurück zur Anmeldung':'Passwort vergessen?';$('forgotBtn').hidden=m==='register';
 $('authNote').textContent=m==='login'?'Noch kein Konto? Wähle „Konto anlegen“. Du brauchst den Einladungscode.':m==='recover'?'Mit dem Code wird das Konto außerdem zum Admin. Den Wiederherstellungscode hat nur der Admin. Kein Admin? Bitte deinen Admin, dir in der Nutzerverwaltung ein Übergangspasswort zu geben.':'Name: 3–30 Zeichen. Passwort: mindestens 6 Zeichen. Jedes neue Konto beginnt bei Modul 1.';
 let old=null;try{old=JSON.parse(lsGet('copydojo')||'null')}catch(e){}
 $('impRow').hidden=!(m==='register'&&old&&Array.isArray(old.hist)&&old.hist.some(h=>!h.ex));$('auImp').checked=false;$('authErr').textContent=''}
function showAuth(msg){$('authScreen').hidden=false;$('userBtn').hidden=true;$('navNutzer').hidden=true;setAuthMode(authMode);if(msg)$('authErr').textContent=msg;setTimeout(()=>$('auName').focus(),50)}
const AUTH_ERR={recover_code:'Der Wiederherstellungscode ist falsch. Achtung: Das ist nicht der Einladungscode.',no_user:'Ein Konto mit diesem Namen gibt es nicht. Klick auf „Namen vergessen? Konten anzeigen“.',no_users:'Es gibt noch kein Konto. Wähle oben „Konto anlegen“: Das erste Konto wird automatisch Admin.',recover:'Name oder Wiederherstellungscode ist falsch.',no_recovery:'Für diese App ist kein Wiederherstellungscode eingerichtet.',invite:'Der Einladungscode stimmt nicht.',name:'Name: 3–30 Zeichen, nur Buchstaben, Zahlen, Punkt, Bindestrich oder Unterstrich.',password:'Das Passwort braucht mindestens 6 Zeichen.',exists:'Diesen Namen gibt es schon. Melde dich an oder wähle einen anderen.',login:'Name oder Passwort ist falsch.'};
async function submitAuth(e){e.preventDefault();const btn=$('authBtn');btn.disabled=true;$('authErr').textContent='';
 try{const r=await api('/api/auth',{method:'POST',body:JSON.stringify({action:authMode,name:$('auName').value,password:$('auPw').value,invite:$('auInv').value,code:$('auInv').value})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){$('authErr').textContent=r.status===429?'Zu viele Versuche. Warte eine Minute.':AUTH_ERR[j.error]||'Das hat nicht geklappt. Versuch es noch einmal.';return}
  TOKEN=j.token;ME=j.user;lsSet('copydojo-token',TOKEN);lsSet('copydojo-user',JSON.stringify(ME));
  if(authMode==='register'){S=fresh();if($('auImp').checked){try{const o=JSON.parse(lsGet('copydojo'));o.hist=(o.hist||[]).filter(h=>!h.ex);for(const k in o.fb)if(o.fb[k]?.beispiel)delete o.fb[k];migrate(o);Object.assign(S,o)}catch(x){}}lsSet('copydojo:'+ME.id,null);save();push()}
  else{const m=await api('/api/me');const d=await m.json();loadState(d.state,false)}
  $('auPw').value='';$('auInv').value='';enterApp();if(ME.mustChange)askNewPw();
 }catch(x){$('authErr').textContent='Keine Verbindung zum Server.'}finally{btn.disabled=false}}
function loadState(st,offline){S=fresh();let o=st;if(!o&&offline){try{o=JSON.parse(lsGet('copydojo:'+ME.id)||'null')}catch(e){}}if(o){migrate(o);Object.assign(S,o)}if(!S.sel)S.sel=S.week;if(!st&&!offline){save()}}
function enterApp(){$('authScreen').hidden=true;$('userBtn').hidden=false;$('userBtn').textContent=ME.name+' ▾';$('navNutzer').hidden=!ME.admin;tLeft=0;route();renderAll();scrollTo(0,0)}
function logout(msg){clearTimeout(saveT);pending=false;TOKEN=null;ME=null;lsSet('copydojo-token',null);lsSet('copydojo-user',null);S=fresh();$('userDlg').open&&$('userDlg').close();authMode='login';showAuth(msg)}
async function boot(){
 renderCheck();
 if(!SERVER){route();renderAll();return}
 TOKEN=lsGet('copydojo-token');try{ME=JSON.parse(lsGet('copydojo-user')||'null')}catch(e){ME=null}
 if(!TOKEN||!ME){ME=null;showAuth();return}
 try{const r=await api('/api/me');if(r.status===401){logout('Bitte melde dich erneut an.');return}if(!r.ok)throw 0;const d=await r.json();ME=d.user;lsSet('copydojo-user',JSON.stringify(ME));loadState(d.state,false)}
 catch(e){loadState(null,true)}
 enterApp();if(ME.mustChange)askNewPw();
}
function openUser(){const d=$('userDlg');$('udName').textContent=ME.name;
 $('udMeta').textContent=(ME.admin?'Admin · ':'')+'Dabei seit '+new Date(ME.created).toLocaleDateString('de-DE')+' · '+S.xp.toLocaleString('de-DE')+' XP · Rang '+rank(S.xp).r;
 $('udProg').innerHTML=`<p class="lab">Modul ${S.week} von 24 · ${S.day===5?'Wochentest':'Tag '+S.day} · ${Math.round(unitsDone(S)/UNITS*100)} % geschafft</p>${miniBar(S)}`;
 $('udAdmin').hidden=!ME.admin;$('udMsg').textContent='';d.querySelectorAll('details').forEach(x=>x.open=false);d.showModal()}
async function userAction(body,okMsg){$('udMsg').textContent='';try{const r=await api('/api/me',{method:'POST',body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
 if(!r.ok){$('udMsg').textContent=AUTH_ERR[j.error]||'Das hat nicht geklappt.';return false}if(okMsg)$('udMsg').textContent=okMsg;return j}catch(e){$('udMsg').textContent='Keine Verbindung zum Server.';return false}}
let adminData=[];
async function loadAdmin(keep){if(keep!==true)$('adMsg').textContent='';try{const r=await api('/api/admin');if(!r.ok)throw 0;const j=await r.json();adminData=j.users;renderAdmin()}catch(e){$('adRows').innerHTML='<tr><td colspan="6" class="err">Liste konnte nicht geladen werden.</td></tr>'}}
function renderAdmin(){const u=adminData,wk=Date.now()-7*864e5;
 const act=u.filter(x=>x.updated&&Date.parse(x.updated)>wk).length,avgW=u.length?Math.round(u.reduce((a,x)=>a+x.week,0)/u.length*10)/10:0;
 $('adKpis').innerHTML=`<div class="kpi"><div class="big">${u.length}</div><div class="lab">Konten</div></div><div class="kpi"><div class="big">${act}</div><div class="lab">Aktiv in den letzten 7 Tagen</div></div><div class="kpi"><div class="big">${String(avgW).replace('.',',')}</div><div class="lab">Ø Modul</div></div>`;
 $('adRows').innerHTML=u.map(x=>`<tr><td><b>${esc(x.name)}</b>${x.admin?' <span class="tag">Admin</span>':''}${x.id===ME.id?' <span class="note" style="margin:0">(du)</span>':''}<br><span class="note" style="margin:0">seit ${new Date(x.created).toLocaleDateString('de-DE')}</span></td>
 <td>Modul ${esc(x.week)} · ${x.day===5?'Test':'Tag '+esc(x.day)} · ${Math.round(unitsDone(x)/UNITS*100)} %${miniBar(x)}</td><td class="n">${esc(x.passed)}/24</td><td class="n">${x.avg??'–'}</td>
 <td style="white-space:nowrap">${x.updated?new Date(x.updated).toLocaleDateString('de-DE'):'noch nie'}</td>
 <td><div class="bar" style="margin:0;gap:6px"><button class="ghost sm" data-ad="reset" data-id="${esc(x.id)}">Auf Modul 1</button>${x.id!==ME.id?`<button class="ghost sm" data-ad="setpw" data-id="${esc(x.id)}">Passwort zurücksetzen</button><button class="ghost sm" data-ad="admin" data-id="${esc(x.id)}">${x.admin?'Admin weg':'Zum Admin'}</button><button class="ghost sm danger" data-ad="delete" data-id="${esc(x.id)}">Löschen</button>`:''}</div></td></tr>`).join('')||'<tr><td colspan="6" class="note">Noch keine Konten.</td></tr>'}
async function adminAction(b){const a=b.dataset.ad,id=b.dataset.id;
 if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Sicher?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;renderAdmin()}},4000);return}
 try{const r=await api('/api/admin',{method:'POST',body:JSON.stringify({action:a,id})});if(!r.ok)throw 0;const j=await r.json();
  if(a==='setpw'){const n=(adminData.find(x=>x.id===id)||{}).name||id;$('adMsg').innerHTML=`<span class="verdict pass" style="display:block">Übergangspasswort für ${esc(n)}: <code style="font-size:18px">${esc(j.password)}</code> <button class="ghost sm" id="cpPw">Kopieren</button><br><span style="font-weight:400">Gib es ${esc(n)} weiter. Beim nächsten Login muss ein eigenes Passwort vergeben werden. Alte Anmeldungen sind ab sofort ungültig.</span></span>`;
   $('cpPw').onclick=async()=>{try{await navigator.clipboard.writeText(j.password);$('cpPw').textContent='Kopiert'}catch(e){$('cpPw').textContent='Bitte markieren und kopieren'}};loadAdmin(true);return}
  if(a==='reset'&&id===ME.id){S=fresh();save();push();renderAll()}
  $('adMsg').textContent=a==='reset'?'Fortschritt zurückgesetzt: startet wieder bei Modul 1.':a==='delete'?'Konto gelöscht.':'Rolle geändert.';loadAdmin(true)}catch(e){$('adMsg').textContent='Das hat nicht geklappt.'}}
const THEMES=['auto','light','dark'],TLABEL={auto:'Modus: Auto',light:'Modus: Hell',dark:'Modus: Dunkel'};
function applyTheme(t){if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme');lsSet('copydojo-theme',t==='auto'?null:t);['themeBtn','themeBtn2'].forEach(id=>{const b=$(id);if(b){b.textContent=TLABEL[t];b.title='Klicken zum Wechseln: Auto, Hell, Dunkel'}})}
const curTheme=()=>{const t=lsGet('copydojo-theme');return t==='light'||t==='dark'?t:'auto'};
['themeBtn','themeBtn2'].forEach(id=>$(id)?.addEventListener('click',()=>applyTheme(THEMES[(THEMES.indexOf(curTheme())+1)%3])));
applyTheme(curTheme());
$('authForm').addEventListener('submit',submitAuth);
$('tabLogin').addEventListener('click',()=>setAuthMode('login'));
$('tabReg').addEventListener('click',()=>setAuthMode('register'));
$('userBtn').addEventListener('click',openUser);
$('udClose').addEventListener('click',()=>$('userDlg').close());
$('udOut').addEventListener('click',()=>{push(true);logout()});
$('udAdmin').addEventListener('click',()=>{$('userDlg').close();go('nutzer')});
$('udReset').addEventListener('click',()=>{S=fresh();save();push();renderAll();$('userDlg').close();go('heute')});
$('udPwBtn').addEventListener('click',async()=>{const j=await userAction({action:'password',old:$('udOld').value,new:$('udNew').value},'Passwort geändert.');if(j){$('udOld').value=$('udNew').value='';if(j.token){TOKEN=j.token;ME=j.user;lsSet('copydojo-token',TOKEN);lsSet('copydojo-user',JSON.stringify(ME))}}});
$('namesBtn').addEventListener('click',async()=>{$('authErr').textContent='';const code=$('auInv').value.trim();if(!code){$('authErr').textContent='Gib zuerst den Wiederherstellungscode ein.';$('auInv').focus();return}
 try{const r=await api('/api/auth',{method:'POST',body:JSON.stringify({action:'names',code})});const j=await r.json().catch(()=>({}));if(!r.ok){$('authErr').textContent=AUTH_ERR[j.error]||'Das hat nicht geklappt.';return}
  $('namesList').innerHTML=j.users.length?j.users.map(u=>`<button type="button" data-pick="${esc(u.id)}">${esc(u.name)}${u.admin?' · Admin':''}</button>`).join(''):'<span class="note">Es gibt noch keine Konten.</span>'}catch(e){$('authErr').textContent='Keine Verbindung zum Server.'}});
$('namesList').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b){$('auName').value=b.dataset.pick;$('auPw').focus()}});
$('forgotBtn').addEventListener('click',()=>setAuthMode(authMode==='recover'?'login':'recover'));
function askNewPw(){openUser();const d=$('userDlg').querySelectorAll('details')[1];d.open=true;$('udMsg').textContent='Du hast ein Übergangspasswort. Bitte vergib jetzt ein eigenes: Übergangspasswort als „Altes Passwort“ eingeben.';$('udOld').focus()}
$('udDel').addEventListener('click',async()=>{if(await userAction({action:'delete',password:$('udDelPw').value})){lsSet('copydojo:'+ME.id,null);$('udDelPw').value='';logout('Dein Konto wurde gelöscht.')}});
$('adReload').addEventListener('click',loadAdmin);
$('adNew').addEventListener('submit',async e=>{e.preventDefault();const b=$('adNewBtn'),name=$('adNewName').value.trim();b.disabled=true;$('adMsg').textContent='';
 try{const r=await api('/api/admin',{method:'POST',body:JSON.stringify({action:'create',name,admin:$('adNewAdmin').checked})});const j=await r.json().catch(()=>({}));
  if(!r.ok){$('adMsg').innerHTML='<span class="err">'+esc(j.error==='exists'?'Diesen Namen gibt es schon.':j.error==='name'?AUTH_ERR.name:'Das hat nicht geklappt.')+'</span>';return}
  $('adNewName').value='';$('adNewAdmin').checked=false;
  $('adMsg').innerHTML=`<span class="verdict pass" style="display:block">Konto „${esc(j.user.name)}“ angelegt${j.user.admin?' (Admin)':''}.<br>Name zum Anmelden: <code style="font-size:18px">${esc(j.user.name)}</code> · Übergangspasswort: <code style="font-size:18px">${esc(j.password)}</code> <button class="ghost sm" type="button" id="cpPw">Kopieren</button><br><span style="font-weight:400">Gib beides weiter. Beim ersten Login muss ein eigenes Passwort vergeben werden.</span></span>`;
  $('cpPw').onclick=async()=>{try{await navigator.clipboard.writeText('Name: '+j.user.name+'\nPasswort: '+j.password);$('cpPw').textContent='Kopiert'}catch(e){$('cpPw').textContent='Bitte markieren und kopieren'}};loadAdmin(true)
 }catch(e){$('adMsg').textContent='Keine Verbindung zum Server.'}finally{b.disabled=false}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ad]');if(b)adminAction(b)});

if(window.Video){Video.hooks.watched=id=>!!(S.videos&&S.videos[id]);
 Video.hooks.onDone=id=>{S.videos=S.videos||{};if(!S.videos[id]){S.videos[id]=today();addXp(40);save()}renderAll()};
 Video.hooks.onTask=id=>{if(/^m\d+$/.test(id)&&+id.slice(1)===S.week||id==='intro')S.mode='plan';save();renderToday();go('heute')};}
function renderAll(){renderToday();renderPlan();renderStatic();renderDrills();renderMySwipe();renderCareer();renderProg();stats()}
if(!S.sel)S.sel=S.week;
boot();

if(!SERVER)(async()=>{try{const db=await window.claude?.use?.('db'),user=await window.claude?.use?.('user');if(!db||!user)return;const id=await user.id();if(!id)return;
 docRef=db.collection('data/users/'+id).doc('state');const snap=await docRef.get();const d=snap&&(typeof snap.data==='function'?snap.data():snap);
 if(d&&Array.isArray(d.hist)){migrate(d);S=Object.assign(S,d);try{localStorage.setItem('copydojo',JSON.stringify(S))}catch(e){}renderAll()}else save();
}catch(e){}})();
}
