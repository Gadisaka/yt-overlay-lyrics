const assert = require("assert");
const L = require("../lib.js");

// title parsing
assert.deepStrictEqual(L.candidates("Artist - Song (Official Music Video) ft. Guest", "ArtistVEVO")[0], { artist: "Artist", track: "Song" });
assert.deepStrictEqual(L.candidates("The Weeknd - Blinding Lights (Official Audio)", "TheWeekndVEVO")[0], { artist: "The Weeknd", track: "Blinding Lights" });
assert.deepStrictEqual(L.candidates('Tame Impala "The Less I Know The Better" [Official Video]', "Tame Impala")[0], { artist: "Tame Impala", track: "The Less I Know The Better" });
assert.strictEqual(L.cleanChannel("Some Artist - Topic"), "Some Artist");

// non-Latin titles survive
assert.strictEqual(L.candidates("ሙዚቃ | ዘፋኝ", "x")[0].artist, "ሙዚቃ");

// LRC parsing + word timing
const lines = L.addWordTiming(L.parseLRC("[ar:x]\n[00:12.50]Hello world again\n[00:16.00]\n[00:20.1][00:30.0]Chorus line"));
assert.strictEqual(lines.length, 4);
assert.strictEqual(lines[0].words.length, 3);
assert.ok(lines[0].words[2].e <= 16);
assert.strictEqual(lines[1].text, "");

// best match by duration
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 200 }, { syncedLyrics: "y", duration: 231 }], 230).duration, 231);
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 50 }], 1000), null);
// music video 60s longer than the audio track is still accepted; a much shorter video is not
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 200 }], 260).duration, 200);
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 300 }], 200), null);

// auto-alignment: extra video time is assumed to be an intro
assert.strictEqual(L.guessOffset(230, 200), -30);
assert.strictEqual(L.guessOffset(201, 200), 0);     // basically the same length
assert.strictEqual(L.guessOffset(500, 200), 0);     // too different to guess
assert.strictEqual(L.guessOffset(212.3, 200), -12.5);

// a ~5 minute longer video (e.g. a short film) is still matched, but sync is left for the user
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 258 }, { syncedLyrics: "y", duration: 260 }], 556).duration, 260);
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 258 }], 1500), null);
assert.deepStrictEqual(L.syncState(230, 200), { offset: -30, kind: "auto" });
assert.deepStrictEqual(L.syncState(200, 200), { offset: 0, kind: "none" });
assert.strictEqual(L.syncState(556, 258).kind, "needs");
assert.ok(L.syncState(556, 258).offset < -556);

// iTunes helpers
assert.ok(L.hiRes("https://a.mzstatic.com/x/100x100bb.jpg").endsWith("600x600bb.jpg"));
assert.ok(L.matchItunes([{ trackName: "Blinding Lights" }], "Blinding Lights"));

// ---- speech-based sync, using a real transcript captured from Chrome on the Smooth Criminal film ----
const lrc = [
  [43.15, "So she ran into the bedroom, she was struck down"], [46.05, "It was her doom"],
  [47.15, "Annie, are you okay?"], [48.35, "So, Annie, are you okay? Are you okay, Annie?"],
  [51.28, "Annie, are you okay?"], [52.32, "So, Annie, are you okay? Are you okay, Annie?"],
  [55.32, "Annie, are you okay?"], [56.63, "So, Annie, are you okay? Are you okay, Annie?"],
  [59.38, "Annie, are you okay?"], [60.53, "So, Annie, are you okay? Are you okay, Annie?"],
  [63.7, "Annie, are you okay?"], [65.12, "Will you tell us that you're okay?"],
  [67.83, "There's a sound at the window"], [69.28, "Then he struck you, a crescendo, Annie"],
  [71.87, "He came into your apartment"], [73.35, "Left the bloodstains on the carpet"],
  [75.69, "And then you ran into the bedroom"], [77.43, "You were struck down"], [78.47, "It was your doom"],
].map(([t, text]) => ({ t, text }));
const sl = L.addWordTiming(lrc);
const ix = L.indexLines(sl);
// chrome heard "To the bedroom" (final) at video time 106.8 -> true offset is about -60
const m1 = L.matchHeard("To the bedroom", sl, ix, 106.8, 1.2);
assert.ok(m1.cands.length >= 1 && m1.cands.length <= 2, "bedroom should match one or two lines");
assert.ok(m1.cands.some((c) => Math.abs(c.offset + 60) < 3), "bedroom offset near -60, got " + JSON.stringify(m1.cands));
// film dialogue that is not in the lyrics must not match
assert.strictEqual(L.matchHeard("Hey wait a minute", sl, ix, 146.7, 1.2).cands.length, 0);
assert.strictEqual(L.matchHeard("I'm moving right now", sl, ix, 151.6, 1.2).cands.length, 0);
// a lone, vague phrase is not enough to lock; two distinct phrases that agree are
const vote = (m) => m.cands.map((c) => ({ offset: c.offset, weight: c.weight, key: m.key }));
const v1 = vote(m1);
const m2 = L.matchHeard("left the bloodstains on the carpet", sl, ix, 73.35 + 60 + 1.2 + 1.5, 1.2);
const lock = L.clusterVotes([...v1, ...vote(m2)]);
assert.ok(lock.phrases >= 2 && Math.abs(lock.offset + 60) < 3, "two phrases agree near -60, got " + JSON.stringify(lock));
// ambiguous chorus alone gives little weight per candidate
const m3 = L.matchHeard("Annie are you okay", sl, ix, 118.3, 1.2);
assert.ok(m3.cands.every((c) => c.weight < 1.2));
// one-letter mis-hearing of a long word still matches
assert.ok(L.matchHeard("there's a sound at the windows", sl, ix, 130, 1.2).cands.length >= 1);

console.log("all tests passed");
