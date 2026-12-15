// Copy Dojo – Erklärvideos: animierte Szenen mit deutschem Sprecher (Web Speech) und Untertiteln.
window.Video = (() => {
  const CD = window.CD;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const words = s => String(s).split(/\s+/).filter(Boolean).length;
  const hooks = { watched: () => false, onDone: () => {}, onTask: () => {} };

  // ---------- Drehbücher ----------
  function lesson(n) {
    const W = CD.WEEKS[n - 1], pi = CD.PHASES.findIndex(p => n >= p.w[0] && n <= p.w[1]), ph = CD.PHASES[pi], C = CD.COACHES[W.c];
    const sc = [];
    sc.push({ k: 'title', kick: `Modul ${n} von 24 · Phase ${pi + 1}: ${ph.t}`, h: W.t, say: `Modul ${n}: ${W.t}. In diesem Video lernst du die Kernidee, ${W.regeln.length} Regeln, und du siehst ein Vorher-nachher-Beispiel.` });
    sc.push({ k: 'idea', lab: 'Die Kernidee', txt: W.kern, say: W.kern });
    W.regeln.forEach((r, i) => sc.push({ k: 'list', lab: 'Die Regeln', items: W.regeln, n: i, say: `Regel ${i + 1}: ${r}` }));
    sc.push({ k: 'cmp', stage: 1, a: W.schwach, b: W.stark, say: `So schreiben die meisten Anfänger: ${W.schwach}` });
    sc.push({ k: 'cmp', stage: 2, a: W.schwach, b: W.stark, say: `Und so klingt die starke Version: ${W.stark}` });
    sc.push({ k: 'warn', lab: 'Typischer Anfängerfehler', txt: W.fehler, say: `Achte auf den typischen Anfängerfehler: ${W.fehler}` });
    sc.push({ k: 'coach', lab: 'Dein Coach diese Woche', h: C.n, sub: 'Lesestoff: ' + W.buch, say: `Dein Coach bewertet diese Woche nach den Prinzipien von ${C.n}. Zum Vertiefen empfehle ich das Buch ${W.buch}.` });
    sc.push({ k: 'task', lab: 'Jetzt bist du dran', txt: W.tasks[0], sub: n < 24 ? `4 Tagesaufgaben, dann der Wochentest. Ab 70 Punkten ist Modul ${n + 1} frei.` : '4 Tagesaufgaben, dann der letzte Wochentest. Ab 70 Punkten hast du den Lehrplan geschafft.',
      say: `Jetzt bist du dran. Deine erste Aufgabe: ${W.tasks[0]} Nach vier Tagesaufgaben kommt der Wochentest. Ab siebzig Punkten ${n < 24 ? 'schaltest du das nächste Modul frei' : 'hast du den ganzen Lehrplan geschafft'}.`, task: true });
    return { id: 'm' + n, title: `Modul ${n}: ${W.t}`, scenes: sc };
  }
  function framework(i) {
    const F = CD.FRAMEWORKS[i], sc = [];
    sc.push({ k: 'title', kick: 'Framework', h: F.n, say: `Das Framework ${F.n}. Du nutzt es für: ${F.u}. Es hat ${F.s.length} Schritte.` });
    F.s.forEach((st, j) => sc.push({ k: 'steps', steps: F.s, n: j, d: F.d ? F.d[j] : '', say: `Schritt ${j + 1}: ${st}. ${F.d ? F.d[j] : ''}` }));
    if (F.b) sc.push({ k: 'idea', lab: 'Beispiel', txt: F.b, say: 'Ein Beispiel: ' + F.b.replace(/→/g, ', dann ') });
    sc.push({ k: 'coach', lab: 'Merke', h: F.n, sub: 'Für: ' + F.u, say: `Merke dir ${F.n} für ${F.u}. Probier es gleich in einem Drill aus.` });
    return { id: 'fw' + i, title: 'Framework: ' + F.n, scenes: sc };
  }
  function formulas() {
    const L = CD.FORMULAS.slice(0, 6), sc = [];
    sc.push({ k: 'title', kick: 'Headline-Formeln', h: 'Sechs Formeln, die immer funktionieren', say: 'Headline-Formeln. Profis erfinden Headlines nicht jedes Mal neu. Sie nutzen bewährte Muster und füllen sie mit dem Nutzen ihres Lesers. Hier sind sechs davon.' });
    L.forEach((f, j) => sc.push({ k: 'formula', n: j, of: L.length, pat: f[0], ex: f[1], say: `Formel ${j + 1}: ${f[0].replace(/\[|\]/g, '')}. Zum Beispiel: ${f[1]}` }));
    sc.push({ k: 'task', lab: 'Dein Drill', txt: 'Schreib zu jeder Formel eine Headline für dein aktuelles Produkt.', sub: 'Mit „In Entwurf“ setzt du jede Formel direkt auf deinen Schreibtisch.', say: 'Dein Drill: Schreib zu jeder Formel eine Headline für dein aktuelles Produkt. Mit dem Knopf „In Entwurf“ landet die Formel direkt auf deinem Schreibtisch.' });
    return { id: 'formeln', title: 'Headline-Formeln in zwei Minuten', scenes: sc };
  }
  function intro() {
    const sc = [];
    sc.push({ k: 'title', kick: 'Willkommen', h: 'So funktioniert Copy Dojo', say: 'Willkommen bei Copy Dojo. In zwei Minuten zeige ich dir, wie du hier vom Anfänger zum Profi-Texter wirst.' });
    sc.push({ k: 'steps', steps: CD.PHASES.map(p => p.t), n: 0, d: '24 Module in 6 Phasen, ein Modul pro Woche.', say: 'Der Lehrplan hat vierundzwanzig Module in sechs Phasen: Fundament, Psychologie, Formate, Angebot, Verkaufen und Meisterschaft. Ein Modul pro Woche.' });
    const day = ['Aufwärmen: 8 Minuten Headline-Sprint', 'Video & Lektion: 7 Minuten', 'Hauptübung mit Coach: 20 Minuten'];
    day.forEach((d, i) => sc.push({ k: 'list', lab: 'Jeder Tag, rund 35 Minuten', items: day, n: i, say: ['Jeder Tag hat drei Blöcke. Zuerst wärmst du dich mit einem kurzen Headline-Sprint auf.', 'Dann schaust du das Erklärvideo zum Modul und liest die Lektion.', 'Danach kommt die Hauptübung. Du schreibst, und der KI-Coach bewertet deinen Text.'][i] }));
    sc.push({ k: 'idea', lab: 'Der Rotstift', txt: 'Score von 0 bis 100 · 5 Fähigkeiten · 3 Kritikpunkte · eine verbesserte Version · eine Übung für morgen', say: 'Der Coach gibt dir einen Score von null bis hundert, Werte in fünf Fähigkeiten, drei konkrete Kritikpunkte, eine verbesserte Version und eine Übung für morgen.' });
    sc.push({ k: 'warn', lab: 'Wochentest', txt: 'Am Tag 5 jeder Woche. Ab 70 Punkten wird das nächste Modul frei.', say: 'Am fünften Tag jeder Woche schreibst du den Wochentest. Ab siebzig Punkten wird das nächste Modul freigeschaltet. Sonst überarbeitest du und gibst erneut ab.', ok: true });
    sc.push({ k: 'coach', lab: 'Dein Fortschritt', h: 'Oben siehst du immer, wo du stehst', sub: 'Fortschrittsbalken · XP und Ränge · Karriere-Meilensteine', say: 'Oben zeigt dir der Fortschrittsbalken immer, wo du gerade stehst. Für jede Übung bekommst du Erfahrungspunkte, und unter Karriere hakst du Meilensteine auf dem Weg zum ersten Geld ab.' });
    sc.push({ k: 'task', lab: 'Los geht’s', txt: 'Schau das Video zu Modul 1 und schreib dein erstes Leser-Profil.', sub: 'Tipp: Jeden Tag ein bisschen schlägt einmal pro Woche viel.', say: 'Los geht es. Schau dir das Video zu Modul eins an und schreib dann dein erstes Leser-Profil. Jeden Tag ein bisschen schlägt einmal pro Woche viel.', task: true });
    return { id: 'intro', title: 'So funktioniert Copy Dojo', scenes: sc };
  }
  function build(id) {
    if (id === 'intro') return intro();
    if (id === 'formeln') return formulas();
    if (/^fw\d+$/.test(id)) return framework(+id.slice(2));
    if (/^m\d+$/.test(id)) return lesson(Math.min(24, Math.max(1, +id.slice(1))));
    return intro();
  }
  const secs = sc => Math.max(3.2, words(sc.say) * 0.4) + 0.7;
  const duration = id => { const t = Math.round(build(id).scenes.reduce((a, s) => a + secs(s), 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') };

  // ---------- Szenen ----------
  function scene(sc) {
    switch (sc.k) {
      case 'title': return `<div class="vs v-title"><p class="v-kick">${esc(sc.kick)}</p><h2>${esc(sc.h)}</h2><span class="v-pen"></span></div>`;
      case 'idea': return `<div class="vs"><p class="v-lab">${esc(sc.lab)}</p><p class="v-big"><mark>${esc(sc.txt)}</mark></p></div>`;
      case 'list': return `<div class="vs"><p class="v-lab">${esc(sc.lab)}</p><ol class="v-list">${sc.items.map((x, j) => `<li class="${j < sc.n ? 'old' : j === sc.n ? 'new' : 'fut'}">${esc(x)}</li>`).join('')}</ol></div>`;
      case 'cmp': return `<div class="vs v-cmp"><div class="v-box bad${sc.stage === 2 ? ' struck' : ''}"><p class="v-lab">Schwach</p><p class="v-mono">${esc(sc.a)}</p></div><div class="v-box good${sc.stage === 2 ? ' show' : ''}"><p class="v-lab">Stark</p><p class="v-mono">${esc(sc.b)}</p></div></div>`;
      case 'warn': return `<div class="vs v-warn${sc.ok ? ' ok' : ''}"><span class="v-stamp">${sc.ok ? '70' : '!'}</span><div><p class="v-lab">${esc(sc.lab)}</p><p class="v-big">${esc(sc.txt)}</p></div></div>`;
      case 'coach': return `<div class="vs v-title"><p class="v-kick">${esc(sc.lab)}</p><h2>${esc(sc.h)}</h2><p class="v-sub">${esc(sc.sub)}</p></div>`;
      case 'task': return `<div class="vs"><p class="v-lab">${esc(sc.lab)}</p><p class="v-big"><mark>${esc(sc.txt)}</mark></p><p class="v-sub">${esc(sc.sub)}</p></div>`;
      case 'steps': return `<div class="vs"><div class="v-steps">${sc.steps.map((x, j) => `<span class="${j < sc.n ? 'done' : j === sc.n ? 'cur' : ''}">${j + 1}. ${esc(x)}</span>`).join('')}</div><h2 class="v-step">${esc(sc.steps[sc.n])}</h2><p class="v-big">${esc(sc.d)}</p></div>`;
      case 'formula': return `<div class="vs"><p class="v-lab">Formel ${sc.n + 1} von ${sc.of}</p><p class="v-pat">${esc(sc.pat).replace(/\[([^\]]+)\]/g, '<b>[$1]</b>')}</p><p class="v-lab" style="margin-top:3cqw">Beispiel</p><p class="v-mono v-ex">${esc(sc.ex)}</p></div>`;
    }
    return '';
  }

  // ---------- Player ----------
  let V = null, i = 0, playing = false, tok = 0, timer = null, guard = null, dlg = null;
  const O = Object.assign({ voice: true, cc: true, rate: 1 }, (() => { try { return JSON.parse(localStorage.getItem('copydojo-video') || '{}') } catch (e) { return {} } })());
  const saveO = () => { try { localStorage.setItem('copydojo-video', JSON.stringify(O)) } catch (e) {} };
  const canSpeak = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  let voice = null;
  function pickVoice() {
    if (!canSpeak()) return;
    const vs = speechSynthesis.getVoices().filter(v => /^de(-|_|$)/i.test(v.lang));
    voice = vs.find(v => /google|anna|petra|helena|katja|markus|yannick/i.test(v.name)) || vs[0] || null;
  }
  if (canSpeak()) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice) }

  function speak(text, t, done) {
    const parts = (String(text).match(/[^.!?:]+[.!?:]*/g) || [text]).map(s => s.trim()).filter(Boolean);
    let k = 0;
    const next = () => {
      if (t !== tok) return;
      if (k >= parts.length) return done();
      const u = new SpeechSynthesisUtterance(parts[k++]);
      u.lang = 'de-DE'; if (voice) u.voice = voice; u.rate = O.rate;
      u.onend = next; u.onerror = () => { if (t === tok) done() };
      speechSynthesis.speak(u);
    };
    next();
  }
  function ui() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.id = 'vidDlg';
    dlg.innerHTML = `<div class="v-head"><h2 id="vTitle"></h2><button class="ghost sm" id="vClose">Schließen</button></div>
      <div class="v-stage" id="vStage"><div id="vScene"></div><div class="v-cap" id="vCap"></div></div>
      <div class="v-segs" id="vSegs"></div>
      <div class="v-ctl"><button class="ghost sm" id="vPrev" aria-label="Vorherige Szene">Zurück</button><button class="pri" id="vPlay">Pause</button><button class="ghost sm" id="vNext" aria-label="Nächste Szene">Weiter</button>
      <span class="v-pos" id="vPos"></span>
      <select id="vRate" aria-label="Tempo"><option value="0.85">Tempo 0,85×</option><option value="1">Tempo 1×</option><option value="1.15">Tempo 1,15×</option><option value="1.3">Tempo 1,3×</option></select>
      <button class="ghost sm" id="vVoice"></button><button class="ghost sm" id="vCc"></button></div>
      <p class="note" id="vNote"></p>`;
    document.body.appendChild(dlg);
    const $ = id => document.getElementById(id);
    $('vClose').onclick = () => dlg.close();
    dlg.addEventListener('close', stop);
    $('vPlay').onclick = () => playing ? stop() : (i >= V.scenes.length ? (i = 0, start()) : start());
    $('vPrev').onclick = () => { if (i > 0) { i--; jump() } };
    $('vNext').onclick = () => { if (i < V.scenes.length - 1) { i++; jump() } else finish() };
    $('vRate').onchange = e => { O.rate = +e.target.value; saveO(); if (playing) start() };
    $('vVoice').onclick = () => { O.voice = !O.voice; saveO(); labels(); if (playing) start() };
    $('vCc').onclick = () => { O.cc = !O.cc; saveO(); labels(); render() };
    $('vSegs').onclick = e => { const b = e.target.closest('[data-seg]'); if (b) { i = +b.dataset.seg; jump() } };
    dlg.addEventListener('keydown', e => {
      if (e.target.tagName === 'SELECT') return;
      if (e.key === ' ') { e.preventDefault(); $('vPlay').click() }
      else if (e.key === 'ArrowRight') $('vNext').click();
      else if (e.key === 'ArrowLeft') $('vPrev').click();
    });
  }
  function labels() {
    const $ = id => document.getElementById(id);
    $('vVoice').textContent = O.voice ? 'Ton: an' : 'Ton: aus';
    $('vCc').textContent = O.cc ? 'Untertitel: an' : 'Untertitel: aus';
    $('vRate').value = String(O.rate);
    $('vNote').textContent = O.voice && canSpeak() && !voice && speechSynthesis.getVoices().length ? 'Auf diesem Gerät ist keine deutsche Stimme installiert. Es wird die Standardstimme genutzt.' : canSpeak() && O.voice && !speechSynthesis.getVoices().length ? 'Falls du nichts hörst: Auf diesem Gerät ist keine Vorlese-Stimme aktiv. Das Video läuft dann mit Untertiteln.' : !canSpeak() ? 'Dieser Browser kann nicht vorlesen. Das Video läuft mit Untertiteln.' : '';
  }
  function render() {
    const $ = id => document.getElementById(id);
    if (i >= V.scenes.length) {
      $('vScene').innerHTML = `<div class="vs v-title"><p class="v-kick">Geschafft</p><h2>${esc(V.title)}</h2><div class="v-end"><button class="ghost" id="vAgain">Noch einmal ansehen</button>${V.scenes.some(s => s.task) ? '<button class="pri" id="vTask">Zur Aufgabe</button>' : ''}</div></div>`;
      $('vCap').textContent = ''; $('vCap').hidden = true;
      $('vAgain').onclick = () => { i = 0; start() };
      if ($('vTask')) $('vTask').onclick = () => { dlg.close(); hooks.onTask(V.id) };
    } else {
      const sc = V.scenes[i];
      $('vScene').innerHTML = scene(sc);
      $('vCap').textContent = sc.say; $('vCap').hidden = !O.cc;
    }
    $('vSegs').innerHTML = V.scenes.map((s, j) => `<button data-seg="${j}" class="${j < i ? 'done' : j === i ? 'cur' : ''}" aria-label="Szene ${j + 1}"><i></i></button>`).join('');
    dlg.classList.toggle('playing', playing);
    $('vPos').textContent = i >= V.scenes.length ? 'Ende' : `Szene ${i + 1} von ${V.scenes.length}`;
    $('vPlay').textContent = playing ? 'Pause' : i >= V.scenes.length ? 'Nochmal' : 'Abspielen';
    if (playing) { const c = document.querySelector('#vSegs .cur i'); if (c) c.style.animationDuration = (secs(V.scenes[i]) / O.rate) + 's' }
  }
  function stop() { playing = false; tok++; clearTimeout(timer); clearTimeout(guard); if (canSpeak()) speechSynthesis.cancel(); if (dlg && V) render() }
  function jump() { if (playing) start(); else { tok++; if (canSpeak()) speechSynthesis.cancel(); render() } }
  function start() {
    const t = ++tok; clearTimeout(timer); clearTimeout(guard);
    if (canSpeak()) speechSynthesis.cancel();
    playing = true; render();
    const sc = V.scenes[i]; let fired = false; const t0 = Date.now();
    const est = secs(sc) * 1000 / O.rate;
    const advance = () => {
      if (fired || t !== tok || !playing) return; fired = true; clearTimeout(guard);
      const wait = Math.max(700, est * 0.8 - (Date.now() - t0));
      timer = setTimeout(() => { if (t !== tok) return; if (i < V.scenes.length - 1) { i++; start() } else finish() }, wait);
    };
    if (O.voice && canSpeak()) { speak(sc.say, t, advance); guard = setTimeout(advance, est * 2.5 + 4000) }
    else timer = setTimeout(advance, est - 700);
  }
  function finish() { playing = false; tok++; if (canSpeak()) speechSynthesis.cancel(); i = V.scenes.length; render(); hooks.onDone(V.id) }
  function open(id) {
    ui(); V = build(id); i = 0;
    document.getElementById('vTitle').textContent = V.title;
    labels(); dlg.showModal(); start();
  }
  function poster(id, compact) {
    const v = build(id), seen = hooks.watched(id);
    return `<button type="button" class="vposter${compact ? ' compact' : ''}" data-video="${esc(id)}"><span class="vp-play" aria-hidden="true"></span><span class="vp-t"><b>${esc(compact ? 'Erklärvideo' : 'Erklärvideo: ' + v.title)}</b><span>${compact ? esc(v.title) + ' · ' : ''}ca. ${duration(id)} Min · Sprecher und Untertitel${seen ? ' · <span class="okc">angesehen</span>' : ''}</span></span></button>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-video]'); if (b) open(b.dataset.video) });
  const ALL = () => ['intro', 'formeln', ...CD.WEEKS.map((_, j) => 'm' + (j + 1)), ...CD.FRAMEWORKS.map((_, j) => 'fw' + j)];
  return { open, poster, hooks, duration, ALL };
})();
