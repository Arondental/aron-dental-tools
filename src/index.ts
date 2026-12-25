import { handleJsonRpcMessage, SERVER_INFO } from "./mcp";
import { ALL_TOOLS } from "./tools";

interface RateBucket {
  count: number;
  resetAt: number;
}

const generalBuckets = new Map<string, RateBucket>();
const seoBuckets = new Map<string, RateBucket>();

function checkRateLimit(map: Map<string, RateBucket>, key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = map.get(key);
  if (!entry || now >= entry.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    if (map.size > 2000) {
      for (const [k, v] of map.entries()) {
        if (now >= v.resetAt) map.delete(k);
      }
    }
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

const SERVER_MANIFEST = {
  $schema: "https://static.modelcontextprotocol.io/schemas/2025-07-09/server.schema.json",
  name: SERVER_INFO.name,
  title: SERVER_INFO.title,
  description: "Free front-desk tools for dental offices: calculators, scripts, review links and SEO checks.",
  version: SERVER_INFO.version,
  websiteUrl: SERVER_INFO.websiteUrl,
  repository: {
    url: "https://github.com/Arondental/aron-dental-tools",
    source: "github",
  },
  remotes: [
    {
      type: "streamable-http",
      url: "https://tools.getaron.ai/mcp",
    },
  ],
};

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (path === "/health") {
      return jsonResponse({
        ok: true,
        name: SERVER_INFO.name,
        title: SERVER_INFO.title,
        version: SERVER_INFO.version,
        tools: ALL_TOOLS.length,
      });
    }

    if (path === "/server.json") {
      return jsonResponse(SERVER_MANIFEST);
    }

    if (path === "/") {
      return jsonResponse({
        name: SERVER_INFO.title,
        version: SERVER_INFO.version,
        endpoint: url.origin + "/mcp",
        hub: "https://getaron.ai/ai-tools",
        website: "https://getaron.ai",
        privacy: "https://getaron.ai/privacy",
        terms: "https://getaron.ai/terms",
        toolsCount: ALL_TOOLS.length,
        note: "Free public remote MCP server for dental practices. No authentication and no patient data.",
      });
    }

    if (path === "/mcp") {
      if (request.method === "DELETE") {
        return new Response(null, { status: 200, headers: CORS_HEADERS });
      }

      if (request.method === "GET") {
        return new Response(
          JSON.stringify({
            error: "Method Not Allowed. Send MCP JSON-RPC requests via POST /mcp.",
          }),
          {
            status: 405,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              Allow: "POST, DELETE, OPTIONS",
              ...CORS_HEADERS,
            },
          }
        );
      }

      if (request.method !== "POST") {
        return jsonResponse({ error: "Method Not Allowed" }, 405);
      }

      const clientIp = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown";
      if (!checkRateLimit(generalBuckets, clientIp, 60, 60_000)) {
        return jsonResponse(
          {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32000, message: "Rate limit exceeded. Please try again in a minute." },
          },
          429
        );
      }

      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        return jsonResponse(
          {
            jsonrpc: "2.0",
            id: null,
            error: { code: -32700, message: "Parse error: invalid JSON body." },
          },
          400
        );
      }

      // Enforce stricter rate limit for external SEO URL fetches
      const messages = Array.isArray(payload) ? payload : [payload];
      for (const m of messages) {
        if (
          m &&
          typeof m === "object" &&
          (m as { method?: string }).method === "tools/call" &&
          (m as { params?: { name?: string; arguments?: { url?: string } } }).params?.name === "dental_seo_checklist" &&
          (m as { params?: { arguments?: { url?: string } } }).params?.arguments?.url
        ) {
          if (!checkRateLimit(seoBuckets, clientIp, 10, 60_000)) {
            return jsonResponse(
              {
                jsonrpc: "2.0",
                id: (m as { id?: string | number | null }).id ?? null,
                error: { code: -32000, message: "SEO fetch rate limit exceeded. Please try again in a minute." },
              },
              429
            );
          }
        }
      }

      const cache = typeof caches !== "undefined" ? (caches as unknown as { default?: Cache }).default ?? null : null;
      const ctx = { clientIp, fetchFn: fetch, cache };

      if (Array.isArray(payload)) {
        const responses = [];
        for (const item of payload) {
          const res = await handleJsonRpcMessage(item, ctx);
          if (res !== null) responses.push(res);
        }
        if (responses.length === 0) {
          return new Response(null, { status: 202, headers: CORS_HEADERS });
        }
        return jsonResponse(responses, 200);
      }

      const result = await handleJsonRpcMessage(payload as Record<string, unknown>, ctx);
      if (result === null) {
        return new Response(null, { status: 202, headers: CORS_HEADERS });
      }
      return jsonResponse(result, 200);
    }

    return jsonResponse({ error: "Not Found" }, 404);
  },
};
