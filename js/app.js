(() => {
  const $ = id => document.getElementById(id);
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  // ---------- combo helpers ----------
  const MOD_ORDER = ["ctrl", "alt", "shift", "cmd"];
  const MOD_SYM_MAC = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
  const MOD_SYM_WIN = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", cmd: "Win" };
  let layout = { id: "us", letters: {}, legend: {} };   // chosen keyboard layout (window.LAYOUTS)
  const KEY_SYM = {
    up: "↑", down: "↓", left: "←", right: "→", enter: "↩", space: "Space",
    tab: "⇥", escape: "Esc", backspace: "⌫", delete: "⌦",
  };
  const CODE_MAP = {
    Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
    Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Backquote: "`",
    IntlBackslash: "`", ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    Enter: "enter", NumpadEnter: "enter", Space: "space", Tab: "tab", Escape: "escape",
    Backspace: "backspace", Delete: "delete",
  };

  function normalize(combo) {
    const parts = combo.toLowerCase().split("+");
    const key = parts.pop();
    return [...MOD_ORDER.filter(m => parts.includes(m)), key].join("+");
  }
  // KeyboardEvent.code is layout-independent, so ⌥ doesn't turn letters into symbols.
  function codeToKey(code) {
    if (layout.letters[code]) return layout.letters[code];     // e.g. QWERTZ: the key labelled Z is where US has Y
    if (code.startsWith("Key")) return code.slice(3).toLowerCase();
    if (code.startsWith("Digit")) return code.slice(5);
    if (/^F\d+$/.test(code)) return code.toLowerCase();
    return CODE_MAP[code] || null;
  }
  function eventToCombo(e) {
    const key = codeToKey(e.code);
    if (!key) return null;
    const mods = [];
    if (e.ctrlKey) mods.push("ctrl");
    if (e.altKey) mods.push("alt");
    if (e.shiftKey) mods.push("shift");
    if (e.metaKey) mods.push("cmd");
    return [...mods, key].join("+");
  }
  function comboHTML(combo) {
    const parts = combo.split("+");
    const key = parts.pop();
    const mods = keymap && keymap.os !== "mac" ? MOD_SYM_WIN : MOD_SYM_MAC;
    return parts.map(m => `<span class="k">${mods[m]}</span>`).join("") +
      `<span class="k">${layout.legend[key] || KEY_SYM[key] || key.toUpperCase()}</span>`;
  }
  const chordHTML = chord =>
    `<span class="keys">${chord.map(comboHTML).join('<span class="then">then</span>')}</span>`;
  const altsHTML = alts => alts.map(chordHTML).join('<span class="or">or</span>');
  // "cmd+k cmd+i" -> ["cmd+k","cmd+i"]; value may be a string or an array of alternatives
  const parseKeys = v => [].concat(v).map(s => s.trim().split(/\s+/).map(normalize));

  // ---------- preferences (not progress) ----------
  const pref = (k, v) => {
    try { if (v === undefined) return localStorage.getItem("dojo-" + k); localStorage.setItem("dojo-" + k, v); } catch {}
  };

  // ---------- leaderboard: top scores in this browser, behind one small interface ----------
  // (Board.list / Board.submit are the only things that touch storage: swap them for a server later.)
  const NAMES = ["Sweaty Intern", "Mouse Abuser", "Ctrl-Z Addict", "Tab Hoarder", "Skill Issue Steve", "Copy-Paste Carl", "Clippy's Cousin",
    "Alt-F4 Alan", "Dave from Accounting", "Keyboard Cowboy", "Rookie Mistake", "Googling Gary", "Menu Diver", "Tutorial Skipper",
    "Bench Warmer", "Towel Boy", "Water Boy Willie", "Fumbling Fred", "Hunt-and-Peck Pete", "Sticky Fingers", "Total Noob", "Mr. Mouse Click",
    "Slowpoke Sam", "Panic Pressing Pam", "Backspace Barry", "Crying in IDE", "Lost Larry", "Dropped Frame Dan", "Lil' Typo", "Captain Oops"];
  const genName = () => NAMES[Math.floor(Math.random() * NAMES.length)];
  const cleanName = v => (v || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  let playerName = cleanName(pref("name")) || genName();
  pref("name", playerName);
  const BOARD_SIZE = 10, BOARD_SHOWN = 5;
  const ORD = ["1ST", "2ND", "3RD", "4TH", "5TH"];             // later places are just nTH
  // Coach Chaz is always 1ST. Nobody gets near that score.
  const CHAZ_ENTRY = { n: "COACH CHAZ", s: 999999, m: "Every keymap · Zero strikes · Zero mercy", chaz: true };
  const Board = {
    list() { try { return (JSON.parse(pref("board")) || []).filter(e => e && typeof e.s === "number").sort((a, b) => b.s - a.s || a.t - b.t); } catch { return []; } },
    // returns the 1-based rank the score landed at, or 0 if it didn't make the board
    submit(name, score, meta = {}) {
      const entry = { n: cleanName(name) || genName(), s: score, t: Date.now(), k: meta.k, l: meta.l, c: meta.c };
      const all = [...this.list(), entry].sort((a, b) => b.s - a.s || a.t - b.t).slice(0, BOARD_SIZE);
      pref("board", JSON.stringify(all));
      return all.indexOf(entry) + 1;
    },
  };
  // "VS Code Mac · US · Navigation": the settings a score was played with (no labels)
  function boardMeta(e) {
    if (e.m) return e.m;
    const km = (window.KEYMAPS || []).find(x => x.id === e.k), ly = (window.LAYOUTS || []).find(x => x.id === e.l);
    const parts = [
      e.k && (km ? shortKm(km).replace(" · ", " ").replace("Sublime Text", "Sublime").replace("Visual Studio", "VS") : e.k),
      e.l && (ly ? (SHORT[ly.id] || ly.name).split(" · ")[0] : e.l),
      e.c !== undefined && (e.c === "" ? "All" : e.c === "fav" ? "Favs" : e.c),
    ].filter(Boolean);
    return parts.join(" · ");
  }
  // ----- expanded scoreboard: every kept score with the full set-up it was played with -----
  function runDetails(e) {
    if (e.chaz) return [["Keymap", "All of them"], ["Layout", "Blindfolded"], ["Category", "Your nightmares"]];
    const km = (window.KEYMAPS || []).find(x => x.id === e.k), ly = (window.LAYOUTS || []).find(x => x.id === e.l);
    const cat = e.c === undefined ? "Unknown" : e.c === "" ? "All" : e.c === "fav" ? "★ Favorites" : e.c;
    return [["Keymap", km ? shortKm(km) : e.k || "Unknown"], ["Layout", ly ? SHORT[ly.id] || ly.name : e.l || "Unknown"], ["Category", cat]];
  }
  const playedOn = e => e.t ? new Date(e.t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  function openBoard() {
    const ol = document.getElementById("lbx-list");
    const rows = [CHAZ_ENTRY, ...Board.list()];
    const el = (tag, cls, text, into) => { const n = document.createElement(tag); n.className = cls; n.textContent = text; into.appendChild(n); return n; };
    ol.replaceChildren();
    rows.forEach((e, i) => {                                    // names / settings via textContent, never as HTML
      const li = el("li", e.chaz ? "chaz" : "", "", ol);
      el("b", "r", ORD[i] || `${i + 1}TH`, li);
      const n = el("span", "n", e.n, li); if (playedOn(e)) el("small", "when", playedOn(e), n);
      el("span", "s", e.s, li);
      const dl = el("dl", "d", "", li);
      runDetails(e).forEach(([k, v]) => { const d = el("div", "", "", dl); el("dt", "", k, d); el("dd", "", v, d); });
    });
    if (rows.length === 1) el("li", "none", "No challengers yet. Typical.", ol);
    document.getElementById("lb-pop").hidden = false;
    ol.scrollTop = 0;
  }
  const boardOpen = () => !document.getElementById("lb-pop").hidden;
  const closeBoard = () => { document.getElementById("lb-pop").hidden = true; };
  function renderBoard(flashRank = 0) {
    const ol = document.getElementById("lb-list"); if (!ol) return;
    const rows = [CHAZ_ENTRY, ...Board.list()].slice(0, BOARD_SHOWN);
    ol.innerHTML = Array.from({ length: BOARD_SHOWN }, (_, i) => {
      const e = rows[i];
      return `<li class="${e ? (e.chaz ? "chaz" : "") : "empty"}${flashRank === i + 1 ? " fresh" : ""}"><b class="r">${ORD[i]}</b>` +
        `<span class="n">${e ? "" : "- - -"}</span><span class="s">${e ? e.s : ""}</span>${e ? '<small class="m"></small>' : ""}</li>`;
    }).join("");
    ol.querySelectorAll("li").forEach((li, i) => {      // names / settings via textContent, never as HTML
      const e = rows[i]; if (!e) return;
      li.querySelector(".n").textContent = e.n;
      const m = li.querySelector(".m"), txt = boardMeta(e);
      m.textContent = txt;
      if (!txt) m.remove();
    });
  }
  function setPlayerName(v, rolled = false) {
    playerName = cleanName(v) || genName();
    pref("name", playerName);
    const inp = document.getElementById("lb-name"); if (inp) inp.value = playerName;
    if (rolled && inp) restartAnim(inp, "lb-roll");
  }

  // One category choice shared by Play, Learn and the cheat sheet: "" = all, "fav" = ★, else a category name
  let catPick = pref("cat") || "";

  // ---------- keymap ----------
  const ON_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const RESERVED = new Set((window.RESERVED_BY_OS[ON_MAC ? "mac" : "win"] || []).map(normalize));
  let keymap, ALL, cats;
  // All-time records, saved in this browser per keymap (different shortcut sets = different records)
  let REC = { score: 0, combo: 0 };
  const loadRecord = () => { try { REC = JSON.parse(pref("record-" + keymap.id)) || { score: 0, combo: 0 }; } catch { REC = { score: 0, combo: 0 }; } };
  const saveRecord = () => pref("record-" + keymap.id, JSON.stringify(REC));

  function buildKeymap(id) {
    keymap = window.KEYMAPS.find(k => k.id === id) || window.KEYMAPS[0];
    loadRecord();
    ALL = window.ACTIONS
      .filter(a => keymap.keys[a.id])
      .map(a => {
        const alts = parseKeys(keymap.keys[a.id]);
        // playAlts: the ways to enter it that can't close / move / switch a window (or rage quit via Esc)
        const playAlts = alts.filter(chord => !chord.some(c => RESERVED.has(c) || c.endsWith("escape")));
        return { ...a, alts, playAlts, reserved: !playAlts.length };
      });
    cats = [...new Set(ALL.map(s => s.cat))];
    renderCatOptions();
  }

  // ----- favourites (per keymap, saved in this browser) -----
  const favKey = () => "favs-" + keymap.id;
  function getFavs() { try { return new Set(JSON.parse(pref(favKey())) || []); } catch { return new Set(); } }
  function toggleFav(id) {
    const f = getFavs();
    if (f.has(id)) f.delete(id); else f.add(id);
    pref(favKey(), JSON.stringify([...f]));
    renderCatOptions();
    if (typeof buildDecks === "function" && !$("view-study").classList.contains("hidden")) buildDecks();
    return f.has(id);
  }
  // Play's PRACTICE picker: all, ★ favourites, then categories
  function renderCatOptions() {
    const sel = $("cat-filter");
    const playable = ALL.filter(s => !s.reserved);
    const favs = getFavs(), favN = playable.filter(s => favs.has(s.id)).length;
    const playCats = cats.filter(c => playable.some(s => s.cat === c));
    sel.innerHTML = `<option value="">All (${playable.length})</option>` +
      `<option value="__fav"${favN ? "" : " disabled"}>★ Favs (${favN})</option>` +
      playCats.map(c => `<option value="${c}">${c} (${playable.filter(s => s.cat === c).length})</option>`).join("");
    sel.value = catPick === "fav" ? (favN ? "__fav" : "") : playCats.includes(catPick) ? catPick : "";
    renderSheetCats();
  }
  // cheat sheet's Category picker (filters the sheet)
  function renderSheetCats() {
    const sel = $("sheet-cat"); if (!sel) return;
    const favs = getFavs(), favN = ALL.filter(s => favs.has(s.id)).length;
    sel.innerHTML = `<option value="">All (${ALL.length})</option>` +
      `<option value="fav"${favN ? "" : " disabled"}>★ Favs (${favN})</option>` +
      cats.map(c => `<option value="${c}">${c} (${ALL.filter(s => s.cat === c).length})</option>`).join("");
    sel.value = catPick === "fav" ? (favN ? "fav" : "") : cats.includes(catPick) ? catPick : "";
  }
  // change the category from any picker → every picker (and the Learn deck + cheat sheet) follows
  function setCat(v) {
    catPick = v || ""; pref("cat", catPick);
    renderCatOptions();
    if ($("study-deck").options.length) { buildDecks(); loadDeck(); }
    renderList();
  }

  // Layout → Keymap → Category. Every [data-pick] select (Play, Learn, cheat sheet) shows the same choice.
  // short labels keep the dropdowns compact (the optgroups already say which OS)
  const SHORT = {
    us: "US · QWERTY", uk: "UK · QWERTY", de: "German · QWERTZ", fr: "French · AZERTY", nordic: "Nordic · QWERTY", es: "Spanish · QWERTY",
  };
  const shortKm = k => k.name.replace(/ IDEs/, "").replace(/ · Windows\/Linux| · Windows/, " · Win").replace(/ · macOS/, " · Mac").replace(/ · any OS.*/, "");
  const kmOptions = ["mac", "win", "any"].map(os =>
    `<optgroup label="${{ mac: "macOS", win: "Windows / Linux", any: "Any OS" }[os]}">` +
    window.KEYMAPS.filter(k => k.os === os).map(k => `<option value="${k.id}" title="${k.name}">${shortKm(k)}</option>`).join("") + `</optgroup>`).join("");
  const layoutOptions = window.LAYOUTS.map(l => `<option value="${l.id}" title="${l.name}">${SHORT[l.id] || l.name}</option>`).join("");
  document.querySelectorAll('[data-pick="keymap"]').forEach(s => s.innerHTML = kmOptions);
  document.querySelectorAll('[data-pick="layout"]').forEach(s => s.innerHTML = layoutOptions);
  const guessLayout = () => {
    const l = (navigator.language || "en-US").toLowerCase();
    return l.startsWith("de") ? "de" : l.startsWith("fr") ? "fr" : /^(sv|fi|nb|nn|no|da)/.test(l) ? "nordic"
      : l.startsWith("es") ? "es" : l === "en-gb" ? "uk" : "us";
  };
  const setLayout = id => {
    layout = window.LAYOUTS.find(l => l.id === id) || window.LAYOUTS[0];
    document.querySelectorAll('[data-pick="layout"]').forEach(s => s.value = layout.id);
  };
  let savedKm = pref("keymap");
  if (savedKm === "rider-mac") savedKm = "jetbrains-mac";      // old Rider build of the app
  if (!window.KEYMAPS.some(k => k.id === savedKm)) savedKm = ON_MAC ? "vscode-mac" : "vscode-win";
  setLayout(pref("layout") || guessLayout());
  document.querySelectorAll('[data-pick="keymap"]').forEach(s => s.value = savedKm);
  buildKeymap(savedKm);

  // ---------- sound ----------
  let actx = null, muted = pref("muted") === "1";
  function renderMute() {
    const b = $("btn-mute");
    b.classList.toggle("muted", muted);
    b.setAttribute("aria-pressed", String(muted));
    b.title = muted ? "Sound off (click to unmute)" : "Sound on (click to mute)";
    b.setAttribute("aria-label", b.title);
    b.innerHTML = muted ? '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  }
  renderMute();
  const ctx = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
  function tone(freq, dur = 0.09, type = "square", delay = 0, vol = 0.06) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(a.destination);
      o.start(t); o.stop(t + dur);
    } catch {}
  }
  function thump(delay = 0) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "square";
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.35);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.45);
    } catch {}
  }

  // ----- synthesised SFX (all generated here, no audio files) -----
  // baseball bat smash: sharp wooden CRACK (bright click + hollow "tok"), heavy body hit, a ring of metal
  function batSnd(delay = 0, power = 1) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay;
      const n = noise(a), hp = a.createBiquadFilter(), ng = a.createGain();
      hp.type = "highpass"; hp.frequency.value = 2200;
      ng.gain.setValueAtTime(.22 * power, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .035);
      n.connect(hp).connect(ng).connect(a.destination); n.start(t, Math.random() * .5); n.stop(t + .05);
      const o = a.createOscillator(), og = a.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(380, t + .06);
      og.gain.setValueAtTime(.12 * power, t); og.gain.exponentialRampToValueAtTime(.0001, t + .09);
      o.connect(og).connect(a.destination); o.start(t); o.stop(t + .1);
      punchSnd(.9 * power, delay + .005);
      clangSnd(delay + .01, .02 * power);
    } catch {}
  }

  // GAME START: quick rising arpeggio, then a punchy held chord with a shimmer
  function startSnd() {
    if (muted) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, .09, "square", i * .065, .05));
    [784, 1047, 1319].forEach(f => tone(f, .42, "square", .28, .035));
    tone(196, .35, "triangle", .28, .07);
    [2093, 2637].forEach((f, i) => tone(f, .08, "sine", .3 + i * .09, .025));
  }

  // zipper: a fast run of tiny clicks rising in pitch
  function zipSnd(delay = 0) {
    if (muted) return;
    for (let i = 0; i < 14; i++) tone(1400 + i * 90, .012, "square", delay + i * .018, .035);
  }

  // a short buffer of white noise, reused
  let noiseBuf = null;
  const noise = a => {
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = a.createBufferSource(); src.buffer = noiseBuf; return src;
  };
  // a meaty punch: low body thud (pitch drops) + a slap of filtered noise. power 0..1
  function punchSnd(power = .6, delay = 0) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay, v = .12 + power * .2;
      const o = a.createOscillator(), og = a.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(160 + power * 60, t); o.frequency.exponentialRampToValueAtTime(45, t + .16);
      og.gain.setValueAtTime(v * 1.4, t); og.gain.exponentialRampToValueAtTime(.0001, t + .22);
      o.connect(og).connect(a.destination); o.start(t); o.stop(t + .25);
      const n = noise(a), f = a.createBiquadFilter(), ng = a.createGain();
      f.type = "lowpass"; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(400, t + .08);
      ng.gain.setValueAtTime(v, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .09);
      n.connect(f).connect(ng).connect(a.destination); n.start(t, Math.random() * .5); n.stop(t + .1);
    } catch {}
  }
  // metal locker clang: a few inharmonic partials ringing out
  function clangSnd(delay = 0, vol = .05) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay;
      [220, 349, 523, 781, 1187].forEach((fq, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = i % 2 ? "triangle" : "square"; o.frequency.value = fq * (1 + (Math.random() - .5) * .02);
        g.gain.setValueAtTime(vol / (1 + i * .6), t); g.gain.exponentialRampToValueAtTime(.0001, t + .5 + i * .08);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + .7);
      });
      punchSnd(.4, delay);
    } catch {}
  }
  // whoosh: noise swept through a bandpass
  function whooshSnd(delay = 0, dur = .45, vol = .07) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay, n = noise(a), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + dur * .6); f.frequency.exponentialRampToValueAtTime(600, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      n.connect(f).connect(g).connect(a.destination); n.start(t); n.stop(t + dur + .05);
    } catch {}
  }
  // wet splat
  function splatSnd(delay = 0, vol = .1) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay, n = noise(a), f = a.createBiquadFilter(), g = a.createGain();
      f.type = "lowpass"; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(180, t + .12);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .14);
      n.connect(f).connect(g).connect(a.destination); n.start(t, Math.random() * .5); n.stop(t + .16);
      tone(90, .06, "sine", delay, vol * .6);
    } catch {}
  }
  const semis = n => 523.25 * Math.pow(2, n / 12); // from C5
  const sndHit = c => tone(semis(Math.min(c - 1, 24)), 0.07);              // pitch climbs with combo
  const sndMilestone = c => [0, 4, 7, 12].forEach((s, i) => tone(semis(Math.min(c / 5, 12) + s), 0.1, "square", i * 0.07));
  const sndBreak = () => { tone(220, 0.12, "sawtooth", 0, 0.06); tone(147, 0.2, "sawtooth", 0.1, 0.06); };
  const sndMiss = () => tone(110, 0.14, "sawtooth", 0, 0.06);
  // "Laugh": a little descending 8-bit ha-ha-ha
  // Warning siren: a rising/falling sweep, repeated more times the closer you are to game over
  function siren(times = 1) {
    if (muted) return;
    try {
      const a = ctx();
      for (let i = 0; i < times; i++) {
        const t = a.currentTime + i * 0.38;
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(420, t);
        o.frequency.linearRampToValueAtTime(980, t + 0.17);
        o.frequency.linearRampToValueAtTime(420, t + 0.34);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.07, t + 0.03);
        g.gain.linearRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.36);
      }
    } catch {}
  }
  const sndLaugh = (delay = 0) => [0, 1, 2, 3].forEach(i => tone(660 - i * 70, 0.07, "square", delay + i * 0.11, 0.05));

  // ---------- max-rage effects (no explosions: just shake + laugh) ----------
  // filtered white noise: the stream hitting the screen
  function hiss(secs = 2, delay = 0, vol = .08) {
    if (muted) return;
    try {
      const a = ctx(), t = a.currentTime + delay;
      // the stream: bandpassed noise whose level wobbles (flow) and whose pitch drifts
      const n = noise(a), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      n.loop = true;
      f.type = "bandpass"; f.Q.value = 1.6; f.frequency.setValueAtTime(1900, t); f.frequency.linearRampToValueAtTime(1500, t + secs);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .12);
      g.gain.setValueAtTime(vol, t + secs - .35); g.gain.linearRampToValueAtTime(0, t + secs);
      lfo.frequency.value = 9; lg.gain.value = vol * .45; lfo.connect(lg).connect(g.gain);
      n.connect(f).connect(g).connect(a.destination); n.start(t); n.stop(t + secs + .05); lfo.start(t); lfo.stop(t + secs);
      // splashy plips where it lands
      for (let k = .1; k < secs - .2; k += .07 + Math.random() * .12) tone(900 + Math.random() * 900, .03, "sine", delay + k, vol * .35);
    } catch {}
  }


  function quake(hard) {
    const main = document.querySelector("main");
    main.classList.remove("quake", "quake-hard"); void main.offsetWidth;
    main.classList.add(hard ? "quake-hard" : "quake");
  }
  // effects per strike: quiet early on, heavier from 4, shaking only in the danger zone (7+)
  function overload(level) {
    if (level >= 4) thump();
    if (level >= 4 && level % 3 === 1) sndLaugh(0.1);
    if (level >= 7) quake(level >= 8);
  }

  // ---------- lifetime stats (saved in this browser) ----------
  const STATS_KEY = "dojo-stats";
  let ST;
  function loadStats() {
    try { ST = JSON.parse(localStorage.getItem(STATS_KEY)) || null; } catch { ST = null; }
    ST = Object.assign({ sessions: 0, hazed: 0, correct: 0, wrong: 0, insults: {}, missed: {} }, ST || {});
  }
  const saveStats = () => { try { localStorage.setItem(STATS_KEY, JSON.stringify(ST)); } catch {} };
  loadStats();

  // ---------- rage-bait copy: everything below is said by Chaz ----------
  // Chaz has four faces; each line pool is spoken with the face that fits it.
  const FACES = {
    normal: "assets/chaz/chaz-normal.svg",  // the icon: wink + grin. cocky, "watch this"
    smug: "assets/chaz/chaz-smug.svg",      // heavy lids, staring you down
    bored: "assets/chaz/chaz-bored.svg",    // side-eye + gum. can't even be bothered
    laugh: "assets/chaz/chaz-laugh.svg",    // pointing and crying laughing at you
    jacked: "assets/chaz/chaz-jacked.svg",  // 7/10+: huge, flexing, screaming
    hurt: "assets/chaz/chaz-hurt.svg",      // just got punched: dizzy, X-eyed
    angry: "assets/chaz/chaz-angry.svg",    // gritted teeth, steaming, fists up
    taunt: "assets/chaz/chaz-taunt.svg",    // eyelid pull + tongue out, "nyeh"
    psycho: "assets/chaz/chaz-psycho.svg",  // manic grin: bat time
    fists: "assets/chaz/chaz-fists.svg",    // guard: huge brass-knuckle fists up
    punch: "assets/chaz/chaz-punch.svg",    // haymaker: one fist thrown forward
    poundUp: "assets/chaz/chaz-pound-up.svg", poundDown: "assets/chaz/chaz-pound-down.svg",   // ground pound
  };
  // fetch + decode every face while idle, so a swap mid-game never waits on the network (kept referenced so they stay cached)
  const faceCache = [];
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => [...Object.values(FACES), "assets/chaz/chaz-ragecry.svg"].forEach(src => {
    const img = new Image(); img.src = src; img.decode?.().catch(() => {}); faceCache.push(img);
  }));
  const TIERS = ["", "WARMED UP", "CLICKY", "TURBO", "OVERCLOCKED"];
  const HYPE = ["CUTE.", "OKAY, OKAY.", "SHOW-OFF.", "FINE. NICE.", "WHO TAUGHT YOU?", "ALMOST ME."];

  // HEAT: the more you fail, the meaner Chaz gets. 0 = smug, 1 = mocking, 2 = harsh, 3 = brutal.
  // Driven by total wrong inputs this session OR the current strike streak, whichever is worse.
  function heat() {
    const w = (S && S.wrongs) || 0, s = (S && S.overload) || 0;
    const byWrongs = w >= 9 ? 3 : w >= 5 ? 2 : w >= 2 ? 1 : 0;
    const byStreak = s >= 4 ? 3 : s >= 3 ? 2 : s >= 2 ? 1 : 0;
    return Math.max(byWrongs, byStreak);
  }
  // every pool below is [mild, mocking, harsh, brutal]
  // extra = a minimum tier, e.g. from how many times you've begged / skipped this session
  // No repeats: Chaz never reuses a line he said recently; he cycles through a list before anything comes back.
  const recent = [];
  function fresh(list) {
    const avoid = new Set(recent.slice(-Math.min(24, Math.max(0, list.length - 1))));
    let options = list.filter(l => !avoid.has(l));
    if (!options.length) options = list;
    const line = rnd(options);
    recent.push(line); if (recent.length > 60) recent.shift();
    return line;
  }
  // extra = a minimum tier, e.g. from how many times you've begged / skipped this session
  const jab = (pool, extra = 0) => fresh(pool[Math.min(3, Math.max(heat(), extra))]);

  // NORMAL (wink): backhanded praise, every 4th hit in a row
  const BRAG = [
    ["Lucky. Don't get used to it.", "Wow. A functioning human.", "Slow clap. Very slow.", "Don't get cocky, dumbass."],
    ["Even a broken clock, huh?", "Did you peek? You definitely peeked.", "Your mouse is jealous. Barely.", "Congrats on doing the bare minimum."],
    ["One right. Want a medal? Too damn bad.", "Don't celebrate. You still suck.", "Lucky streak. Emphasis on LUCKY.", "Statistically you had to hit one, genius."],
    ["A streak? After THAT dumpster fire?", "That's luck. You have zero skill.", "Still the worst I've seen all damn day.", "Cute. Your misses were funnier."],
  ];
  // NORMAL (wink): chord in progress
  const CHORD = [
    ["Keep going. Don't choke.", "Halfway. Try not to blow it."],
    ["Halfway. Bet you choke."],
    ["Second part. You're gonna miss it, dumbass."],
    ["Go on. Screw up the second half too."],
  ];

  // SMUG (stare) → LAUGH at high heat: first wrong press on a card
  const TAUNTS = [
    ["Wrong, dumbass.", "Nope. Not even close.", "Mouse habits showing.", "That's embarrassing.", "Bold. And WRONG.", "Do you even use an IDE?", "Was that a guess? It looked like a guess.", "Swing and a miss, nerd.", "Oof. Rough.", "Not like that, genius."],
    ["Suck it, nerd.", "Massive skill issue.", "Caps Lock knows this. CAPS. LOCK.", "Your keyboard wants a refund.",
     "Do you type with your elbows?", "Even the mouse is cringing.", "I've been pressed by better. Way better.",
     "Who taught you to type? A potato?", "That was painful to watch.", "Are you even trying, dumbass?", "Wow. Just wow. Loser."],
    ["You're the reason IDEs have menus.", "Genuinely impressive how bad you are.", "Your keyboard filed a restraining order.",
     "I'd explain it, but you'd screw that up too.", "Stack Overflow just blocked you.", "You're not learning. You're just mashing.",
     "Senior dev? In what, clicking?", "How the hell do you ship code?", "Your commit history must be a crime scene.",
     "Clippy would've fired you.", "You type like you're defusing a bomb. Badly.", "Even autocomplete gave up on you."],
    ["You're a walking right-click menu.", "Uninstall your IDE. Install crayons.", "Your keyboard deserves better. So do I.",
     "Screensavers have more skill than you.", "Every key you press makes me dumber.", "Consistently terrible. It's almost a talent.",
     "Go back to the mouse. It misses you. I don't.", "Who the hell let you near an IDE?", "Your code reviewers deserve hazard pay.",
     "Your keyboard is begging for a new owner.", "I'd roast you harder but you're already burnt.",
     "You're why tutorials say 'it's easy'. It is. You're not.", "Honestly? Just quit. Save us both the pain."],
  ];
  // LAUGH: missing the same card again
  const REPEAT_TAUNTS = [
    ["Again? Seriously?", "You had one job.", "Twice. Wow.", "Strike two on this one, dumbass.", "Still guessing?"],
    ["On purpose?! LMAO.", "Are your eyes open?", "I'm crying. You're hopeless.", "Twice?! TWICE?!", "Mash harder. That'll work."],
    ["You don't know it. Just admit it.", "Skip it, genius. Save us both.", "Guessing isn't a strategy.", "Your memory is a sieve."],
    ["I've given up on you. Have you?", "This card owns you.", "You can't even guess right.", "Hit Skip. Please. I'm begging."],
  ];
  // SMUG: got it right only after missing
  const AFTER_MISS = [
    ["Finally.", "NOW you remember? Wow.", "Second try. Cute."],
    ["Took you long enough.", "Gold star. Shaped like an L.", "Lucky guess, nerd."],
    ["Guess-and-check isn't a skill, dumbass.", "That doesn't count. Zero points.", "Took you a few, huh?"],
    ["A toddler would've got it first try.", "That doesn't count and you damn well know it.", "Brute force. Pathetic."],
  ];

  // BORED (gum): taking too long
  const IDLE = [
    ["Tick tock, slowpoke.", "Yawn.", "Googling it? Loser.", "Any day now."],
    ["I'm aging here.", "Wake me when you're competent. So never.", "Frozen? Like your career?"],
    ["Still thinking? First time for everything.", "Brain crashed? Try turning it on.", "I could've compiled the whole repo by now."],
    ["Press SOMETHING, coward.", "Even guessing beats this pathetic stare.", "Hello?? Is anyone home up there?"],
  ];
  // BORED (gum): skipping
  const RETREAT = [
    ["Coward.", "Skipping? Classic loser move.", "Run along, nerd."],
    ["Bawk bawk. Chicken.", "Retreat noted. And laughed at.", "Running away again? Shocker."],
    ["Skip all you want. You still suck.", "Running won't fix your useless fingers.", "Professional quitter, huh?"],
    ["Skip your whole career while you're at it.", "Quitting is the only thing you're good at.", "Coward. Certified. Framed. Hung on the wall."],
  ];
  // BORED (gum): begging for the answer
  const BACKUP = [
    ["Begging? To a KEY?", "Ugh. The green one, dumbass.", "Say please. Grovel a little."],
    ["Don't fumble it. You will.", "Fine. Pathetic, but fine.", "Needed help? Of course you did."],
    ["Begging AGAIN? Have some dignity.", "I'm not your damn tutor.", "Charity case detected."],
    ["You can't do anything alone, can you?", "Begging is your only shortcut, loser.", "Here. Try not to embarrass us both. Again."],
  ];

  // LAUGH (frantic): the danger zone, by level 7/8/9, panicky AND insulting
  const DANGER_LINES = {
    1: ["OH NO. OH NO. OH HELL YES.", "Three more?! I'm SHAKING.", "It's happening, loser. IT'S HAPPENING.",
        "My keycap is SWEATING.", "Three more and you're DONE, dumbass."],
    2: ["TWO MORE! SOMEBODY HOLD ME!", "I can't watch. I'm watching. You suck.", "Don't you DARE get one right.",
        "AAAAA. DO IT. YOU'RE SO DAMN BAD.", "Two more! Your keyboard is praying for death!"],
    3: ["ONE MORE. ONE MORE. ONE MORE.", "I'M GONNA PASS OUT.", "PRESS ANYTHING, LOSER. I'M BEGGING.",
        "Breathe, Chaz. BREATHE.", "One more and I tell EVERYONE you suck."],
  };
  const DANGER_BANNER = { 1: "STRIKE 7/10 · 3 LEFT", 2: "STRIKE 8/10 · 2 LEFT", 3: "STRIKE 9/10 · LAST ONE" };
  // Filler insults for the 10/10 barrage if Chaz didn't say enough during the session
  const BARRAGE_FILL = ["SUCK IT, NERD.", "SKILL ISSUE.", "UNINSTALL YOUR IDE.", "MOUSE USER.", "DUMBASS.",
    "HAHAHAHA.", "WALKING RIGHT-CLICK MENU.", "TRY CRAYONS.", "PATHETIC.", "LOSER.", "GO HOME."];
  const DESTRUCT_LINE = "HAHAHA. Suck it, nerd. GAME. OVER.";

  // End-screen verdicts, each with its face. "bad" escalates with heat too.
  const END_LINES = {
    destruct: ["HAHA. Beaten by a keycap. Uninstall, dumbass.", "laugh"],
    bad: [["Same time tomorrow, loser.", "Practice. Please. For all our sakes.", "That was a crime against keyboards.", "I'm telling every key on Earth about you."], "laugh"],
    good: ["Not terrible. Don't brag. You'll jinx it.", "smug"],
    perfect: ["Flawless? Checking for cheats, nerd.", "smug"],
    none: ["Scared? Yeah. Fair. Yawn.", "bored"],
  };
  const INTRO = "Sup. I'm Chaz. I'm a hotkey. You're not.";

  // When you punch Chaz. [cocky, annoyed, whiny, begging], by how many times you've hit him recently.
  const PUNCH_LINES = [
    ["Ow? Was that a punch? Cute.", "That tickled, nerd.", "Hit the keys, not me.", "Violence won't fix your skills.", "Wow. You punch like you type."],
    ["HEY! Watch the keycap!", "Okay, that one stung.", "Rage-clicking now? Classic.", "Ow! My legend!", "Do that to your keyboard, coward."],
    ["STOP IT! I'm a precision instrument!", "My switches! MY SWITCHES!", "I'm telling the other keys!", "Ow ow ow. You're still bad, though.", "I'M LEAKING! WHY AM I LEAKING?!"],
    ["OKAY OKAY. TRUCE?!", "I'll be nice. For like a second.", "Please. I have a family. Of keycaps.", "You win. At punching. Not at shortcuts.", "I can see my own keymap flashing before my eyes."],
  ];
  // Punching him while he's jacked (7/10+) just makes him angrier
  const PUNCH_JACKED = ["YOU DARE PUNCH ME?!", "THAT ONLY MAKES ME STRONGER!", "FOCUS ON THE KEYS, YOU MANIAC!", "I FELT NOTHING! NOTHING!", "HIT A SHORTCUT, NOT ME!"];
  const POW_WORDS = ["POW!", "BONK!", "WHAM!", "SMACK!", "OOF!", "THWACK!", "BAM!"];

  // ---------- session state (in memory only, reset every session) ----------
  let S, current, typed, missed, locked, lastId, tok = 0;

  function newSession() {
    S = { running: false, score: 0, combo: 0, best: 0, right: 0, total: 0, misses: {}, rage: 0, peak: 0, overload: 0 };
    document.body.classList.remove("in-game");
    renderHUD();
  }
  // 0 = calm, 1/2/3 = 7/8/9 strikes at max: the last three before game over
  const dangerLevel = () => S && S.overload >= 7 ? Math.min(S.overload - 6, 3) : 0;
  const rageLevel = r => r >= 85 ? 3 : r >= 50 ? 2 : r >= 25 ? 1 : 0;
  const mult = () => Math.min(1 + Math.floor(S.combo / 5), 5);
  const tier = c => c >= 30 ? 4 : c >= 20 ? 3 : c >= 10 ? 2 : c >= 5 ? 1 : 0;
  const isMilestone = c => [5, 10, 20, 30].includes(c) || (c > 30 && c % 25 === 0);

  // little text that pops off a score box and floats up
  function hudFloat(box, text, kind = "") {
    if (!box || reduceMotion) return;
    const f = document.createElement("span");
    f.className = "hud-float " + kind; f.textContent = text;
    box.appendChild(f); setTimeout(() => f.remove(), 900);
  }
  // numbers roll up like a scoreboard instead of jumping
  function rollTo(el, to) {
    const from = +el.dataset.v || 0;
    el.dataset.v = to;
    if (from === to || reduceMotion) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 320;
    (function f(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && el.dataset.v == to) requestAnimationFrame(f);
    })(t0);
    restartAnim(el, "bump");
  }

  // the re-spray is a one-off: drop the class afterwards so the idle pulse / danger tremble take over again
  $("strike-spray").addEventListener("animationend", e => {
    if (e.target === e.currentTarget && /^strike-(wobble|slam)$/.test(e.animationName)) e.currentTarget.classList.remove("spray");
  });
  function renderHUD() {
    // small spray-painted strike count above the game locker (the caution tape takes over from 7)
    const sc = $("strike-spray");
    if (sc) {   // only the number that changes pops; the rest of the tag stays put
      const n = S.overload || 0;
      if (sc.dataset.v !== String(n)) {
        sc.dataset.v = n;
        sc.querySelector("b").innerHTML = `<i class="strike-n">${n}</i>/10`;
        if (n) restartAnim(sc.querySelector(".strike-n"), "strike-pop");
      }
    }
    rollTo($("hud-score"), S.score);
    $("hud-combo").textContent = S.combo;
    $("hud-mult").textContent = S.combo >= 5 ? `×${mult()}` : "";
    if (S.score > REC.score) {
      if (!S.newHiScore && S.running && REC.score > 0) { const rb = $("hud-rec-score").closest(".stat"); restartAnim(rb, "new-hi"); hudFloat(rb, "NEW HI!", "hi"); }
      REC.score = S.score; S.newHiScore = true; saveRecord();
    }
    if (S.best > REC.combo) { REC.combo = S.best; S.newHiCombo = true; saveRecord(); }
    $("hud-rec-score").textContent = REC.score;
    $("hud-rec-combo").textContent = REC.combo;
    $("hud-tier").textContent = TIERS[tier(S.combo)];
    document.body.dataset.tier = tier(S.combo);
    document.body.dataset.rage = rageLevel(S.rage);
    document.body.dataset.overload = S.overload >= 4 ? 1 : 0;
    document.body.dataset.danger = dangerLevel();
    // Chaz hulks out in the danger zone and shrinks back when you recover
    const jacked = !!(S.running && dangerLevel());
    const ch = $("chad");
    if (ch && jacked !== ch.classList.contains("jacked")) {
      ch.classList.toggle("jacked", jacked);
      $("chad-face").src = FACES[jacked ? "jacked" : "normal"];
      ch.dataset.face = jacked ? "jacked" : "normal";
      if (ch.parentElement === $("roam")) roamStep(true);   // pop up/down in place at the new size
    }
    $("danger-text").textContent = DANGER_BANNER[dangerLevel()] || "";
  }

  function pool() {
    const cat = $("cat-filter").value;
    // shortcuts the browser/macOS swallows (⌘W, ⌘T, ⌃Space, F11…) can't be detected, so they're left out of play
    if (cat === "__fav") {
      const f = getFavs(), favPool = ALL.filter(s => !s.reserved && f.has(s.id));
      if (favPool.length) return favPool;
    }
    return ALL.filter(s => !s.reserved && (!cat || cat === "__fav" || s.cat === cat));
  }
  function pick() {
    let p = pool();
    if (p.length > 1) p = p.filter(s => s.id !== lastId);
    // Shortcuts you missed this session come back more often.
    const w = p.map(s => 1 + 3 * (S.misses[s.id] || 0));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < p.length; i++) if ((r -= w[i]) <= 0) return p[i];
    return p[p.length - 1];
  }
  const later = (fn, ms) => { const t = tok; setTimeout(() => t === tok && fn(), ms); };

  // ----- the two rows: what you pressed vs. what you should press -----
  function showPressed(state, keys) {
    const el = $("q-pressed");
    el.className = "pressed " + state;
    if (state === "idle") {
      el.innerHTML = `&gt; awaiting input<span class="cursor">_</span>`;
      return;
    }
    const lbl = { typing: "YOU PRESSED", wrong: "WRONG INPUT:", right: "OK! CORRECT" }[state];
    el.innerHTML = `<span class="row-lbl">${lbl}</span>${chordHTML(keys)}`;
  }
  const NO_ANSWER = [
    "Figure it out yourself, nerd.", "No answers. Only shame.", "Should've studied. The Playbook's up there.",
    "Get good.", "REDACTED. Earn it.", "Locked. Like your brain.", "Nope. Not telling.",
    "It's in your head. Oh wait.", "Memorize it or suffer.", "Coach says: think harder.", "Ask nicely. Still no.",
    "The answer is: you suck.",
  ];
  function showNoAnswer() {
    const el = $("q-answer");
    const prev = el.querySelector(".no-answer")?.textContent;
    el.innerHTML = `<span class="no-answer">${rnd(NO_ANSWER.filter(l => l !== prev))}</span>`;
    el.classList.add("taunt-line"); el.classList.remove("hidden");
    restartAnim(el.querySelector(".no-answer"), "slam");
  }
  function showAnswer() {
    $("q-answer").classList.remove("taunt-line");
    $("q-answer").innerHTML = `<span class="row-lbl">&gt;&gt; PRESS THIS:</span>${altsHTML(current.alts)}`;
    $("q-answer").classList.remove("hidden");
  }

  function next() {
    tok++;
    current = pick(); current = { ...current, alts: current.playAlts }; lastId = current.id;
    if ($("cat-filter").value === "__fav") S.usedFav = true;        // (the Playbook can switch category mid-run)
    typed = []; missed = false; locked = false;
    $("card").classList.remove("correct", "wrong", "shake");
    $("q-cat").textContent = current.ctx ? `${current.cat} · ${current.ctx}` : current.cat;
    $("q-action").textContent = current.action;
    showPressed("idle");
    $("q-answer").classList.add("hidden");
    setFeedback(S.say || "", S.sayCls || "brag", S.sayFace);
    S.say = null; S.sayCls = null; S.sayFace = null;
    // live-game bits: rep counter + a shot clock that runs down to Chaz's "tick tock"
    $("q-rep").textContent = `REP ${S.total + 1}`; restartAnim($("q-rep"), "tick");
    // Taking too long? Get roasted.
    const idle = () => { if (!locked && !typed.length && !missed) setFeedback(jab(IDLE), "bad", heat() >= 2 ? "angry" : "bored"); };
    later(idle, 6000); later(idle, 13000);
  }

  // ----- Chaz lives in the page background -----
  // He roams around outside the game screen doing random stuff. When he talks his bubble shows where he is,
  // but in the danger zone (7/10+) he jumps INTO the game screen and pokes his head in from an edge.
  const SPOTS = ["left", "right", "tl", "tr", "bl", "br"];
  const STUNTS = ["stomp", "taunt", "stomp"];
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  let peekTimer = null, roamTimer = null, stuntTimer = null, lastSpot = null, roamPos = "";
  const home = () => $("roam"), zone = () => $("peek-zone");
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // He patrols the OUTSIDE EDGE of the game box: walks along the top, down the side wall, upside down along
  // the bottom and back up — feet always on the box. Frame-by-frame, so it's smooth: he waddles, sprints,
  // moonwalks, stops to jump / nap / do push-ups / dance, and stops to talk. Jacked Chaz stomps.
  const W = { u: Math.random(), v: 0, dir: 1, goal: null, gait: "stroll", wait: 0, phase: 0,
              x: null, y: null, ang: 0, flip: 1, size: 76, sizeAt: 0, last: 0, stuntEnd: 0, moon: false, running: false,
              gp: { stride: 24, bob: 7, tilt: 8, lean: 0 }, antic: 0, settle: 0 };
  const GAITS = {
    stroll: { speed: 85,  stride: 24, bob: 7, tilt: 8,  lean: 0 },
    strut:  { speed: 120, stride: 30, bob: 9, tilt: 12, lean: -4 },   // chest out, leaning back
    sprint: { speed: 330, stride: 46, bob: 5, tilt: 3,  lean: 16 },   // zoomies
    moon:   { speed: 70,  stride: 1e9, bob: 0, tilt: 0, lean: -8 },   // glides backwards
    stomp:  { speed: 150, stride: 34, bob: 5, tilt: 4,  lean: 6 },    // jacked
  };
  const vis = el => el && el.offsetParent !== null && el.getClientRects().length;
  // the box he walks around: the game card, the learn card, or (cheat sheet) just the floor
  function patrolBox() {
    const danger = S && S.running && dangerLevel() > 0 && vis($("card"));
    if (danger) return { r: $("card").getBoundingClientRect(), floor: false };
    return { r: { left: 24, right: innerWidth - 24, top: innerHeight - 12, bottom: innerHeight + 400 }, floor: true };
  }
  // point on the box outline grown by o (rounded corners of radius o) → {x, y, ang}; u in [0,1)
  function edgePoint(box, u, o) {
    const { r, floor } = box, w = r.right - r.left, h = r.bottom - r.top;
    if (floor) return { x: r.left + Math.min(1, Math.max(0, u)) * w, y: r.top - o, ang: 0, L: w };
    // open path: up the left wall, over the top, down the right wall (never underneath)
    const q = Math.PI * o / 2, L = w + 2 * h + 2 * q;
    let d = Math.min(1, Math.max(0, u)) * L;
    const R = deg => deg * Math.PI / 180;
    const segs = [
      [h, t => ({ x: r.left - o, y: r.bottom - t, ang: 270 })],
      [q, t => { const a = 180 + 90 * t / q; return { x: r.left + o * Math.cos(R(a)), y: r.top + o * Math.sin(R(a)), ang: a + 90 }; }],
      [w, t => ({ x: r.left + t, y: r.top - o, ang: 360 })],
      [q, t => { const a = -90 + 90 * t / q; return { x: r.right + o * Math.cos(R(a)), y: r.top + o * Math.sin(R(a)), ang: a + 90 }; }],
      [h, t => ({ x: r.right + o, y: r.top + t, ang: 90 })],
    ];
    for (const [len, f] of segs) { if (d <= len) return { ...f(d), L }; d -= len; }
    return { ...segs[segs.length - 1][1](segs[segs.length - 1][0]), L };
  }
  const onScreen = p => p.x > 40 && p.x < innerWidth - 40 && p.y > 40 && p.y < innerHeight - 30;

  // pick the next thing to do when he arrives somewhere
  function nextMove(box, o, L) {
    const c = $("chad"), big = c.classList.contains("jacked");
    W.moon = false;
    if (!box.floor && !big && !reduceMotion && (W.u <= .001 || W.u >= .999)) {   // bottom of a wall: hang + swing
      W.hang = { t: 0, dur: rand(2.8, 4.6), side: W.u < .5 ? -1 : 1, amp: rand(26, 38) };
      return;
    }
    const roll = Math.random();
    if (!big && !reduceMotion && roll < .42) {             // a stunt or a breather
      // the more you've screwed up, the more he goes for the bat
      const st = rnd(["whistle", "stomp", "pee"]);
      if (WORKOUTS[st]) { workout(st); W.wait = WORKOUTS[st][0] + rand(.2, .7); return; }
      const dur = { stomp: 1.4 }[st];
      stuntFace({ stomp: "angry" }[st], dur);
      c.classList.add("stunt-" + st);
      W.wait = dur + rand(.2, .7);
      setTimeout(() => c.classList.remove("stunt-" + st), dur * 1000);
      return;
    }
    if (roll < .55) W.wait = rand(.4, 1.4);                  // short pause first, then walk
    // where to next: prefer spots you can actually see
    if (Math.random() < .35) W.dir *= -1;
    W.gait = big ? "stomp" : roll > .9 ? "sprint" : roll > .78 ? "moon" : roll > .62 ? "strut" : "stroll";
    W.moon = W.gait === "moon";
    let goal = null;
    for (let i = 0; i < 8 && goal === null; i++) {
      const dist = (W.gait === "sprint" ? rand(.4, .8) : W.gait === "moon" ? rand(.06, .14) : rand(.1, .35));
      let g = W.u + W.dir * dist;
      { if (g < 0 || g > 1) { W.dir *= -1; g = W.u + W.dir * dist; } g = Math.min(1, Math.max(0, g)); }
      if (onScreen(edgePoint(box, g, o)) || i === 7) goal = g;
    }
    if (!big && W.gait !== "moon" && Math.random() < .22) goal = W.dir > 0 ? 1 : 0;   // head for a corner to go swing
    W.goal = goal;
    if (W.v < 5) W.antic = .18;                                // crouch before setting off
  }

  // per-frame writes: skip the ones that wouldn't change anything (each write makes the browser restyle)
  // (compare with what we last wrote: reading style back gives a re-formatted string, e.g. "24.0px" -> "24px")
  const wrote = new WeakMap();
  const setStyle = (el, prop, v) => {
    const w = wrote.get(el) || wrote.set(el, {}).get(el);
    if (w[prop] !== v || !el.style[prop]) el.style[prop] = w[prop] = v;       // empty = someone else cleared it
  };
  const setData = (el, key, v) => { if (el.dataset[key] !== String(v)) el.dataset[key] = v; };
  function patrolFrame(now) {
    requestAnimationFrame(patrolFrame);
    const c = $("chad"), body = $("chaz-body"), bub = c.querySelector(".bubble");
    const dt = Math.min(.05, (now - (W.last || now)) / 1000); W.last = now;
    if (c.parentElement !== home()) {                        // he's inside the game screen (danger peek)
      if (body.style.transform) { body.style.transform = ""; bub.style.left = bub.style.top = ""; delete c.dataset.side; }
      W.x = null; return;
    }
    if (now - W.sizeAt > 400) { W.size = body.offsetHeight || 106; W.wid = body.offsetWidth || 76; W.sizeAt = now; }   // his height: feet at the bottom
    const o = W.size / 2 - 3, box = patrolBox(), g = GAITS[W.gait] || GAITS.stroll;
    if (!$("view-learn").classList.contains("hidden")) { W.wasHover = true; return perchFrame(now, dt, c, body, bub); }
    if (!box.floor) { W.wasHover = true; return hoverFrame(now, dt, c, body, bub, box); }
    if (W.wasHover) {
      W.wasHover = false; W.goal = null; W.wait = .4; W.hang = null; c.classList.remove("hanging");
      if (W.x !== null) W.u = Math.min(1, Math.max(0, (W.x - box.r.left) / (box.r.right - box.r.left)));
      setData(c, "rage", 0);
    }
    if (W.lastHalf !== W.size / 2) { W.lastHalf = W.size / 2; c.style.setProperty("--half", (W.size / 2).toFixed(0) + "px"); }
    const L = edgePoint(box, 0, o).L || 1;
    const talking = c.classList.contains("talking"), stunting = /stunt-/.test(c.className);

    // --- movement ---
    let desired = 0;
    const H = W.hang;
    if (H) {
      H.t += dt;
      if (H.t > H.dur || box.floor) {                          // climb back up the wall
        W.hang = null; c.classList.remove("hanging");
        W.dir = H.side < 0 ? 1 : -1; W.gait = "strut"; W.wait = .15;
        W.goal = Math.min(1, Math.max(0, W.u + W.dir * rand(.08, .2)));
      }
    } else if (W.goal === null && !talking && !stunting) { if ((W.wait -= dt) <= 0) nextMove(box, o, L); }
    else if (W.goal !== null && !talking && !stunting && (W.wait -= dt) <= 0) {
      const left = Math.abs(W.goal - W.u) * L;
      desired = W.antic > 0 ? 0 : Math.min(g.speed, 30 + left * 2);   // ease out as he arrives
      if (left < 2) { W.u = W.goal; W.goal = null; desired = 0; W.wait = rand(.3, 1.2); W.settle = .45; }
    }
    if (reduceMotion) desired = 0;
    W.v += (desired - W.v) * Math.min(1, dt * (desired > W.v ? 5 : 9));
    const step = W.v * dt;
    if (W.goal !== null) W.u += Math.sign(W.goal - W.u) * step / L;
    W.u = Math.min(1, Math.max(0, W.u));
    for (const key in W.gp) W.gp[key] += (g[key] - W.gp[key]) * Math.min(1, dt * 4);   // blend between gaits
    W.antic = Math.max(0, W.antic - dt); W.settle = Math.max(0, W.settle - dt);
    W.phase += step / Math.min(W.gp.stride, 400) * Math.PI;

    // --- place him (smoothed, so view switches / scrolling glide instead of teleporting) ---
    let p = edgePoint(box, W.u, o);
    if (W.hang && !box.floor) {                                // dangling from the bottom corner, pendulum swing
      const h = W.hang, len = o + 8, sw = h.amp * Math.exp(-h.t * .22) * Math.sin(h.t * 3.3 + (h.side < 0 ? 0 : Math.PI));
      const px = h.side < 0 ? box.r.left : box.r.right, py = box.r.bottom, a = sw * Math.PI / 180;
      p = { x: px - Math.sin(a) * len, y: py + Math.cos(a) * len, ang: sw };
      c.classList.add("hanging");
    }
    if (W.x === null) { W.x = p.x; W.y = p.y; W.ang = p.ang; }
    const k = W.hang && W.hang.t > .45 ? 1 : 1 - Math.exp(-dt * 14);
    W.x += (p.x - W.x) * k; W.y += (p.y - W.y) * k;
    let da = ((p.ang - W.ang + 540) % 360) - 180; W.ang += da * k;
    const facing = (W.moon ? -1 : 1) * W.dir;
    W.flip += (facing - W.flip) * Math.min(1, dt * 12);       // quick turnaround squish
    const moving = W.v > 6, amt = Math.min(1, W.v / 60);
    const gp = W.gp;
    const bob = Math.abs(Math.sin(W.phase)) * gp.bob * amt;
    const tilt = Math.sin(W.phase) * gp.tilt * amt + gp.lean * W.dir * amt;
    let squash = 1 - .07 * Math.abs(Math.cos(W.phase)) * amt + (1 - amt) * .025 * Math.sin(now / 380);   // huffing when idle
    if (W.antic > 0) squash -= .12 * Math.sin(Math.PI * (1 - W.antic / .18));                          // crouch
    if (W.settle > 0) squash += .08 * Math.sin((.45 - W.settle) * 22) * (W.settle / .45);                // wobble to a stop
    setStyle(c, "transform", `translate(${W.x.toFixed(1)}px, ${W.y.toFixed(1)}px)`);
    setStyle(body, "transform", `translate(-50%, -50%) rotate(${W.ang.toFixed(1)}deg) translateY(${(-bob).toFixed(1)}px)` +
      ` translateY(${o}px) rotate(${tilt.toFixed(1)}deg) scale(${W.flip.toFixed(3)}, ${squash.toFixed(3)}) translateY(${-o}px)`);

    // --- speech bubble: outside the box, on whichever side he's on, kept on screen ---
    const side = W.hang ? (W.hang.side < 0 ? "left" : "right") : ["top", "right", "bottom", "left"][Math.round(((W.ang % 360) + 360) % 360 / 90) % 4];
    setData(c, "side", side);
    if (talking || bub.style.left === "") {
      const bw = bub.offsetWidth, bh = bub.offsetHeight, gap = o + 14;
      let bx = side === "right" ? W.x + gap : side === "left" ? W.x - gap - bw : W.x - bw / 2;
      let by = side === "top" ? W.y - gap - bh : side === "bottom" ? W.y + gap : W.y - bh / 2;
      bx = Math.max(8, Math.min(innerWidth - bw - 8, bx)); by = Math.max(8, Math.min(innerHeight - bh - 8, by));
      setStyle(bub, "left", (bx - W.x).toFixed(0) + "px"); setStyle(bub, "top", (by - W.y).toFixed(0) + "px");
      aimTail($("chad"), bub, bx, by, bw, bh);
    }
  }
  // ----- Hovering next to the box (right side), working out; from 7/10 he smacks it from the side -----
  // fist moves (knuckles / haymaker / pound) retired: the fist poses on top of his arms looked like 4 arms
  const WORKOUTS = { whistle: [1.4, "laugh"], pee: [2.8, "smug"] };
  W.hv = .45; W.hvGoal = .45; W.hvAt = 0; W.workWait = 2; W.smackWait = 1.5;
  W.spot = "right"; W.spotAt = 0;
  // he floats between the right side, underneath, and the left side (always via underneath, never through the box)
  const NEXT_SPOT = { right: ["below"], below: ["left", "right"], left: ["below"] };
  function hoverFrame(now, dt, c, body, bub, box) {
    const r = box.r, halfW = (W.wid || 76) / 2, halfH = W.size / 2;
    const talking = c.classList.contains("talking"), busy = /stunt-/.test(c.className);
    const lvl = S && S.running ? dangerLevel() : 0;
    // drift along whichever side he's on; every so often float over to the next spot
    if (now - W.hvAt > 2600) { W.hvAt = now; W.hvGoal = rand(.25, .7); }
    W.hv += (W.hvGoal - W.hv) * Math.min(1, dt * .8);
    const roomBelow = r.bottom + W.size + 24 < innerHeight;
    if (!W.spotAt) W.spotAt = now;
    if (!lvl && !talking && !busy && now - W.spotAt > rand(7000, 11000)) {
      W.spotAt = now;
      let opts = NEXT_SPOT[W.spot];
      if (W.spot !== "below" && !roomBelow) opts = [W.spot === "right" ? "left" : "right"];
      // sometimes he just leaps out of the window and comes back in from the other side
      if (W.spot !== "below" && Math.random() < .4) { W.warp = { dir: W.spot === "right" ? 1 : -1, t: 0 }; c.classList.add("leaping"); }
      else W.spot = rnd(opts);
    }
    if (W.spot === "below" && !roomBelow) W.spot = "right";
    const shake = lvl ? (Math.random() - .5) * lvl * 2.2 : 0;
    const gapX = halfW + 18 + (lvl ? -6 : 0);
    let tx, ty;
    if (W.spot === "below") { tx = r.left + r.width * (.15 + W.hv); ty = r.bottom + halfH + 16 + Math.sin(now / 620) * 6; }
    else { tx = W.spot === "left" ? r.left - gapX : r.right + gapX; ty = r.top + r.height * (W.spot === "right" ? Math.max(W.hv, .92) : W.hv) + Math.sin(now / 620) * 8; }   // right side: stay low, the leaderboard sits at the top of that column
    tx = Math.max(halfW + 6, tx);
    let k = 1 - Math.exp(-dt * 3.2);                          // soft, floaty follow
    let spin = 0;
    if (W.warp) {                                             // the leap: up and out of the window...
      const wp = W.warp; wp.t += dt;
      tx = wp.dir > 0 ? innerWidth + halfW * 3 : -halfW * 3;
      ty = W.y - 60 * dt * 10;
      k = 1 - Math.exp(-dt * 2.6);
      spin = wp.dir * Math.min(1, wp.t / .5) * 360;
      if (W.x > innerWidth + halfW * 1.4 || W.x < -halfW * 1.4 || wp.t > 2.5) {   // ...and back in from the other side
        W.x = wp.dir > 0 ? -halfW * 2 : innerWidth + halfW * 2;
        W.y = r.top + r.height * .3;
        W.spot = wp.dir > 0 ? "left" : "right"; W.spotAt = now;
        W.warp = null; c.classList.remove("leaping");
        whooshSnd(0, .4, .06);
      }
    }
    tx = Math.min(innerWidth - halfW - 6, tx);
    ty = Math.max(halfH + 6, Math.min(innerHeight - halfH - 6, ty));
    if (W.x === null) { W.x = tx; W.y = ty; W.ang = 0; }
    W.x += (tx - W.x) * k; W.y += (ty - W.y) * k; W.ang += (0 - W.ang) * k;
    const face = W.warp ? W.warp.dir : W.spot === "left" ? 1 : W.spot === "right" ? -1 : (W.x < r.left + r.width / 2 ? 1 : -1);
    W.flip += (face - W.flip) * Math.min(1, dt * 10);         // always faces the box
    const tilt = Math.sin(now / 900) * 3 + (lvl ? 6 : 0), squash = 1 + .025 * Math.sin(now / 380);
    setStyle(c, "transform", `translate(${(W.x + shake).toFixed(1)}px, ${(W.y + shake * .5).toFixed(1)}px)`);
    setStyle(body, "transform", `translate(-50%, -50%) rotate(${(tilt + spin).toFixed(1)}deg) scale(${W.flip.toFixed(3)}, ${squash.toFixed(3)})`);
    setData(c, "side", "top"); setData(c, "rage", lvl);
    if (W.lastHalf !== halfH) { W.lastHalf = halfH; c.style.setProperty("--half", halfH.toFixed(0) + "px"); }

    // calm: a workout move every few seconds. danger: smack the box, faster and harder each strike
    if (!reduceMotion && !busy && !batBusy && !W.warp) {
      if (lvl) {
        // danger zone: he just hovers by the box and shouts (no attacks on the box)
      } else if (!talking && (W.workWait -= dt) <= 0) {
        workout(rnd(Object.keys(WORKOUTS)));
        W.workWait = rand(2.2, 4.5);
      }
    }
    // bubble above his head, kept on screen
    if (talking || bub.style.left === "") {
      const bw = bub.offsetWidth, bh = bub.offsetHeight;
      let bx = W.x - bw / 2, by = W.y - halfH - 12 - bh;
      bx = Math.max(8, Math.min(innerWidth - bw - 8, bx)); by = Math.max(8, Math.min(innerHeight - bh - 8, by));
      setStyle(bub, "left", (bx - W.x).toFixed(0) + "px"); setStyle(bub, "top", (by - W.y).toFixed(0) + "px");
      aimTail($("chad"), bub, bx, by, bw, bh);
    }
  }
  // ----- Cheat sheet: he floats up top, clear of the sheets, and heckles you for needing one -----
  W.px = .45; W.pxGoal = .45; W.pxAt = 0;
  // Cheat sheet: he stays out of the way, peeking in from the left or right edge of the window.
  // Every so often he ducks out and pops back in on the other side.
  W.peekSide = 1; W.peekV = .45; W.peekAt = 0; W.peekOut = 0;
  function perchFrame(now, dt, c, body, bub) {
    const halfW = (W.wid || 76) / 2, halfH = W.size / 2;
    if (!W.peekAt) W.peekAt = now;
    const talking = c.classList.contains("talking");
    // duck out and switch sides every ~7-11s (not mid-heckle)
    if (!talking && !W.peekOut && now - W.peekAt > 7000 + Math.random() * 4000) { W.peekOut = now; }
    if (W.peekOut && now - W.peekOut > 650) { W.peekSide *= -1; W.peekOut = 0; W.peekAt = now; W.peekV = rand(.3, .7); W.x = null; }
    const out = !!W.peekOut;
    const inset = out ? -halfW * 1.4 : halfW * .1;             // how far his body pokes onto the screen (about half of him)
    const tx = W.peekSide > 0 ? innerWidth - inset : inset;
    const ty = Math.max(halfH + 90, Math.min(innerHeight - halfH - 20, innerHeight * W.peekV + Math.sin(now / 900) * 10));
    if (W.x === null) { W.x = W.peekSide > 0 ? innerWidth + halfW * 2 : -halfW * 2; W.y = ty; }   // slide in from off-screen
    const k = 1 - Math.exp(-dt * 6);
    W.x += (tx - W.x) * k; W.y += (ty - W.y) * k;
    W.flip += ((W.peekSide > 0 ? -1 : 1) - W.flip) * Math.min(1, dt * 10);   // facing into the page
    const lean = (W.peekSide > 0 ? -1 : 1) * (16 + Math.sin(now / 700) * 4) + (talking ? Math.sin(now / 60) * 3 : 0);
    setStyle(c, "transform", `translate(${W.x.toFixed(1)}px, ${W.y.toFixed(1)}px)`);
    setStyle(body, "transform", `translate(-50%, -50%) rotate(${lean.toFixed(1)}deg) scale(${W.flip.toFixed(3)}, ${(1 + .025 * Math.sin(now / 380)).toFixed(3)})`);
    setData(c, "rage", 0);
    // bubble opens toward the page, tail aimed at him
    if (talking || bub.style.left === "") {
      const bw = bub.offsetWidth, bh = bub.offsetHeight;
      let bx = W.peekSide > 0 ? W.x - halfW - 14 - bw : W.x + halfW + 14, by = W.y - halfH - 6;
      bx = Math.max(8, Math.min(innerWidth - bw - 8, bx)); by = Math.max(8, Math.min(innerHeight - bh - 8, by));
      setStyle(bub, "left", (bx - W.x).toFixed(0) + "px"); setStyle(bub, "top", (by - W.y).toFixed(0) + "px");
      aimTail(c, bub, bx, by, bw, bh);
    }
  }
  const CHEAT_LINES = [
    "Need the playbook? Of course you do.",
    "Reading the answers. Bold strategy, slowpoke.",
    "It's literally written down for you.",
    "Take your time. All year, apparently.",
    "Reading speed: dial-up modem.",
    "Copy it onto your hand, nerd.",
    "Even the sheet is tired of you.",
    "This is the remedial class, right?",
    "Highlight it. Laminate it. Still forget it.",
    "Scroll slower. I dare you.",
    "You need a map to find your own keyboard?",
    "Studying? Cute. You'll still choke.",
    "My toaster learns shortcuts faster.",
    "Wow. Reading. With your eyes. So slow.",
    "Need someone to read it out loud for you?",
    "Playbook warrior over here.",
    "Squint harder, maybe it'll stick.",
    "Fastest thing about you is giving up.",
  ];
  let nextYell = 0;
  setInterval(() => {
    return;                                                     // Chaz isn't on the cheat sheet any more: no yelling there
    if ($("view-learn").classList.contains("hidden") || melting) { nextYell = 0; return; }
    const now = Date.now();
    if (!nextYell) { nextYell = now + 1500; return; }
    if (now < nextYell) return;
    nextYell = now + rand(7000, 11000);
    setFeedback(fresh(CHEAT_LINES), "bad", rnd(["laugh", "taunt", "bored", "angry"]));
  }, 500);

  // the roaming pee only happens where the stream won't land on the UI: try the way he faces, then the
  // other way; if both would hit something, he just whistles instead
  const PEE_REACH = 144, PEE_RISE = 60, PEE_DROP = 34;          // small arc: ~0.45 of the 320×(-130..60) path
  function peeAim() {
    const face = $("chad-face"), r = face.getBoundingClientRect();
    if (!r.width) return 0;
    const x = r.left + r.width * .5, y = r.top + r.height * .64;
    const solid = [...document.querySelectorAll("header, .card, .overlay:not(.hidden) .overlay-box, .hud .stat, p.hint, .study-card, .board-picks, #study-strip, .toolbar, #list .group")]
      .filter(el => el.offsetParent !== null).map(el => el.getBoundingClientRect());
    const hits = dir => {
      const L = Math.min(x, x + dir * (PEE_REACH + 30)), R = Math.max(x, x + dir * (PEE_REACH + 30));
      const T = y - PEE_RISE, B = y + PEE_DROP + 30;
      if (L < 4 || R > innerWidth - 4) return true;                // off-screen counts as a miss
      return solid.some(b => L < b.right && R > b.left && T < b.bottom && B > b.top);
    };
    const pref = W.flip < 0 ? -1 : 1;
    return !hits(pref) ? pref : !hits(-pref) ? -pref : 0;
  }
  function workout(kind) {
    let peeDir = 0;
    if (kind === "pee") { peeDir = peeAim(); if (!peeDir) kind = "whistle"; else W.flip = peeDir; }
    const c = $("chad"), [secs, face] = WORKOUTS[kind];
    stuntFace(face, secs);
    c.classList.add("stunt-" + kind);
    if (kind === "whistle") { [0, .22, .5].forEach(d => tone(2600 + Math.random() * 300, .16, "sine", d, .045)); }
    // fist attacks: swap between the drawn poses (the fists are part of the art, so nothing clips)
    const frames = {
      knuckles: [["fists", 0]],
      haymaker: [["fists", 0], ["punch", .32], ["fists", .62], ["punch", .92], ["fists", 1.2]],
      pound: [["poundUp", 0], ["poundDown", .34], ["poundUp", .72], ["poundDown", 1.06], ["fists", 1.36]],
    }[kind];
    if (frames) {
      const img = $("chad-face");
      frames.forEach(([f, t]) => setTimeout(() => { if (c.classList.contains("stunt-" + kind)) { img.src = FACES[f]; c.dataset.face = "attack"; } }, t * 1000));
      setTimeout(() => { const j = c.classList.contains("jacked"); img.src = FACES[j ? "jacked" : "normal"]; c.dataset.face = j ? "jacked" : "normal"; }, secs * 1000 - 20);
      if (kind === "knuckles") [.25, .55, .8, 1.05].forEach(d => { tone(1800 + Math.random() * 600, .02, "square", d, .05); tone(900, .02, "square", d + .02, .04); });
      if (kind === "haymaker") [.28, .88].forEach(d => { whooshSnd(d, .14, .05); punchSnd(.8, d + .06); });
      if (kind === "pound") [.34, 1.06].forEach(d => { punchSnd(1, d); thump(d + .02); });
    }
    if (kind === "pee") {                                      // the casual locker-room prank: unzip, a splashy arc onto the floor
      const face = $("chad-face"), r = face.getBoundingClientRect();
      zipSnd(0);
      setTimeout(() => { if (c.classList.contains("stunt-pee")) peeArc($("roam"), face, 2.1, true, peeDir); }, 350);
      hiss(2.1, .45, .05);
      const pd = document.createElement("i");
      pd.className = "floor-puddle";
      pd.style.left = (r.left + r.width / 2 + peeDir * PEE_REACH) + "px"; pd.style.top = (r.top + r.height * .64 + PEE_DROP) + "px";   // right where the stream lands
      $("roam").appendChild(pd); setTimeout(() => pd.remove(), 6000);
    }
    setTimeout(() => c.classList.remove("stunt-" + kind), secs * 1000);
  }

  // put on a face for a stunt, then go back to normal (unless he's talking or jacked by then)
  function stuntFace(face, secs) {
    const c = $("chad");
    if (!face || c.classList.contains("jacked") || c.classList.contains("talking")) return;
    $("chad-face").src = FACES[face]; c.dataset.face = face;
    setTimeout(() => { if (c.dataset.face === face && !c.classList.contains("jacked")) { $("chad-face").src = FACES.normal; c.dataset.face = "normal"; } }, secs * 1000);
  }

  // Chaz takes a baseball bat to the game box. `swings` in a row; impact cracks the box where he hits it.
  const WHACKS = ["WHACK!", "BONK!", "CRACK!", "THWACK!", "SMASH!", "KRAK!"];
  let batBusy = false;
  function batSmash(swings = 1) {
    const c = $("chad");
    if (batBusy || reduceMotion || !vis($("card"))) return;
    batBusy = true;
    if (W.hang) { W.hang = null; c.classList.remove("hanging"); }
    const jacked = c.classList.contains("jacked");
    if (!jacked) { $("chad-face").src = FACES.psycho; c.dataset.face = "psycho"; }
    const one = .78;                                           // seconds per swing
    c.style.setProperty("--bat-swings", swings);
    c.classList.remove("stunt-bat"); void c.offsetWidth; c.classList.add("stunt-bat");
    for (let i = 0; i < swings; i++) setTimeout(batImpact, (i + .58) * one * 1000);
    setTimeout(() => {
      c.classList.remove("stunt-bat"); batBusy = false;
      if (c.dataset.face === "psycho") { $("chad-face").src = FACES.normal; c.dataset.face = "normal"; }
    }, swings * one * 1000 + 60);
  }
  function batImpact() {
    const card = $("card"), cr = card.getBoundingClientRect(), fr = $("chad-face").getBoundingClientRect();
    // the spot on the box nearest to him (he's swinging at the box in front of him)
    const fx = fr.left + fr.width / 2, fy = fr.top + fr.height / 2;
    const x = Math.min(cr.right - 14, Math.max(cr.left + 14, fx)), y = Math.min(cr.bottom - 14, Math.max(cr.top + 14, fy));
    const lvl = (S && S.overload) || 0, dz = S && S.running ? dangerLevel() : 0;
    const el = document.createElement("div");
    el.className = "pow whack"; el.textContent = rnd(WHACKS);
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--s", (1 + lvl * .07 + dz * .35).toFixed(2));
    el.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(0) + "deg");
    $("splat").appendChild(el); setTimeout(() => el.remove(), 700);
    addCrack(x - cr.left, y - cr.top, lvl);
    thump(); tone(90 + Math.random() * 30, .12, "square", 0, .12 + dz * .05);
    if (dz >= 2) thump(.05);
    const force = 2 + lvl + dz * 6;                            // 7/10 hits hard, 9/10 nearly knocks it off the wall
    card.style.setProperty("--jx", (Math.sign(x - fx) * force).toFixed(0) + "px");
    card.style.setProperty("--jy", (Math.sign(y - fy) * force * .3).toFixed(0) + "px");
    restartAnim(card, "bat-hit");
    if (dz) { splatter(x, y, Math.min(6, dz * 2)); restartAnim($("flash"), "on"); }
    if (dz >= 2) restartAnim(document.querySelector("main"), "smack-quake");
  }
  function addCrack(x, y, lvl) {
    const card = $("card"), cracks = card.querySelectorAll(".crack");
    if (cracks.length >= 10) cracks[0].remove();
    const k = document.createElement("div");
    k.className = "crack";
    k.style.left = x + "px"; k.style.top = y + "px";
    k.style.setProperty("--size", (60 + lvl * 14) + "px");
    k.style.setProperty("--rot", Math.floor(Math.random() * 360) + "deg");
    card.appendChild(k);
  }
  function clearCracks() {
    $("card").querySelectorAll(".crack").forEach(k => { k.classList.add("mend"); setTimeout(() => k.remove(), 500); });
  }

  // point the bubble's tail at Chaz: pick the bubble edge that faces him, then slide the tail along it to line up
  function aimTail(c, bub, bx, by, bw, bh) {
    const cx = W.x, cy = W.y;
    let dir;
    if (by + bh <= cy - 4) dir = "down";             // bubble above him
    else if (by >= cy + 4) dir = "up";               // bubble below him
    else dir = bx >= cx ? "left" : "right";          // bubble beside him
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    bub.style.setProperty("--tail-x", clamp(cx - bx, 16, bw - 16).toFixed(0) + "px");
    bub.style.setProperty("--tail-y", clamp(cy - by, 14, bh - 14).toFixed(0) + "px");
    c.dataset.tail = dir;
  }

  function roamStep() {
    if (W.running) return;
    W.running = true;
    requestAnimationFrame(patrolFrame);
  }

  function goHome() {
    const c = $("chad");
    c.classList.remove("peek", "talking");
    if (c.parentElement !== home()) {
      c.classList.add("instant");
      home().appendChild(c);
      void c.offsetWidth;
      c.classList.remove("instant");
    }
  }

  function chazSay(show) {
    const c = $("chad");
    clearTimeout(peekTimer);
    if (!show) { if (c.parentElement !== home()) { c.classList.remove("peek"); peekTimer = setTimeout(goHome, 400); } else c.classList.remove("talking"); return; }
    // always talks from outside the box; in the danger zone he just shouts bigger (CSS, data-rage)
    goHome();
    c.classList.add("talking");
    peekTimer = setTimeout(() => c.classList.remove("talking"), 3200);
  }
  addEventListener("resize", () => { if ($("chad").parentElement === home()) roamStep(); });

  // ----- punching Chaz -----
  let punches = 0, streak = 0, lastPunch = 0, hurtTimer = null;
  setInterval(() => { if (punches > 0 && Date.now() - lastPunch > 20000) punches--; }, 4000);   // he slowly forgives you
  function powBurst(x, y, size) {
    const el = document.createElement("div");
    el.className = "pow";
    el.textContent = rnd(POW_WORDS);
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--s", size);
    el.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(0) + "deg");
    $("splat").appendChild(el);
    setTimeout(() => el.remove(), 700);
  }
  // cartoon splatter: more drops, bigger, further, and they start sticking to the screen as the streak grows
  function splatter(x, y, level, into = $("splat")) {
    const drops = 8 + level * 5, reach = 40 + level * 30, maxSize = 8 + level * 4;
    for (let i = 0; i < drops; i++) {
      const d = document.createElement("div");
      const a = Math.random() * Math.PI * 2, dist = reach * (.4 + Math.random() * .8), sz = 4 + Math.random() * maxSize;
      d.className = "drop-fly";
      d.style.left = x + "px"; d.style.top = y + "px";
      d.style.width = sz + "px"; d.style.height = sz * (1 + Math.random() * .4) + "px";
      d.style.setProperty("--dx", Math.cos(a) * dist + "px");
      d.style.setProperty("--dy", Math.sin(a) * dist + 30 + "px");
      if (Math.random() < .35) d.classList.add("dark");
      into.appendChild(d);
      setTimeout(() => d.remove(), 650);
    }
    // every punch leaves blood on the screen; longer streaks leave more, further out
    {
      const stick = Math.min(1 + level * 2, 10);
      for (let i = 0; i < stick; i++) {
        const sp = document.createElement("div");
        sp.className = "splat-stick";
        const near = level < 4;   // early streaks: around Chaz; big streaks: all over the screen
        const sx = near ? x + (Math.random() - .5) * 260 : Math.random() * innerWidth;
        const sy = near ? y + (Math.random() - .5) * 200 : Math.random() * innerHeight;
        const size = (level ? 30 : 18) + Math.random() * (24 + level * 18);
        sp.style.left = sx + "px"; sp.style.top = sy + "px";
        sp.style.width = size + "px"; sp.style.height = size + "px";
        sp.style.setProperty("--rot", (Math.random() * 360).toFixed(0) + "deg");
        into.appendChild(sp);
        setTimeout(() => sp.remove(), 4200);
      }
    }
  }
  // takeover gore: a big splat that stays (under everything else in the layer)
  function bigSplat(into, x, y, size = rand(120, 300)) {
    const sp = document.createElement("div");
    sp.className = "splat-stick gore";
    sp.style.left = x + "px"; sp.style.top = y + "px";
    sp.style.width = size + "px"; sp.style.height = size + "px";
    sp.style.setProperty("--rot", Math.floor(Math.random() * 360) + "deg");
    into.prepend(sp);
    return sp;
  }
  // blood running down from the top edge of the screen
  function bloodRun(into, n = 8, delay = 0) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      const r = document.createElement("div");
      r.className = "blood-run";
      r.style.left = rand(2, 98).toFixed(1) + "%";
      r.style.setProperty("--w", rand(6, 18).toFixed(0) + "px");
      r.style.setProperty("--len", rand(18, 70).toFixed(0) + "%");
      r.style.setProperty("--t", rand(1.2, 2.6).toFixed(2) + "s");
      into.prepend(r);
    }, delay + i * 90);
  }
  function punchChaz(e) {
    e.preventDefault(); e.stopPropagation();
    if (melting) return;
    const c = $("chad"), now = Date.now();
    streak = now - lastPunch < 1600 ? streak + 1 : 1;   // fast punches in a row build the streak
    if (streak >= 10) { lastPunch = now; return meltdown(e.clientX, e.clientY); }
    lastPunch = now; punches++;
    ST.punches = (ST.punches || 0) + 1; saveStats();
    const level = Math.min(streak - 1, 6);
    powBurst(e.clientX, e.clientY, 1 + Math.min(streak, 6) * .12);
    splatter(e.clientX, e.clientY, level);
    punchSnd(.35 + Math.min(streak, 8) * .08); if (level >= 2) splatSnd(.03, .05 + level * .015);
    restartAnim(c, "punched");
    const jacked = c.classList.contains("jacked");
    const tier = punches >= 10 ? 3 : punches >= 6 ? 2 : punches >= 3 ? 1 : 0;
    setFeedback(jacked ? fresh(PUNCH_JACKED) : fresh(PUNCH_LINES[tier]), "brag", jacked ? "jacked" : "hurt");
    clearTimeout(hurtTimer);
    hurtTimer = setTimeout(() => {
      if (!c.classList.contains("jacked")) { $("chad-face").src = FACES.normal; c.dataset.face = "normal"; }
    }, 1300);
  }
  $("chad-face").addEventListener("mousedown", punchChaz);

  // ----- 10 punches in a row: Chaz snaps. 3 seconds of him wrecking the whole screen, then the game resets -----
  const MELTDOWN_LINES = ["THAT'S IT.", "YOU'RE DEAD, NERD!", "I'LL BREAK EVERYTHING!", "AAAAARGH!!", "NOBODY PUNCHES CHAZ!"];
  let melting = false;
  function meltdown(x0, y0) {
    melting = true; streak = 0; punches = 0;
    tok++;                                                   // freeze the game: cancels pending timers
    const quick = reduceMotion, total = 4400;
    const layer = document.createElement("div");
    layer.id = "meltdown";
    const batSvg = document.querySelector(".chaz-bat svg").outerHTML;
    layer.innerHTML = `<div class="md-chaz"><img src="${FACES.psycho}" alt="" /><span class="md-bat">${batSvg}</span></div><div class="md-line"></div><div class="md-flash"></div>`;
    document.body.appendChild(layer);
    document.body.classList.add("meltdown");
    const big = layer.querySelector(".md-chaz"), line = layer.querySelector(".md-line"), bat = layer.querySelector(".md-bat");
    const say = (t) => { line.textContent = t; line.style.setProperty("--tilt", (Math.random() * 12 - 6).toFixed(1) + "deg"); restartAnim(line, "slam"); };
    say(MELTDOWN_LINES[0]); sndLaugh(); siren(3);
    bloodRun(layer, 14, quick ? 0 : 500);
    // punch the screen all over: POW + a glass crack each hit, faster and faster
    let t = 120, i = 0;
    while (t < 2300) {
      const at = t, n = i++;
      setTimeout(() => {
        const x = n === 0 ? x0 : rand(40, innerWidth - 40), y = n === 0 ? y0 : rand(40, innerHeight - 40);
        big.style.setProperty("--dx", ((x - innerWidth / 2) * .35).toFixed(0) + "px");
        big.style.setProperty("--dy", ((y - innerHeight / 2) * .35).toFixed(0) + "px");
        big.style.setProperty("--rot", (x < innerWidth / 2 ? -14 : 14) + "deg");
        restartAnim(big, "hit");
        bat.classList.remove("swing", "swing-back"); void bat.offsetWidth;
        bat.classList.add(n % 2 ? "swing-back" : "swing");
        const w = document.createElement("div");
        w.className = "pow whack"; w.textContent = rnd(WHACKS);
        w.style.left = x + "px"; w.style.top = y + "px";
        w.style.setProperty("--s", (1.3 + Math.random() * .8).toFixed(2));
        w.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(0) + "deg");
        $("splat").appendChild(w); setTimeout(() => w.remove(), 700);
        const k = document.createElement("div");
        k.className = "screen-crack";
        k.style.left = x + "px"; k.style.top = y + "px";
        k.style.setProperty("--size", Math.round(rand(160, 360)) + "px");
        k.style.setProperty("--rot", Math.floor(Math.random() * 360) + "deg");
        layer.insertBefore(k, big);
        bigSplat(layer, x + rand(-40, 40), y + rand(-40, 40), rand(110, 260));
        splatter(x, y, 3, layer); splatSnd(.05, .08);
        if (vis($("card"))) { const cr = $("card").getBoundingClientRect(); addCrack(rand(20, cr.width - 20), rand(20, cr.height - 20), 9); }
        whooshSnd(0, .12, .05); batSnd(.08);
        if (n % 4 === 3) say(MELTDOWN_LINES[1 + (n >> 2) % (MELTDOWN_LINES.length - 1)]);
      }, quick ? 0 : at);
      t += Math.max(120, 300 - i * 16);
    }
    // 2.2s: everything breaks off the wall and falls
    setTimeout(() => {
      const parts = document.querySelectorAll("header > *, main > section:not(.hidden) .hud .stat, main > section:not(.hidden) > *:not(.hud), main > section:not(.hidden) .stage > *");
      parts.forEach(el => {
        el.style.setProperty("--fall-rot", (Math.random() * 70 - 35).toFixed(0) + "deg");
        el.style.setProperty("--fall-delay", (Math.random() * .25).toFixed(2) + "s");
        el.classList.add("md-fall");
      });
      say("HAHAHAHA!"); sndLaugh(); [0, .15, .3].forEach(d => thump(d));
    }, quick ? 0 : 2200);
    setTimeout(() => {                                       // done batting: now the piss
      big.classList.add("done-batting");
      say(rnd(["AND STAY DOWN.", "MARKING MY TERRITORY.", "THAT'S FOR PUNCHING ME.", "HAHAHA. ENJOY."]));
      hazePrank(layer, 1.8); sndLaugh(.4);
      peeArc(layer, big.querySelector("img"), 1.6);
    }, quick ? 0 : 2400);
    setTimeout(() => restartAnim(layer.querySelector(".md-flash"), "on"), quick ? 0 : 4150);
    // 3s: sweep up and start over
    setTimeout(() => {
      document.querySelectorAll(".md-fall").forEach(el => { el.classList.remove("md-fall"); el.style.removeProperty("--fall-rot"); el.style.removeProperty("--fall-delay"); });
      document.body.classList.remove("meltdown");
      layer.remove();
      $("card").querySelectorAll(".crack").forEach(k => k.remove());
      $("splat").innerHTML = "";
      const c = $("chad"); $("chad-face").src = FACES.normal; c.dataset.face = "normal"; c.classList.remove("punched", "talking");
      punchedOut();                                            // ...straight to the YOU GOT HAZED wreck
      melting = false;
    }, quick ? 600 : total);
  }

  // Everything in the feedback line is Chaz talking: show his bubble and make him bob.
  function setFeedback(text, cls = "", face = null) {
    if (text && S) (S.said ||= []).push(text.replace(/[“”]/g, ""));
    if (text && cls === "bad") { const k = text.replace(/[“”]/g, ""); ST.insults[k] = (ST.insults[k] || 0) + 1; saveStats(); }
    $("q-feedback").textContent = text;
    $("q-feedback").className = "feedback " + cls;
    chazSay(!!text);
    // Roasting you = laughing Chaz; everything else = smug Chaz
    let mood = face || (cls === "bad" ? "smug" : "normal");
    if (S && S.running && dangerLevel()) mood = "jacked";   // danger zone: he only screams now
    $("chad-face").src = FACES[mood];
    $("chad").dataset.face = mood;          // drives his body language in CSS
    if (text) restartAnim($("chad-face"), "talk");
  }
  // the "talk" hop is a one-off; drop it afterwards so his mood animation takes over again
  $("chad-face").addEventListener("animationend", e => { if (e.animationName === "talk") e.target.classList.remove("talk"); });

  function restartAnim(el, cls) {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }

  function popText(text, big, angry) {
    const p = $("pop");
    p.textContent = text;
    p.className = "pop" + (big ? " big" : "") + (angry ? " angry" : "");
    restartAnim(p, "show");
  }

  // a fast flash around the locker's edge: blue = nailed it, red = wrong
  let skipping = false;
  // flash on the input box (blue = nailed it, red = wrong, yellow = skip). Web Animations, so the
  // box's className / innerHTML being redrawn on the next prompt can't cut it short.
  const FLASH = {
    good: { rgb: "57, 230, 120", ring: "#c8ffd9", move: [{ transform: "scale(1.05)" }, { transform: "scale(1)" }], ms: 380 },
    bad:  { rgb: "255, 45, 85",  ring: "#ffd0d6", move: [{ transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none" }], ms: 420 },
    skip: { rgb: "255, 211, 25", ring: "#fff6c2", move: [{ transform: "translateX(-10px)" }, { transform: "translateX(3px)" }, { transform: "none" }], ms: 380 },
  };
  function hitFlash(kind) {
    const f = FLASH[kind], el = $("q-pressed");
    if (!f || !el.animate || reduceMotion) return;
    el.animate([
      { boxShadow: `0 0 0 3px ${f.ring}, 0 0 16px 5px rgba(${f.rgb}, .95), 0 0 36px 10px rgba(${f.rgb}, .5), inset 0 0 22px rgba(${f.rgb}, .55)` },
      { boxShadow: `0 0 0 0 rgba(${f.rgb}, 0), 0 0 0 0 rgba(${f.rgb}, 0), 0 0 0 0 rgba(${f.rgb}, 0), inset 0 0 0 rgba(${f.rgb}, 0)` },
    ], { duration: f.ms, easing: "ease-out" });
    el.animate(f.move, { duration: f.ms * .7, easing: "ease-out" });
  }

  const NEXT_MS = 260, NEXT_AFTER_MISS_MS = 420;          // keys are ignored during this beat, so keep it short
  function hit() {
    locked = true;
    hitFlash("good");
    S.combo++; S.right++; S.total++;
    ST.correct++; saveStats();
    S.best = Math.max(S.best, S.combo);
    const gain = 10 * mult();
    S.score += gain;
    // strikes stick for the whole session: 10 wrong inputs total and you're hazed
    $("card").classList.add("correct");
    restartAnim($("hud-combo"), "bump");
    if (S.combo % 4 === 0 && !isMilestone(S.combo)) { S.say = `“${jab(BRAG)}”`; S.sayFace = "normal"; }
    hudFloat($("hud-score").closest(".stat"), `+${gain}`);
    const cs = $("hud-combo").closest(".stat"); cs.dataset.heat = Math.min(4, Math.floor(S.combo / 3)); restartAnim(cs, "pump");
    // combo call-outs live on the score boxes, not in the game locker
    if (isMilestone(S.combo)) { hudFloat(cs, `${S.combo}× ${rnd(HYPE)}`, "hype"); sndMilestone(S.combo); }
    else sndHit(S.combo);
    renderHUD();
    later(next, NEXT_MS);
  }

  // 10 wrong inputs in a session: Chaz laughs you out of it.
  const MAX_OVERLOAD = 10;
  function selfDestruct() {
    locked = true;
    S.selfDestructed = true;
    ST.hazed++; saveStats();
    $("card").classList.add("wrong");
    setFeedback(DESTRUCT_LINE, "bad", "laugh");
    // Phase 1 (2s): a barrage of every insult Chaz threw at you, slammed on screen one after another
    const said = [...new Set(S.said || [])].reverse();
    const lines = [...said, ...BARRAGE_FILL.filter(l => !said.includes(l))].slice(0, 6);
    const P1 = 1500;   // phase 1: hysterical laughing; phase 2 (to 4s): psycho laugh-crying
    document.body.classList.add("hazing", "hz-barrage", "hz-rage");
    hazePrank();
    bloodRun($("hazed"), 12);
    setTimeout(() => peeArc($("hazed"), document.querySelector("#hazed .hz-chaz"), 1.25), 200);
    setTimeout(() => peeArc($("hazed"), document.querySelector("#hazed .hz-cry img"), 2.2), P1 + 50);
    siren(2);
    lines.forEach((line, i) => setTimeout(() => {
      const el = $("hz-line");
      el.textContent = line.toUpperCase();
      el.style.setProperty("--tilt", (Math.random() * 16 - 8).toFixed(1) + "deg");
      el.style.setProperty("--dx", (Math.random() * 80 - 40).toFixed(0) + "px");
      restartAnim(el, "slam");
      thump();
      if (i % 2 === 0) hzCrack();
      { const bx = rand(.08, .92) * innerWidth, by = rand(.1, .9) * innerHeight; bigSplat($("hazed"), bx, by); splatter(bx, by, 4, $("hazed")); splatSnd(0, .08); }
      // psycho: every insult also sticks to the screen somewhere, Chaz lunges at you, the scene punches in
      const fl = document.createElement("div");
      fl.className = "hz-float"; fl.textContent = line.toUpperCase();
      fl.style.left = rand(4, 70).toFixed(0) + "%"; fl.style.top = rand(6, 86).toFixed(0) + "%";
      fl.style.setProperty("--rot", rand(-24, 24).toFixed(0) + "deg");
      fl.style.setProperty("--fs", rand(18, 44).toFixed(0) + "px");
      $("hazed").appendChild(fl);
      restartAnim(document.querySelector("#hazed .hz-chaz"), "lunge");
      restartAnim($("hazed"), "punch-in");
    }, i * (P1 / lines.length)));
    // PHASE 1: he can't stop laughing. face flips laugh-cry / psycho grin, HAHAHA everywhere
    const hzImg = document.querySelector("#hazed .hz-chaz");
    let flick = 0;
    const flicker = setInterval(() => { hzImg.src = FACES[++flick % 2 ? "psycho" : "laugh"]; }, 330);
    const HAHA = ["HAHAHA!", "HAHAHAHAHA", "HA HA HA", "AHAHAHA!", "HEHEHEHE", "BWAHAHA!"];
    for (let t = 0; t < P1; t += 220) setTimeout(() => { hzBurst(rnd(HAHA), "haha"); if (Math.random() < .7) sndLaugh(); }, t);
    setTimeout(() => { clearInterval(flicker); hzImg.src = FACES.laugh; }, P1);
    // PHASE 2: psycho laugh-crying. sobbing in rage, then cracking up again, back and forth
    setTimeout(() => {
      document.body.classList.remove("hz-barrage");
      siren(2); quake(true);
      const cryImg = document.querySelector("#hazed .hz-cry img");
      let k = 0;
      const swap = setInterval(() => { cryImg.src = ++k % 2 ? FACES.laugh : "assets/chaz/chaz-ragecry.svg"; }, 300);
      setTimeout(() => { clearInterval(swap); cryImg.src = "assets/chaz/chaz-ragecry.svg"; }, 4000 - P1 - 100);
      const LINES2 = [["*SOB*", "sob"], ["HAHAHA", "haha"], ["WAAAAH!", "sob"], ["HAHA... *SNIFF*", "haha"], ["WHY ARE YOU LIKE THIS", "sob"], ["HAHAHAHA!!", "haha"], ["*HIC* HAHA", "sob"], ["I'M CRYING. YOU SUCK.", "haha"]];
      LINES2.forEach(([txt, kind], i) => setTimeout(() => {
        hzBurst(txt, kind);
        if (kind === "sob") sob(); else sndLaugh();
        thump();
        if (i % 2 === 0) bigSplat($("hazed"), rand(.05, .95) * innerWidth, rand(.05, .95) * innerHeight, rand(90, 220));
      }, i * 290));
    }, P1);
    later(() => { document.body.classList.remove("hazing", "hz-barrage", "hz-rage"); $("hazed").querySelectorAll(".piss, .screen-crack, .hz-float, .pee-arc, .hz-burst, .gore, .blood-run, .splat-stick, .drop-fly").forEach(n => n.remove()); document.querySelector("#hazed .hz-chaz").src = FACES.jacked; endSession(); }, 4000);
  }

  // big text bursts around Chaz: laughs (white/red) or sobs (tear blue)
  function hzBurst(text, kind) {
    const b = document.createElement("div");
    b.className = "hz-burst " + kind;
    b.textContent = text;
    const a = Math.random() * Math.PI * 2, r = rand(.18, .36);
    b.style.left = (50 + Math.cos(a) * r * 100).toFixed(1) + "%";
    b.style.top = (46 + Math.sin(a) * r * 80).toFixed(1) + "%";
    b.style.setProperty("--rot", rand(-22, 22).toFixed(0) + "deg");
    b.style.setProperty("--fs", rand(30, 64).toFixed(0) + "px");
    $("hazed").appendChild(b);
    setTimeout(() => b.remove(), 1100);
  }
  // a wobbly, descending sob
  function sob() { [0, .09, .18].forEach((d, i) => tone(520 - i * 70, .14, "triangle", d, .05)); }

  // Chaz's parting gift: a cartoon piss prank all over your screen (streams from above, splats, drips, a rising puddle)
  function hazePrank(where = $("hazed"), secs = 3.6) {
    const layer = document.createElement("div");
    layer.className = "piss";
    let html = "";
    for (let i = 0; i < 0; i++) html += `<i class="stream" style="--x:${(12 + i * 15 + Math.random() * 6).toFixed(0)}%;--d:${(.25 + Math.random() * .5).toFixed(2)}s;--w:${(6 + Math.random() * 6).toFixed(0)}px"></i>`;
    for (let i = 0; i < 16; i++) html += `<i class="psplat" style="--x:${(Math.random() * 94 + 3).toFixed(0)}%;--y:${(Math.random() * 70 + 5).toFixed(0)}%;--s:${(40 + Math.random() * 90).toFixed(0)}px;--d:${(.4 + Math.random() * 2.6).toFixed(2)}s"></i>`;
    for (let i = 0; i < 12; i++) html += `<i class="pdrip" style="--x:${(Math.random() * 96 + 2).toFixed(0)}%;--y:${(Math.random() * 50).toFixed(0)}%;--d:${(.6 + Math.random() * 2.6).toFixed(2)}s"></i>`;
    html += `<i class="puddle"></i><span class="piss-tag">HAZED. LITERALLY.</span>`;
    layer.innerHTML = html;
    where.appendChild(layer);
    hiss(secs, .25);
  }
  // Chaz's own arc: a wobbling yellow stream from under his shirt hem, aimed at the glass, splashing where it hits.
  // It follows him while he shakes. Splats pile up around the impact point.
  function peeArc(container, anchor, secs, small = false, facing = 0) {
    if (!anchor || !container) return;
    const dir = facing || (Math.random() < .5 ? 1 : -1);
    const el = document.createElement("div");
    el.className = "pee-arc" + (small ? " small" : "");
    el.innerHTML = `<svg viewBox="0 -140 340 300"><path class="pee-core" d="M0 0 C 50 -120, 200 -130, 320 60"/><path class="pee-hi" d="M0 0 C 50 -120, 200 -130, 320 60"/></svg><i class="pee-splash"></i>`;
    el.style.setProperty("--dir", dir);
    container.appendChild(el);
    const layer = container.querySelector(".piss");
    const end = Date.now() + secs * 1000;
    let lastSplat = 0;
    (function follow() {
      if (!el.isConnected) return;
      const r = anchor.getBoundingClientRect();
      if (r.width) {
        const x = r.left + r.width * .5, y = r.top + r.height * .64;
        el.style.left = x + "px"; el.style.top = y + "px";
        // spray: droplets bursting off where the stream hits (spawned every ~45ms, not every frame)
        const sc = small ? .45 : 1, ix = x + dir * 320 * sc, iy = y + 60 * sc;
        const now2 = Date.now(), burst = now2 - (el._lastDrop || 0) > 45 ? (small ? 1 : 2) : 0;
        if (burst) el._lastDrop = now2;
        for (let n = 0; n < burst; n++) {
          const dp = document.createElement("i");
          dp.className = "pee-drop";
          dp.style.left = ix + "px"; dp.style.top = iy + "px";
          dp.style.setProperty("--dx", (rand(-50, 50) * sc).toFixed(0) + "px");
          dp.style.setProperty("--dy", (rand(-70, -20) * sc).toFixed(0) + "px");
          dp.style.setProperty("--sz", (rand(4, 9) * (small ? .7 : 1)).toFixed(1) + "px");
          container.appendChild(dp); setTimeout(() => dp.remove(), 600);
        }
        if (layer && Date.now() - lastSplat > 140) {               // keep splatting around the impact point
          lastSplat = Date.now();
          const sp = document.createElement("i");
          sp.className = "psplat";
          sp.style.cssText = `--x:${x + dir * (320 + rand(-40, 40))}px;--y:${y + 60 + rand(-40, 40)}px;--s:${rand(40, 110).toFixed(0)}px;--d:0s;left:var(--x);top:var(--y)`;
          layer.appendChild(sp);
        }
      }
      if (Date.now() < end) requestAnimationFrame(follow); else { el.classList.add("stop"); setTimeout(() => el.remove(), 350); }
    })();
  }

  function hzCrack() {
    const k = document.createElement("div");
    k.className = "screen-crack";
    k.style.left = (Math.random() * 90 + 5) + "%"; k.style.top = (Math.random() * 80 + 10) + "%";
    k.style.setProperty("--size", Math.round(rand(180, 380)) + "px");
    k.style.setProperty("--rot", Math.floor(Math.random() * 360) + "deg");
    $("hazed").appendChild(k);
  }

  // keyPress = a wrong input (wrong key, beg, chicken out, "I didn't"). Every one raises rage;
  // score/accuracy bookkeeping only counts the first miss per card.
  function miss(keyPress = false) {
    if (missed && !keyPress) return;
    const first = !missed;
    if (first) {
      missed = true;
      S.total++;
      S.misses[current.id] = (S.misses[current.id] || 0) + 1;
      const mk = (ST.missed[keymap.id] ||= {}); mk[current.id] = (mk[current.id] || 0) + 1;
    }
    // Strikes: every wrong input counts, 10 per session = game over. Correct answers don't wipe them.
    S.overload++;
    S.wrongs = (S.wrongs || 0) + 1;
    ST.wrong++; saveStats();
    S.rage = Math.min(100, S.overload * 10);   // drives the red glow; mirrors the strike count
    S.peak = Math.max(S.peak, S.rage);
    if (S.overload >= MAX_OVERLOAD) { renderHUD(); return selfDestruct(); }
    overload(S.overload);
    const lvl = dangerLevel();
    if (lvl) {
      siren(lvl); restartAnim($("danger"), "slam");
    } else if (first && S.combo >= 3) {
      sndBreak();   // the Combo box shows "BROKEN!"
    } else {
      sndMiss();
    }
    const cbox = $("hud-combo").closest(".stat");
    if (S.combo >= 3) { restartAnim(cbox, "broke"); hudFloat(cbox, "BROKEN!", "bad"); }
    cbox.dataset.heat = 0;
    S.combo = 0;
    $("card").classList.add("wrong");
    if (dangerLevel()) restartAnim($("card"), "shake");
    if (skipping) hitFlash("skip");                 // skip: yellow, like the Skip sign
    else { restartAnim($("flash"), "on"); hitFlash("bad"); }
    // Play never shows the answer: the answer slot taunts you instead
    showNoAnswer();
    renderHUD();
  }

  // ---------- dropdowns: the open list is ours (styled), the <select> underneath still holds the value ----------
  let dd = null;                                                // { sel, box, items, cur }
  const touchOnly = window.matchMedia && matchMedia("(pointer: coarse)").matches;   // phones keep their native picker
  function closeMenu() { if (dd) { dd.box.remove(); dd = null; } }
  function openMenu(sel) {
    closeMenu();
    if (sel.disabled) return;
    const box = document.createElement("div"); box.id = "dd"; box.setAttribute("role", "listbox");
    box.className = sel.matches('[data-pick="layout"]') ? "k-layout" : sel.matches('[data-pick="keymap"]') ? "k-keymap" : "k-cat";
    if (!sel.closest("#view-play")) box.classList.add("paper");        // neon on Play, paper on Practice / Playbook
    const items = [];
    const add = (cls, text) => { const n = document.createElement("div"); n.className = cls; n.textContent = text; box.appendChild(n); return n; };
    const option = o => {
      const n = add(`dd-opt${o.selected ? " sel" : ""}${o.disabled ? " off" : ""}`, o.textContent);
      n.setAttribute("role", "option"); n.setAttribute("aria-selected", String(o.selected)); n.title = o.title;
      if (o.disabled) return;
      const i = items.push({ n, value: o.value }) - 1;
      n.addEventListener("mousemove", () => highlight(i));
      n.addEventListener("click", () => choose(i));
    };
    [...sel.children].forEach(c => {
      if (c.tagName !== "OPTGROUP") return option(c);
      add("dd-group", c.label); [...c.children].forEach(option);
    });
    box.addEventListener("mousedown", e => e.preventDefault());
    document.body.appendChild(box);
    dd = { sel, box, items, cur: -1 };
    // under the dropdown, or above it when there's more room there
    const r = sel.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12;
    const up = below < Math.min(box.scrollHeight + 4, 300) && above > below;
    box.style.maxHeight = Math.min(300, up ? above : below) + "px";
    box.style.minWidth = r.width + "px";
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + "px";
    box.style.top = (up ? r.top - box.offsetHeight - 6 : r.bottom + 6) + "px";
    highlight(Math.max(0, items.findIndex(it => it.value === sel.value)), true);
  }
  function highlight(i, scroll) {
    if (!dd || !dd.items[i]) return;
    dd.items[dd.cur]?.n.classList.remove("cur");
    dd.cur = i; dd.items[i].n.classList.add("cur");
    if (scroll) dd.items[i].n.scrollIntoView({ block: "nearest" });
  }
  function choose(i) {
    const { sel, items } = dd, v = items[i].value;
    closeMenu();
    if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function menuKey(e) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) highlight((dd.cur + step + dd.items.length) % dd.items.length, true);
    else if (e.key === "Home" || e.key === "End") highlight(e.key === "Home" ? 0 : dd.items.length - 1, true);
    else if ((e.key === "Enter" || e.key === " ") && dd.items[dd.cur]) choose(dd.cur);
    else if (e.key === "Escape" || e.key === "Tab") closeMenu();
  }
  document.addEventListener("mousedown", e => {
    if (dd && dd.box.contains(e.target)) return;
    const sel = e.target.closest?.("select"), same = dd && dd.sel === sel;
    closeMenu();
    if (!sel || touchOnly || e.button !== 0) return;
    e.preventDefault();                                        // no native popup, no stuck focus ring
    if (!same) openMenu(sel);
  }, true);
  window.addEventListener("scroll", e => { if (dd && !dd.box.contains(e.target)) closeMenu(); }, true);
  window.addEventListener("resize", closeMenu);
  window.addEventListener("blur", closeMenu);

  function onKey(e) {
    if (dd) { e.preventDefault(); e.stopPropagation(); return menuKey(e); }
    if (!touchOnly && e.target?.matches?.("select") && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault(); e.stopPropagation(); return openMenu(e.target);
    }
    if (boardOpen()) {                                           // scoreboard popover: Esc shuts it, nothing reaches the game
      e.preventDefault(); e.stopPropagation();
      if (e.key === "Escape") closeBoard();
      return;
    }
    if (e.target && e.target.matches && e.target.matches("input, textarea")) return;   // typing a name isn't a shortcut
    if (!$("view-study").classList.contains("hidden")) return studyKey(e);
    if ($("view-play").classList.contains("hidden")) return;
    if (["Meta", "Control", "Alt", "Shift", "CapsLock", "Fn"].includes(e.key)) return;

    if (!S.running) {
      if (e.key === "Enter" && !e.target.matches?.("button")) { e.preventDefault(); overlayGo(); }
      return;
    }
    const combo = eventToCombo(e);
    if (!combo) return;
    e.preventDefault(); e.stopPropagation();
    if (S.selfDestructed) return;
    if (combo === "escape") return tapOut();
    if (combo === "tab") return e.repeat ? undefined : skipRound();     // holding Tab mustn't burn every skip
    if (locked) return;

    typed.push(combo);
    const matching = current.alts.filter(a => typed.every((c, i) => a[i] === c));

    if (matching.length) {
      if (!matching.some(a => a.length === typed.length)) {
        showPressed("typing", typed);
        return setFeedback(jab(CHORD), "ok", "normal");
      }
      showPressed("right", typed);
      if (!missed) return hit();
      // Answer was shown after a miss: move on, no points.
      locked = true;
      $("card").classList.remove("wrong"); $("card").classList.add("correct");
      setFeedback(jab(AFTER_MISS), "brag", "smug");
      later(next, NEXT_AFTER_MISS_MS);
    } else {
      showPressed("wrong", typed);
      const again = missed;
      typed = [];
      miss(true);
      if (!S.selfDestructed) {
        if (dangerLevel()) setFeedback(fresh(DANGER_LINES[dangerLevel()]), "bad", "laugh");
        else if (again) setFeedback(jab(REPEAT_TAUNTS), "bad", rnd(["laugh", "taunt"]));
        else setFeedback(jab(TAUNTS), "bad", ["smug", "taunt", "angry", rnd(["angry", "laugh"])][heat()]);
      }
    }
  }
  window.addEventListener("keydown", onKey, true);

  // ---------- mash-proofing: frantic clicking / key mashing mustn't select, drag or focus anything by accident ----------
  // a mouse press never moves focus onto a button (so no stuck rings, and Space / Enter can't re-fire it)
  document.addEventListener("mousedown", e => {
    if (!e.target.closest?.("button")) return;
    e.preventDefault();
    if (document.activeElement?.matches?.("input, select")) document.activeElement.blur();
  }, true);
  // Tab is the skip key, so on Play it never walks focus around (also right after a run ends mid-mash)
  window.addEventListener("keydown", e => {
    if (e.key === "Tab" && !$("view-play").classList.contains("hidden") && !e.target.matches?.("input, select")) e.preventDefault();
  });
  document.addEventListener("dragstart", e => { if (!e.target.matches?.("input")) e.preventDefault(); });
  document.addEventListener("contextmenu", e => { if (document.body.classList.contains("in-game")) e.preventDefault(); });

  // ---------- session start / end ----------
  function startSession() {
    closeBoard(); closeMenu();
    newSession();
    S.running = true;
    ST.sessions++; saveStats();
    document.body.classList.add("in-game");                    // score panels power on into arcade mode
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    renderSkip();
    $("pop").textContent = ""; $("pop").className = "pop";   // no leftover pop-up from the last game
    const startEl = document.querySelector("#overlay .overlay-box"), startBox = startEl.getBoundingClientRect();
    // the door that gets ripped off IS the start screen's locker: copy it in (ids swapped for classes)
    const door = $("card").querySelector(".locker-door");
    door.querySelectorAll(".overlay").forEach(n => n.remove());
    const copy = $("overlay").cloneNode(true);                 // whole wrapper, so .overlay-scoped styles apply too
    copy.classList.remove("hidden"); copy.removeAttribute("id"); copy.setAttribute("aria-hidden", "true");
    const srcSel = [...startEl.querySelectorAll("select")];
    copy.querySelectorAll("select").forEach((sel, i) => { sel.value = srcSel[i] ? srcSel[i].value : sel.value; sel.tabIndex = -1; });
    copy.querySelectorAll("[id]").forEach(n => { n.classList.add("cid-" + n.id); n.removeAttribute("id"); });
    copy.querySelectorAll("button, select").forEach(n => { n.tabIndex = -1; n.setAttribute("aria-hidden", "true"); });
    door.appendChild(copy);
    door.classList.add("has-copy");
    $("overlay").classList.add("hidden");
    clearCracks();
    const card = $("card");
    // the locker starts at the start screen's size, gets its door ripped off, THEN gets punched down to game size
    if (!reduceMotion && startBox.width) {
      const nw = card.offsetWidth;
      Object.assign(card.style, { transition: "none", width: startBox.width + "px", minHeight: startBox.height + "px", marginLeft: "auto", marginRight: "auto" });
      setTimeout(() => {
        Object.assign(card.style, { transition: "width .28s cubic-bezier(.5, 1.5, .4, 1), min-height .28s cubic-bezier(.5, 1.5, .4, 1)", width: nw + "px", minHeight: "" });
        restartAnim(card, "punch-down");

        setTimeout(() => Object.assign(card.style, { transition: "", width: "", marginLeft: "", marginRight: "" }), 380);
      }, 650);
    }
    setTimeout(() => {                                         // game on: neon run around the box
      if (!S.running) return;
      // no GO! stamp: a neon streak zips once around the locker's edge, retro-marquee style
      const g = document.createElement("i");
      g.className = "go-run"; g.setAttribute("aria-hidden", "true");
      card.appendChild(g); setTimeout(() => g.remove(), 600);
      // ...and the lap ends by lighting up the shortcut you have to hit
      setTimeout(() => { if (S.running) restartAnim($("q-action"), "go-hl"); }, 320);   // lands as the box finishes snapping to size (~0.92s)

    }, reduceMotion ? 0 : 600);
    // the score panels are little lockers too: rip their doors off one by one
    if (!reduceMotion) document.querySelectorAll("#view-play .hud .stat").forEach((st, i) => {
      st.querySelectorAll(".hud-door").forEach(n => n.remove());
      const d = document.createElement("div");
      d.className = "hud-door"; d.setAttribute("aria-hidden", "true");
      [".lbl", ".val"].forEach(sel => { const c = st.querySelector(sel)?.cloneNode(true); if (c) { c.removeAttribute("id"); d.appendChild(c); } });
      const delay = .12 + i * .14;
      d.style.animationDelay = delay + "s";
      st.appendChild(d);
      setTimeout(() => d.remove(), (delay + .8) * 1000);
    });
    card.classList.remove("is-open"); void card.offsetWidth; card.classList.add("is-open");   // rip the locker door off
    startSnd();                                                // one arcade "game start" sound for the whole intro
    setTimeout(() => {                                         // RIIIP: hinges pop, door goes flying

      restartAnim(card, "bat-hit");
    }, 230);
    next();
  }

  function endSession() {
    if (!S.running) return;
    tok++;
    const acc = S.total ? S.right / S.total : 0;
    const title = S.selfDestructed ? `<span class="ov-pre">You got</span> <span class="hz-word hz-mad">HAZED.</span>` : !S.total ? "QUIT ALREADY?!" : S.peak >= 70 ? "TOTAL MELTDOWN" :
      acc === 1 ? "SUSPICIOUSLY CALM" : acc >= .8 ? "BARELY CONTAINED" : "RAGE QUIT";
    const summary = S.total ? `
      <div class="summary">
        <div><b>${S.score}</b><span>score</span></div>
        <div><b>${S.best}</b><span>best combo</span></div>
        <div><b>${S.right}/${S.total}</b><span>correct</span></div>
      </div>
      ${weakest()}` : "";
    const why = S.selfDestructed
      ? `<p class="note hz-why">${S.punchedOut ? "you punched coach chaz · locker trashed" : "10 strikes · locker trashed"}</p>` : "";
    const newRec = [S.newHiScore && `score ${S.score}`, S.newHiCombo && `combo ${S.best}`].filter(Boolean);
    const recLine = newRec.length
      ? `<p class="new-rec">NEW RECORD! ${newRec.join(" · ")}</p>`
      : S.selfDestructed ? "" : `<p class="note">Record to beat: ${REC.score} pts · ${REC.combo} combo</p>`;
    const verdict = S.selfDestructed ? END_LINES.destruct : !S.total ? END_LINES.none :
      acc === 1 ? END_LINES.perfect : acc >= .8 ? END_LINES.good : END_LINES.bad;
    const verdictText = S.punchedOut ? rnd(["Hit me again. I dare you.", "That's what you get, nerd.", "Assaulting staff? Hazed."])
      : Array.isArray(verdict[0]) ? verdict[0][heat()] : verdict[0];
    showOverlay(title, why + chadSays(verdictText, verdict[1]) + summary + recLine, S.selfDestructed ? "TRY AGAIN" : "INSERT COIN", true);
    if (S.selfDestructed) { $("overlay").classList.add("is-hazed"); thump(.15); thump(.3); }
    // 10 wrong keys (not punching Chaz, not rage quit) with something on the board to show for it: offer to post the score
    const post = $("ov-post");
    if (S.selfDestructed && !S.punchedOut) {
      // Favorites runs, and scores too weak to make the board, get the button struck out plus a gloat
      const kept = Board.list(), weak = S.score <= 0 || (kept.length >= BOARD_SIZE && S.score <= kept[kept.length - 1].s);
      const gloat = S.usedFav ? CHEESE_LINES : weak ? WEAK_LINES : null, played = $("cat-filter").value;
      pendingScore = gloat ? 0 : S.score;
      pendingMeta = { k: keymap.id, l: layout.id, c: played === "__fav" ? "fav" : played };
      post.hidden = false; post.disabled = false; post.classList.remove("done", "denied");
      post.classList.toggle("blocked", !!gloat);
      post.setAttribute("aria-disabled", String(!!gloat));
      post.textContent = "POST SCORE";
      restartAnim(post, "post-in");
      if (gloat) { $("ov-cheese").textContent = rnd(gloat); $("ov-cheese").hidden = false; }
    }
    newSession();
  }

  function weakest() {
    const ids = Object.entries(S.misses).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
    if (!ids.length) return "";
    return `<div class="weak"><div class="note">The ones Chaz owned you on:</div>${ids.map(id => {
      const s = ALL.find(x => x.id === id);
      return s ? `<div class="weak-row"><span>${s.action}</span><span>${altsHTML(s.alts)}</span></div>` : "";
    }).join("")}</div>`;
  }

  const CHEESE_LINES = [
    "Thought you could cheese the board with your little Favorites? You hand-picked the test and STILL got wrecked. This score dies with your dignity.",
    "Favorites?! You rigged your own exam, you slimy little worm, and you STILL failed it. The board spits you out.",
    "Aww, only the shortcuts you like? How precious. I fed your score to the shredder and enjoyed every second.",
    "You built yourself a cheat deck and thought I wouldn't notice. I notice EVERYTHING. Your score is mine now. It's gone.",
  ];
  const WEAK_LINES = [
    "THAT score? On MY leaderboard? I'd rather hang your sweaty gym socks up there.",
    "Nobody wants to see that limp little number. The board has standards. You don't.",
    "You didn't even make the bench. Hit the showers and take that pathetic score with you.",
    "I've seen the water boy do better with his elbows. That score goes in the toilet, not on the board.",
  ];
  function showOverlay(title, body, btn, isEnd = false) {
    $("overlay").classList.toggle("is-end", isEnd);   // end screen gets a compact layout
    $("overlay").classList.remove("is-hazed");
    $("ov-post").hidden = true;       // only the "hazed by wrong keys" screen offers POST SCORE
    $("ov-cheese").hidden = true;
    $("ov-title").innerHTML = title;   // titles are our own fixed strings
    $("ov-body").innerHTML = body;
    // neon sign lettering: one letter's tube is half dead and stutters
    const ob = $("ov-btn"), letters = [...btn], firstEnd = btn.includes(" ") ? btn.indexOf(" ") : btn.length,
      cand = letters.map((ch, i) => /[A-Z]/i.test(ch) && i > 0 && i < firstEnd ? i : -1).filter(i => i >= 0);   // only in the first word
    const dead = cand.length ? cand[Math.floor(cand.length * .6)] : -1;
    ob.setAttribute("aria-label", btn);
    ob.innerHTML = letters.map((ch, i) => i === dead ? `<span class="dead-tube" aria-hidden="true">${ch}</span>` : ch).join("");
    $("overlay").classList.remove("hidden");
    $("card").classList.remove("is-open");
  }

  // after the 10-punch meltdown: you get hazed, from any screen
  function punchedOut() {
    // on Learn / cheat sheet: just clean up and stay where you are
    if ($("view-play").classList.contains("hidden")) return;
    if (!S.running) S.running = true;                          // even from the start screen
    tok++;
    S.selfDestructed = true; S.punchedOut = true;
    ST.hazed++; saveStats();
    endSession();
  }

  // Tap out: no summary, just back to the start screen (records were already saved while playing)
  // Rage quit: a quick table-flip scene (~1.1s), then back to the start screen.
  // scene=false (e.g. leaving Play via the tabs) just bails instantly.
  let quitting = false;
  function tapOut(scene = true) {
    if (!S.running || S.selfDestructed || quitting) return;
    if (!scene || reduceMotion) return readyScreen();
    quitting = true; locked = true; tok++;                    // freeze the round: no more input, no pending timers
    // 0–0.9s: the game locker explodes into keycaps (three blasts, flash + shockwave)
    // 0.9s: the locker gets flipped off the wall + RAGE QUIT! slams on
    // 1.5s: reset to the start screen
    const card = $("card"), r = card.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const layer = document.createElement("div");
    layer.id = "ragequit"; layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    document.body.classList.add("ragequitting");
    const CAPS = ["⌘", "⇧", "ESC", "Q", "⌥", "⌃", "F4", "!", "?", "@#$", "TAB", "⌫", "↵", "Z", "X", "C", "V", "SPACE", "F12", "%&!"];
    const reach = Math.hypot(innerWidth, innerHeight) * .7;
    const blast = (n, power) => {
      const sw = document.createElement("i"); sw.className = "rq-shock";
      sw.style.left = cx + "px"; sw.style.top = cy + "px";
      layer.appendChild(sw); setTimeout(() => sw.remove(), 600);
      for (let c = 0; c < n; c++) {
        const k = document.createElement("span");
        k.className = "rq-key"; k.textContent = CAPS[Math.floor(Math.random() * CAPS.length)];
        k.style.left = (cx + (Math.random() - .5) * r.width * .5) + "px";
        k.style.top = (cy + (Math.random() - .5) * r.height * .4) + "px";
        const a = Math.random() * Math.PI * 2, d = reach * (.45 + Math.random() * .7) * power;
        k.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
        k.style.setProperty("--dy", (Math.sin(a) * d).toFixed(0) + "px");
        k.style.setProperty("--rot", ((Math.random() - .5) * 1440).toFixed(0) + "deg");
        k.style.setProperty("--s", (.8 + Math.random() * 1.1).toFixed(2));
        k.style.animationDuration = (.55 + Math.random() * .3).toFixed(2) + "s";
        layer.appendChild(k); setTimeout(() => k.remove(), 950);
      }
      thump(); batSnd(0, power); whooshSnd(.02, .25, .07); quake(true);
    };
    setFeedback("QUITTER! HAHAHA.", "bad", "laugh");
    const flash = document.createElement("i"); flash.className = "rq-flash"; layer.appendChild(flash);
    blast(28, 1);
    setTimeout(() => blast(22, 1.15), 210);
    setTimeout(() => blast(30, 1.3), 420);
    // flip the locker off the wall and stamp it
    setTimeout(() => {
      card.classList.add("rq-flip");
      const st = document.createElement("div"); st.className = "rq-stamp"; st.textContent = "RAGE QUIT!";
      layer.appendChild(st);
      thump(); thump(.08); sndLaugh(.1);
    }, 900);
    // reset
    setTimeout(() => {
      readyScreen();
      requestAnimationFrame(() => { card.classList.remove("rq-flip"); layer.remove(); document.body.classList.remove("ragequitting"); quitting = false; });
    }, 1500);
  }



  function readyScreen() {
    tok++;
    newSession();
    showOverlay(`<span class="ct-logo" aria-label="CHAZ-TRON 2000"><span class="ct-main">CHAZ-TRON</span><span class="ct-year">2000</span></span>`,   // machine nameplate up top, a red line under it
      "",
      "INSERT COIN");
  }

  function chadSays(text, face = "normal") {
    return `<div class="chad end"><img src="${FACES[face]}" alt="Chaz" class="chad-face talk" /><div class="bubble">${text}</div></div>`;
  }

  // ---------- buttons ----------
  const btn = (id, fn) => $(id).addEventListener("click", e => { e.currentTarget.blur(); fn(); });
  // on the hazed wreck, "Try again" goes back to the start screen; everywhere else it starts a game
  let pendingScore = 0, pendingMeta = {};
  $("ov-post").addEventListener("click", e => {
    const b = e.currentTarget; b.blur();
    if (b.classList.contains("blocked")) { restartAnim(b, "denied"); sndLaugh(); return; }
    if (b.disabled || !pendingScore) return;
    const rank = Board.submit(playerName, pendingScore, pendingMeta);
    b.disabled = true; b.classList.add("done");
    // on the board Chaz holds 1ST, so the player's rank is one lower than their position in their own list
    const shown = rank ? rank + 1 : 0;
    b.textContent = shown && shown <= BOARD_SHOWN ? `POSTED · #${shown}` : rank ? "POSTED" : "NOT GOOD ENOUGH";
    renderBoard(shown);
    pendingScore = 0;
  });
  const overlayGo = () => $("overlay").classList.contains("is-hazed") ? readyScreen() : startSession();
  btn("ov-btn", overlayGo);
  btn("lb-expand", openBoard);
  btn("lbx-close", closeBoard);
  $("lb-pop").addEventListener("click", e => { if (e.target === e.currentTarget) closeBoard(); });   // click the dim backdrop
  btn("btn-end", tapOut);
  // Giving up counts as a wrong input: it adds rage and counts toward self-destruct.
  // 3 skips per run (Tab or the Skip sign). The lamps on the sign show how many are left; it goes dead when they're spent.
  const MAX_SKIPS = 3;
  const NO_SKIPS = ["No skips left. Face it, nerd.", "Out of skips. Out of excuses.", "Skip? With WHAT skips?", "Nope. You burned them all.", "No more running. Answer it."];
  function renderSkip() {
    const left = Math.max(0, MAX_SKIPS - ((S && S.skips) || 0)), b = $("btn-skip");
    b.innerHTML = `Skip <kbd>Tab</kbd><span class="skip-pips" aria-hidden="true">${Array.from({ length: MAX_SKIPS }, (_, i) => `<i${i < left ? "" : ' class="used"'}></i>`).join("")}</span>`;
    b.classList.toggle("spent", !left);
    b.setAttribute("aria-label", left ? `Skip (${left} left)` : "Skip (none left)");
    b.setAttribute("aria-disabled", String(!left));
  }
  function skipRound() {
    if (locked || !S.running || !current) return;           // nothing to skip outside a live round
    if ((S.skips || 0) >= MAX_SKIPS) { setFeedback(rnd(NO_SKIPS), "bad", "laugh"); restartAnim($("btn-skip"), "denied"); return; }
    skipping = true; try { miss(true); } finally { skipping = false; }
    S.skips = (S.skips || 0) + 1;            // every skip this session ramps him up a tier
    renderSkip();
    if (!S.selfDestructed) { S.say = jab(RETREAT, S.skips - 1); S.sayCls = "bad"; S.sayFace = S.skips >= 3 ? "laugh" : "bored"; skipSwipe(); next(); restartAnim($("q-action"), "skip-in"); }
  }
  btn("btn-skip", skipRound);
  // skip: the old shortcut gets swiped off to the left, the next one slides in
  function skipSwipe() {
    const wrap = document.querySelector("#card .action-wrap"), a = $("q-action");
    const ghost = a.cloneNode(true);
    ghost.removeAttribute("id"); ghost.classList.add("skip-ghost"); ghost.classList.remove("skip-in");
    wrap.appendChild(ghost); setTimeout(() => ghost.remove(), 520);
    whooshSnd(0, .14, .06);
  }
  btn("btn-mute", () => {
    muted = !muted; pref("muted", muted ? "1" : "0");
    renderMute();
  });
  $("cat-filter").addEventListener("change", e => { e.target.blur(); setCat(e.target.value === "__fav" ? "fav" : e.target.value); });
  $("sheet-cat").addEventListener("change", e => { e.target.blur(); setCat(e.target.value); });
  const afterPick = () => {
    readyScreen();
    renderList();
    if (!$("view-study").classList.contains("hidden")) renderStudy();
  };
  document.querySelectorAll('[data-pick="keymap"]').forEach(sel => sel.addEventListener("change", e => {
    e.target.blur();
    pref("keymap", e.target.value);
    document.querySelectorAll('[data-pick="keymap"]').forEach(s => s.value = e.target.value);
    buildKeymap(e.target.value);
    afterPick();
  }));
  document.querySelectorAll('[data-pick="layout"]').forEach(sel => sel.addEventListener("change", e => {
    e.target.blur();
    pref("layout", e.target.value);
    setLayout(e.target.value);
    afterPick();
  }));

  // ---------- cheat sheet ----------
  function renderList() {
    const favs = getFavs();
    const q = $("search").value.trim().toLowerCase();
    const onlyFav = catPick === "fav" && ALL.some(s => favs.has(s.id));
    $("list").innerHTML = cats.filter(c => !cats.includes(catPick) || c === catPick).map(c => {
      const rows = ALL.filter(s => s.cat === c && (!onlyFav || favs.has(s.id)) && (!q ||
        s.action.toLowerCase().includes(q) || (s.ctx || "").toLowerCase().includes(q) ||
        s.alts.flat().join(" ").includes(q)));
      if (!rows.length) return "";
      return `<div class="group"><h2>${c}</h2>${rows.map(s => {
        const name = s.ctx ? `${s.action} <span class="ctx">${s.ctx}</span>` : s.action;
        const fav = favs.has(s.id);
        return `<div class="row${fav ? " is-fav" : ""}"><button class="fav${fav ? " on" : ""}" data-id="${s.id}" aria-pressed="${fav}" title="${fav ? "Remove from favorites" : "Add to favorites"}">${fav ? "★" : "☆"}</button>` +
          `<span class="name">${name}</span><span class="mine">${altsHTML(s.alts)}</span></div>`;
      }).join("")}</div>`;
    }).join("") || `<p class="hint">No matches.</p>`;
    packList();
  }
  // Pinboard layout: category cards are dealt into columns so the columns end up about the same height
  const CARD_MIN = 340, CARD_GAP = 14;
  function packList() {
    const list = $("list"), width = list.clientWidth;
    const groups = [...list.querySelectorAll(".group")];
    if (!width || !groups.length) return;                    // hidden: the ResizeObserver packs it once shown
    groups.forEach((g, i) => g.dataset.i ??= i);
    groups.sort((a, b) => a.dataset.i - b.dataset.i);
    const cols = Array.from({ length: Math.max(1, Math.floor((width + CARD_GAP) / (CARD_MIN + CARD_GAP))) }, () => {
      const c = document.createElement("div"); c.className = "col"; return c;
    });
    list.replaceChildren(...cols);
    cols[0].append(...groups);                               // measure at the real column width
    const heights = groups.map(g => g.offsetHeight), filled = cols.map(() => 0);
    const dealt = cols.map(() => []);
    groups.map((g, i) => i).sort((a, b) => heights[b] - heights[a]).forEach(i => {    // tallest first = most even bottoms
      const c = filled.indexOf(Math.min(...filled));
      dealt[c].push(i); filled[c] += heights[i] + CARD_GAP;
    });
    // keep the usual reading order: down each column, and the column holding the first category goes left
    dealt.forEach(d => d.sort((a, b) => a - b));
    dealt.sort((a, b) => (a[0] ?? 1e9) - (b[0] ?? 1e9));
    dealt.forEach((d, c) => cols[c].append(...d.map(i => groups[i])));
  }
  let packedWidth = 0;
  new ResizeObserver(() => {
    const w = $("list").clientWidth;
    if (w && w !== packedWidth) { packedWidth = w; requestAnimationFrame(packList); }
  }).observe($("list"));
  document.fonts?.ready.then(packList);
  $("search").addEventListener("input", renderList);
  $("list").addEventListener("click", e => {
    const b = e.target.closest(".fav"); if (!b) return;
    b.blur(); toggleFav(b.dataset.id); renderList();
  });

  // ---------- LEARN view: study one shortcut at a time ----------
  const learnedKey = () => "learned-" + keymap.id;
  const getLearned = () => { try { return new Set(JSON.parse(pref(learnedKey())) || []); } catch { return new Set(); } };
  const setLearned = set => pref(learnedKey(), JSON.stringify([...set]));
  let deck = [], di = 0, revealed = false, sTyped = [], sWrong = 0, sLock = false;

  function buildDecks() {
    const learned = getLearned();
    const sel = $("study-deck");
    const opts = [
      ["all", `All (${ALL.length})`],
    ];
    const favN = ALL.filter(s => getFavs().has(s.id)).length;
    opts.push(["fav", `★ Favs (${favN})`, !favN]);
    cats.forEach(c => opts.push(["cat:" + c, `${c} (${ALL.filter(s => s.cat === c).length})`]));
    sel.innerHTML = opts.map(([v, t, off]) => `<option value="${v}"${off ? " disabled" : ""}>${t}</option>`).join("");
    sel.value = catPick === "fav" ? (favN ? "fav" : "all") : cats.includes(catPick) ? "cat:" + catPick : "all";
  }

  function loadDeck(keepPos = false) {
    const v = $("study-deck").value, learned = getLearned();
    if (v === "fav") deck = ALL.filter(s => getFavs().has(s.id));
    else if (v.startsWith("cat:")) deck = ALL.filter(s => s.cat === v.slice(4));
    else deck = ALL.slice();
    if (!keepPos) di = 0;
    di = Math.min(di, Math.max(0, deck.length - 1));
    showCard();
  }

  function showCard() {
    const learned = getLearned();
    revealed = false; sTyped = []; sWrong = 0; sLock = false;
    const card = $("study-card");
    card.classList.remove("ok", "nope");
    if (!deck.length) {
      $("study-count").textContent = "";
      $("study-cat").textContent = "";
      $("study-action").textContent = "All done here 🎉";
      $("study-keys").innerHTML = `<span class="note">Pick another deck, or switch to “All shortcuts”.</span>`;
      $("study-try").textContent = "";
      $("study-strip").innerHTML = "";
      return;
    }
    const s = deck[di];
    $("study-count").textContent = `${di + 1} / ${deck.length}`;
    $("study-cat").textContent = s.ctx ? `${s.cat} · ${s.ctx}` : s.cat;
    $("study-action").textContent = s.action;
    renderKeys();
    $("study-try").className = "study-try";
    $("study-try").innerHTML = s.reserved
      ? "Your browser or OS grabs this one, so you can't try it here. Practise it in your editor."
      : "Try it: press the shortcut now";
    const isFav = getFavs().has(s.id);
    $("study-fav").textContent = isFav ? "★ Favorite" : "☆ Favorite";
    $("study-fav").title = isFav ? "Remove from favorites" : "Add to favorites";
    $("study-fav").setAttribute("aria-label", $("study-fav").title);
    $("study-fav").classList.toggle("on", isFav);
    $("study-strip").innerHTML =
      `<button class="strip-arrow" data-d="-1" title="Previous (←)" aria-label="Previous shortcut">◀</button>` +
      `<span class="strip-dots">${deck.map((x, i) =>
        `<button class="dot${i === di ? " cur" : ""}${learned.has(x.id) ? " done" : ""}" data-i="${i}" title="${i + 1}. ${x.action}" aria-label="${i + 1}. ${x.action}"></button>`).join("")}</span>` +
      `<button class="strip-arrow" data-d="1" title="Next (→)" aria-label="Next shortcut">▶</button>`;
  }

  function renderKeys() {
    const s = deck[di];
    const hide = $("study-hide").checked && !revealed;
    $("study-keys").classList.toggle("hidden-keys", hide);
    $("study-keys").innerHTML = hide
      ? `<span class="keys">${s.alts[0].map(c => c.split("+").map(() => '<span class="k">?</span>').join("")).join('<span class="then">then</span>')}</span>`
      : altsHTML(s.alts);
  }

  function studyKey(e) {
    if (["Meta", "Control", "Alt", "Shift", "CapsLock", "Fn"].includes(e.key)) return;
    if (e.target.matches?.("select, input")) return;
    const combo = eventToCombo(e);
    if (!combo || !deck.length) return;
    const s = deck[di];
    const prefixOfSomething = s.alts.some(a => a[sTyped.length] === combo);
    // plain arrows move through the deck (unless they're part of this shortcut)
    if ((combo === "left" || combo === "right") && !prefixOfSomething) { e.preventDefault(); return step(combo === "right" ? 1 : -1); }
    if (s.reserved || sLock) return;
    e.preventDefault(); e.stopPropagation();
    sTyped.push(combo);
    const matching = s.alts.filter(a => sTyped.every((c, i) => a[i] === c));
    const tryEl = $("study-try"), card = $("study-card");
    if (matching.length && matching.some(a => a.length === sTyped.length)) {
      sLock = true; revealed = true; renderKeys();
      card.classList.remove("nope"); card.classList.add("ok");
      tryEl.className = "study-try ok";
      tryEl.innerHTML = `✓ Nailed it!`;   // the keys are already lit up above
      sndHit(3);
      restartAnim($("study-keys"), "hit");                     // same as Play: blue keys pressed home + blue ring
      if ($("study-hide").checked) { const l = getLearned(); l.add(s.id); setLearned(l); }   // recalled from memory = learned
      setTimeout(() => step(1), 900);
    } else if (matching.length) {
      tryEl.className = "study-try";
      tryEl.innerHTML = `${chordHTML(sTyped)} <span class="note">…keep going</span>`;
    } else {
      sWrong++;
      card.classList.add("nope"); setTimeout(() => card.classList.remove("nope"), 300);
      tryEl.className = "study-try nope";
      tryEl.innerHTML = `That's ${chordHTML(sTyped)}. Not quite, try again.`;
      sTyped = [];
      if (sWrong >= 2 && !revealed) { revealed = true; renderKeys(); }   // help after two tries
    }
  }

  // the big "you got it" moment on the whiteboard: stamp + marker check, keys light up, paper confetti
  const NAILED = ["NAILED IT!", "CLEAN REP!", "THAT'S IT!", "BOOM.", "ATTA BOY!"];
  function nailedIt(card) {
    const st = $("study-nailed");
    st.querySelector("span").textContent = rnd(NAILED);
    st.style.setProperty("--tilt", (Math.random() * 10 - 9).toFixed(1) + "deg");
    restartAnim(st, "show");
    restartAnim($("study-keys"), "hit");
    restartAnim(card, "board-win");
    if (reduceMotion) return;
    const colors = ["#d7263d", "#2c5d9e", "#ffffff", "#f5b800", "#12203a"];
    for (let i = 0; i < 26; i++) {
      const b = document.createElement("i");
      b.className = "confetti";
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
      b.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
      b.style.setProperty("--dy", (Math.sin(a) * d * .7 - 60).toFixed(0) + "px");
      b.style.setProperty("--rot", (Math.random() * 720 - 360).toFixed(0) + "deg");
      b.style.background = colors[i % colors.length];
      card.appendChild(b);
      setTimeout(() => b.remove(), 1200);
    }
  }

  function step(d) {
    if (!deck.length) return;
    $("study-keys").classList.remove("hit"); $("study-card").classList.remove("board-win");
    di = (di + d + deck.length) % deck.length;
    showCard();
  }

  $("study-deck").addEventListener("change", e => { e.target.blur(); const v = e.target.value; setCat(v === "all" ? "" : v === "fav" ? "fav" : v.slice(4)); });
  $("study-hide").addEventListener("change", e => { e.target.blur(); revealed = false; renderKeys(); });
  $("study-prev").addEventListener("click", e => { e.currentTarget.blur(); step(-1); });
  $("study-next").addEventListener("click", e => { e.currentTarget.blur(); step(1); });
  $("study-fav").addEventListener("click", e => {
    e.currentTarget.blur();
    if (!deck.length) return;
    toggleFav(deck[di].id);
    buildDecks();      // may drop the ★ deck if that was the last favourite → falls back to All
    loadDeck(true);
  });
  $("study-strip").addEventListener("click", e => {
    const dot = e.target.closest(".dot");
    if (dot) { dot.blur(); di = +dot.dataset.i; return showCard(); }
    const b = e.target.closest(".strip-arrow"); if (!b) return;
    b.blur(); step(+b.dataset.d);
  });
  function renderStudy() { buildDecks(); loadDeck(true); }

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
    b.blur();
    document.querySelectorAll(".tab").forEach(t => { t.classList.toggle("active", t === b); t.setAttribute("aria-selected", String(t === b)); });
    const view = b.dataset.view;
    ["play", "study", "learn"].forEach(v => $("view-" + v).classList.toggle("hidden", v !== view));
    document.body.classList.toggle("on-sheet", view === "learn");   // no Chaz on the cheat sheet
    if (view !== "play" && S.running) tapOut(false);
    if (view === "learn") renderList();
    if (view === "study") renderStudy();
    renderNudges(true);
  }));

  // taunting speech bubbles under the tabs you're NOT on, so you notice them
  const NUDGES = {
    play: ["Scared to play?", "Locker's open, chicken.", "Prove it, nerd.", "Get in here. NOW."],
    study: ["Go practice, loser.", "Training wheels in here.", "Study or suffer.", "Learn something. Anything."],
    learn: ["Need the answers, nerd?", "Peek. I won't tell.", "Cheat. Everyone does.", "It's all written down. Duh."],
  };
  function renderNudges(fresh = false) {
    document.querySelectorAll("nav.views .tab").forEach(t => {
      let n = t.querySelector(".tab-nudge");
      if (!n) { n = document.createElement("span"); n.className = "tab-nudge"; n.setAttribute("aria-hidden", "true"); t.appendChild(n); }
      const onPlay = !$("view-play").classList.contains("hidden");
      const on = onPlay && t.dataset.view !== "play";          // bubbles only while you're on Play, never on the Play tab
      n.hidden = !on;
      if (!on) return;
      const list = NUDGES[t.dataset.view] || [], prev = n.textContent;
      n.textContent = rnd(list.filter(x => x !== prev)) || list[0];
      if (fresh || prev) restartAnim(n, "pop");
    });
  }
  renderNudges(true);
  setInterval(() => { if (!document.hidden && !quitting && !melting) renderNudges(); }, 7000);

  const nameBox = $("lb-name");
  nameBox.value = playerName;
  nameBox.addEventListener("change", () => setPlayerName(nameBox.value));
  nameBox.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") nameBox.blur(); });
  nameBox.addEventListener("focus", () => nameBox.select());
  $("lb-reroll").addEventListener("click", e => { e.currentTarget.blur(); setPlayerName(genName(), true); });
  renderBoard();

  Object.values(FACES).forEach(f => { new Image().src = f; });
  readyScreen();
  roamStep();
})();
