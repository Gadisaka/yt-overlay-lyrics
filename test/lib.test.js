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

console.log("all tests passed");
