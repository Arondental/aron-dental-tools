import { handleJsonRpcMessage, SERVER_INFO } from "./mcp";
import { ALL_TOOLS } from "./tools";
import { RateLimiter, checkDurableRateLimit } from "./rateLimiter";
import icon512 from "../assets/icon-512.png";
import icon1024 from "../assets/icon-1024.png";

export { RateLimiter };

interface Env {
  RATE_LIMITER: DurableObjectNamespace;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

function rateLimited(message: string, id: string | number | null, retryAfterSec: number): Response {
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32000, message } }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Retry-After": String(retryAfterSec),
        ...CORS_HEADERS,
      },
    }
  );
}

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
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (path === "/favicon.ico" || path === "/icon.png" || path === "/icon-1024.png") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return jsonResponse({ error: "Method Not Allowed" }, 405);
      }
      const body = path === "/icon-1024.png" ? icon1024 : icon512;
      return new Response(request.method === "HEAD" ? null : body, {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    if (path === "/.well-known/openai-apps-challenge") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return jsonResponse({ error: "Method Not Allowed" }, 405);
      }
      // Public domain-verification token for the app directory listing.
      const token = "-ljM3HMjsS1pVPvzXg8t8G08JJ4DwXbOgTpZyXTI1kU"; // public domain-verification token, gitleaks:allow
      return new Response(request.method === "HEAD" ? null : token, {
        status: 200,
        headers: {
          "Content-Type": "text/plain",
          "Cache-Control": "no-store",
        },
      });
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

      const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
      const general = await checkDurableRateLimit(env.RATE_LIMITER, clientIp, "general");
      if (!general.allowed) {
        return rateLimited("Rate limit exceeded. Please try again in a minute.", null, general.retryAfterSec);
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
          const seo = await checkDurableRateLimit(env.RATE_LIMITER, clientIp, "seo");
          if (!seo.allowed) {
            return rateLimited(
              "SEO fetch rate limit exceeded. Please try again in a minute.",
              (m as { id?: string | number | null }).id ?? null,
              seo.retryAfterSec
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
