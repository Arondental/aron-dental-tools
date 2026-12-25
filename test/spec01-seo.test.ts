import { describe, it, expect } from "vitest";
import { handleJsonRpcMessage } from "../src/mcp";
import { TOOLS_BY_NAME } from "../src/tools";
import { classifyCityPages } from "../src/tools/seoChecklist";

type Routes = Record<string, { status?: number; body: string; type?: string }>;

function mockSite(routes: Routes, log?: string[]) {
  return (async (input: RequestInfo | URL) => {
    const u = String(input);
    log?.push(u);
    const r = routes[u];
    if (!r) return new Response("not found", { status: 404, headers: { "content-type": "text/plain" } });
    return new Response(r.body, { status: r.status ?? 200, headers: { "content-type": r.type ?? "text/html" } });
  }) as typeof fetch;
}

async function call(name: string, args: Record<string, unknown>, fetchFn?: typeof fetch) {
  const res = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    { fetchFn, cache: null }
  );
  return res?.result as { content: { text: string }[]; isError: boolean };
}

const HOME =
  '<!doctype html><html><head><title>Sample Dental | Family Dentist in Austin</title>' +
  '<meta name="description" content="Family dentist in Austin offering cleanings, implants, and emergency dental care. Book your visit online today with our friendly team.">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<link rel="canonical" href="https://sampledental.test/">' +
  '<meta property="og:title" content="Sample Dental"><meta property="og:description" content="Dentist in Austin">' +
  '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Dentist","name":"Sample Dental","address":{"@type":"PostalAddress"},"telephone":"512","openingHours":"Mo-Fr"}]}<\/script>' +
  '</head><body><h1>Welcome to <svg><text>hidden</text></svg>Sample Dental</h1><img src="a.jpg" alt="Office"><img src="b.jpg">' +
  '<a href="/services/dental-implants">Implants</a><a href="/services/emergency-dentistry">Emergency</a><a href="/blog/implants-guide">Blog</a>' +
  '<p>Call (512) 555-0199. Read our reviews.</p></body></html>';

const SITEMAP =
  '<?xml version="1.0"?><urlset>' +
  ["/", "/services/dental-implants", "/services/emergency-dentistry", "/services/teeth-cleaning", "/services/cosmetic-dentistry", "/services/invisalign", "/services/dental-crowns", "/dentist-round-rock", "/locations/cedar-park", "/blog/implants-guide"]
    .map((p) => "<loc>https://sampledental.test" + p + "</loc>")
    .join("") +
  "</urlset>";

describe("spec 01: dental_seo_checklist upgrade", () => {
  it("scores the new audit and reads the sitemap", async () => {
    const log: string[] = [];
    const r = await call(
      "dental_seo_checklist",
      { url: "https://sampledental.test", city: "Austin" },
      mockSite(
        {
          "https://sampledental.test/": { body: HOME },
          "https://sampledental.test/robots.txt": { body: "User-agent: *\nAllow: /\nSitemap: https://sampledental.test/sitemap.xml\n", type: "text/plain" },
          "https://sampledental.test/llms.txt": { body: "# Sample Dental", type: "text/plain" },
          "https://sampledental.test/sitemap.xml": { body: SITEMAP, type: "application/xml" },
        },
        log
      )
    );
    expect(r.isError).toBe(false);
    const text = r.content[0].text;
    expect(text).toContain("Dental SEO & AI-Search Audit for https://sampledental.test (Austin)");
    expect(text).toContain("Detected specialty: general dentistry");
    expect(text).toMatch(/Score: \d+ \/ 100 \((Strong|Good, with clear gaps|Needs work|Weak)\)/);
    expect(text).toContain('H1: "Welcome to Sample Dental"');
    expect(text).toContain("Images missing alt text: 1 of 2.");
    expect(text).toContain("og:title and og:description found, og:image missing.");
    expect(text).toContain("Geo: missing");
    expect(text).toContain("from sitemap.xml, 10 URLs, blog posts excluded");
    expect(text).toContain("Nearby city or location pages: 2.");
    expect(text).toContain("Prioritized fixes:");
    expect(text).toContain("measured from our server, not a Core Web Vitals test");
    expect(text).toContain("https://getaron.ai/dental-seo-services?utm_source=aron-dental-tools&utm_medium=mcp&utm_campaign=dental_seo_checklist");
    expect(text).toContain("https://getaron.ai/features/local-ai-seo-for-dentists?utm_source=aron-dental-tools");
    expect(text).not.toContain("\u2014");
    expect(text).not.toContain("$");
    expect(log.length).toBeLessThanOrEqual(9);
  });

  it("follows a sitemap index and prefers location children", async () => {
    const index =
      "<sitemapindex><sitemap><loc>https://sampledental.test/post-sitemap.xml</loc></sitemap><sitemap><loc>https://sampledental.test/location-sitemap.xml</loc></sitemap></sitemapindex>";
    const r = await call(
      "dental_seo_checklist",
      { url: "https://sampledental.test" },
      mockSite({
        "https://sampledental.test/": { body: HOME },
        "https://sampledental.test/sitemap_index.xml": { body: index, type: "application/xml" },
        "https://sampledental.test/location-sitemap.xml": { body: "<urlset><loc>https://sampledental.test/locations/cedar-park</loc><loc>https://sampledental.test/dentist-round-rock</loc><loc>https://sampledental.test/locations/georgetown</loc></urlset>" },
        "https://sampledental.test/post-sitemap.xml": { body: "<urlset><loc>https://sampledental.test/blog/a</loc></urlset>" },
      })
    );
    expect(r.content[0].text).toContain("from sitemap_index.xml");
    expect(r.content[0].text).toContain("Nearby city or location pages: 3.");
  });

  it("falls back to homepage links when no sitemap is found", async () => {
    const r = await call("dental_seo_checklist", { url: "https://sampledental.test", city: "Austin" }, mockSite({ "https://sampledental.test/": { body: HOME } }));
    expect(r.isError).toBe(false);
    expect(r.content[0].text).toContain("Based on homepage links only (no sitemap found)");
  });

  it("adds the firewall note when the homepage is blocked", async () => {
    const r = await call(
      "dental_seo_checklist",
      { url: "https://sampledental.test" },
      mockSite({ "https://sampledental.test/": { status: 403, body: "Forbidden" } })
    );
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain("Could not fetch the public homepage at https://sampledental.test/ (status 403).");
    expect(r.content[0].text).toContain("If your site blocks automated checks, a firewall rule may also be blocking some SEO crawlers.");
  });

  it("does not score a bot challenge page", async () => {
    const r = await call(
      "dental_seo_checklist",
      { url: "https://sampledental.test" },
      mockSite({ "https://sampledental.test/": { body: "<html><head><title>Just a moment...</title></head><body>Checking your browser</body></html>" } })
    );
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain("firewall rule may also be blocking some SEO crawlers");
  });

  it("says when robots.txt is missing", async () => {
    const r = await call("dental_seo_checklist", { url: "https://sampledental.test" }, mockSite({ "https://sampledental.test/": { body: HOME } }));
    expect(r.content[0].text).toContain("No robots.txt found (crawlers allowed by default)");
  });

  it("updates the no-URL checklist and keeps both closing links", async () => {
    const r = await call("dental_seo_checklist", { city: "Austin" });
    const text = r.content[0].text;
    expect(text).toContain("Dental SEO Checklist in Austin");
    expect(text).toContain("sitemap");
    expect(text).toContain("alt text");
    expect(text).toContain("Open Graph");
    expect(text).toContain("FAQPage schema");
    expect(text).toContain("geo coordinates");
    expect(text).toContain("https://getaron.ai/dental-seo-services?utm_source");
    expect(text).toContain("https://getaron.ai/features/local-ai-seo-for-dentists?utm_source");
  });

  it("versions the cache key", async () => {
    const keys: string[] = [];
    const cache = {
      match: async (k: Request) => {
        keys.push(k.url);
        return undefined;
      },
      put: async () => undefined,
    } as unknown as Cache;
    await TOOLS_BY_NAME.dental_seo_checklist.run({ url: "https://sampledental.test" }, { fetchFn: mockSite({ "https://sampledental.test/": { body: HOME } }), cache });
    expect(keys[0]).toContain("v=v2");
  });

  it("classifies city pages without counting doctor or language pages", () => {
    const r = classifyCityPages(["/", "/dr-jane-doe", "/services/implants", "/orthodontist-crofton-md/", "/locations/golden-beach", "/dentist/pa/allentown/", "/veneers-in-austin-tx"], "Austin", new Set(["/services/implants"]));
    expect(r.pages).toContain("/orthodontist-crofton-md/");
    expect(r.pages).toContain("/locations/golden-beach");
    expect(r.pages).toContain("/dentist/pa/allentown/");
    expect(r.pages).toContain("/veneers-in-austin-tx");
    expect(r.pages).not.toContain("/dr-jane-doe");
  });
});
