// Fetch proxy: content scripts are subject to page CORS, the service worker is not.
const ALLOWED = [
  /^https:\/\/lrclib\.net\//,
  /^https:\/\/itunes\.apple\.com\//,
  /^https:\/\/[a-z0-9-]+\.mzstatic\.com\//,
  /^https:\/\/i\.ytimg\.com\//
];

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  (async () => {
    try {
      if (!msg || !ALLOWED.some((re) => re.test(msg.url || ""))) {
        return send({ ok: false, error: "blocked url" });
      }
      const r = await fetch(msg.url, { headers: msg.type === "json" ? { "Lrclib-Client": "yt-dancing-lyrics v0.1" } : {} });
      if (!r.ok) return send({ ok: false, status: r.status });
      if (msg.type === "json") return send({ ok: true, data: await r.json() });
      if (msg.type === "image") {
        const type = r.headers.get("content-type") || "image/jpeg";
        return send({ ok: true, dataUrl: `data:${type};base64,${toBase64(await r.arrayBuffer())}` });
      }
      send({ ok: false, error: "bad type" });
    } catch (e) {
      send({ ok: false, error: String(e) });
    }
  })();
  return true;
});
