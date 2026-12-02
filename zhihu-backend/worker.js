// Zhihu Hackathon edition. Deploy separately from the original Little Trail Worker.
// Keep ZHIHU_SECRET and ZHIHU_TEST_TOKEN in Cloudflare Secrets.
const SEARCH_URL = "https://developer.zhihu.com/api/v1/content/zhihu_search";
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"}
});
const str = (v, max = 1000) => typeof v === "string" ? v.slice(0, max) : "";
function safeUrl(v) {
  try { const u = new URL(v); return u.protocol === "https:" && (u.hostname === "zhihu.com" || u.hostname.endsWith(".zhihu.com")) ? u.href : null; }
  catch { return null; }
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method === "GET" && path === "/health") return json({ok: true, service: "little-trail-zhihu-api"});
    if (path !== "/search") return json({error: "Not found"}, 404);
    if (request.method !== "POST") return json({error: "Use POST"}, 405);
    if (!env.ZHIHU_SECRET || !env.ZHIHU_TEST_TOKEN) return json({error: "Service not configured"}, 503);
    if (request.headers.get("Authorization") !== "Bearer " + env.ZHIHU_TEST_TOKEN) return json({error: "Unauthorized"}, 401);
    let body;
    try { const raw = await request.text(); if (raw.length > 4096) return json({error: "Request too large"}, 413); body = JSON.parse(raw); }
    catch { return json({error: "Invalid JSON"}, 400); }
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    if (!query || query.length > 150) return json({error: "query must contain 1–150 characters"}, 400);
    const count = body?.count ?? 3;
    if (!Number.isInteger(count) || count < 1 || count > 5) return json({error: "count must be an integer between 1 and 5"}, 400);
    const url = new URL(SEARCH_URL);
    url.searchParams.set("Query", query);
    url.searchParams.set("Count", String(count));
    try {
      const response = await fetch(url, {
        headers: {"Authorization": "Bearer " + env.ZHIHU_SECRET, "X-Request-Timestamp": String(Math.floor(Date.now()/1000)), "Content-Type": "application/json"},
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) return json({error: "Zhihu upstream HTTP error", upstreamStatus: response.status}, 502);
      const payload = await response.json();
      if (payload.Code !== 0 || !Array.isArray(payload.Data?.Items)) return json({error: "Zhihu upstream returned an unexpected result", upstreamCode: typeof payload.Code === "number" ? payload.Code : null}, 502);
      const items = payload.Data.Items.slice(0, count).map(item => ({
        id: str(item.ContentID, 100), title: str(item.Title, 300), type: str(item.ContentType, 50),
        author: str(item.AuthorName, 100), url: safeUrl(item.Url), text: str(item.ContentText, 12000),
        commentCount: Number.isFinite(item.CommentCount) ? item.CommentCount : null,
        voteUpCount: Number.isFinite(item.VoteUpCount) ? item.VoteUpCount : null,
        editedAt: Number.isFinite(item.EditTime) ? item.EditTime : null,
        comments: Array.isArray(item.CommentInfoList) ? item.CommentInfoList.map(c => str(c?.Content, 1000)).filter(Boolean).slice(0, 10) : []
      }));
      return json({query, items, note: "Comments are a partial sample returned by Zhihu; not a complete comment thread. Text may be truncated."});
    } catch { return json({error: "Zhihu request failed or timed out"}, 502); }
  }
};
