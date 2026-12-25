import { describe, it, expect } from "vitest";
import worker from "../src/index";
import { handleJsonRpcMessage } from "../src/mcp";
import { ALL_TOOLS } from "../src/tools";

const env = { RATE_LIMITER: undefined } as never;

describe("connector icon", () => {
  it("serves the icon routes as image/png with a one-day public cache", async () => {
    const cases: [string, string][] = [
      ["/favicon.ico", "icon-512.png"],
      ["/icon.png", "icon-512.png"],
      ["/icon-1024.png", "icon-1024.png"],
    ];
    for (const [path, file] of cases) {
      const res = await worker.fetch(new Request("https://tools.getaron.ai" + path), env);
      expect(res.status, path).toBe(200);
      expect(res.headers.get("content-type"), path).toBe("image/png");
      expect(res.headers.get("cache-control"), path).toBe("public, max-age=86400");
      // Vitest serves .png imports as URL strings; the deployed Worker bundles them as binary (checked live).
      const text = await res.text();
      expect(text.endsWith(file), path).toBe(true);
    }
    const head = await worker.fetch(new Request("https://tools.getaron.ai/icon.png", { method: "HEAD" }), env);
    expect(head.status).toBe(200);
    expect(head.headers.get("content-type")).toBe("image/png");
  });

  it("returns JSON, not HTML, at /", async () => {
    const res = await worker.fetch(new Request("https://tools.getaron.ai/"), env);
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  it("includes the icon in initialize serverInfo and still lists 17 tools", async () => {
    const init = await handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } },
      {}
    );
    const info = (init?.result as { serverInfo: { icons?: unknown } }).serverInfo;
    expect(info.icons).toEqual([{ src: "https://tools.getaron.ai/icon.png", mimeType: "image/png", sizes: ["512x512"] }]);
    const list = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" }, {});
    expect((list?.result as { tools: unknown[] }).tools.length).toBe(17);
    expect(ALL_TOOLS.length).toBe(17);
  });
});
