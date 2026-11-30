/*
 * Lemon Ear relay (Cloudflare Worker, free plan).
 *
 * Some magazine sites don't let other websites read their pages or audio data,
 * so the app can't find a lesson's audio from its QR link. This worker reads the
 * page for the app and hands back the audio links, and passes the audio through
 * so the app can line up each sentence with the recording.
 *
 * It only talks to the magazine sites listed below and only answers the
 * Lemon Ear website, so it can't be used as a general proxy.
 */

const APP_ORIGINS = [
  "https://theyijulin-source.github.io",
];
const PAGE_HOSTS = ["www.ivy.com.tw", "ivy.com.tw", "studioclassroom.soyong.com.tw"];
const AUDIO_HOSTS = ["media.ivy.com.tw", "media.ivyfly.com.tw", "studioclassroom.soyong.com.tw"];

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": APP_ORIGINS.includes(origin) ? origin : APP_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Range",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
      "Vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "GET") return json({ error: "GET only" }, 405, cors);

    const url = new URL(request.url);
    let target;
    try { target = new URL(url.searchParams.get("url") || ""); } catch { target = null; }

    if (url.pathname === "/" || url.pathname === "/ping") {
      return json({ ok: true, app: "Lemon Ear relay" }, 200, cors);
    }

    if (url.pathname === "/page") {
      if (!target || target.protocol !== "https:" || !PAGE_HOSTS.includes(target.hostname)) {
        return json({ error: "This page isn't supported" }, 400, cors);
      }
      const r = await fetch(target.toString(), {
        headers: { "User-Agent": "Mozilla/5.0 (LemonEar relay)", "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8" },
      });
      if (!r.ok) return json({ error: "The magazine site answered " + r.status }, 502, cors);
      const html = await r.text();
      if (target.hostname === "studioclassroom.soyong.com.tw") {
        // 空中英語教室: the QR page shows the date, the English title and the read-aloud audio
        const base = target.origin + "/" + (target.pathname.split("/").filter(Boolean)[0] || "sc") + "/";
        const src = ((html.match(/<source[^>]+src="([^"]+\.mp3)"/i) || [])[1] || "").replace(/\\/g, "/");
        const day = (html.match(/class="magazineday"[^>]*>\s*(\d{4})\/(\d{1,2})\/(\d{1,2})/i) || []);
        const ttl = decode(((html.match(/class="auto-style1"[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || "").replace(/<[^>]+>/g, "")).trim();
        const audio = src ? [new URL(src, base).toString()] : [];
        const explain = audio.map(u => u.replace("/MP3/", "/MP3_More/"));
        const date = day[1] ? `${day[1]}-${day[2].padStart(2, "0")}-${day[3].padStart(2, "0")}` : "";
        const issue = ((src.match(/SC(\d\d)(\d\d)/) || []).slice(1).join("-")).replace(/^(\d\d)-/, "20$1-");
        return json({ page: target.toString(), title: ttl, date, issue, audio, explain }, 200, cors);
      }
      const links = [...new Set(html.match(/https?:\/\/media\.ivy(?:fly)?\.com\.tw\/[^"'\s<>]+\.mp3/g) || [])];
      const audio = links.filter(u => /\/article\//.test(u));
      const explain = links.filter(u => /\/explaination\//.test(u) || /\/explanation\//.test(u));
      const t = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
      const title = decode(t).split(" - ")[0].replace(/^學習專欄\s*\|\s*/, "").replace(/\s*常春藤網路書城\s*$/, "").trim();
      return json({ page: target.toString(), title, audio, explain, html }, 200, cors);
    }

    if (url.pathname === "/audio") {
      if (!target || !AUDIO_HOSTS.includes(target.hostname) || !/\.mp3$/i.test(target.pathname)) {
        return json({ error: "This audio isn't supported" }, 400, cors);
      }
      const h = {};
      const range = request.headers.get("Range");
      if (range) h.Range = range;
      const r = await fetch(target.toString(), { headers: h, redirect: "follow" });
      const out = new Headers(cors);
      for (const k of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"]) {
        const v = r.headers.get(k);
        if (v) out.set(k, v);
      }
      out.set("Cache-Control", "public, max-age=86400");
      return new Response(r.body, { status: r.status, headers: out });
    }

    return json({ error: "Not found" }, 404, cors);
  },
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
  });
}

function decode(s) {
  return s
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}
