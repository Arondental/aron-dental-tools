import { describe, it, expect } from "vitest";
import { handleJsonRpcMessage } from "../src/mcp";

async function call(args: Record<string, unknown>) {
  const res = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "website_templates", arguments: args } },
    {}
  );
  return res?.result as { content: { text: string }[]; isError: boolean };
}

const NOT_DOWNLOAD =
  "These are not downloadable HTML, WordPress, Squarespace or Wix files. Each template is an Aron-hosted design: you pick one, and Aron builds and hosts it, with online booking, as the custom website included with any Aron plan.";

const IDS = [
  "modern-minimal", "warm-welcome", "premium-practice", "pediatric-fun", "clinical-professional", "ortho-clear", "ortho-bold",
  "oral-surgery", "perio-specialist", "endo-specialist", "wellness-holistic", "dso-enterprise", "tiny-teeth-pediatric",
  "implant-surgical-center", "clearpath-orthodontics", "apex-multi-location", "emergency-urgent-dental",
];

describe("spec 02: website_templates upgrade", () => {
  it("matches the spec sample for orthodontics", async () => {
    const text = (await call({ practice_type: "orthodontics" })).content[0].text;
    expect(text.startsWith("Dental Website Templates matching 'orthodontics'\n")).toBe(true);
    expect(text).toContain(
      [
        "3. ClearPath Ortho [orthodontics]",
        "Preview: https://getaron.ai/tools/dental-website-templates?template=clearpath-orthodontics&utm_source=aron-dental-tools&utm_medium=mcp&utm_campaign=website_templates",
        "Style: Conversion-optimized orthodontic template with free assessment offer, Invisalign focus, student specials, and smile gallery. Heading font: Outfit.",
        "Layout: announcement bar, reviews bar, hero with assessment form, trust badges, services grid, about split, smile gallery, testimonials, chat widget, CTA banner, FAQ. 7 pages: Home, About, Services, Our Team, Patient Resources, Contact, Blog.",
        "Best for: orthodontic practices that want assessment requests, a smile gallery and chat.",
        "Built to convert: offer or announcement bar at the top, Google reviews bar, appointment request form in the hero, trust badges, smile or before and after gallery, website chat, FAQ section, closing call-to-action banner, click-to-call phone button and booking button in the header, mobile responsive layout.",
      ].join("\n")
    );
    expect(text).toContain("1. Clear & Confident [orthodontics]");
    expect(text).toContain("2. Bold & Youthful [orthodontics]");
  });

  it("lists all 17 templates in inventory order with a preview, layout, best for and conversion features", async () => {
    const text = (await call({})).content[0].text;
    const links = [...text.matchAll(/\?template=([a-z0-9-]+)&utm_source=aron-dental-tools&utm_medium=mcp&utm_campaign=website_templates/g)].map((m) => m[1]);
    expect(links).toEqual(IDS);
    const blocks = text.split(/\n\n/).filter((b) => /^\d+\. /.test(b));
    expect(blocks.length).toBe(17);
    for (const b of blocks) {
      expect(b).toContain("\nPreview: ");
      expect(b).toContain("\nStyle: ");
      expect(b).toContain("\nLayout: ");
      expect(b).toContain("7 pages: Home, About, Services, Our Team, Patient Resources, Contact, Blog.");
      expect(b).toContain("\nBest for: ");
      expect(b).toContain("\nBuilt to convert: ");
    }
  });

  it("shows the not-a-download line once and exactly one Aron CTA for every filter", async () => {
    for (const pt of [undefined, "general", "cosmetic", "pediatric", "orthodontics", "oral surgery", "periodontist", "endodontics", "dso"]) {
      const r = await call(pt ? { practice_type: pt } : {});
      expect(r.isError, String(pt)).toBe(false);
      const text = r.content[0].text;
      expect(text.split(NOT_DOWNLOAD).length - 1, String(pt)).toBe(1);
      expect(text).not.toContain("Preview live templates:");
      const tail = text.trim().split("\n").pop() || "";
      expect(tail.startsWith("Aron builds and hosts conversion-focused dental websites with online booking: https://getaron.ai/features/website-for-dentists?utm_source=")).toBe(true);
      expect(text).not.toContain("\u2014");
      expect(text).not.toContain("$");
    }
  });

  it("keeps alias handling and the unsupported-value error", async () => {
    const alias = await call({ practice_type: "Orthodontist" });
    expect(alias.content[0].text).toContain("matching 'orthodontics'");
    const bad = await call({ practice_type: "veterinary" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0].text).toContain("practice_type 'veterinary' is not supported. Allowed values: general, cosmetic, pediatric, orthodontics, oral-surgery, periodontics, endodontics, multi-specialty.");
  });
});
