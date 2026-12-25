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
      expect(text).toContain(tool.pageUrl);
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
    expect(out).toContain("Dentist / LocalBusiness schema: Detected");
    expect(out).toContain("/llms.txt: Found");
    expect(out).toContain("Blocked: PerplexityBot");
    expect(out).toContain("https://getaron.ai/dental-seo-services");
  });
});
