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
assert.strictEqual(L.pickBest([{ syncedLyrics: "x", duration: 100 }], 230), null);

// iTunes helpers
assert.ok(L.hiRes("https://a.mzstatic.com/x/100x100bb.jpg").endsWith("600x600bb.jpg"));
assert.ok(L.matchItunes([{ trackName: "Blinding Lights" }], "Blinding Lights"));

console.log("all tests passed");
