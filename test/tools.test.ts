import { describe, it, expect } from "vitest";
import { ALL_TOOLS, TOOLS_BY_NAME } from "../src/tools";
import { handleJsonRpcMessage } from "../src/mcp";
import { validatePublicUrl } from "../src/tools/seoChecklist";

const SAMPLE_ARGS: Record<string, Record<string, unknown>> = {
  missed_call_calculator: { missed_calls_per_week: 12, new_patient_share_pct: 30, new_patient_value: 850 },
  google_review_link_generator: { practice_name: "Sample Dental Office", city: "Austin, TX", place_id_or_link: "ChIJN1t_tDeuEmsRUsoyG83frY4" },
  dental_logo_generator: { practice_name: "Sample Dental Office", style: "modern minimalist", colors: "teal and green", icon: "tooth" },
  patient_recall_calculator: { inactive_patients: 400, avg_patient_value: 600 },
  marketing_budget_calculator: { practice_size: "small", goal: "new-patients" },
  dental_forms_generator: { form_type: "intake", practice_name: "Sample Dental Office", city: "Austin, TX" },
  social_media_calendar: { practice_type: "general dentistry", month: "January", weeks: 2 },
  dental_business_plan_outline: { practice_stage: "startup", practice_type: "general dentistry" },
  website_templates: { practice_type: "orthodontics" },
  ada_widget_info: {},
  hipaa_email_checklist: { email_category: "appointment_reminder" },
  practice_scorecard_info: {},
  patient_message_writer: { message_type: "recall", channel: "sms", tone: "warm" },
  front_desk_script_generator: { scenario: "new_patient", practice_name: "Sample Dental Office" },
  cdt_insurance_explainer: { query: "D1110" },
  dental_seo_checklist: { city: "Austin" },
  about_aron: {},
};

describe("Aron Dental Tools MCP Server", () => {
  it("registers exactly 17 v1 tools with titles and readOnlyHint", () => {
    expect(ALL_TOOLS.length).toBe(17);
    expect(TOOLS_BY_NAME["front_desk_benchmarks"]).toBeUndefined();
    for (const tool of ALL_TOOLS) {
      expect(tool.title.length).toBeGreaterThan(2);
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.annotations.title).toBe(tool.title);
    }
  });

  it("handles initialize and tools/list JSON-RPC requests", async () => {
    const init = await handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } },
      {}
    );
    expect(init?.error).toBeUndefined();
    expect((init?.result as { serverInfo: { name: string } }).serverInfo.name).toBe("ai.getaron/aron-dental-tools");

    const list = await handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" }, {});
    const tools = (list?.result as { tools: unknown[] }).tools;
    expect(tools.length).toBe(17);
  });

  it("executes all 17 tools cleanly and obeys every copy rule", async () => {
    for (const tool of ALL_TOOLS) {
      const args = SAMPLE_ARGS[tool.name];
      expect(args, "Missing sample args for " + tool.name).toBeDefined();

      const res = await handleJsonRpcMessage(
        { jsonrpc: "2.0", id: tool.name, method: "tools/call", params: { name: tool.name, arguments: args } },
        {}
      );
      expect(res?.error).toBeUndefined();
      const result = res?.result as { content: { type: string; text: string }[]; isError: boolean };
      expect(result.isError).toBe(false);
      const text = result.content[0].text;

      expect(text).toContain("https://getaron.ai");
      // Spec 03 samples end with the feature link instead of the tool page link for forms and social.
      const ctaOverrides: Record<string, string> = {
        dental_forms_generator: "https://getaron.ai/features/digital-forms-for-dentists",
        social_media_calendar: "https://getaron.ai/features/social-media-for-dentists",
        patient_message_writer: "https://getaron.ai/features/two-way-texting-for-dentists",
        front_desk_script_generator: "https://getaron.ai/features/ai-receptionist-for-dentists",
        cdt_insurance_explainer: "https://getaron.ai/features/insurance-verification-for-dentists",
      };
      expect(text).toContain(ctaOverrides[tool.name] || tool.pageUrl);
      expect(text).not.toContain("$");
      expect(text).not.toContain("\u2014");
      expect(text.toLowerCase()).not.toContain("soc 2");
      expect(text.toLowerCase()).not.toContain("hipaa certified");
      expect(text.toLowerCase()).not.toContain("aaron");
    }
  });

  it("computes missed_call_calculator formula accurately", async () => {
    const out = await TOOLS_BY_NAME.missed_call_calculator.run(
      { missed_calls_per_week: 10, new_patient_share_pct: 50, new_patient_value: 1000 },
      {}
    );
    expect(out).toContain("5.0");
    expect(out).toContain("USD 5,000");
    expect(out).toContain("USD 260,000");
    expect(out).toContain("upper estimate");
  });

  it("blocks private/internal addresses in dental_seo_checklist SSRF validator", () => {
    const badUrls = [
      "http://localhost/admin",
      "http://127.0.0.1/",
      "http://169.254.169.254/latest/meta-data",
      "http://10.0.0.1/",
      "http://192.168.1.1/",
      "http://[::1]/",
      "http://internal.local/",
      "file:///etc/passwd",
      "https://user:pass@example.com/",
      "https://example.com:8080/",
    ];
    for (const bad of badUrls) {
      expect(() => validatePublicUrl(bad), "Should reject " + bad).toThrow();
    }
    expect(validatePublicUrl("https://exampledental.com").origin).toBe("https://exampledental.com");
  });

  it("audits mocked HTML, robots.txt, and llms.txt in dental_seo_checklist", async () => {
    const mockFetch = (async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.endsWith("/robots.txt")) {
        return new Response("User-agent: PerplexityBot\nDisallow: /\n", { status: 200 });
      }
      if (u.endsWith("/llms.txt")) {
        return new Response("# Example Dental\nServices: Cleanings, Implants, Crowns.", { status: 200 });
      }
      return new Response(
        '<!doctype html><html><head><title>Example Dental | Family Dentist in Austin</title>' +
          '<meta name="description" content="Trusted family and cosmetic dentist in Austin offering cleanings, implants, and same-day emergency dental care.">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Dentist","name":"Example Dental"}</script>' +
          "</head><body><h1>Family Dentist in Austin</h1><p>Call (512) 555-0199 for cleanings and implants. Read our Google reviews.</p></body></html>",
        { status: 200 }
      );
    }) as typeof fetch;

    const out = await TOOLS_BY_NAME.dental_seo_checklist.run(
      { url: "https://exampledental.com", city: "Austin" },
      { fetchFn: mockFetch, cache: null }
    );
    expect(out).toContain("Score:");
    expect(out).toContain("Dentist / LocalBusiness schema: found");
    expect(out).toContain("/llms.txt: found");
    expect(out).toContain("blocked: PerplexityBot");
    expect(out).toContain("https://getaron.ai/dental-seo-services");
  });
});

describe("SEO review fixes", () => {
  async function call(name: string, args: Record<string, unknown>) {
    const res = await handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
      {}
    );
    return res?.result as { content: { text: string }[]; isError: boolean };
  }

  it("rejects invalid or missing enum and required values with allowed values", async () => {
    const cases: [string, Record<string, unknown>, string][] = [
      ["marketing_budget_calculator", {}, "practice_size is required"],
      ["marketing_budget_calculator", { practice_size: "solo" }, "goal is required"],
      ["marketing_budget_calculator", { practice_size: "solo", goal: "growth" }, "Allowed values: new-patients, retain, reputation, visibility, all"],
      ["dental_forms_generator", { form_type: "fax", practice_name: "Sample Dental Office" }, "form_type 'fax' is not supported"],
      ["dental_forms_generator", { practice_name: "Sample Dental Office" }, "form_type is required"],
      ["patient_message_writer", { message_type: "birthday" }, "message_type 'birthday' is not supported"],
      ["patient_message_writer", { message_type: "fax" }, "Allowed values: recall, no_show"],
      ["patient_message_writer", {}, "message_type is required"],
      ["front_desk_script_generator", { scenario: "billing" }, "scenario 'billing' is not supported"],
      ["front_desk_script_generator", {}, "scenario is required"],
      ["dental_business_plan_outline", { practice_stage: "retirement" }, "practice_stage 'retirement' is not supported"],
      ["dental_business_plan_outline", {}, "practice_stage is required"],
      ["website_templates", { practice_type: "veterinary" }, "practice_type 'veterinary' is not supported"],
      ["social_media_calendar", { practice_type: "general dentistry", weeks: 3 }, "weeks must be one of: 1, 2, 4"],
      ["social_media_calendar", {}, "practice_type is required"],
    ];
    for (const [name, args, expected] of cases) {
      const result = await call(name, args);
      expect(result.isError, name + " " + JSON.stringify(args)).toBe(true);
      expect(result.content[0].text).toContain(expected);
    }
  });

  it("caps calculator inputs at realistic maximums", async () => {
    const a = await call("missed_call_calculator", { missed_calls_per_week: 10001, new_patient_share_pct: 30, new_patient_value: 850 });
    expect(a.isError).toBe(true);
    const b = await call("patient_recall_calculator", { inactive_patients: 10, avg_patient_value: 100001 });
    expect(b.isError).toBe(true);
    const c = await call("marketing_budget_calculator", { practice_size: "solo", goal: "all", monthly_revenue: 50000001 });
    expect(c.isError).toBe(true);
  });

  it("uses the 7 percent model only for goal all", async () => {
    const all = await call("marketing_budget_calculator", { practice_size: "solo", goal: "all" });
    expect(all.content[0].text).toContain("7% of monthly revenue");
    expect(all.content[0].text).toContain("All of the Above");
    const np = await call("marketing_budget_calculator", { practice_size: "solo", goal: "new-patients" });
    expect(np.content[0].text).toContain("5% of monthly revenue");
  });

  it("does not match short CDT queries like 'a'", async () => {
    const r = await call("cdt_insurance_explainer", { query: "a" });
    expect(r.isError).toBe(false);
    expect(r.content[0].text).not.toContain("D0120");
    expect(r.content[0].text).toContain("not in the quick-reference glossary");
    const code = await call("cdt_insurance_explainer", { query: "D1110" });
    expect(code.content[0].text).toContain("D1110: Prophylaxis, Adult");
    const term = await call("cdt_insurance_explainer", { query: "deductible" });
    expect(term.content[0].text).toContain("Deductible");
  });

  it("matches the review link page steps", async () => {
    const r = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: "Austin" });
    expect(r.content[0].text).toContain(
      "In your Google Business Profile, open Read reviews, choose Get more reviews, and copy that link. Or copy your Place ID from Google's Place ID Finder."
    );
  });

  it("fixes social calendar grammar and next month name", async () => {
    const r = await call("social_media_calendar", { practice_type: "orthodontics", weeks: 1 });
    const text = r.content[0].text;
    expect(text).toContain("orthodontic");
    expect(text).not.toContain("Next Month");
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const next = months[(new Date().getUTCMonth() + 1) % 12];
    expect(text).toContain("Dental Social Media Calendar (" + next + ")");
    const four = await call("social_media_calendar", { practice_type: "general dentistry", weeks: 4 });
    expect(four.content[0].text).toContain("Week 4, Fri");
  });

  it("fits long logo names by shrinking or wrapping", async () => {
    const longName = "Sample Family and Cosmetic Dental Care Center";
    const r = await call("dental_logo_generator", { practice_name: longName });
    expect(r.isError).toBe(false);
    const text = r.content[0].text;
    expect(text).toContain("Sample Family and Cosmetic");
    const nameLines = [...text.matchAll(/font-weight="700"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    expect(nameLines.join(" ")).toContain("Springfield".slice(0, 0) + "Center");
    expect(nameLines.length).toBe(2);
    const tooLong = await call("dental_logo_generator", { practice_name: "X".repeat(61) });
    expect(tooLong.isError).toBe(true);
  });

  it("does not count an HTML llms.txt response as found", async () => {
    const mockFetch = (async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /\n", { status: 200, headers: { "content-type": "text/plain" } });
      if (u.endsWith("/llms.txt")) {
        return new Response("<!doctype html><html><body>Page not found but status 200</body></html>", {
          status: 200,
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
      return new Response("<html><head><title>Example Dental Office in Austin Texas</title></head><body><h1>Dentist</h1></body></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    }) as typeof fetch;
    const out = await TOOLS_BY_NAME.dental_seo_checklist.run({ url: "https://exampledental.com" }, { fetchFn: mockFetch, cache: null });
    expect(out).toContain("/llms.txt: not found");
    expect(out).toContain("Prioritized fixes:");
  });

  it("adds UTM tags to getaron.ai links and negotiates newer protocols to 2025-06-18", async () => {
    const r = await call("about_aron", {});
    expect(r.content[0].text).toContain("utm_source=aron-dental-tools&utm_medium=mcp&utm_campaign=about_aron");
    const links = r.content[0].text.match(/https:\/\/getaron\.ai[^\s]*/g) || [];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toContain("utm_campaign=about_aron");

    const init = await handleJsonRpcMessage(
      { jsonrpc: "2.0", id: 9, method: "initialize", params: { protocolVersion: "2025-11-25" } },
      {}
    );
    expect((init?.result as { protocolVersion: string }).protocolVersion).toBe("2025-06-18");
  });
});
