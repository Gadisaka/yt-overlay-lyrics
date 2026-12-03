(() => {
  "use strict";
  if (window.__ytld) return;
  window.__ytld = true;

  const L = YTLD;
  const send = (msg) =>
    new Promise((res) => {
      try {
        chrome.runtime.sendMessage(msg, (r) => res(chrome.runtime.lastError ? { ok: false } : r || { ok: false }));
      } catch (_) {
        res({ ok: false });
      }
    });

  const S = {
    vid: null, token: 0, open: false, auto: true, pulse: false,
    lines: [], synced: true, plain: [], idx: -2, offset: 0, offsetKind: "none", lyricDur: 0, match: null, english: false, rec: null, stream: null,
    meta: { title: "", artist: "" }, found: false, color: "29,185,84",
    ac: null, an: null, buf: null, bass: 0, lastP: new WeakMap()
  };

  /* ------------------------------------------------------------------ UI */
  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box}
  .root{position:fixed;inset:0;z-index:2147483000;display:none;color:#fff;font-family:"Segoe UI",Roboto,"Noto Sans Ethiopic","Noto Sans",system-ui,sans-serif;overflow:hidden;background:#0b0b0e}
  .root.open{display:block;animation:fade .35s ease}
  @keyframes fade{from{opacity:0}to{opacity:1}}
  .bg{position:absolute;inset:-12%;background-size:cover;background-position:center;filter:blur(70px) saturate(1.5) brightness(.55);transform:scale(1.15);transition:background-image .6s}
  .orb{position:absolute;width:70vmax;height:70vmax;left:-20vmax;top:-10vmax;border-radius:50%;background:radial-gradient(circle,rgba(var(--c),.55),transparent 65%);animation:drift 14s ease-in-out infinite alternate;opacity:calc(.55 + var(--bass,0)*.45)}
  .orb.o2{left:auto;right:-25vmax;top:auto;bottom:-25vmax;animation-duration:19s;animation-direction:alternate-reverse}
  @keyframes drift{to{transform:translate(8vmax,6vmax) scale(1.15)}}
  .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.25),rgba(0,0,0,.35))}
  .close{position:absolute;top:18px;right:22px;z-index:5;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:20px;cursor:pointer;backdrop-filter:blur(8px)}
  .close:hover{background:rgba(255,255,255,.25)}
  .stage{position:relative;z-index:2;height:100%;display:grid;grid-template-columns:minmax(240px,34vw) 1fr;gap:5vw;padding:0 5vw;align-items:center}
  .left{display:flex;flex-direction:column;align-items:center;gap:18px;width:100%}
  .cover{width:min(100%,38vh,320px);aspect-ratio:1;border-radius:14px;overflow:hidden;box-shadow:0 22px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08);transform:scale(calc(1 + var(--bass,0)*.07));transition:transform .08s linear;background:#222}
  .cover img{width:100%;height:100%;object-fit:cover;display:block}
  .meta{text-align:center;width:min(100%,320px)}
  .meta h2{margin:0;font-size:20px;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .meta p{margin:6px 0 0;font-size:15px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ctrl{width:min(100%,320px);display:flex;align-items:center;gap:10px;font-size:12px;font-variant-numeric:tabular-nums}
  .ctrl button{border:0;background:#fff;color:#000;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:14px;flex:none}
  .bar{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.22);cursor:pointer;position:relative}
  .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#fff;width:0}
  .sync{font-size:12px;line-height:1.45;opacity:.72;text-align:center;width:min(100%,320px)}
  .sync button{border:0;background:none;color:#fff;text-decoration:underline;cursor:pointer;font-size:12px;padding:0 0 0 4px}
  .sync .sp{border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:5px 12px;margin:2px 0;display:inline-block;background:rgba(255,255,255,.12);text-decoration:none;font-weight:600}
  .sync .sp:hover{background:rgba(255,255,255,.28)}
  .sync small{opacity:.8}
  .tools{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:min(100%,320px)}
  .tools button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;font-size:12px;padding:5px 11px;cursor:pointer}
  .tools button.on{background:#fff;color:#000}
  .right{position:relative;height:100vh;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 82%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 82%,transparent)}
  .lines{position:absolute;left:0;right:0;top:0;padding:0 2vw;transition:transform .75s cubic-bezier(.22,.9,.28,1);will-change:transform}
  .line{padding:.32em 0;font-size:clamp(26px,3.3vw,54px);font-weight:800;line-height:1.18;letter-spacing:-.01em;cursor:pointer;transform-origin:left center;transform:scale(.7) translateY(0);opacity:.32;filter:blur(var(--b,2px));transition:transform .6s cubic-bezier(.22,1.2,.36,1),opacity .5s,filter .5s;transition-delay:calc(var(--d,0)*28ms)}
  .line:hover{opacity:.7}
  .line.active{transform:scale(1);opacity:1;filter:blur(0) drop-shadow(0 0 18px rgba(var(--c),.55));transition-delay:0s;animation:pop .55s cubic-bezier(.2,1.5,.4,1)}
  @keyframes pop{0%{transform:scale(.86) translateY(14px)}100%{transform:scale(1) translateY(0)}}
  .w{display:inline-block;margin-right:.26em;color:transparent;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(90deg,#fff calc(var(--p,0)*100%),rgba(255,255,255,.42) calc(var(--p,0)*100%));padding-bottom:.08em;transform:translateY(calc((1 - var(--p,0))*3px))}
  .line.active .w{transform:translateY(calc(var(--p,0)*-2px))}
  .gap{display:flex;gap:.35em;padding:.5em 0}
  .gap b{width:.5em;height:.5em;border-radius:50%;background:#fff;opacity:.35}
  .line.active .gap b{animation:dot 1.2s ease-in-out infinite}
  .line.active .gap b:nth-child(2){animation-delay:.2s}.line.active .gap b:nth-child(3){animation-delay:.4s}
  @keyframes dot{0%,100%{transform:translateY(0);opacity:.35}50%{transform:translateY(-.35em);opacity:1}}
  .right.plain{overflow:auto;-webkit-mask-image:none;mask-image:none}
  .right.plain .lines{position:relative;transform:none!important;padding:12vh 2vw}
  .right.plain .line{transform:none;opacity:.9;filter:none;font-size:clamp(20px,2.2vw,32px);font-weight:600;cursor:default}
  .status{position:absolute;inset:0;display:none;flex-direction:column;gap:14px;align-items:flex-start;justify-content:center;font-size:clamp(22px,2.4vw,36px);font-weight:700;padding:0 2vw}
  .status.show{display:flex}
  .status small{font-size:15px;font-weight:400;opacity:.7}
  .status form{display:flex;gap:8px}
  .status input{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:8px;padding:9px 12px;font-size:14px;width:min(380px,40vw);outline:0}
  .status button{background:#fff;color:#000;border:0;border-radius:8px;padding:9px 14px;font-size:14px;cursor:pointer}
  @media (max-width:760px){.stage{grid-template-columns:1fr;gap:0;padding:0 4vw}.left{display:none}}
  `;

  const host = document.createElement("div");
  host.id = "ytld-host";
  const sr = host.attachShadow({ mode: "open" });
  sr.innerHTML = `
    <style>${CSS}</style>
    <div class="root">
      <div class="bg"></div><div class="orb"></div><div class="orb o2"></div><div class="shade"></div>
      <button class="close" title="Close (Esc / Alt+L)">\u2715</button>
      <div class="stage">
        <div class="left">
          <div class="cover"><img alt=""></div>
          <div class="meta"><h2></h2><p></p></div>
          <div class="ctrl"><button class="pp">\u275A\u275A</button><span class="tc">0:00</span><div class="bar"><i></i></div><span class="td">0:00</span></div>
          <div class="sync"></div>
          <div class="tools">
            <button class="auto" title="Open automatically when lyrics are found">Auto-open</button>
            <button class="pulse" title="Cover reacts to the music (beta)">Pulse</button>
            <button class="offm" title="Lyrics earlier ( [ )">\u22120.5s</button>
            <button class="offp" title="Lyrics later ( ] )">+0.5s</button>
          </div>
        </div>
        <div class="right"><div class="lines"></div>
          <div class="status"></div></div>
      </div>
    </div>`;
  const $ = (s) => sr.querySelector(s);
  const root = $(".root"), bgEl = $(".bg"), coverImg = $(".cover img"), h2 = $(".meta h2"), pArtist = $(".meta p");
  const right = $(".right"), linesEl = $(".lines"), status = $(".status");
  const ppBtn = $(".pp"), tc = $(".tc"), td = $(".td"), bar = $(".bar"), barFill = $(".bar i");
  const syncEl = $(".sync"), autoBtn = $(".auto"), pulseBtn = $(".pulse"), offBtn = [$(".offm"), $(".offp")];
  document.documentElement.appendChild(host);

  document.addEventListener("fullscreenchange", () => (document.fullscreenElement || document.documentElement).appendChild(host));

  /* ------------------------------------------------------------ helpers */
  const video = () => document.querySelector("video.html5-main-video") || document.querySelector("video");
  const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
  const vidFromUrl = () => (location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null);
  const adShowing = () => !!document.querySelector(".html5-video-player.ad-showing");

  function setColor(rgb) {
    S.color = rgb;
    root.style.setProperty("--c", rgb);
  }

  function dominantColor(dataUrl) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = c.height = 24;
          const x = c.getContext("2d");
          x.drawImage(im, 0, 0, 24, 24);
          const d = x.getImageData(0, 0, 24, 24).data;
          let r = 0, g = 0, b = 0, w = 0;
          for (let i = 0; i < d.length; i += 4) {
            const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
            const wt = 0.1 + (mx - mn) / 255 + (mx > 40 ? 0.3 : 0);
            r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
          }
          res(`${Math.round(r / w)},${Math.round(g / w)},${Math.round(b / w)}`);
        } catch (_) { res(null); }
      };
      im.onerror = () => res(null);
      im.src = dataUrl;
    });
  }

  /* ------------------------------------------------------- timing / sync */
  const fmtOff = (o) => (o > 0 ? "+" : o < 0 ? "\u2212" : "") + Math.abs(o).toFixed(1) + "s";
  const offKey = () => "off:" + S.vid;
  function storeGet(key) {
    return new Promise((res) => {
      try { chrome.storage.local.get({ [key]: null }, (o) => res(o[key])); } catch (_) { res(null); }
    });
  }
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  function speechLine() {
    if (!S.english) return "";
    const a = SPEECH.avail;
    if (S.offsetKind === "smart") return `Smart sync: ${S.rec ? "listening" : "locked"}${SPEECH.heard ? ` (heard \u201C${esc(SPEECH.heard.slice(0, 40))}\u201D)` : ""}.`;
    if (a === "available") return S.rec ? "Listening to sync the lyrics\u2026" : "Smart sync starts when the video plays.";
    if (a === "downloadable") return '<button class="sp">Turn on smart sync</button> <small>(one-time on-device speech pack download)</small>';
    if (a === "downloading") return "Downloading the on-device speech pack\u2026";
    return "";
  }
  function updateSyncInfo() {
    const vd = (video() && video().duration) || 0;
    const extra = vd - S.lyricDur;
    const manual = ' <button class="sn" title="Press when the vocals begin (S)">Sync manually</button>';
    const sp = speechLine();
    let html;
    if (S.offsetKind === "needs") {
      const m = Math.floor(extra / 60), sec = Math.round(extra % 60);
      html = `This video is ${m}:${String(sec).padStart(2, "0")} longer than the song. ` + (sp || "Play to where the singing starts, then use Sync manually.") + manual;
    } else if (S.offsetKind === "smart") html = sp + ' <button class="rs">Reset</button>' + manual;
    else if (S.offsetKind === "saved") html = `Sync ${fmtOff(S.offset)} saved for this video. <button class="rs">Reset</button>` + manual;
    else if (S.offsetKind === "auto") html = `Auto-aligned ${fmtOff(S.offset)} (estimate). ` + sp + manual;
    else html = "Out of sync? " + (sp || "Right-click the line being sung.") + manual;
    syncEl.innerHTML = S.found ? html : "";
    const q = (s) => syncEl.querySelector(s);
    if (q(".rs")) q(".rs").addEventListener("click", resetSync);
    if (q(".sn")) q(".sn").addEventListener("click", singingNow);
    if (q(".sp")) q(".sp").addEventListener("click", installSpeech);
  }
  function singingNow() {
    const v = video();
    const first = S.lines.find((l) => l.text);
    if (!v || !first) return;
    setOffset(first.t - v.currentTime); // the first lyric line is being sung right now
  }
  function persist(o, src) {
    try { chrome.storage.local.set({ [offKey()]: { o, src } }); } catch (_) {}
  }
  function setOffset(o) {
    S.offset = Math.round(o * 10) / 10;
    S.offsetKind = "saved"; // set by the user: smart sync stays out of the way
    S.idx = -2;
    persist(S.offset, "user");
    updateSyncInfo();
  }
  function resetSync() {
    try { chrome.storage.local.remove(offKey()); } catch (_) {}
    const vd = (video() && video().duration) || 0;
    const g = L.syncState(vd, S.lyricDur);
    S.offset = g.offset;
    S.offsetKind = g.kind;
    S.idx = -2;
    SPEECH.votes = new Map(); SPEECH.dis = []; SPEECH.heard = "";
    updateSyncInfo();
  }

  /* ------------------------------------- smart sync: on-device speech recognition */
  // Chrome's built-in recogniser listens to the video's audio on this computer only
  // (processLocally), we match what it hears to the lyric lines and vote on the offset.
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SPEECH = { avail: null, lastStart: 0, fails: 0, votes: new Map(), dis: [], heard: "", lastAt: 0 };

  async function checkSpeech() {
    if (!SRC || typeof SRC.available !== "function" || !("processLocally" in SRC.prototype)) { SPEECH.avail = "unsupported"; return; }
    try { SPEECH.avail = await SRC.available({ langs: ["en-US"], processLocally: true }); } catch (_) { SPEECH.avail = "unsupported"; }
    updateSyncInfo();
  }
  function installSpeech() { // must run inside a click (user gesture)
    SPEECH.avail = "downloading";
    updateSyncInfo();
    try { SRC.install({ langs: ["en-US"], processLocally: true }).then(checkSpeech, checkSpeech); } catch (_) { checkSpeech(); }
    const iv = setInterval(async () => { await checkSpeech(); if (SPEECH.avail !== "downloading") clearInterval(iv); }, 3000);
  }

  const wantsSpeech = () => S.found && S.synced && S.open && S.english && ["auto", "needs", "smart"].includes(S.offsetKind);
  function speechTick() {
    const v = video();
    const want = wantsSpeech() && v && !v.paused && !document.hidden && !adShowing() && SPEECH.avail === "available";
    if (want && !S.rec && Date.now() - SPEECH.lastStart > 2000 && SPEECH.fails < 8) startRec();
    if (!want && S.rec) stopRec();
  }
  function startRec() {
    const v = video();
    let track;
    try { S.stream = S.stream || v.captureStream(); track = S.stream.getAudioTracks()[0]; } catch (_) {}
    SPEECH.lastStart = Date.now();
    if (!track) { SPEECH.fails++; return; }
    const r = new SRC();
    r.lang = "en-US"; r.processLocally = true; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) onHeard(e.results[i][0].transcript, e.results[i].isFinal); };
    r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") SPEECH.fails++; };
    r.onend = () => { if (S.rec === r) { S.rec = null; updateSyncInfo(); } };
    try { r.start(track); S.rec = r; updateSyncInfo(); } catch (_) { SPEECH.fails++; }
  }
  function stopRec() {
    const r = S.rec;
    S.rec = null;
    try { r && r.stop(); } catch (_) {}
    updateSyncInfo();
  }

  function onHeard(text, final) {
    const v = video();
    const clean = (text || "").trim();
    if (!v || !clean || !S.match) return;
    const tv = v.currentTime;
    if (!final) {
      if (L.tokens(clean).length < 3) return;
      const now = Date.now();
      if (now - SPEECH.lastAt < 600) return; // throttle interim results
      SPEECH.lastAt = now;
    }
    const m = L.matchHeard(clean, S.lines, S.match, tv, final ? 1.2 : 0.6);
    if (!m.cands.length) return;
    const bucket = m.key + "@" + Math.floor(tv / 8);
    if (S.offsetKind === "smart") trackHeard(m, bucket, clean, tv);
    else lockHeard(m, bucket, clean, tv);
  }
  function lockHeard(m, bucket, heard, tv) {
    SPEECH.votes.set(bucket, m.cands.map((c) => ({ offset: c.offset, weight: c.weight, key: m.key })));
    if (SPEECH.votes.size > 40) SPEECH.votes.delete(SPEECH.votes.keys().next().value);
    const cl = L.clusterVotes([...SPEECH.votes.values()].flat());
    if (cl && (cl.weight >= 4 || (cl.phrases >= 2 && cl.weight >= 2.5))) smartLock(cl.offset, heard);
  }
  function smartLock(o, heard) {
    S.offset = Math.round(o * 10) / 10;
    S.offsetKind = "smart";
    S.idx = -2;
    SPEECH.heard = heard;
    SPEECH.dis = [];
    persist(S.offset, "smart");
    updateSyncInfo();
  }
  // after a lock we keep listening, so edits in films and drift get corrected
  function trackHeard(m, bucket, heard, tv) {
    const near = m.cands.filter((c) => Math.abs(c.offset - S.offset) <= 2.5);
    if (near.length) {
      const c = near.reduce((a, b) => (Math.abs(a.offset - S.offset) <= Math.abs(b.offset - S.offset) ? a : b));
      const d = c.offset - S.offset;
      if (Math.abs(d) >= 0.6) { S.offset = Math.round((S.offset + d * 0.35) * 10) / 10; persist(S.offset, "smart"); }
      SPEECH.dis = [];
      return;
    }
    const strong = m.cands.filter((c) => c.weight >= 4);
    if (!strong.length) return;
    const c = strong[0];
    SPEECH.dis = SPEECH.dis.filter((d) => tv - d.tv < 60 && Math.abs(d.offset - c.offset) <= 2.5 && d.bucket !== bucket);
    SPEECH.dis.push({ offset: c.offset, tv, bucket });
    if (c.weight >= 8 || SPEECH.dis.length >= 2) smartLock(c.offset, heard);
  }

  /* ---------------------------------------------------------- data fetch */
  const lr = (qs) => send({ type: "json", url: "https://lrclib.net/api/search?" + new URLSearchParams(qs) });

  async function findLyrics(cands, dur, token) {
    const tried = new Set();
    for (const c of cands) {
      const queries = [];
      if (c.artist) queries.push({ track_name: c.track, artist_name: c.artist });
      queries.push({ q: `${c.artist} ${c.track}`.trim() });
      for (const q of queries) {
        const key = JSON.stringify(q);
        if (tried.has(key)) continue;
        tried.add(key);
        const r = await lr(q);
        if (token !== S.token) return null;
        const best = r.ok ? L.pickBest(r.data, dur) : null;
        if (best) return { best, cand: c };
      }
    }
    return null;
  }

  async function findCover(cand, vid) {
    const tries = [];
    const it = await send({ type: "json", url: "https://itunes.apple.com/search?" + new URLSearchParams({ term: `${cand.artist} ${cand.track}`.trim(), entity: "song", limit: "6" }) });
    if (it.ok) {
      const m = L.matchItunes(it.data.results, cand.track);
      if (m && m.artworkUrl100) tries.push(L.hiRes(m.artworkUrl100));
    }
    tries.push(`https://i.ytimg.com/vi/${vid}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`);
    for (const url of tries) {
      const r = await send({ type: "image", url });
      if (r.ok) return r.dataUrl;
    }
    return null;
  }

  async function waitDuration() {
    for (let i = 0; i < 40; i++) {
      const v = video();
      if (v && isFinite(v.duration) && v.duration > 1 && !adShowing()) return v.duration;
      await new Promise((r) => setTimeout(r, 250));
    }
    return 0;
  }

  /* ------------------------------------------------------------ rendering */
  function showStatus(html) {
    status.innerHTML = html;
    status.classList.add("show");
    linesEl.style.visibility = "hidden";
  }
  function hideStatus() {
    status.classList.remove("show");
    linesEl.style.visibility = "";
  }

  function searchForm(msg) {
    showStatus(`<div>${msg}</div><small>Try searching manually:</small>
      <form><input placeholder="Artist - Song title"><button>Search</button></form>`);
    status.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = status.querySelector("input").value.trim();
      if (!v) return;
      const parts = v.split(/\s+[-\u2013\u2014]\s+/);
      const cands = parts.length >= 2 ? [{ artist: parts[0], track: parts.slice(1).join(" - ") }, { artist: parts[1], track: parts[0] }] : [{ artist: "", track: v }];
      loadLyrics(cands, ++S.token, true);
    });
  }

  function buildLines() {
    linesEl.textContent = "";
    S.idx = -2;
    right.classList.toggle("plain", !S.synced);
    right.scrollTop = 0;
    linesEl.style.transform = "";
    const src = S.synced ? S.lines : S.plain;
    src.forEach((ln, i) => {
      const el = document.createElement("div");
      el.className = "line";
      if (!ln.text) {
        el.innerHTML = '<div class="gap"><b></b><b></b><b></b></div>';
      } else if (S.synced) {
        ln.words.forEach((w) => {
          const s = document.createElement("span");
          s.className = "w";
          s.textContent = w.w;
          w.el = s;
          el.appendChild(s);
        });
      } else {
        el.textContent = ln.text;
      }
      if (S.synced) {
        el.addEventListener("click", () => { const v = video(); if (v && S.offsetKind !== "needs") v.currentTime = Math.max(0, ln.t - S.offset); });
        if (ln.text) el.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          const v = video();
          if (!v) return;
          setOffset(Math.round((ln.t - v.currentTime) * 10) / 10); // this line is being sung right now
        });
      }
      ln.el = el;
      linesEl.appendChild(el);
    });
    if (!S.synced) linesEl.querySelectorAll(".w").forEach((w) => w.style.setProperty("--p", 1));
  }

  function setActive(idx) {
    S.idx = idx;
    S.lines.forEach((ln, i) => {
      const d = Math.abs(i - idx);
      ln.el.classList.toggle("active", i === idx);
      ln.el.style.setProperty("--d", Math.min(d, 8));
      ln.el.style.setProperty("--b", Math.min(d, 4) * 0.9 + "px");
      if (i !== idx && ln.words) {
        const p = i < idx ? 1 : 0;
        ln.words.forEach((w) => { w.el.style.setProperty("--p", p); S.lastP.set(w.el, p); });
      }
    });
    const el = idx >= 0 ? S.lines[idx].el : null;
    const h = right.clientHeight;
    const y = el ? el.offsetTop + el.offsetHeight / 2 - h * 0.4 : 0;
    linesEl.style.transform = `translateY(${-Math.max(0, y)}px)`;
  }

  function findIdx(t) {
    const a = S.lines;
    let lo = 0, hi = a.length - 1, r = -1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (a[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1;
    }
    return r;
  }

  function tick() {
    requestAnimationFrame(tick);
    if (!S.open) return;
    const v = video();
    if (!v) return;
    // mini player UI
    tc.textContent = fmt(v.currentTime);
    td.textContent = fmt(v.duration);
    barFill.style.width = (v.duration ? (v.currentTime / v.duration) * 100 : 0) + "%";
    ppBtn.textContent = v.paused ? "\u25B6" : "\u275A\u275A";
    // beat pulse
    if (S.pulse && S.an) {
      S.an.getByteFrequencyData(S.buf);
      let sum = 0;
      for (let i = 1; i < 7; i++) sum += S.buf[i];
      const raw = Math.pow(sum / 6 / 255, 2.2);
      S.bass += (raw - S.bass) * (raw > S.bass ? 0.6 : 0.15);
      root.style.setProperty("--bass", S.bass.toFixed(3));
    }
    if (!S.found || !S.synced || adShowing()) return;
    const t = v.currentTime + S.offset;
    const idx = findIdx(t);
    if (idx !== S.idx) setActive(idx);
    if (idx >= 0) {
      for (const w of S.lines[idx].words || []) {
        const p = Math.max(0, Math.min(1, (t - w.s) / Math.max(0.05, w.e - w.s)));
        const q = Math.round(p * 100) / 100;
        if (S.lastP.get(w.el) !== q) { w.el.style.setProperty("--p", q); S.lastP.set(w.el, q); }
      }
    }
  }

  /* ------------------------------------------------------------- loading */
  function applyMeta(cand) {
    h2.textContent = cand.track || S.meta.title;
    pArtist.textContent = cand.artist || S.meta.artist;
  }

  async function loadLyrics(cands, token, manual) {
    showStatus("Searching lyrics\u2026");
    S.found = false;
    updateToggle();
    const dur = (video() && video().duration) || 0;
    const res = await findLyrics(cands, manual ? 0 : dur, token);
    if (token !== S.token) return;
    if (!res) {
      searchForm("No synced lyrics found");
      return;
    }
    const { best, cand } = res;
    const lines = L.addWordTiming(L.parseLRC(best.syncedLyrics));
    if (!lines.length) { searchForm("No synced lyrics found"); return; }
    S.synced = true;
    S.lines = lines;
    S.found = true;
    S.lyricDur = best.duration || 0;
    S.match = L.indexLines(lines);
    const letters = lines.map((l) => l.text).join(" ").match(/\p{L}/gu) || [];
    S.english = letters.length > 20 && letters.filter((ch) => /[a-z]/i.test(ch)).length / letters.length >= 0.9;
    SPEECH.votes = new Map(); SPEECH.dis = []; SPEECH.heard = "";
    const saved = await storeGet("off:" + S.vid);
    if (token !== S.token) return;
    if (typeof saved === "number") { S.offset = saved; S.offsetKind = "saved"; }
    else if (saved && typeof saved.o === "number") { S.offset = saved.o; S.offsetKind = saved.src === "smart" ? "smart" : "saved"; }
    else {
      const g = L.syncState((video() && video().duration) || dur, S.lyricDur);
      S.offset = g.offset;
      S.offsetKind = g.kind;
    }
    updateSyncInfo();
    applyMeta({ track: best.trackName || cand.track, artist: best.artistName || cand.artist });
    buildLines();
    hideStatus();
    updateToggle();
    findCover({ artist: best.artistName || cand.artist, track: best.trackName || cand.track }, S.vid).then(async (url) => {
      if (token !== S.token || !url) return;
      coverImg.src = url;
      bgEl.style.backgroundImage = `url(${url})`;
      const c = await dominantColor(url);
      if (c && token === S.token) setColor(c);
    });
    if (S.auto && !S.open) openOverlay();
  }

  async function onVideo(vid) {
    const token = ++S.token;
    S.vid = vid;
    S.found = false;
    S.lines = [];
    S.english = false;
    stopRec();
    linesEl.textContent = "";
    coverImg.removeAttribute("src");
    bgEl.style.backgroundImage = "";
    updateToggle();
    let title = "", channel = "";
    try {
      const r = await fetch(`/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + vid)}&format=json`);
      const j = await r.json();
      title = j.title; channel = j.author_name;
    } catch (_) {
      title = document.title.replace(/ - YouTube$/, "");
    }
    if (token !== S.token) return;
    const cands = L.candidates(title, channel);
    S.meta = { title: L.cleanTitle(title), artist: L.cleanChannel(channel) };
    applyMeta({ track: cands[0] ? cands[0].track : S.meta.title, artist: cands[0] ? cands[0].artist || S.meta.artist : S.meta.artist });
    const dur = await waitDuration();
    if (token !== S.token) return;
    // Cover from the thumbnail right away, replaced by iTunes art if found later.
    send({ type: "image", url: `https://i.ytimg.com/vi/${vid}/maxresdefault.jpg` }).then((r) => {
      if (token === S.token && r.ok && !S.found) { coverImg.src = r.dataUrl; bgEl.style.backgroundImage = `url(${r.dataUrl})`; }
    });
    await loadLyrics(cands, token, false);
  }

  /* ------------------------------------------------------------- controls */
  function openOverlay() {
    S.open = true;
    root.classList.add("open");
    if (!S.found && !status.classList.contains("show")) searchForm("No synced lyrics found");
    S.idx = -2; // force re-centering on the current line at the next frame
    updateToggle();
  }
  function closeOverlay() {
    S.open = false;
    root.classList.remove("open");
    updateToggle();
  }
  const toggle = () => (S.open ? closeOverlay() : openOverlay());

  $(".close").addEventListener("click", closeOverlay);
  ppBtn.addEventListener("click", () => { const v = video(); if (v) v.paused ? v.play() : v.pause(); });
  bar.addEventListener("click", (e) => {
    const v = video();
    if (!v) return;
    const r = bar.getBoundingClientRect();
    v.currentTime = ((e.clientX - r.left) / r.width) * v.duration;
  });
  const nudge = (d) => setOffset(S.offset + d);
  offBtn[0].addEventListener("click", (e) => nudge(e.shiftKey ? -5 : -0.5));
  offBtn[1].addEventListener("click", (e) => nudge(e.shiftKey ? 5 : 0.5));
  function syncAutoBtn() { autoBtn.classList.toggle("on", S.auto); pulseBtn.classList.toggle("on", S.pulse); }
  autoBtn.addEventListener("click", () => { S.auto = !S.auto; try { chrome.storage.local.set({ auto: S.auto }); } catch (_) {} syncAutoBtn(); });
  pulseBtn.addEventListener("click", () => {
    if (S.pulse) { S.pulse = false; root.style.setProperty("--bass", 0); syncAutoBtn(); return; }
    const v = video();
    if (!v) return;
    try {
      if (!S.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = new AC();
        const src = ac.createMediaElementSource(v);
        const an = ac.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        an.connect(ac.destination);
        S.ac = ac; S.an = an; S.buf = new Uint8Array(an.frequencyBinCount);
      }
      S.ac.resume();
      S.pulse = true;
    } catch (_) { S.pulse = false; }
    syncAutoBtn();
  });

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const typing = /INPUT|TEXTAREA/.test(tag) || (e.target && e.target.isContentEditable);
    if (e.altKey && e.key.toLowerCase() === "l") { e.preventDefault(); toggle(); return; }
    if (typing || !S.open) return;
    if (e.key === "Escape") closeOverlay();
    else if (e.key === "[") nudge(-0.5);
    else if (e.key === "]") nudge(0.5);
    else if (e.key === "s" || e.key === "S") singingNow();
    else if (e.key === "{") nudge(-5);
    else if (e.key === "}") nudge(5);
  }, true);

  /* ------------------------------------------------- toggle button in player */
  let btn = null;
  function updateToggle() {
    if (!btn) return;
    btn.style.opacity = S.found ? "1" : "0.55";
    btn.style.color = S.open ? "rgb(" + S.color + ")" : "";
  }
  function ensureButton() {
    const bar = document.querySelector(".ytp-right-controls");
    if (!bar || (btn && bar.contains(btn))) return;
    btn = document.createElement("button");
    btn.className = "ytp-button";
    btn.title = "Dancing lyrics (Alt+L)";
    btn.style.cssText = "display:inline-flex;align-items:center;justify-content:center;width:48px;color:#fff";
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
    btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
    bar.insertBefore(btn, bar.firstChild);
    updateToggle();
  }

  /* ------------------------------------------------------------------ boot */
  try {
    chrome.storage.local.get({ auto: true }, (o) => { S.auto = !!o.auto; syncAutoBtn(); });
  } catch (_) {}
  syncAutoBtn();
  checkSpeech();
  setInterval(speechTick, 1000);
  requestAnimationFrame(tick);
  setInterval(() => {
    ensureButton();
    const vid = vidFromUrl();
    if (vid !== S.vid) {
      if (!vid) { S.vid = null; S.token++; closeOverlay(); return; }
      onVideo(vid);
    }
  }, 700);
})();
