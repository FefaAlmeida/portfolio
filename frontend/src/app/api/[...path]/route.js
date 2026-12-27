// Local development proxy; production Caddy forwards /api directly to Express.
import { apiBase, publicContentOrigin } from "@/lib/api";
export const dynamic = "force-dynamic";

async function fetchPublishedMedia(url, options) {
  const deadline = new AbortController();
  // Bound the wait for headers without interrupting a download in progress.
  const timer = setTimeout(() => deadline.abort(), 8000);
  const request = {
    ...options,
    signal: AbortSignal.any([options.signal, deadline.signal]),
  };
  try {
    const response = await fetch(url, request);
    if (![502, 503, 504].includes(response.status)) return response;
    await response.body?.cancel();
    return await fetch(url, request);
  } finally {
    clearTimeout(timer);
  }
}

async function proxy(request, { params }) {
  const { path } = await params;
  if (path[0] === "internal") return new Response(null, { status: 404 });
  const publishedMedia = path[0] === "published-media";
  const origin = publishedMedia ? publicContentOrigin() : apiBase();
  if (publishedMedia) {
    if (!origin || path.length !== 2 || !/^[a-f0-9-]{36}$/i.test(path[1])) {
      return new Response(null, { status: 404 });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }
  }
  const headers = new Headers();
  const forwardedHeaders = publishedMedia
    ? ["range"]
    : ["content-type", "cookie", "origin", "x-csrf-token", "range"];
  for (const name of forwardedHeaders) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  const upstreamPath = publishedMedia
    ? `media/${path[1]}`
    : path.map(encodeURIComponent).join("/") + new URL(request.url).search;
  try {
    const fetchUpstream = publishedMedia ? fetchPublishedMedia : fetch;
    const upstream = await fetchUpstream(`${origin}/api/${upstreamPath}`, {
      method: request.method,
      headers,
      redirect: "manual",
      cache: "no-store",
      signal: request.signal,
      ...(!["GET", "HEAD"].includes(request.method)
        ? { body: request.body, duplex: "half" }
        : {}),
    });
    const resultHeaders = new Headers();
    for (const name of [
      "accept-ranges",
      "content-range",
      "content-length",
      "content-type",
      "content-disposition",
      "cache-control",
      "x-content-type-options",
      "retry-after",
    ])
      if (upstream.headers.has(name))
        resultHeaders.set(name, upstream.headers.get(name));
    if (publishedMedia) {
      const location = upstream.headers.get("location");
      if (location && upstream.status >= 300 && upstream.status < 400) {
        resultHeaders.set("location", new URL(location, upstream.url).href);
      }
    } else {
      for (const cookie of upstream.headers.getSetCookie())
        resultHeaders.append("set-cookie", cookie);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: resultHeaders,
    });
  } catch {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return Response.json(
      { error: "A API está indisponível. Tente novamente." },
      { status: 503 },
    );
  }
}
export {
  proxy as GET,
  proxy as POST,
  proxy as PUT,
  proxy as DELETE,
  proxy as HEAD,
};
