import { describe, it, expect } from "vitest";
import { ALL_TOOLS } from "../src/tools";
import { handleJsonRpcMessage } from "../src/mcp";

async function call(name: string, args: Record<string, unknown>) {
  const res = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    {}
  );
  return res?.result as { content: { text: string }[]; isError: boolean };
}

describe("QA fixes Dec 25", () => {
  it("1. rejects monthly_revenue 0 with a clear message", async () => {
    const r = await call("marketing_budget_calculator", { practice_size: "small", goal: "reputation", monthly_revenue: 0 });
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain("monthly_revenue must be greater than 0");
    expect(r.content[0].text).toContain("USD 120,000");
    const s = await call("marketing_budget_calculator", { practice_size: "small", goal: "reputation", monthly_revenue: "0" });
    expect(s.isError).toBe(true);
    const ok = await call("marketing_budget_calculator", { practice_size: "small", goal: "reputation" });
    expect(ok.isError).toBe(false);
    expect(ok.content[0].text).toContain("Monthly revenue basis: USD 120,000");
    const custom = await call("marketing_budget_calculator", { practice_size: "small", goal: "reputation", monthly_revenue: 80000 });
    expect(custom.content[0].text).toContain("Monthly revenue basis: USD 80,000");
  });

  it("2. logo rejects unknown style, colors and icon, and never prints the style as the tagline", async () => {
    const icon = await call("dental_logo_generator", { practice_name: "Oak Dental", icon: "dragon" });
    expect(icon.isError).toBe(true);
    expect(icon.content[0].text).toContain("icon 'dragon' is not supported. Allowed values: tooth, smile, shield, abstract, none.");
    const style = await call("dental_logo_generator", { practice_name: "Oak Dental", style: "gothic horror" });
    expect(style.isError).toBe(true);
    expect(style.content[0].text).toContain("style 'gothic horror' is not supported");
    const colors = await call("dental_logo_generator", { practice_name: "Oak Dental", colors: "neon pink" });
    expect(colors.isError).toBe(true);
    expect(colors.content[0].text).toContain("colors 'neon pink' is not supported");

    const ok = await call("dental_logo_generator", { practice_name: "Oak Dental", style: "Classic Elegant", colors: "navy and gold", icon: "smile" });
    expect(ok.isError).toBe(false);
    const text = ok.content[0].text;
    expect(text).toContain("Style: classic elegant");
    expect(text).toContain("Georgia, serif");
    expect(text).toContain(">DENTAL CARE</text>");
    expect(text).not.toContain("CLASSIC ELEGANT");
    const alias = await call("dental_logo_generator", { practice_name: "Oak Dental", colors: "teal", icon: "cross" });
    expect(alias.isError).toBe(false);
    expect(alias.content[0].text).toContain("Colors: teal and green");
    expect(alias.content[0].text).toContain("Icon: shield");
    const def = await call("dental_logo_generator", { practice_name: "Oak Dental" });
    expect(def.content[0].text).toContain("Style: modern minimalist");
    expect(def.content[0].text).toContain(">DENTAL CARE</text>");
  });

  it("3. calculators show inputs at the precision used in the math", async () => {
    const r = await call("patient_recall_calculator", { inactive_patients: 10.5, avg_patient_value: 333.33, reactivation_rate_pct: 12.5 });
    const text = r.content[0].text;
    expect(text).toContain("Inactive patients: 10.5");
    expect(text).toContain("Average annual patient value: USD 333.33");
    expect(text).toContain("Assumed reactivation rate: 12.5%");
    expect(text).toContain("Annual revenue left on the table: USD 3,500");
    const m = await call("missed_call_calculator", { missed_calls_per_week: 12.5, new_patient_share_pct: 30, new_patient_value: 999.99 });
    expect(m.content[0].text).toContain("Missed calls per week: 12.5");
    expect(m.content[0].text).toContain("Average new-patient value: USD 999.99");
    const whole = await call("missed_call_calculator", { missed_calls_per_week: 12, new_patient_share_pct: 30, new_patient_value: 850 });
    expect(whole.content[0].text).toContain("Average new-patient value: USD 850");
    expect(whole.content[0].text).toContain("Missed calls per week: 12");
  });

  it("4. review link says an invalid Place ID looks invalid", async () => {
    const bad = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: "Austin", place_id_or_link: "not-a-place-id!!" });
    expect(bad.isError).toBe(false);
    expect(bad.content[0].text).toContain("looks invalid");
    expect(bad.content[0].text).not.toContain("was provided (or detected");
    const short = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: "Austin", place_id_or_link: "ChIJ123" });
    expect(short.content[0].text).toContain("looks invalid");
    const none = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: "Austin" });
    expect(none.content[0].text).toContain("No Place ID or g.page review link was provided");
    const good = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: "Austin", place_id_or_link: "ChIJN1t_tDeuEmsRUsoyG83frY4" });
    expect(good.content[0].text).toContain("writereview?placeid=");
  });

  it("5. social calendar validates month and uses week/weeks", async () => {
    const bad = await call("social_media_calendar", { practice_type: "general dentistry", month: "Smarch" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0].text).toContain("month 'Smarch' is not a valid month");
    const jan = await call("social_media_calendar", { practice_type: "general dentistry", month: "jan", weeks: 1 });
    expect(jan.isError).toBe(false);
    expect(jan.content[0].text).toContain("Dental Social Media Calendar (January)");
    expect(jan.content[0].text).toContain("Length: 1 week\n");
    const two = await call("social_media_calendar", { practice_type: "general dentistry", month: "October 2027", weeks: 2 });
    expect(two.content[0].text).toContain("Dental Social Media Calendar (October)");
    expect(two.content[0].text).toContain("Length: 2 weeks");
    expect(two.content[0].text).not.toContain("week(s)");
  });

  it("6. wrong-type inputs say must be a string or number", async () => {
    const a = await call("dental_logo_generator", { practice_name: 123 });
    expect(a.isError).toBe(true);
    expect(a.content[0].text).toContain("practice_name must be a string");
    const b = await call("google_review_link_generator", { practice_name: "Sample Dental Office", city: ["Austin"] });
    expect(b.content[0].text).toContain("city must be a string");
    const c = await call("cdt_insurance_explainer", { query: 1110 });
    expect(c.content[0].text).toContain("query must be a string");
    const d = await call("missed_call_calculator", { missed_calls_per_week: true, new_patient_share_pct: 30, new_patient_value: 850 });
    expect(d.content[0].text).toContain("missed_calls_per_week must be a number");
    const e = await call("marketing_budget_calculator", { practice_size: "solo", goal: "all", monthly_revenue: { x: 1 } });
    expect(e.content[0].text).toContain("monthly_revenue must be a number");
    const f = await call("dental_logo_generator", {});
    expect(f.content[0].text).toContain("practice_name is required");
    const g = await call("missed_call_calculator", { new_patient_share_pct: 30, new_patient_value: 850 });
    expect(g.content[0].text).toContain("missed_calls_per_week is required");
    const h = await call("patient_recall_calculator", { inactive_patients: "500", avg_patient_value: "600" });
    expect(h.isError).toBe(false);
  });

  it("7. front desk script has a billing question scenario", async () => {
    const r = await call("front_desk_script_generator", { scenario: "billing_question", practice_name: "Sample Dental Office" });
    expect(r.isError).toBe(false);
    expect(r.content[0].text).toContain("Dental Front-Desk Phone Script: Billing question");
    expect(r.content[0].text).toContain("Sample Dental Office");
    expect(r.content[0].text.toLowerCase()).toContain("bill");
    const tool = ALL_TOOLS.find((t) => t.name === "front_desk_script_generator")!;
    expect((tool.inputSchema.properties.scenario.enum as string[])).toContain("billing_question");
    expect(tool.description).toContain("billing");
  });

  it("8. CDT explainer description says it explains any CDT code", async () => {
    const tool = ALL_TOOLS.find((t) => t.name === "cdt_insurance_explainer")!;
    expect(tool.description).toContain("any CDT dental procedure code");
    expect(tool.description).toContain("D1110");
    expect(tool.description).toContain("D2740");
    expect(tool.description).toContain("insurance typically covers");
    const d = await call("cdt_insurance_explainer", { query: "D1110" });
    expect(d.content[0].text).toContain("D1110");
  });

  it("keeps copy rules: no em dashes and 17 tools", async () => {
    expect(ALL_TOOLS.length).toBe(17);
    for (const tool of ALL_TOOLS) {
      expect(tool.description).not.toMatch(/[\u2014]/);
      expect(JSON.stringify(tool.inputSchema)).not.toMatch(/[\u2014]/);
    }
  });
});
