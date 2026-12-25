import { describe, it, expect } from "vitest";
import worker from "../src/index";

const env = { RATE_LIMITER: undefined } as never;
const TOKEN = "-ljM3HMjsS1pVPvzXg8t8G08JJ4DwXbOgTpZyXTI1kU"; // public domain-verification token, gitleaks:allow

describe("domain verification route", () => {
  it("returns the exact token as text/plain with no trailing newline", async () => {
    const res = await worker.fetch(new Request("https://tools.getaron.ai/.well-known/openai-apps-challenge"), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain");
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(new TextDecoder().decode(bytes)).toBe(TOKEN);
    expect(bytes.length).toBe(TOKEN.length);
    expect(bytes[bytes.length - 1]).not.toBe(0x0a);
  });

  it("answers HEAD with 200 and text/plain", async () => {
    const res = await worker.fetch(
      new Request("https://tools.getaron.ai/.well-known/openai-apps-challenge", { method: "HEAD" }),
      env
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain");
  });

  it("leaves other routes unchanged", async () => {
    const home = await worker.fetch(new Request("https://tools.getaron.ai/"), env);
    expect(home.status).toBe(200);
    const missing = await worker.fetch(new Request("https://tools.getaron.ai/.well-known/other"), env);
    expect(missing.status).toBe(404);
    const mcp = await worker.fetch(new Request("https://tools.getaron.ai/mcp"), env);
    expect(mcp.status).toBe(405);
  });
});
