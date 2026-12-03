// Pure helpers (no DOM / chrome APIs) so they can be unit-tested in Node.
const YTLD = (() => {
  const norm = (s) => (s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

  const NOISE = "official|lyric|lyrics|video|audio|visuali[sz]er|hd|hq|4k|mv|m\\/v|remaster(?:ed)?|music video|clip|explicit|full song|with lyrics";
  const BRACKETED = new RegExp("[\\(\\[（【][^\\)\\]）】]*(?:" + NOISE + ")[^\\)\\]）】]*[\\)\\]）】]", "gi");
  const LOOSE = /\b(?:official\s+(?:music\s+)?(?:video|audio)|lyrics?\s+video|music\s+video|visuali[sz]er)\b/gi;

  function stripFeat(s) {
    return s
      .replace(/\s*[\(\[]\s*(?:feat|ft|featuring)\.?\s[^\)\]]*[\)\]]/gi, "")
      .replace(/\s+(?:feat|ft|featuring)\.?\s.*$/i, "")
      .trim();
  }

  function cleanTitle(s) {
    return (s || "")
      .replace(BRACKETED, "")
      .replace(LOOSE, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s\-–—|]+|[\s\-–—|]+$/g, "")
      .trim();
  }

  function cleanChannel(s) {
    return (s || "")
      .replace(/\s*-\s*Topic$/i, "")
      .replace(/VEVO$/i, "")
      .replace(/\s*(?:official|music)$/i, "")
      .trim();
  }

  // Returns [{artist, track}] guesses, best first.
  function candidates(title, channel) {
    const t = cleanTitle(title);
    const ch = cleanChannel(channel);
    const out = [];
    const push = (artist, track) => {
      artist = stripFeat(artist || "").trim();
      track = stripFeat(track || "").trim();
      if (!track) return;
      if (!out.some((c) => norm(c.artist) === norm(artist) && norm(c.track) === norm(track))) out.push({ artist, track });
    };
    const parts = t.split(/\s+[-–—|]\s+/);
    if (parts.length >= 2) {
      push(parts[0], parts.slice(1).join(" - "));
      push(parts[1], parts[0]);
    }
    const q = t.match(/^(.+?)\s*["“「『](.+?)["”」』]/);
    if (q) push(q[1], q[2]);
    push(ch, t);
    push("", t);
    return out;
  }

  function parseLRC(text) {
    const out = [];
    for (const raw of (text || "").split(/\r?\n/)) {
      const re = /\[(\d+):(\d+(?:\.\d+)?)\]/g;
      const times = [];
      let m, last = 0;
      while ((m = re.exec(raw))) {
        times.push(+m[1] * 60 + +m[2]);
        last = re.lastIndex;
      }
      if (!times.length) continue;
      const txt = raw.slice(last).replace(/<\d+:\d+(?:\.\d+)?>/g, "").trim();
      for (const t of times) out.push({ t, text: txt });
    }
    out.sort((a, b) => a.t - b.t);
    return out;
  }

  // LRCLIB is line-synced only; estimate per-word timing for the karaoke fill.
  function addWordTiming(lines) {
    lines.forEach((L, i) => {
      const end = i + 1 < lines.length ? lines[i + 1].t : L.t + 5;
      const words = L.text.split(/\s+/).filter(Boolean);
      const chars = words.reduce((n, w) => n + w.length + 1, 0) || 1;
      const win = Math.min(Math.max(end - L.t - 0.1, 0.3), chars * 0.11 + 0.5);
      let acc = L.t;
      L.words = words.map((w) => {
        const d = ((w.length + 1) / chars) * win;
        const o = { w, s: acc, e: acc + d };
        acc += d;
        return o;
      });
      L.end = end;
    });
    return lines;
  }

  // Music videos are usually longer than the audio track (intros, skits, short films), so accept
  // lyrics when the video is up to 15 minutes longer, but only 25s shorter, than the track.
  // The closest duration wins, so the right version is still preferred.
  function pickBest(results, dur) {
    const ok = (results || []).filter((r) => r && r.syncedLyrics && !r.instrumental);
    if (!ok.length) return null;
    if (!dur) return ok[0];
    const scored = ok
      .map((r) => ({ r, d: dur - (r.duration || 0) }))
      .filter((x) => x.d >= -25 && x.d <= 900)
      .sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    return scored.length ? scored[0].r : null;
  }

  // Lyrics time = video time + offset. If the video is longer than the audio track,
  // assume the extra time is an intro and start lyrics later (negative offset).
  function guessOffset(videoDur, lyricDur) {
    const d = (videoDur || 0) - (lyricDur || 0);
    if (!lyricDur || d <= 4 || d > 150) return 0;
    return -Math.round(d * 2) / 2;
  }

  // Decide how to align lyrics to the video:
  //  none  - same length, no shift
  //  auto  - up to 150s longer: assume an intro and shift (estimate)
  //  needs - much longer: we cannot know where singing starts, hold lyrics until the user syncs
  function syncState(videoDur, lyricDur) {
    const d = (videoDur || 0) - (lyricDur || 0);
    if (!videoDur || !lyricDur || d <= 4) return { offset: 0, kind: "none" };
    if (d <= 150) return { offset: -Math.round(d * 2) / 2, kind: "auto" };
    return { offset: -(videoDur + 100), kind: "needs" };
  }


  /* ---------------- speech-based sync: match what was heard to the lyric lines ---------------- */
  const STOP = new Set("a an and the to of in on at is are was were be been it its i you he she we they me my your his her him them this that for with as but or so if not no do did oh yeah".split(" "));

  function tokens(s) {
    return (s || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}'\s]+/gu, " ")
      .split(/\s+/)
      .map((w) => w.replace(/^'+|'+$/g, ""))
      .filter(Boolean);
  }

  function lev1(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  const sameWord = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && lev1(a, b));

  function indexLines(lines) {
    const toks = lines.map((l) => tokens(l.text));
    const df = new Map();
    let n = 0;
    toks.forEach((t) => {
      if (!t.length) return;
      n++;
      new Set(t).forEach((w) => df.set(w, (df.get(w) || 0) + 1));
    });
    const weight = (w) => {
      const idf = Math.log(1 + n / (df.get(w) || 1));
      return STOP.has(w) ? 0.3 * idf : idf;
    };
    return { toks, weight, n };
  }

  // End time (in lyric time) of the word at index j of line li.
  function wordEnd(lines, idx, li, j) {
    const ln = lines[li];
    const n = idx.toks[li].length || 1;
    const win = ln.words && ln.words.length ? ln.words[ln.words.length - 1].e - ln.t : 2;
    return ln.t + ((j + 1) / n) * win;
  }

  // text: what the recogniser heard; tv: video time when it arrived; lat: how long after
  // the words were sung it arrived. Returns candidate offsets (lyric time = video time + offset).
  function matchHeard(text, lines, idx, tv, lat) {
    const ht = tokens(text);
    if (ht.length < 2) return { cands: [], key: "" };
    const found = [];
    for (let li = 0; li < lines.length; li++) {
      const lt = idx.toks[li];
      if (!lt.length) continue;
      let best = null;
      for (let a = 0; a < ht.length; a++) {
        for (let b = 0; b < lt.length; b++) {
          let k = 0, sc = 0;
          while (a + k < ht.length && b + k < lt.length && sameWord(ht[a + k], lt[b + k])) { sc += idx.weight(lt[b + k]); k++; }
          if (k >= 2 && (!best || sc > best.sc)) best = { sc, k, a, jEnd: b + k - 1, hEnd: a + k - 1, li };
        }
      }
      if (best) found.push(best);
    }
    if (!found.length) return { cands: [], key: "" };
    const top = Math.max(...found.map((f) => f.sc));
    if (top < 2.5) return { cands: [], key: "" };
    const keep = found.filter((f) => f.sc >= Math.max(2.5, top * 0.85));
    const key = ht.slice(keep[0].a, keep[0].hEnd + 1).join(" ");
    const cands = keep.map((f) => {
      const extra = ht.length - 1 - f.hEnd; // words heard after the matched run
      const spokenAt = tv - lat - extra * 0.35;
      return { li: f.li, score: f.sc, weight: f.sc / keep.length, offset: wordEnd(lines, idx, f.li, f.jEnd) - spokenAt };
    });
    return { cands, key };
  }

  // votes: [{offset, weight, key}] -> best cluster within +-2s of some vote
  function clusterVotes(votes) {
    let best = null;
    for (const v of votes) {
      const members = votes.filter((u) => Math.abs(u.offset - v.offset) <= 2);
      const weight = members.reduce((a, u) => a + u.weight, 0);
      if (!best || weight > best.weight) {
        const keys = new Set(members.map((u) => u.key));
        const mid = members.reduce((a, u) => a + u.offset * u.weight, 0) / weight;
        best = { offset: Math.round(mid * 10) / 10, weight, phrases: keys.size };
      }
    }
    return best;
  }

  function hiRes(url) {
    return (url || "").replace(/\/\d+x\d+(bb)?\.(jpg|png)$/i, "/600x600bb.jpg");
  }

  function matchItunes(results, track) {
    const nt = norm(track);
    for (const r of results || []) {
      const n = norm(r.trackName);
      if (n && nt && (n.includes(nt) || nt.includes(n))) return r;
    }
    return null;
  }

  return { norm, cleanTitle, cleanChannel, stripFeat, candidates, parseLRC, addWordTiming, pickBest, guessOffset, syncState, tokens, indexLines, matchHeard, clusterVotes, hiRes, matchItunes };
})();

if (typeof module !== "undefined") module.exports = YTLD;
