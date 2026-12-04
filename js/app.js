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

  // the last three strikes: no screaming, he's having the time of his life (rage is saved for the beatdown)
  const DANGER_LINES = {
    1: ["Seven. Aww, you're really committing.", "Three left. Take your time. I'm loving this.", "Oh, this is adorable.",
        "Seven strikes. Did you even warm up?", "Don't mind me. Just saving the replay."],
    2: ["Two left, champ. No pressure. Heh.", "I already told the guys.", "Aww, you're sweating. Cute.",
        "Eight. I'd help, but this is too good.", "Go on. Surprise me. You won't."],
    3: ["One left. I saved you a spot in the showers.", "Shh. Let me enjoy this.", "Last one, genius. Make it embarrassing.",
        "I'm not even watching. I know how this ends.", "Wave bye-bye to your dignity."],
  };
  const DANGER_BANNER = { 1: "STRIKE 7/10 · 3 LEFT", 2: "STRIKE 8/10 · 2 LEFT", 3: "STRIKE 9/10 · LAST ONE" };
  // Filler insults for the 10/10 barrage if Chaz didn't say enough during the session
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
  // the more strikes, the smugger he gets: 0 clean, 1 (1-3) smirking, 2 (4-6) needling, 3 (7-9) openly taunting
  const smirkLevel = () => S && S.running && S.overload ? Math.min(3, Math.ceil(S.overload / 3)) : 0;
  const restFace = () => ["normal", "smug", "smug", "taunt"][smirkLevel()];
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
    // Chaz's resting face tracks the strikes
    const ch = $("chad");
    if (ch && ch.dataset.smirk !== String(smirkLevel())) {
      ch.dataset.smirk = smirkLevel();
      $("chad-face").src = FACES[restFace()];
      ch.dataset.face = restFace();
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
    const idle = () => { if (!locked && !typed.length && !missed) setFeedback(jab(IDLE), "bad", heat() >= 2 ? "smug" : "bored"); };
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
      const st = rnd(["whistle", "pee"]);
      workout(st); W.wait = WORKOUTS[st][0] + rand(.2, .7); return;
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
    const sway = lvl ? Math.sin(now / 420) * lvl * 2 : 0;       // enjoying himself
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
    const tilt = Math.sin(now / 900) * 3 - lvl * 3, squash = 1 + .025 * Math.sin(now / 380);
    setStyle(c, "transform", `translate(${(W.x + sway).toFixed(1)}px, ${W.y.toFixed(1)}px)`);
    setStyle(body, "transform", `translate(-50%, -50%) rotate(${(tilt + spin).toFixed(1)}deg) scale(${W.flip.toFixed(3)}, ${squash.toFixed(3)})`);
    setData(c, "side", "top"); setData(c, "rage", 0);
    if (W.lastHalf !== halfH) { W.lastHalf = halfH; c.style.setProperty("--half", halfH.toFixed(0) + "px"); }

    // calm: a workout move every few seconds. danger: smack the box, faster and harder each strike
    if (!reduceMotion && !busy && !batBusy && !W.warp) {
      if (lvl) {
        // danger zone: he just hovers by the box and gloats (no attacks on the box)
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
  const PEE_FX = .54, PEE_FY = .675;                        // source in Chaz's art: under the shirt hem, between the legs (not the whistle)
  const PEE_REACH = 144, PEE_RISE = 60, PEE_DROP = 34;          // small arc: ~0.45 of the 320×(-130..60) path
  function peeAim() {
    const face = $("chad-face"), r = face.getBoundingClientRect();
    if (!r.width) return 0;
    const x = r.left + r.width * .5, y = r.top + r.height * PEE_FY;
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
    if (hazedCard()) return;                                       // he isn't out roaming: he's on the wreck card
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
      pd.style.left = (r.left + r.width * (peeDir < 0 ? 1 - PEE_FX : PEE_FX) + peeDir * PEE_REACH) + "px"; pd.style.top = (r.top + r.height * PEE_FY + PEE_DROP) + "px";   // right where the stream lands
      $("roam").appendChild(pd); setTimeout(() => pd.remove(), 6000);
    }
    setTimeout(() => c.classList.remove("stunt-" + kind), secs * 1000);
  }

  // put on a face for a stunt, then go back to normal (unless he's talking or jacked by then)
  function stuntFace(face, secs) {
    const c = $("chad");
    if (!face || c.classList.contains("jacked") || c.classList.contains("talking")) return;
    $("chad-face").src = FACES[face]; c.dataset.face = face;
    setTimeout(() => { if (c.dataset.face === face) { $("chad-face").src = FACES[restFace()]; c.dataset.face = restFace(); } }, secs * 1000);
  }

  // Chaz takes a baseball bat to the game box. `swings` in a row; impact cracks the box where he hits it.
  const WHACKS = ["WHACK!", "BONK!", "CRACK!", "THWACK!", "SMASH!", "KRAK!"];
  let batBusy = false;
  function batSmash(swings = 1) {
    const c = $("chad");
    if (batBusy || reduceMotion || !vis($("card")) || hazedCard()) return;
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
  // cartoon blood: an uneven pool throwing thin sharp streaks, stretched drops flung past them and a fine spray, in a
  // deep wet red with a maroon edge. `r(lo, hi)` is the random source, so the shower wall can keep the same wreck
  function bloodShape(r, dried = false) {
    const at = (a, d) => `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`;
    const spikes = Array.from({ length: 9 }, (_, i) => ({ a: i * .698 + r(-.24, .24), len: i % 3 ? r(23, 35) : r(40, 52) }));
    const valley = spikes.map(() => r(15, 23));
    let pool = `M${at(spikes[0].a - .35, valley[0])}`, bits = "";
    spikes.forEach(({ a, len }, i) => {
      const next = spikes[(i + 1) % 9].a + (i === 8 ? 6.283 : 0), v = valley[(i + 1) % 9];
      pool += ` Q${at(a - .09, valley[i] * 1.02)} ${at(a - .035, len)} Q${at(a, len + 5)} ${at(a + .035, len)} Q${at(a + .09, v * 1.02)} ${at((a + next) / 2, v)}`;
      if (len > 38) bits += `<ellipse rx="${r(4.5, 7).toFixed(1)}" ry="${r(2.4, 3.4).toFixed(1)}" transform="translate(${at(a + r(-.03, .03), len + r(10, 13))}) rotate(${(a * 57.3).toFixed(0)})"/>`;
    });
    for (let i = 0; i < 9; i++) { const [x, y] = at(r(0, 6.283), r(31, 60)).split(" "); bits += `<circle cx="${x}" cy="${y}" r="${r(1.1, 3.3).toFixed(1)}"/>`; }
    if (dried) return `<g fill="#6f1712"><path d="${pool}Z"/>${bits}<path d="M-14 7 Q1 17 15 3 Q13 18 0 19 Q-11 18 -14 7Z" fill="#4a0d0a"/></g>`;   // old, flat, soaked into the grout
    return `<g fill="#b50d20" stroke="#33040a" stroke-width="4.5" stroke-linejoin="round" paint-order="stroke"><path d="${pool}Z"/>${bits}</g>
      <path d="M-14 7 Q1 17 15 3 Q13 18 0 19 Q-11 18 -14 7Z" fill="#7e0514"/><path d="M-13 -3 Q-11 -12 -1 -14" fill="none" stroke="#ff8a93" stroke-width="3.6" stroke-linecap="round"/><circle cx="-15" cy="4" r="2" fill="#ff8a93"/>`;
  }
  const BLOOD_ART = [];                                     // a few shapes, drawn once and reused
  const drawBlood = () => `<svg viewBox="-66 -66 132 132" aria-hidden="true">${bloodShape(rand)}</svg>`;
  function stickSplat(into, x, y, size, gore) {
    if (BLOOD_ART.length < 8) BLOOD_ART.push(drawBlood());
    const sp = document.createElement("div");
    sp.className = "splat-stick" + (gore ? " gore" : "");
    sp.style.left = x + "px"; sp.style.top = y + "px";
    sp.style.width = sp.style.height = size + "px";
    sp.style.setProperty("--rot", Math.floor(Math.random() * 360) + "deg");
    sp.style.setProperty("--run", rand(25, 75).toFixed(0) + "%");
    sp.innerHTML = `<i class="goo"></i>${rnd(BLOOD_ART)}`;
    into[gore ? "prepend" : "appendChild"](sp);
    return sp;
  }
  // cartoon splatter: more drops, bigger, further, and they start sticking to the screen as the streak grows
  function splatter(x, y, level, into = $("splat"), stick = Math.min(1 + level * 2, 10)) {
    const drops = 6 + level * 3, reach = 50 + level * 32, maxSize = 12 + level * 4;     // fewer, fatter drops
    for (let i = 0; i < drops; i++) {
      const d = document.createElement("div");
      const a = Math.random() * Math.PI * 2, dist = reach * (.4 + Math.random() * .8), sz = 9 + Math.random() * maxSize;
      d.className = "drop-fly";
      d.style.left = x + "px"; d.style.top = y + "px";
      d.style.width = d.style.height = sz + "px";
      d.style.setProperty("--aim", (a * 180 / Math.PI - 45).toFixed(0) + "deg");   // the point of the teardrop trails behind
      d.style.setProperty("--dx", Math.cos(a) * dist + "px");
      d.style.setProperty("--dy", Math.sin(a) * dist + 30 + "px");
      if (Math.random() < .35) d.classList.add("dark");
      into.appendChild(d);
      setTimeout(() => d.remove(), 650);
    }
    // every punch leaves blood on the screen; longer streaks leave more, further out
    {
      for (let i = 0; i < stick; i++) {
        const near = level < 4;   // early streaks: around Chaz; big streaks: all over the screen
        const sx = near ? x + (Math.random() - .5) * 260 : Math.random() * innerWidth;
        const sy = near ? y + (Math.random() - .5) * 200 : Math.random() * innerHeight;
        const size = (level ? 30 : 18) + Math.random() * (24 + level * 18);
        const sp = stickSplat(into, sx, sy, size * 1.2);
        setTimeout(() => sp.remove(), 4200);
      }
    }
  }
  // takeover gore: a big splat that stays (under everything else in the layer)
  function bigSplat(into, x, y, size = rand(120, 300)) {
    return stickSplat(into, x, y, size, true);
  }
  // blood running down from the top edge of the screen
  function bloodRun(into, n = 8, delay = 0) {
    into.insertAdjacentHTML("afterbegin", `<svg class="blood-lip" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M-5 -5 H405 V14 q-12 -4 -20 6 q-8 16 -18 2 q-10 -14 -28 -4 q-14 8 -26 12 q-12 2 -16 -10 q-8 -12 -30 -4 q-10 4 -16 14 q-10 12 -20 -2 q-8 -14 -34 -8 q-18 2 -24 12 q-12 10 -18 -4 q-8 -12 -32 -6 q-14 6 -22 14 q-12 8 -18 -8 q-8 -12 -30 -4 q-14 8 -24 2 q-10 -8 -29 -2Z"/></svg>`);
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
    const boxed = e.currentTarget !== $("chad-face") ? e.target : null;     // the Chaz sitting on the wreck card
    const c = $("chad"), now = Date.now();
    streak = now - lastPunch < 1600 ? streak + 1 : 1;   // fast punches in a row build the streak
    if (streak >= 10) { lastPunch = now; return meltdown(e.clientX, e.clientY); }
    lastPunch = now; punches++;
    ST.punches = (ST.punches || 0) + 1; saveStats();
    const level = Math.min(streak - 1, 6);
    powBurst(e.clientX, e.clientY, 1 + Math.min(streak, 6) * .12);
    splatter(e.clientX, e.clientY, level);
    punchSnd(.35 + Math.min(streak, 8) * .08); if (level >= 2) splatSnd(.03, .05 + level * .015);
    const tier = punches >= 10 ? 3 : punches >= 6 ? 2 : punches >= 3 ? 1 : 0;
    if (boxed) return punchBoxed(boxed);                  // his bubble stays put: same dare every time
    restartAnim(c, "punched");
    setFeedback(fresh(PUNCH_LINES[tier]), "brag", "hurt");
    clearTimeout(hurtTimer);
    hurtTimer = setTimeout(() => {
      $("chad-face").src = FACES[restFace()]; c.dataset.face = restFace();
    }, 1300);
  }
  $("chad-face").addEventListener("mousedown", punchChaz);
  // on either wreck card (HAZED or SERVED) the roaming Chaz is gone: the one in the box takes the punches
  function hazedCard() {
    return $("overlay").classList.contains("is-hazed") && !$("overlay").classList.contains("hidden") && !$("view-play").classList.contains("hidden");
  }
  let boxTimer = null;
  function punchBoxed(face) {
    face.dataset.rest ||= face.getAttribute("src");          // back to whatever face he was wearing
    face.src = FACES.hurt;
    face.animate([{ translate: "0 0", rotate: "0deg", scale: 1 }, { translate: `${rand(-12, 12)}px 5px`, rotate: `${rand(-24, 24)}deg`, scale: .82, offset: .3 }, { translate: "0 0", rotate: "0deg", scale: 1 }], { duration: 260, easing: "ease-out" });
    clearTimeout(boxTimer);
    boxTimer = setTimeout(() => { face.src = face.dataset.rest; }, 1300);
  }
  $("ov-body").addEventListener("mousedown", e => { if (hazedCard() && e.target.matches(".chad.end .chad-face")) punchChaz(e); });

  // a punch to the glass: a spider web of splits round the point of impact. It stacks up on one SVG
  function crackWeb(layer, x, y, r) {
    let svg = layer.querySelector(".md-web");
    if (!svg) { layer.insertAdjacentHTML("beforeend", `<svg class="md-web" aria-hidden="true"><path class="dark"/><path class="lite"/></svg>`); svg = layer.lastElementChild; }
    const pt = (a, d) => `${(x + Math.cos(a) * d).toFixed(0)} ${(y + Math.sin(a) * d).toFixed(0)}`;
    const arms = Array.from({ length: 7 }, (_, i) => ({ a: i * .898 + rand(-.34, .34), len: r * (i % 3 ? rand(.7, 1.5) : rand(2, 2.9)) }));
    let d = arms.map(({ a, len }) => `M${pt(a, 2)}L${pt(a + rand(-.16, .16), len * .3)}L${pt(a + rand(-.07, .07), len * .66)}L${pt(a + rand(-.18, .18), len)}`).join("");
    arms.forEach(({ a }, i) => {                                  // loose shards between some splits, a crushed core
      const b = arms[(i + 1) % 7].a + (i === 6 ? 6.283 : 0), k = rand(.22, .6);
      if (Math.random() < .55) d += `M${pt(a, r * k)}L${pt((a + b) / 2, r * k * rand(.55, .85))}L${pt(b, r * k * rand(.8, 1.25))}`;
      d += `M${pt(a, r * .13)}L${pt(b, r * rand(.07, .17))}`;
    });
    svg.querySelectorAll("path").forEach(p => p.setAttribute("d", (p.getAttribute("d") || "") + d));
  }
  // a fist coming straight at your face: out of him, huge on impact, gone
  const FIST = `<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="#0b1424" stroke-width="7" stroke-linejoin="round"><path d="M52 150 L60 198 H146 L152 150Z" fill="#d7263d"/><path d="M26 72 Q24 44 48 44 Q52 26 74 30 Q86 16 106 28 Q126 18 138 36 Q166 30 172 58 L176 120 Q174 156 136 164 L70 164 Q32 158 26 120Z" fill="#f0d6c2"/>
    <path d="M62 46 V94 M100 36 V92 M137 44 V94" fill="none"/><path d="M28 104 Q58 88 96 98 Q124 108 116 128 Q108 142 84 134 L46 128" fill="#e8c3ab"/></g><path d="M38 62 q4 -9 14 -9 M74 44 q6 -8 18 -6 M112 42 q8 -6 18 0 M148 52 q10 -2 14 8" fill="none" stroke="#fff6ee" stroke-width="6" stroke-linecap="round"/></svg>`;
  function throwFist(layer, big, x, y) {
    const f = document.createElement("div");
    f.className = "md-fist"; f.innerHTML = FIST;
    f.style.left = x + "px"; f.style.top = y + "px";
    layer.appendChild(f);
    const from = `${(innerWidth / 2 - x).toFixed(0)}px ${(innerHeight * .52 - y).toFixed(0)}px`, tilt = x < innerWidth / 2 ? 24 : -24;
    f.animate([{ translate: from, scale: .15, rotate: "0deg" }, { translate: "0 0", scale: 1.25, rotate: `${tilt}deg`, offset: .42 }, { translate: "0 0", scale: 1.05, rotate: `${tilt}deg`, offset: .72 }, { translate: "0 6vh", scale: .9, opacity: 0 }], { duration: 340, easing: "cubic-bezier(.3, .1, .3, 1)", fill: "both" }).onfinish = () => f.remove();
  }
  // shake and tip what's ON an overlay, never the overlay or the page: a moved backdrop shows the screen behind it round the edges
  const STAYS_PUT = ".md-hurt, .md-ouch, .md-daze, .md-blur, .md-black, .md-lid, .md-tunnel, .md-flash, .rq-flash, .go-room, .go-holes";
  function jolt(layer, frames, opts) {
    [...layer.children].filter(c => !c.matches(STAYS_PUT)).forEach(c => c.animate(frames, { ...opts, composite: "add" }));
  }
  // one blow: he alternates bat and fist, and you feel every one (glass splits, the view jolts, your eyes shut)
  function chazWhack(layer, big, x, y, n) {
    const bat = big.querySelector(".md-bat"), fist = n % 2 === 1;
    big.style.setProperty("--dx", ((x - innerWidth / 2) * .35).toFixed(0) + "px");
    big.style.setProperty("--dy", ((y - innerHeight / 2) * .35).toFixed(0) + "px");
    big.style.setProperty("--rot", (x < innerWidth / 2 ? -14 : 14) + "deg");
    restartAnim(big, "hit");
    if (fist) throwFist(layer, big, x, y);
    else { bat.classList.remove("swing", "swing-back"); void bat.offsetWidth; bat.classList.add(n % 4 ? "swing-back" : "swing"); }
    const w = document.createElement("div");
    w.className = "pow whack"; w.textContent = rnd(["CRACK!", "SNAP!", "CRUNCH!", "KRAK!", "SMASH!"]);
    w.style.left = x + "px"; w.style.top = y + "px";
    w.style.setProperty("--s", (1.2 + Math.random() * .7).toFixed(2));
    w.style.setProperty("--tilt", (Math.random() * 30 - 15).toFixed(0) + "deg");
    layer.appendChild(w); setTimeout(() => w.remove(), 600);
    crackWeb(layer, x, y, Math.min(innerWidth, innerHeight) * (.08 + n * .006));          // each blow hits harder
    if (n % 2 === 0) bigSplat(layer, x + rand(-30, 30), y + rand(-30, 30), Math.min(innerWidth, innerHeight) * rand(.13, .22));
    splatter(x, y, 2, layer, n % 3 ? 0 : 1); splatSnd(.05, .08);
    for (let i = 0; i < 3; i++) {                                  // the picture tears where the blow lands
      const bar = document.createElement("i");
      bar.className = "md-tear";
      bar.style.cssText = `top:${y + rand(-110, 110)}px;height:${rand(3, 20)}px`;
      layer.appendChild(bar);
      bar.animate([{ translate: `${rand(-60, 60)}px 0`, opacity: .95 }, { translate: `${rand(-60, 60)}px 0`, opacity: .6 }, { translate: "0 0", opacity: 0 }], { duration: rand(130, 230), easing: "steps(4)" }).onfinish = () => bar.remove();
    }
    layer.style.setProperty("--hurt", Math.min(1, (n + 1) / 10).toFixed(2));                // the bruising builds up
    const side = x < innerWidth / 2 ? 1 : -1;
    jolt(layer, [{ translate: "0 0", rotate: "0deg" }, { translate: `${side * 22}px 12px`, rotate: `${side * 1.6}deg` }, { translate: `${side * -10}px -6px`, rotate: `${side * -.7}deg` }, { translate: "0 0", rotate: "0deg" }], { duration: 150 });
    restartAnim(layer.querySelector(".md-ouch"), "on");
    if (n % 4 === 3) blackout(layer, 190);
    if (vis($("card"))) { const cr = $("card").getBoundingClientRect(); addCrack(rand(20, cr.width - 20), rand(20, cr.height - 20), 9); }
    whooshSnd(0, .12, .05); batSnd(.08); if (fist) punchSnd(.9);
  }
  // the one thing he says while he does it: a chat bubble just over his head
  function drinkBubble(layer, chaz) {
    const b = document.createElement("div");
    b.className = "md-say";
    b.innerHTML = `DRINK THIS,<b>YOU NERD!</b>`;
    b.style.bottom = Math.round(innerHeight - (chaz.offsetTop - chaz.offsetHeight * .51) + 22) + "px";   // standing pose: top of his head
    layer.appendChild(b);
  }
  function blackout(layer, ms) {                              // your eyes slam shut
    layer.querySelectorAll(".md-lid").forEach(l => l.animate([{ scale: "1 0" }, { scale: "1 1", offset: .4 }, { scale: "1 1", offset: .55 }, { scale: "1 0" }], { duration: ms, easing: "ease-in-out" }));
  }
  // an insult slapped on the screen: highlighter behind, stays where it lands
  function insult(layer, text, x, y, size, tilt, cls = "") {
    const el = document.createElement("div");
    el.className = "md-insult " + cls;
    el.innerHTML = `<span></span>`;
    el.firstChild.textContent = text;
    el.style.cssText = `left:${x}%;top:${y}%;--size:${size};--tilt:${tilt}deg`;
    layer.appendChild(el);
    return el;
  }
  function chazLayer() {                                     // raging Chaz + bat, over everything
    const layer = document.createElement("div");
    layer.id = "meltdown";
    layer.innerHTML = `<div class="md-chaz"><img src="${FACES.psycho}" alt="" /><span class="md-bat">${document.querySelector(".chaz-bat svg").outerHTML}</span></div><div class="md-line"></div><i class="md-hurt"></i><i class="md-ouch"></i><i class="md-daze"></i><i class="md-blur"></i><i class="md-black"></i><i class="md-lid top"></i><i class="md-lid bottom"></i><i class="md-tunnel"></i><div class="md-flash"></div>`;
    document.body.appendChild(layer);
    document.body.classList.add("meltdown");
    const big = layer.querySelector(".md-chaz"), line = layer.querySelector(".md-line");
    const say = t => { line.textContent = t; line.style.setProperty("--tilt", (Math.random() * 12 - 6).toFixed(1) + "deg"); restartAnim(line, "slam"); };
    return { layer, big, say };
  }
  // ----- 10 punches in a row: Chaz snaps. He beats YOU up through the screen, then pisses on you, right here -----
  // fight talk only: the corny hazing jokes belong to Game Over
  const MELTDOWN_LINES = ["YOU'RE FUCKING DEAD.", "SWING AT ME AGAIN, BITCH!", "GET UP SO I CAN DROP YOU!", "THAT ALL YOU GOT?!", "I'LL BREAK YOUR FUCKING FACE!"];
  // [text, x%, y%, size, tilt, when]
  const BEAT_INSULTS = [["WEAK FUCK", 21, 41, 1.2, -11, 330], ["STAY DOWN", 78, 66, .8, 8, 760], ["SOFT AS SHIT", 79, 43, .85, 9, 1180], ["FIGHT BACK, PUSSY", 23, 74, .8, -6, 1560], ["GET FUCKED", 70, 84, 1, -9, 1900]];
  const HURT_TAGS = ["CRUNCH", "RIGHT IN THE TEETH", "SIT DOWN", "OUT COLD"];
  let melting = false;
  function meltdown(x0, y0) {
    melting = true; streak = 0; punches = 0;
    tok++;                                                   // freeze the game: cancels pending timers
    const quick = reduceMotion, total = 5800;
    const { layer, big, say } = chazLayer();
    say(MELTDOWN_LINES[0]); sndLaugh(); siren(3);
    bloodRun(layer, 6, quick ? 0 : 500);
    const SPOTS = [[.8, .34], [.18, .66], [.76, .76], [.22, .3], [.5, .84], [.9, .55], [.38, .18], [.1, .5], [.66, .2], [.34, .72], [.64, .6], [.5, .3]];
    let t = 120, i = 0;
    while (t < 2150) {                                       // the last blow lands before the finisher
      const at = t, n = i++;
      setTimeout(() => {
        const [fx, fy] = SPOTS[n % SPOTS.length];
        chazWhack(layer, big, n === 0 ? x0 : innerWidth * fx + rand(-30, 30), n === 0 ? y0 : innerHeight * fy + rand(-30, 30), n);
        if (n % 4 === 3) say(MELTDOWN_LINES[1 + (n >> 2) % (MELTDOWN_LINES.length - 1)]);
        if (n % 3 === 2) { const d = insult(layer, HURT_TAGS[(n / 3 | 0) % HURT_TAGS.length], 36 + rand(0, 28), 40 + rand(0, 25), .45, rand(-8, 8).toFixed(0), "dmg"); setTimeout(() => d.remove(), 650); }
      }, quick ? 0 : at);
      t += Math.max(120, 300 - i * 16);
    }
    BEAT_INSULTS.forEach(([text, x, y, size, tilt, at]) => setTimeout(() => { insult(layer, text, x, y, size, tilt); thump(); }, quick ? 0 : at));
    // 2.2s: the finisher knocks you out. Everything swims and sinks into black
    const black = layer.querySelector(".md-black"), blur = layer.querySelector(".md-blur"), lids = layer.querySelectorAll(".md-lid"), tunnel = layer.querySelector(".md-tunnel");
    const smear = (px, extra = {}) => ({ backdropFilter: `blur(${px}px) saturate(${1 + px / 30})`, webkitBackdropFilter: `blur(${px}px) saturate(${1 + px / 30})`, ...extra });
    setTimeout(() => {
      thump(); thump(.09); batSnd(0, 1.4); whooshSnd(.05, .7, .08);
      if (quick) return;
      blur.animate([smear(0, { opacity: 1 }), smear(12, { opacity: 1, offset: .3 }), smear(7, { opacity: 1, offset: .5 }), smear(26, { opacity: 1 })], { duration: 300, fill: "forwards" });
      tunnel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "forwards" });
      black.animate([{ opacity: 0 }, { opacity: .55, offset: .35 }, { opacity: .3, offset: .5 }, { opacity: 1 }], { duration: 300, easing: "ease-in", fill: "forwards" });
      jolt(layer, [{ rotate: "0deg", translate: "0 0" }, { rotate: "-5deg", translate: "-3vw 7vh" }], { duration: 300, easing: "ease-in" });
      lids.forEach(l => l.animate([{ scale: "1 0" }, { scale: "1 1" }], { duration: 300, easing: "cubic-bezier(.5, 0, .8, 1)", fill: "forwards" }));
    }, quick ? 0 : 2200);
    setTimeout(() => {                                       // out cold. Nothing but your own pulse
      layer.querySelectorAll(".md-web, .md-insult, .md-fist, .md-tear, .pow, .splat-stick, .drop-fly").forEach(n => n.remove());
      layer.querySelector(".md-line").textContent = "";
      big.classList.add("done-batting");
      layer.classList.add("down");
      if (!quick) thump(.12);
    }, quick ? 0 : 2500);
    setTimeout(() => {                                       // he doesn't wait for you to come round
      hazePrank(layer, 2.8);
      layer.querySelector(".piss-tag").remove();
      layer.querySelectorAll(".piss .psplat").forEach(p => { const x = parseFloat(p.style.getPropertyValue("--x")), y = parseFloat(p.style.getPropertyValue("--y")); if (x > 30 && x < 70 && y < 66) p.remove(); });   // never over that face
      pissAtYou(layer, big.querySelector("img"), quick ? .4 : 2.8);
      layer.querySelector(".atyou text").remove();             // no captions: he does the talking
    }, quick ? 0 : 2650);
    setTimeout(() => {                                       // waking up: a squint, eyes fall shut, then open on him
      sndLaugh(.35);
      if (quick) return;
      black.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" });
      lids.forEach(l => l.animate([{ scale: "1 1" }, { scale: "1 .6", offset: .24 }, { scale: "1 1.02", offset: .44 }, { scale: "1 .42", offset: .72 }, { scale: "1 0" }], { duration: 1050, easing: "ease-in-out", fill: "forwards" }));
      blur.animate([smear(28, { opacity: 1 }), smear(13, { opacity: 1, offset: .24 }), smear(22, { opacity: 1, offset: .38 }), smear(5, { opacity: 1, offset: .6 }), smear(11, { opacity: 1, offset: .72 }), smear(0, { opacity: 0 })], { duration: 1700, fill: "forwards" });
      tunnel.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1650, fill: "forwards" });
      [1, -1].forEach(side => {                              // seeing double until your eyes agree again
        const ghost = big.querySelector("img").cloneNode();
        ghost.className = "md-ghost"; big.appendChild(ghost);
        ghost.animate([{ translate: `${side * 34}% ${side * -5}%`, opacity: .6 }, { translate: `${side * 8}% 0`, opacity: .5, offset: .4 }, { translate: `${side * 22}% ${side * 3}%`, opacity: .45, offset: .65 }, { translate: "0 0", opacity: 0 }], { duration: 2000, easing: "ease-in-out", fill: "forwards" });
        setTimeout(() => ghost.remove(), 2050);
      });
      layer.classList.add("dazed");
      jolt(layer, [{ rotate: "6deg", scale: 1.12 }, { rotate: "-2deg", scale: 1.05, offset: .6 }, { rotate: "0deg", scale: 1 }], { duration: 1200, easing: "ease-out" });
    }, quick ? 0 : 2800);
    setTimeout(() => { drinkBubble(layer, big); thump(); }, quick ? 0 : 3500);
    setTimeout(() => { const b = layer.querySelector(".md-say"); if (b) { restartAnim(b, "again"); thump(); sndLaugh(); } }, quick ? 0 : 4600);
    setTimeout(() => restartAnim(layer.querySelector(".md-flash"), "on"), quick ? 0 : total - 250);
    // sweep up and start over
    setTimeout(() => {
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
    const smirk = smirkLevel();                             // on a bad day for you he only ever gets smugger
    if (smirk && (!text || mood === "angry")) mood = restFace();
    else if (smirk && cls === "bad" && (mood !== "bored" || smirk === 3)) mood = smirk === 1 ? "smug" : rnd(smirk === 2 ? ["smug", "taunt"] : ["taunt", "taunt", "laugh"]);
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
  // 10/10 strikes: 1.5s in a wrecked, bloody shower room. GAME OVER gets sprayed on the tiles while Chaz hoses down
  // the screen, then you land on the hazed wreck. (His full raging takeover is saved for punching him.)
  const rookieLegs = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke-linecap="round"><path d="M-32 36 L-37 76 M32 36 L37 76" stroke="#0b1424" stroke-width="22"/><path d="M-32 36 L-37 76 M32 36 L37 76" stroke="#f0d6c2" stroke-width="13"/><path d="M-39 74 v8 M39 74 v8" stroke="#0b1424" stroke-width="22"/><path d="M-39 74 v8 M39 74 v8" stroke="#fbfcfd" stroke-width="13"/></g>`;   // on the far side of the bench
  // the poor rookie on the bench, back to us, facing the wall, taking it on the head
  function rookie(x, y) {
    const INK = "#0b1424", PEE = "#ffd93b";
    return `<g transform="translate(${x} ${y})"><g class="go-victim" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-46 -8 H46 L50 24 Q26 32 4 24 L0 12 L-4 24 Q-26 32 -50 24Z" fill="#2c5d9e"/>
      <path d="M-52 -66 Q-72 -44 -66 -6 L-50 -2 L-44 -34Z" fill="#c3ccd6"/>
      <path d="M42 -68 L88 -46 L98 -90" fill="none" stroke-width="29"/><path d="M42 -68 L88 -46 L98 -90" fill="none" stroke="#c3ccd6" stroke-width="19"/>
      <g fill="#f0d6c2"><rect x="94" y="-158" width="15" height="48" rx="7.5"/><rect x="82" y="-122" width="40" height="32" rx="11"/><path d="M92 -120 v12 M110 -120 v12 M118 -112 v9 M82 -106 q14 8 24 -2" fill="none" stroke-width="3.5"/></g>
      <path d="M-24 -86 Q-56 -80 -54 -56 L-45 -6 Q0 6 45 -6 L54 -56 Q56 -80 24 -86 Q0 -76 -24 -86Z" fill="#c3ccd6"/>
      <text y="-48" text-anchor="middle" font-family="Graduate, Bungee, Impact" font-size="17" fill="#d7263d" stroke="none">LOSER</text>
      <text y="-17" text-anchor="middle" font-family="Graduate, Bungee, Impact" font-size="28" fill="${INK}" stroke="none">00</text>
      <path d="M-12 -92 v12 h24 v-12" fill="#f0d6c2"/>
      <circle cx="-39" cy="-114" r="14" fill="#f08a80"/><circle cx="39" cy="-114" r="14" fill="#f08a80"/>
      <circle class="go-head" cy="-120" r="39" fill="#6b4a2f"/>
      <path d="M-20 -96 q6 8 12 1 q8 8 16 0 q6 7 12 -1" fill="none" stroke-width="3"/>
      <g class="go-soak" fill="${PEE}" stroke-width="4"><path d="M-33 -130 Q-24 -156 2 -154 Q30 -154 34 -130 Q30 -118 24 -128 L23 -106 Q18 -98 13 -106 L12 -130 Q6 -122 0 -128 L-2 -90 Q-8 -81 -13 -90 L-12 -128 Q-18 -120 -21 -126 L-23 -112 Q-28 -105 -32 -113Z"/><path d="M-48 -68 q12 -8 22 -2 l-2 30 q-5 7 -10 0 l-1 -20Z M26 -74 q14 -2 22 8 l-4 6 l-2 22 q-5 6 -9 0 l1 -26Z"/><path d="M-14 -142 q10 -7 22 -3" fill="none" stroke="#fffbd0"/></g>
    </g>
      <g class="go-stink" fill="none" stroke="#5f9e2f" stroke-width="5" stroke-linecap="round"><path d="M-74 -96 q-14 -14 0 -28 q14 -14 0 -28 M-96 -52 q-12 -12 0 -24 q12 -12 0 -24 M70 -176 q-12 -12 0 -24 q12 -12 0 -22"/></g>
      <g class="go-flies" fill="#0b1424"><g transform="translate(-86 -138)"><ellipse rx="7" ry="5"/><ellipse cx="-4" cy="-7" rx="6" ry="4" fill="#fff" stroke="#0b1424" stroke-width="2"/></g><g transform="translate(80 -26)"><ellipse rx="6" ry="4.5"/><ellipse cx="4" cy="-6" rx="5" ry="3.5" fill="#fff" stroke="#0b1424" stroke-width="2"/></g></g></g>`;
  }
  // the start screen's wall (white tile, blood, plank wainscoting, the busted bench), turned into the shower
  function showerWall() {
    let seed = 7; const r = (lo, hi) => lo + (seed = (seed * 16807) % 2147483647) / 2147483647 * (hi - lo);   // same wreck every time
    const n = v => v.toFixed(0), TW = 56, TH = 40, INK = "#0b1424", BLOOD = "#a50f1f", WOOD_DK = "#3d2412";
    let grout = "", chips = "", cracks = "", planks = "";
    for (let x = 0; x <= 1000; x += TW) grout += `M${x} 0V462`;
    for (let y = 0; y <= 462; y += TH) grout += `M0 ${y}H1000`;
    for (let i = 0; i < 9; i++) {                                            // a few tiles knocked out, a few cracked
      const x = Math.floor(r(0, 17)) * TW, y = Math.floor(r(0, 11)) * TH;
      chips += `<path d="M${x + 1} ${y + 1} h${TW - 2} l-${n(r(6, 22))} ${n(r(16, 30))} l-${n(r(8, 20))} -${n(r(2, 10))} L${x + 1} ${y + TH - 1}Z"/>`;
      cracks += `<path d="M${n(r(30, 970))} ${n(r(20, 380))} l${n(r(-16, 16))} ${n(r(14, 26))} l${n(r(-22, 22))} ${n(r(8, 20))} l${n(r(-12, 12))} ${n(r(10, 22))}"/>`;
    }
    for (let x = 8; x < 1000; x += 76) planks += `<path d="M${x} 484V646" stroke="${WOOD_DK}" stroke-width="3"/><path d="M${x + 3} 484V646" stroke="#a87446" stroke-width="1.5"/><circle cx="${x + 30}" cy="496" r="3" fill="#2a1a0c"/>`;
    const splat = (x, y, s) => {
      let o = "";
      for (let i = 0; i < 4; i++) {                                         // runs: thin neck, heavy bead at the bottom
        const dx = x + r(-s * .7, s * .7), len = r(40, 150), w = r(5, 10);
        o += `<path d="M${n(dx - w / 2)} ${y} C${n(dx - w * .15)} ${n(y + len * .35)} ${n(dx - w * .2)} ${n(y + len * .7)} ${n(dx - w * .65)} ${n(y + len)} a${n(w * .65)} ${n(w * .8)} 0 1 0 ${n(w * 1.3)} 0 C${n(dx + w * .2)} ${n(y + len * .7)} ${n(dx + w * .15)} ${n(y + len * .35)} ${n(dx + w / 2)} ${y}Z" fill="#6f1712"/>`;
      }
      return `<g class="old" filter="url(#go-worn)">${o}<g transform="translate(${x} ${y}) scale(${(s / 20).toFixed(2)})">${bloodShape(r, true)}</g></g>`;
    };
    const blood = splat(104, 150, 28) + splat(884, 338, 32) + splat(704, 78, 15);
    const hand = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="26" ry="31"/>` +
      [[-27, -38, -26], [-9, -50, -8], [11, -51, 8], [28, -40, 24], [-34, 0, -70]].map(([fx, fy, a]) => `<ellipse cx="${fx}" cy="${fy}" rx="7" ry="20" transform="rotate(${a} ${fx} ${fy})"/>`).join("") +
      `<path d="M-18 22 C-24 70 -6 100 -16 128 L2 128 C4 98 20 76 18 24Z" opacity=".6"/></g>`;
    const head = x => `<path d="M${x} 20 v22" stroke="${INK}" stroke-width="16"/><path d="M${x} 20 v22" stroke="#c3ccd6" stroke-width="8"/>
      <path d="M${x - 13} 40 h26 l17 26 h-60Z" fill="#c3ccd6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    const water = x => `<path class="go-water" d="M${x - 22} 76 l-22 190 M${x - 7} 78 l-8 230 M${x + 8} 78 l8 215 M${x + 23} 76 l22 180" stroke="#4fb0ff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".65"/>`;
    return `<svg class="go-wall" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="go-grime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset=".55" stop-color="#eef1f4"/><stop offset="1" stop-color="#d4dbe3"/></linearGradient>
        <linearGradient id="go-rust" gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="390"><stop offset="0" stop-color="#8a4b1f" stop-opacity=".5"/><stop offset="1" stop-color="#8a4b1f" stop-opacity="0"/></linearGradient>
        <linearGradient id="go-scum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5a34" stop-opacity="0"/><stop offset="1" stop-color="#6b5a34" stop-opacity=".3"/></linearGradient>
        <filter id="go-worn" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="3" seed="4" result="rough"/><feDisplacementMap in="SourceGraphic" in2="rough" scale="7" xChannelSelector="R" yChannelSelector="G" result="ragged"/>
          <feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="3" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 3.35" result="flake"/>
          <feComposite in="ragged" in2="flake" operator="in" result="paint"/>
          <feGaussianBlur in="ragged" stdDeviation="4"/><feComponentTransfer result="mist"><feFuncA type="linear" slope=".3"/></feComponentTransfer>
          <feMerge><feMergeNode in="mist"/><feMergeNode in="paint"/></feMerge></filter>
        <linearGradient id="go-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6638"/><stop offset=".7" stop-color="#7d4f2a"/><stop offset="1" stop-color="#5e3a1e"/></linearGradient></defs>
      <rect width="1000" height="700" fill="url(#go-grime)"/>
      <path d="${grout}" stroke="#c5ced8" stroke-width="2" fill="none"/>
      <g fill="#9aa3ad">${chips}</g>
      <g fill="none" stroke="#7d8794" stroke-width="2.2" stroke-linecap="round">${cracks}</g>
      <g fill="none" stroke="#12203a" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"><path d="M232 330 l18 18 M250 330 l-18 18 M780 190 l18 18 M798 190 l-18 18"/><circle cx="330" cy="360" r="13"/><circle cx="730" cy="270" r="13"/><path d="M252 352 Q290 420 322 374 M778 214 Q742 220 741 254" stroke-dasharray="8 8"/></g>
      <g class="old" filter="url(#go-worn)" fill="#262b33" stroke="#262b33" stroke-linecap="round" font-family="'Rubik Spray Paint', Bangers">
        <g transform="translate(762 262) rotate(-7)" opacity=".72"><text font-size="42" stroke="none" text-anchor="middle">YOU SUCK</text><path d="M-74 19 q70 12 150 -7 m-20 -10 l22 11 l-19 15" fill="none" stroke-width="4"/><path d="M-62 8 v34 M-9 12 v58 M47 8 v26" stroke-width="1.8" fill="none"/></g>
        <g transform="translate(252 232) rotate(5)" opacity=".26"><text font-size="30" stroke="none" text-anchor="middle">CHAZ #1</text><path d="M-70 -6 q60 -14 140 4" fill="none" stroke-width="5"/></g>
        <path d="M598 372 v34 M610 371 v36 M622 373 v33 M634 372 v35 M590 398 L644 378" fill="none" stroke-width="2.6" opacity=".45"/>
      </g>
      <g class="old" fill="url(#go-rust)" opacity=".6" filter="url(#go-worn)">${[150, 430, 880].map(x => `<path d="M${x - 9} 24 C${x - 16} 150 ${x - 4} 250 ${x - 11} 380 L${x + 3} 372 C${x + 12} 230 ${x - 2} 130 ${x + 10} 24Z"/>`).join("")}<path d="M318 24 l6 190 l5 -188Z M668 24 l4 120 l6 -118Z"/></g>
      <rect y="300" width="1000" height="162" fill="url(#go-scum)"/>
      <g fill="#3f4a2e">${Array.from({ length: 90 }, (_, i) => `<circle cx="${n(r(0, 1000))}" cy="${n(462 - r(0, 1) ** 2 * 46)}" r="${r(.8, 3.4).toFixed(1)}" opacity="${r(.15, .55).toFixed(2)}"/>`).join("")}</g>
      <path d="M0 18 H1000" stroke="${INK}" stroke-width="16"/><path d="M0 18 H1000" stroke="#c3ccd6" stroke-width="8"/>
      ${head(150)}${head(430)}${head(880)}
      ${blood}<g class="old" filter="url(#go-worn)" fill="#6f1712" opacity=".85">${hand(790, 372, 16)}</g>
      <rect y="462" width="1000" height="184" fill="url(#go-wood)"/>
      ${planks}
      <path d="M0 463.5H1000" stroke="${WOOD_DK}" stroke-width="3"/><rect y="465" width="1000" height="10" fill="#8a5a32"/><rect y="475" width="1000" height="7" fill="#6b4223"/><path d="M0 483.5H1000" stroke="${WOOD_DK}" stroke-width="3"/>
      <path d="M884 496 L906 490 L912 508 L928 494 L936 512 L958 502 L952 534 L964 548 L944 564 L952 592 L930 586 L920 612 L908 590 L888 602 L894 576 L878 562 L892 544 L880 522Z" fill="#1a0f08" stroke="#c99060" stroke-width="3" stroke-linejoin="round"/>
      <path d="M330 466 q60 -12 120 -2 q50 8 94 -4 l-2 10 q-44 14 -94 4 q-60 -8 -114 4Z M370 474 v44 q0 8 4 0 v-42 M432 470 v82 q0 9 5 0 v-80 M508 474 v36 q0 7 4 0 v-36" fill="${BLOOD}" stroke="${BLOOD}" stroke-width="4" stroke-linecap="round" opacity=".85"/>
      <rect y="646" width="1000" height="54" fill="#9aa3ad"/><path d="M0 646H1000" stroke="${INK}" stroke-width="5"/>
      <path d="M560 678 q60 -30 150 -14 q96 4 74 24 q-60 20 -160 10 q-100 4 -64 -20Z" fill="${BLOOD}" opacity=".85"/>
      <ellipse cx="700" cy="677" rx="36" ry="12" fill="#c3ccd6" stroke="${INK}" stroke-width="4"/><path d="M679 677 h42 M687 671 h26 M687 683 h26" stroke="${INK}" stroke-width="3"/>
      <g transform="translate(318 574)" stroke-linejoin="round"><path d="M30 20 L46 78 M470 20 L488 76 M126 20 L118 50" stroke="${WOOD_DK}" stroke-width="16"/><path d="M30 20 L46 78 M470 20 L488 76 M126 20 L118 50" stroke="#7d4f2a" stroke-width="10"/>
        <path d="M0 4 H138 L150 12 L158 0 L170 10 L184 2 H510 V24 H178 L166 18 L158 28 L146 20 L134 26 H0Z" fill="#a87446" stroke="${WOOD_DK}" stroke-width="3"/><path d="M400 4 q40 -8 80 4 q-30 10 -80 -4Z" fill="${BLOOD}"/><path d="M430 26 v16" stroke="${BLOOD}" stroke-width="5" stroke-linecap="round"/></g>
    </svg><svg class="go-wall go-live" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${water(150)}${water(430)}${water(880)}
      <path class="go-puddle" d="M506 660 q20 -20 68 -13 q30 -16 62 0 q58 -8 62 14 q-4 22 -52 17 q-30 15 -66 3 q-62 8 -74 -21Z" fill="#ffd93b" stroke="${INK}" stroke-width="5"/>
      ${rookieLegs(600, 568)}
      ${rookie(600, 564)}
    </svg>`;
  }
  // THE pee, used everywhere: a thin inked cartoon stream lobbed from (x, y) by (dx, dy), ending in a big sloppy splash (radius R)
  function toonPee(x, y, dx, dy, w, rise, word, R) {
    const apex = Math.min(0, dy) - rise;                                     // one gravity arc: out from under him, up, and down onto the target
    const arc = k => `M0 0 C ${dx * .3} ${apex * .62 - k * .5}, ${dx * .64} ${apex * 1.65 + k}, ${dx} ${dy}`;
    const line = (d, cls, width) => `<path class="${cls}" pathLength="100" d="${d}" stroke-width="${width.toFixed(1)}"/>`;
    const edge = w + Math.max(3, Math.min(7, w * .55));
    const pose = (k, cls) => `<g class="${cls}">${line(arc(k), "ink", edge)}${line(arc(k), "juice", w)}<path class="shine" d="${arc(k)}" stroke-width="${(w * .3).toFixed(1)}"/></g>`;
    const at = (a, d) => `${(dx + Math.cos(a) * d * R).toFixed(0)} ${(dy + Math.sin(a) * d * R * .9).toFixed(0)}`;
    // splash crown: fat tongues fanning up out of the hit, each flinging a blob off its tip
    const tongues = [-3.05, -2.4, -1.75, -1.1, -.45, .1];
    const crown = `M${at(2.9, .5)} ` + tongues.map((a, i) => { const len = i % 2 ? 1.5 : 1.15; return `Q${at(a - .24, .5)} ${at(a - .07, len)} Q${at(a, len + .16)} ${at(a + .07, len)} Q${at(a + .1, .62)} ${at(a + .32, .52)}`; }).join(" ") + ` Q${at(1.1, .8)} ${at(1.9, .55)} Q${at(2.4, .8)} ${at(2.9, .5)}Z`;
    const tips = tongues.map((a, i) => { const [cx, cy] = at(a, (i % 2 ? 1.5 : 1.15) + .42).split(" "); return `<circle cx="${cx}" cy="${cy}" r="${(R * (i % 2 ? .16 : .11)).toFixed(1)}"/>`; }).join("");
    const star = Array.from({ length: 14 }, (_, i) => at(i * Math.PI / 7, i % 2 ? .28 : .66).replace(" ", ",")).join(" ");
    const drop = i => {
      const a = -3.35 + i * .34 + rand(-.12, .12), d = R * rand(1.5, 2.5), s = R * rand(.09, .18) / 11;
      const fx = Math.cos(a) * d, fy = Math.sin(a) * d * .85;
      return `<g class="fly" style="--dx:${fx.toFixed(0)}px;--dy:${fy.toFixed(0)}px;--ex:${(fx * 1.35).toFixed(0)}px;--ey:${(fy + R * 1.3).toFixed(0)}px;animation-delay:${(.16 + (i * 5 % 11) * .035).toFixed(2)}s"><path transform="translate(${dx} ${dy}) rotate(${(a * 180 / Math.PI + 90).toFixed(0)}) scale(${s.toFixed(2)})" d="M0 -19 C 5 -8 11 -2 11 5 A 11 11 0 0 1 -11 5 C -11 -2 -5 -8 0 -19Z"/></g>`;
    };
    return `<svg class="go-pee" aria-hidden="true" style="left:${x}px;top:${y}px;--o:${Math.max(1.6, Math.min(5, R * .075)).toFixed(1)}px">${pose(0, "pose a")}${pose(w * .9, "pose b")}
      <g class="burst"><path d="${crown}"/>${tips}<polygon class="core" points="${star}"/></g>
      ${Array.from({ length: 11 }, (_, i) => drop(i)).join("")}
      ${word ? `<text x="${(dx * .4).toFixed(0)}" y="${(apex - R * .35).toFixed(0)}" font-size="${(R * .7).toFixed(0)}">${word}</text>` : ""}</svg>`;
  }
  // a flat cartoon splat on your side of the screen: outlined blob with a glint
  function toonSplat() {
    const bumps = Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + rand(-.3, .3), d = rand(20, 31); return [Math.cos(a) * d, Math.sin(a) * d * .8, rand(10, 19)]; }).concat([[0, 0, 28]]);
    const dots = extra => bumps.map(([cx, cy, cr]) => `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${(cr + extra).toFixed(0)}"/>`).join("");
    const fling = Array.from({ length: 4 }, () => { const a = rand(0, 6.28), d = rand(45, 58); return `<circle cx="${(Math.cos(a) * d).toFixed(0)}" cy="${(Math.sin(a) * d).toFixed(0)}" r="${rand(4, 8).toFixed(0)}" fill="#ffd93b" stroke="#0b1424" stroke-width="4"/>`; }).join("");
    return `<svg viewBox="-60 -60 120 120">${fling}<path d="M-9 20 v30 a9 9 0 0 0 18 0 v-30Z" fill="#ffd93b" stroke="#0b1424" stroke-width="5"/><g fill="#0b1424">${dots(5)}</g><g fill="#ffd93b">${dots(0)}</g><path d="M-20 -6 q3 -16 19 -19" fill="none" stroke="#fffbd0" stroke-width="7" stroke-linecap="round"/><circle cx="-23" cy="6" r="4" fill="#fffbd0"/></svg>`;
  }
  const SPRAY_FONT = "'Rubik Spray Paint'";
  let wallArt = "";                                        // built once, while the browser is idle
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => { wallArt ||= showerWall(); [SPRAY_FONT, "Nosifer", "'Rubik Wet Paint'", "'Rock Salt'"].forEach(f => document.fonts?.load(`100px ${f}`).catch(() => {})); });
  function selfDestruct() {
    locked = true;
    S.selfDestructed = true;
    ST.hazed++; saveStats();
    $("card").classList.add("wrong");
    setFeedback(DESTRUCT_LINE, "bad", "laugh");
    // ONE scene: the shower waits behind the game, your keyboard blows holes through to it, the screen gives way,
    // and Chaz drops into his spot
    const quick = reduceMotion, HIT = quick ? 0 : 1000, END = HIT + 1500, AIM = 300;
    const el = document.createElement("div");
    el.id = "gameover";
    el.innerHTML = `<div class="go-room">${wallArt ||= showerWall()}</div>
      <div class="go-chaz"><img src="${quick ? FACES.laugh : FACES.psycho}" alt="" /></div>`;
    document.body.appendChild(el);
    document.body.classList.add("gameover");                   // keys are dead from here until the wreck is up
    melting = true;                                            // no punching or stunts while he's busy
    const mine = tok;
    const done = () => { el.remove(); melting = false; document.body.classList.remove("gameover", "covered"); };
    if (!quick) keyboardBoom(el);
    setTimeout(() => {
      if (mine !== tok) return done();                         // run was reset underneath it
      el.classList.add("revealed");
      el.insertAdjacentHTML("beforeend", `<div class="go-spray" role="img" aria-label="Game over"><span>GAME</span><span>OVER</span></div>`);
      hiss(.4, .05, .05); thump(); sndLaugh(.25);
      playShower(el, mine, END - HIT, AIM, quick, done);
    }, HIT);
  }
  // a jagged hole punched through the screen
  function jagHole(x, y, r) {
    const pts = Array.from({ length: 15 }, (_, i) => { const a = i * Math.PI * 2 / 15, d = r * (i % 2 ? rand(.55, .8) : rand(1, 1.4)); return `${(x + Math.cos(a) * d).toFixed(0)} ${(y + Math.sin(a) * d).toFixed(0)}`; });
    return `M${pts.join("L")}Z`;
  }
  // the screen itself giving way: jagged holes with splits running off them, then everything drops out in shards
  function screenBreaker(layer) {
    layer.insertAdjacentHTML("beforeend", `<svg class="go-holes" aria-hidden="true"><path class="rays"/><path class="edge"/><path class="glint"/></svg>`);
    const svg = layer.lastElementChild, rim = svg.querySelectorAll(".edge, .glint"), rays = svg.querySelector(".rays"), holes = [];
    let splits = "";
    const fracture = (x, y, r) => Array.from({ length: 7 }, (_, i) => {                 // jagged splits running out from the rim
      let a = i * .9 + rand(-.25, .25), d = r * 1.05, path = `M${(x + Math.cos(a) * d).toFixed(0)} ${(y + Math.sin(a) * d).toFixed(0)}`;
      for (let k = 0; k < 3; k++) { a += rand(-.22, .22); d += r * rand(.22, .42); path += `L${(x + Math.cos(a) * d).toFixed(0)} ${(y + Math.sin(a) * d).toFixed(0)}`; }
      return path;
    }).join("");
    return {
      punch(x, y, r) {                                       // returns every hole so far, as one path
        holes.push(jagHole(x, y, r));
        const all = holes.join("");
        rim.forEach(p => p.setAttribute("d", all));
        rays.setAttribute("d", splits += fracture(x, y, r));
        return all;
      },
      // the pane gives way from the point of impact: it splits into a web of pieces, which then break loose from the
      // middle outwards, kick toward you and tumble. onPiece gets every opening so far, to uncover what's behind
      shatter({ x = innerWidth / 2, y = innerHeight / 2, onBreak, onPiece } = {}) {
        const W = innerWidth, H = innerHeight, far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y)));
        const N = 11, RINGS = [0, .1, .22, .39, .62, 1.3];
        const angles = Array.from({ length: N }, (_, i) => i * Math.PI * 2 / N + rand(-.17, .17));
        const grid = RINGS.map((k, ring) => angles.map(a => {          // neighbours share corners, so the pieces tile exactly
          if (!ring) return [x, y];
          const b = a + rand(-.08, .08), r = far * k * (ring < 5 ? rand(.8, 1.2) : 1);
          return [Math.round(x + Math.cos(b) * r), Math.round(y + Math.sin(b) * r)];
        }));
        const cells = [];
        for (let ring = 0; ring < RINGS.length - 1; ring++) for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, pts = ring ? [grid[ring][i], grid[ring + 1][i], grid[ring + 1][j], grid[ring][j]] : [grid[0][i], grid[1][i], grid[1][j]];
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
          if (box[2] > 0 && box[0] < W && box[3] > 0 && box[1] < H) cells.push({ ring, pts, box, d: `M${pts.map(p => p.join(" ")).join("L")}Z` });
        }
        layer.insertAdjacentHTML("beforeend", `<svg class="go-fract" aria-hidden="true"><path class="dark" d="${cells.map(c => c.d).join("")}"/><path class="lite" d="${cells.map(c => c.d).join("")}"/></svg><i class="go-impact" style="left:${x}px;top:${y}px"></i>`);
        const impact = layer.lastElementChild, fract = impact.previousElementSibling;
        setTimeout(() => impact.remove(), 320);
        let opened = holes.join("");
        const loose = ({ ring, pts, box: [l, t, r, b], d }) => {
          fract.remove();
          if (onPiece) onPiece(opened += d);
          const w = Math.max(2, r - l), h = Math.max(2, b - t), local = pts.map(([px, py]) => `${px - l},${py - t}`).join(" ");
          layer.insertAdjacentHTML("beforeend", `<svg class="go-shard" aria-hidden="true" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px">
            <polygon class="depth" points="${local}" transform="translate(5 7)"/><polygon class="pane" points="${local}"/><path class="sheen" d="M${w * .18} ${h * .66} L${w * .6} ${h * .2} M${w * .34} ${h * .74} L${w * .56} ${h * .5}"/></svg>`);
          const sh = layer.lastElementChild, cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          sh.style.transformOrigin = `${cx - l}px ${cy - t}px`;
          const dx = cx - x, dy = cy - y, len = Math.hypot(dx, dy) || 1, rx = rand(-110, 110), ry = rand(-110, 110), rz = rand(-70, 70);
          const at = (mx, my, k, s) => `perspective(900px) translate(${mx.toFixed(0)}px, ${my.toFixed(0)}px) rotateX(${(rx * k).toFixed(0)}deg) rotateY(${(ry * k).toFixed(0)}deg) rotate(${(rz * k).toFixed(0)}deg) scale(${s})`;
          const kickX = dx * .14 + dx / len * 50, kickY = dy * .14 + dy / len * 50, ms = rand(560, 720);
          sh.animate([
            { transform: at(0, 0, 0, 1), opacity: 1, easing: "cubic-bezier(.1, .7, .3, 1)" },
            { transform: at(kickX, kickY, .3, ring < 2 ? 1.3 : 1.12), opacity: 1, offset: .3, easing: "cubic-bezier(.5, 0, .85, .6)" },
            { transform: at(kickX * 2.4, kickY + H * rand(.45, .9), 1, rand(.75, 1.3).toFixed(2)), opacity: 0 },
          ], { duration: ms, fill: "forwards" });
          setTimeout(() => sh.remove(), ms + 20);
        };
        setTimeout(() => {                                    // a beat with the whole pane split, then it goes
          if (!layer.isConnected) return;
          svg.remove();
          if (onBreak) onBreak();
          cells.forEach(c => setTimeout(() => layer.isConnected && loose(c), c.ring * 26));
          for (let i = 0; i < 26; i++) {                      // splinters spraying off the impact
            const s = document.createElement("i"), a = rand(0, 6.28), d = rand(.18, .6) * Math.max(W, H), size = rand(7, 22);
            s.className = "go-splinter";
            s.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size * rand(.4, .8)}px`;
            layer.appendChild(s);
            s.animate([{ transform: "translate(0, 0) rotate(0deg)", opacity: 1 }, { transform: `translate(${(Math.cos(a) * d).toFixed(0)}px, ${(Math.sin(a) * d + H * .18).toFixed(0)}px) rotate(${rand(-540, 540).toFixed(0)}deg) scale(${rand(.8, 2.2).toFixed(1)})`, opacity: 0 }], { duration: rand(320, 560), easing: "cubic-bezier(.15, .7, .5, 1)", fill: "forwards" }).onfinish = () => s.remove();
          }
        }, 80);
      },
    };
  }
  // the keyboard going up: a shockwave and a fistful of keycaps flying off from one spot
  const CAPS = ["⌘", "⇧", "ESC", "Q", "⌥", "⌃", "F4", "!", "?", "@#$", "TAB", "⌫", "↵", "Z", "X", "C", "V", "SPACE", "F12", "%&!"];
  function keyBurst(layer, cx, cy, w, h, n, power) {
    const reach = Math.hypot(innerWidth, innerHeight) * .7;
    const sw = document.createElement("i"); sw.className = "rq-shock";
    sw.style.left = cx + "px"; sw.style.top = cy + "px";
    layer.appendChild(sw); setTimeout(() => sw.remove(), 600);
    for (let c = 0; c < n; c++) {
      const k = document.createElement("span");
      k.className = "rq-key"; k.textContent = rnd(CAPS);
      k.style.left = (cx + (Math.random() - .5) * w * .5) + "px";
      k.style.top = (cy + (Math.random() - .5) * h * .4) + "px";
      const a = Math.random() * Math.PI * 2, d = reach * (.45 + Math.random() * .7) * power;
      k.style.setProperty("--dx", (Math.cos(a) * d).toFixed(0) + "px");
      k.style.setProperty("--dy", (Math.sin(a) * d).toFixed(0) + "px");
      k.style.setProperty("--rot", ((Math.random() - .5) * 1440).toFixed(0) + "deg");
      k.style.setProperty("--s", (.8 + Math.random() * 1.1).toFixed(2));
      k.style.animationDuration = (.55 + Math.random() * .3).toFixed(2) + "s";
      layer.appendChild(k); setTimeout(() => k.remove(), 950);
    }
    thump(); batSnd(0, power); whooshSnd(.02, .25, .07);
    jolt(layer, [{ translate: "0 0", rotate: "0deg" }, { translate: "-12px 8px", rotate: "-1deg" }, { translate: "9px -6px", rotate: ".7deg" }, { translate: "0 0", rotate: "0deg" }], { duration: 200 });
  }
  // 1s: your keyboard blows up. Every blast tears a hole into the shower; the last one drops the whole screen
  function keyboardBoom(el) {
    const room = el.querySelector(".go-room"), actor = el.querySelector(".go-chaz");
    actor.style.opacity = "0";                                 // Chaz walks in once the smoke clears
    const screen = screenBreaker(el);
    el.insertAdjacentHTML("beforeend", `<b class="go-shout">KEYBOARD MELTDOWN!</b><i class="rq-flash"></i>`);
    const shout = el.querySelector(".go-shout");
    const r = $("card").getBoundingClientRect(), seen = r.width > 0;
    const cx = seen ? r.left + r.width / 2 : innerWidth / 2, cy = seen ? r.top + r.height / 2 : innerHeight / 2;
    const w = seen ? r.width : innerWidth * .6, h = seen ? r.height : innerHeight * .4;
    const base = Math.min(innerWidth, innerHeight);
    const tear = spots => spots.forEach(([fx, fy, s]) => room.style.clipPath = `path("${screen.punch(innerWidth * fx + rand(-30, 30), innerHeight * fy + rand(-30, 30), base * s)}")`);
    siren(1);
    [[0, 22, 1, [[.5, .5, .14]]], [250, 24, 1.15, [[.22, .3, .13], [.8, .68, .13]]], [500, 30, 1.3, [[.76, .22, .15], [.2, .76, .15]]]].forEach(([at, n, power, spots]) => setTimeout(() => {
      if (!el.isConnected) return;
      keyBurst(el, cx, cy, w, h, n, power); tear(spots); splatSnd(.05, .06);
    }, at));
    setTimeout(() => { shout.textContent = "KABOOM!!"; sndLaugh(); }, 560);
    setTimeout(() => {                                         // the big one: the whole game falls out in shards
      if (!el.isConnected) return;
      screen.shatter({
        x: cx, y: cy,
        onBreak: () => { shout.remove(); thump(.08); },
        onPiece: open => { if (!el.classList.contains("revealed")) room.style.clipPath = `path("${open}")`; },
      });
      keyBurst(el, cx, cy, w, h, 46, 1.45);
      actor.style.opacity = "";
      actor.animate([{ transform: "translateY(-18vh) scale(1.8) rotate(-14deg)", opacity: 0 }, { transform: "translateY(-8vh) scale(1.3) rotate(-6deg)", opacity: 1, offset: .5 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-in-out" });
      actor.querySelector("img").src = FACES.laugh;
      setTimeout(() => el.querySelectorAll(".rq-flash").forEach(n => n.remove()), 400);
    }, 830);
  }
  function playShower(el, mine, END, AIM, quick, done) {
    setTimeout(() => {                       // Chaz takes aim at the glass: you
      if (quick || !el.isConnected) return;
      const chaz = el.querySelector(".go-chaz");              // layout position: unaffected by his pop-in animation
      const x = chaz.offsetLeft + chaz.offsetWidth * PEE_FX, y = chaz.offsetTop + chaz.offsetHeight * PEE_FY;
      const w = Math.max(7, Math.min(13, chaz.offsetHeight * .03)), R = Math.max(40, Math.min(96, chaz.offsetHeight * .2));
      const head = el.querySelector(".go-head").getBoundingClientRect();        // right on the rookie's head
      const ix = head.left + head.width * .4, iy = head.top + head.height * .06, phone = innerWidth <= 520;
      el.insertAdjacentHTML("beforeend", toonPee(x, y, ix - x, iy - y, w, Math.max(45, Math.min(95, (ix - x) * .2)), phone ? "" : "PSSSHH!", R));
      const say = (cls, text, left, topPx) => { const b = document.createElement("b"); b.className = "go-say " + cls; b.textContent = text; b.style.left = left + "px"; b.style.top = topPx + "px"; el.appendChild(b); };
      say("chaz", "HOLD STILL, DUMBASS!", Math.max(8, chaz.offsetLeft + chaz.offsetWidth * .04), chaz.offsetTop - (phone ? 96 : 48));
      say("rookie", "@#$%&!!", phone ? innerWidth - 108 : head.right + R * 1.2, phone ? head.top - R * 2.3 : head.bottom);
      say("fart", "PFFRRT!", Math.max(4, chaz.offsetLeft + chaz.offsetWidth * .02), chaz.offsetTop + chaz.offsetHeight * .8);
      hiss((END - AIM) / 1000, 0, .2);
      for (let i = 0; i < 7; i++) setTimeout(() => {               // and the overspray hits the screen, clear of the rookie and the trash talk
        const wet = document.createElement("i"), right = i % 3 !== 2;
        wet.className = "go-wet";
        wet.style.left = ix + (right ? rand(190, 350) : -rand(110, 190)) + "px";
        wet.style.top = iy + (right ? rand(-110, 110) : rand(70, 170)) + "px";
        wet.style.setProperty("--s", rand(34, phone ? 66 : 108).toFixed(0) + "px");
        wet.innerHTML = toonSplat();
        el.appendChild(wet);
      }, 240 + i * 100);
    }, AIM);
    setTimeout(() => el.isConnected && document.body.classList.add("covered"), 120);
    setTimeout(() => {                       // build the TRY AGAIN wreck behind the screen, already landed, so the fade just reveals it
      if (mine !== tok) return;
      endSession();
      setFeedback("");                       // his Game Over bubble would sit on top of the buttons
      $("overlay").getAnimations({ subtree: true }).forEach(a => { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); });
    }, 140);
    setTimeout(() => { document.body.classList.remove("covered"); el.classList.add("out"); }, END - 140);
    setTimeout(done, END);                   // always clear the screen, even if the run was reset underneath it
  }

  // Chaz's parting gift: a cartoon piss prank all over your screen (streams from above, splats, drips, a rising puddle)
  function hazePrank(where, secs = 3.6) {
    const layer = document.createElement("div");
    layer.className = "piss";
    let html = "";
    for (let i = 0; i < 16; i++) html += `<i class="psplat" style="--x:${(Math.random() * 94 + 3).toFixed(0)}%;--y:${(Math.random() * 70 + 5).toFixed(0)}%;--s:${(40 + Math.random() * 90).toFixed(0)}px;--d:${(.4 + Math.random() * 2.6).toFixed(2)}s">${toonSplat()}</i>`;
    for (let i = 0; i < 12; i++) html += `<i class="pdrip" style="--x:${(Math.random() * 96 + 2).toFixed(0)}%;--y:${(Math.random() * 50).toFixed(0)}%;--d:${(.6 + Math.random() * 2.6).toFixed(2)}s"></i>`;
    html += `<i class="puddle"></i><span class="piss-tag">HAZED. LITERALLY.</span>`;
    layer.innerHTML = html;
    where.appendChild(layer);
    hiss(secs, .25);
  }
  // the meltdown finale: the same pee, but coming OUT of the screen. Thin where it leaves him, enormous by the time
  // it hits your glass, where it bursts, ripples and plasters the whole front of the screen
  function pissAtYou(layer, img, secs) {
    const W = innerWidth, H = innerHeight, m = Math.min(W, H), box = img.getBoundingClientRect(), glass = layer.querySelector(".piss");
    const o = [box.left + box.width * PEE_FX, box.top + box.height * PEE_FY], t = [W * .5 - Math.min(W * .26, 380), H * .79];
    const c1 = [o[0] + (t[0] - o[0]) * .22, o[1] + m * .03], c2 = [o[0] + (t[0] - o[0]) * .7, o[1] - m * .06];   // low and flat: from the hips, straight at you
    const at = u => [0, 1].map(k => (1 - u) ** 3 * o[k] + 3 * (1 - u) ** 2 * u * c1[k] + 3 * (1 - u) * u * u * c2[k] + u ** 3 * t[k]);
    const xy = p => `${p[0].toFixed(0)} ${p[1].toFixed(0)}`, R = m * .135, END = m * .14;
    const jet = phase => {                                    // a tapering, lumpy tube along the arc, plus its glint
      const left = [], right = [], glint = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26, p = at(u), q = at(Math.min(1, u + .01)), r = at(Math.max(0, u - .01));
        const len = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, n = [-(q[1] - r[1]) / len, (q[0] - r[0]) / len];
        const w = 4 + (END - 4) * u ** 1.7, side = s => w * (1 + .2 * Math.sin(u * 19 + phase + s) * u);
        left.push([p[0] + n[0] * side(0), p[1] + n[1] * side(0)]); right.push([p[0] - n[0] * side(2.4), p[1] - n[1] * side(2.4)]);
        if (i > 3) glint.push([p[0] + n[0] * w * .45, p[1] + n[1] * w * .45]);
      }
      return `<path class="tube" d="M${left.map(xy).join("L")}L${right.reverse().map(xy).join("L")}Z"/><path class="glint" d="M${glint.map(xy).join("L")}" stroke-width="${(END * .17).toFixed(1)}"/>`;
    };
    const around = (a, d) => xy([t[0] + Math.cos(a) * d * R, t[1] + Math.sin(a) * d * R * .8]);
    const crown = (reach, phase) => Array.from({ length: 13 }, (_, i) => { const a = i * .483 + phase, far = reach * (i % 2 ? 1.5 : 1.15); return `${i ? "" : `M${around(a - .24, .62)}`} Q${around(a - .09, far)} ${around(a, far + .08)} Q${around(a + .09, far)} ${around(a + .24, .62)}`; }).join(" ") + "Z";
    const rings = [0, 1, 2].map(i => `<ellipse class="ring" cx="${t[0].toFixed(0)}" cy="${t[1].toFixed(0)}" rx="${R.toFixed(0)}" ry="${(R * .7).toFixed(0)}" style="animation-delay:${(.24 + i * .17).toFixed(2)}s"/>`).join("");
    const origin = `transform-origin:${o[0].toFixed(0)}px ${o[1].toFixed(0)}px`, hit = `transform-origin:${t[0].toFixed(0)}px ${t[1].toFixed(0)}px`;
    layer.insertAdjacentHTML("beforeend", `<svg class="atyou" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="sweep" style="${origin}"><g class="shoot" style="${origin}">
      <g class="pose a">${jet(0)}</g><g class="pose b">${jet(2.1)}</g></g>
      <g class="splash" style="${hit}">${rings}<g class="crown" style="${hit}"><path d="${crown(1, 0)}"/><path class="mid" d="${crown(.66, .24)}"/><path class="core" d="${crown(.34, 0)}"/></g></g></g>
      <text x="${Math.max(m * .3, t[0] - R * .5).toFixed(0)}" y="${(t[1] - R * 1.45).toFixed(0)}" font-size="${(m * .13).toFixed(0)}" style="${hit}">SPLOOSH!!</text></svg>`);
    const svg = layer.lastElementChild;
    const piece = (cls, css) => { const d = document.createElement("i"); d.className = cls; d.style.cssText = css; glass.appendChild(d); return d; };
    let n = 0;
    const spray = setInterval(() => {                        // drops coming at your face, and wet slaps spreading over the glass
      if (!svg.isConnected || n > secs * 1000 / 90) return clearInterval(spray);
      const spread = Math.min(1, n++ / 12);
      for (let i = 0; i < 2; i++) {
        const a = rand(0, 6.28), d = rand(.35, .75) * m, size = rand(14, 30);
        const drop = piece("yfly", `left:${t[0]}px;top:${t[1]}px;width:${size}px;height:${size}px;rotate:${(a * 180 / Math.PI - 45).toFixed(0)}deg`);
        drop.animate([{ translate: "0 0", scale: .4 }, { translate: `${Math.cos(a) * d}px ${Math.sin(a) * d * .8 - m * .12}px`, scale: 2.4, offset: .7 }, { translate: `${Math.cos(a) * d * 1.25}px ${Math.sin(a) * d * .8 + m * .1}px`, scale: 3, opacity: 0 }], { duration: rand(380, 560), easing: "cubic-bezier(.2, .6, .5, 1)" }).onfinish = () => drop.remove();
      }
      const x = t[0] + rand(-1, 1) * W * (.12 + .5 * spread), y = Math.max(H * .27, t[1] - rand(-.18, .15 + .6 * spread) * H), s = rand(70, 120 + 110 * spread) * Math.max(.5, Math.min(1, W / 900));
      if (!(Math.abs(x - W / 2) < Math.min(W * .24, 260) && y < H * .66))                    // never over that face
        piece("psplat hit", `--x:${x}px;--y:${y}px;--s:${s.toFixed(0)}px;--d:0s`).innerHTML = toonSplat();
      if (n % 3 === 1) splatSnd(0, .05);
    }, 90);
    setTimeout(() => { thump(); jolt(layer, [{ translate: "0 0" }, { translate: "-12px 8px" }, { translate: "10px -6px" }, { translate: "0 0" }], { duration: 180, iterations: 3 }); }, 240);
  }
  // Chaz's arc: the same cartoon stream, from under his shirt hem. It follows him while he moves.
  function peeArc(container, anchor, secs, small = false, facing = 0) {
    if (!anchor || !container) return;
    const dir = facing || (Math.random() < .5 ? 1 : -1);
    const dx = dir * (small ? PEE_REACH : 320), dy = small ? PEE_DROP : 60;
    container.insertAdjacentHTML("beforeend", toonPee(0, 0, dx, dy, small ? 4.5 : 12, small ? 30 : 90, small ? "" : "PSSSHH!", small ? 19 : 76));
    const el = container.lastElementChild;
    const layer = container.querySelector(".piss");
    const end = Date.now() + secs * 1000;
    let lastSplat = 0;
    (function follow() {
      if (!el.isConnected) return;
      const r = anchor.getBoundingClientRect();
      if (r.width) {
        const x = r.left + r.width * (small && dir < 0 ? 1 - PEE_FX : PEE_FX), y = r.top + r.height * PEE_FY;   // roaming, he turns to face his aim
        if (el._x !== x || el._y !== y) { el._x = x; el._y = y; el.style.left = x + "px"; el.style.top = y + "px"; }
        if (layer && Date.now() - lastSplat > 160) {               // keep splatting around the impact point
          lastSplat = Date.now();
          const sp = document.createElement("i");
          sp.className = "psplat hit";
          sp.style.cssText = `--x:${x + dx + rand(-60, 60)}px;--y:${y + dy + rand(-60, 60)}px;--s:${rand(36, 90).toFixed(0)}px;--d:0s`;
          sp.innerHTML = toonSplat();
          layer.appendChild(sp);
        }
      }
      if (Date.now() < end) requestAnimationFrame(follow); else { el.classList.add("stop"); setTimeout(() => el.remove(), 350); }
    })();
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
  // The native list must never open. The <select> ignores the pointer (CSS), so presses land on its .pick
  // wrapper or <label>; cancelling the label's click stops the browser forwarding it to the select.
  const pickAt = t => t.closest?.("select") || t.closest?.(".pick, label")?.querySelector("select") || null;
  document.addEventListener("mousedown", e => {
    if (dd && dd.box.contains(e.target)) return;
    const sel = pickAt(e.target), same = dd && dd.sel === sel;
    closeMenu();
    if (!sel) return;
    e.preventDefault();                                        // no native popup, no stuck focus ring
    if (e.button === 0 && !same) openMenu(sel);
  }, true);
  document.addEventListener("click", e => { if (pickAt(e.target)) e.preventDefault(); }, true);
  window.addEventListener("scroll", e => { if (dd && !dd.box.contains(e.target)) closeMenu(); }, true);
  window.addEventListener("resize", closeMenu);
  window.addEventListener("blur", closeMenu);

  function onKey(e) {
    if (document.body.classList.contains("gameover")) return e.preventDefault();   // frantic mashing mustn't skip the wreck behind it
    if (dd) { e.preventDefault(); e.stopPropagation(); return menuKey(e); }
    if (e.target?.matches?.("select") && ["Enter", " ", "ArrowDown", "ArrowUp", "F4"].includes(e.key)) {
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
        else setFeedback(jab(TAUNTS), "bad", ["smug", "smug", "taunt", rnd(["taunt", "laugh"])][heat()]);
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
    const title = S.selfDestructed ? `<span class="ov-pre">You got</span> <span class="hz-word hz-mad">${S.punchedOut ? "SERVED." : "HAZED."}</span>` : !S.total ? "QUIT ALREADY?!" : S.peak >= 70 ? "TOTAL MELTDOWN" :
      acc === 1 ? "SUSPICIOUSLY CALM" : acc >= .8 ? "BARELY CONTAINED" : "RAGE QUIT";
    const summary = S.total ? `
      <div class="summary">
        <div><b>${S.score}</b><span>score</span></div>
        <div><b>${S.best}</b><span>best combo</span></div>
        <div><b>${S.right}/${S.total}</b><span>correct</span></div>
      </div>` : "";
    const why = S.selfDestructed
      ? `<p class="note hz-why">${S.punchedOut ? "hit chaz, get a drink" : "10 strikes · locker trashed"}</p>` : "";
    const newRec = [S.newHiScore && `score ${S.score}`, S.newHiCombo && `combo ${S.best}`].filter(Boolean);
    const recLine = newRec.length
      ? `<p class="new-rec">NEW RECORD! ${newRec.join(" · ")}</p>`
      : S.selfDestructed ? "" : `<p class="note">Record to beat: ${REC.score} pts · ${REC.combo} combo</p>`;
    const verdict = S.selfDestructed ? END_LINES.destruct : !S.total ? END_LINES.none :
      acc === 1 ? END_LINES.perfect : acc >= .8 ? END_LINES.good : END_LINES.bad;
    const verdictText = S.punchedOut ? "Hit me again. I dare you."
      : Array.isArray(verdict[0]) ? verdict[0][heat()] : verdict[0];
    showOverlay(title, why + chadSays(verdictText, S.punchedOut ? "psycho" : verdict[1]) + summary + recLine, S.selfDestructed ? "TRY AGAIN" : "INSERT COIN", true);
    if (S.selfDestructed) {
      $("overlay").classList.add("is-hazed"); thump(.15); thump(.3);
      $("overlay").classList.toggle("is-ko", !!S.punchedOut);          // laid out by Chaz, not hazed by the game
      const tape = $("overlay").querySelector(".caution") || document.querySelector("#card .caution");
      if (tape) tape.textContent = Array(4).fill("CAUTION · " + (S.punchedOut ? "SERVED" : "HAZED")).join(" · ").replace(/ · CAUTION · [^·]+$/, " · CAUTION");
    }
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
    $("overlay").classList.remove("is-hazed", "is-ko");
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
    // 0–0.9s: the game locker explodes into keycaps (three blasts), each one blowing holes through your screen
    // 0.9s: the locker gets flipped off the wall + RAGE QUIT! slams on
    // 1.3s: the whole screen shatters, the start screen already waiting behind it
    // 2.15s: the last pieces are gone
    const card = $("card"), r = card.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const layer = document.createElement("div");
    layer.id = "ragequit"; layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    document.body.classList.add("ragequitting");
    const screen = screenBreaker(layer), small = Math.min(innerWidth, innerHeight);
    const breakAt = (fx, fy, size) => screen.punch(innerWidth * fx + rand(-24, 24), innerHeight * fy + rand(-24, 24), small * size);
    const blast = (n, power) => keyBurst(layer, cx, cy, r.width, r.height, n, power);
    setFeedback("QUITTER! HAHAHA.", "bad", "laugh");
    const flash = document.createElement("i"); flash.className = "rq-flash"; layer.appendChild(flash);
    blast(28, 1); breakAt(.24, .34, .1); splatSnd(0, .06);
    setTimeout(() => { blast(22, 1.15); breakAt(.8, .6, .13); splatSnd(0, .06); }, 210);
    setTimeout(() => { blast(30, 1.3); breakAt(.72, .2, .12); breakAt(.2, .76, .14); splatSnd(0, .07); }, 420);
    // flip the locker off the wall and stamp it
    setTimeout(() => {
      card.classList.add("rq-flip");
      const st = document.createElement("div"); st.className = "rq-stamp"; st.textContent = "RAGE QUIT!";
      layer.appendChild(st);
      breakAt(.5, .88, .15); breakAt(.5, .12, .11);
      thump(); thump(.08); sndLaugh(.1);
    }, 900);
    // the screen gives way: reset behind the shards
    setTimeout(() => {
      readyScreen();
      card.classList.remove("rq-flip");
      document.body.classList.remove("ragequitting");
      layer.querySelectorAll(".rq-key, .rq-shock, .rq-flash").forEach(n => n.remove());
      layer.querySelector(".rq-stamp")?.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(60vh) rotate(24deg)", opacity: 0 }], { duration: 400, easing: "cubic-bezier(.5, 0, .9, .5)", fill: "forwards" });
      screen.shatter({ x: cx, y: cy });
      batSnd(0); whooshSnd(.02, .25, .09);
    }, 1300);
    setTimeout(() => { layer.remove(); quitting = false; }, 2150);
  }



  function readyScreen() {
    tok++;
    newSession();
    showOverlay(`<span class="ct-logo" aria-label="CHAZ-TRON 2000"><span class="ct-main">CHAZ-TRON</span><span class="ct-year">2000</span></span>`,   // machine nameplate up top, a red line under it
      "",
      "INSERT COIN");
  }

  function chadSays(text, face = "normal") {
    return `<div class="chad end"><img src="${FACES[face]}" alt="Chaz" class="chad-face talk" draggable="false" /><div class="bubble">${text}</div></div>`;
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
