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

describe("QA follow-ups Dec 25", () => {
  it("accepts Spanish month names in any case and keeps English names", async () => {
    const spanish = ["enero", "Febrero", "MARZO", "abril", "Mayo", "junio", "Julio", "agosto", "septiembre", "Setiembre", "octubre", "Noviembre", "Diciembre", "diciembre"];
    const expected: Record<string, string> = { enero: "Enero", febrero: "Febrero", marzo: "Marzo", abril: "Abril", mayo: "Mayo", junio: "Junio", julio: "Julio", agosto: "Agosto", septiembre: "Septiembre", setiembre: "Septiembre", octubre: "Octubre", noviembre: "Noviembre", diciembre: "Diciembre" };
    for (const m of spanish) {
      const r = await call("social_media_calendar", { practice_type: "odontologia cosmetica", month: m, weeks: 1 });
      expect(r.isError, m).toBe(false);
      const english: Record<string, string> = { Enero: "January", Febrero: "February", Marzo: "March", Abril: "April", Mayo: "May", Junio: "June", Julio: "July", Agosto: "August", Septiembre: "September", Octubre: "October", Noviembre: "November", Diciembre: "December" };
      expect(r.content[0].text).toContain("Dental Social Media Calendar (" + english[expected[m.toLowerCase()]] + ")");
      expect(r.content[0].text).toContain("Length: 1 week\n");
    }
    const year = await call("social_media_calendar", { practice_type: "general dentistry", month: "diciembre 2026" });
    expect(year.content[0].text).toContain("Dental Social Media Calendar (December)");
    for (const m of ["December", "Dec", "jan", "Sept", "December 2026"]) {
      const r = await call("social_media_calendar", { practice_type: "general dentistry", month: m });
      expect(r.isError, m).toBe(false);
    }
    const bad = await call("social_media_calendar", { practice_type: "general dentistry", month: "Smarch" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0].text).toContain("month 'Smarch' is not a valid month");
    const badEs = await call("social_media_calendar", { practice_type: "general dentistry", month: "diciembr" });
    expect(badEs.isError).toBe(true);
  });

  it("computes recall revenue from the unrounded reactivated count", async () => {
    const r = await call("patient_recall_calculator", { inactive_patients: 10.5, avg_patient_value: 333.33, reactivation_rate_pct: 12.5 });
    const text = r.content[0].text;
    expect(text).toContain("Projected reactivated patients: 1.3");
    expect(text).toContain("Projected recovered revenue: USD 437");
    expect(text).not.toContain("Projected recovered revenue: USD 333");
    const whole = await call("patient_recall_calculator", { inactive_patients: 400, avg_patient_value: 600 });
    expect(whole.content[0].text).toContain("Projected reactivated patients: 60.0");
    expect(whole.content[0].text).toContain("Projected recovered revenue: USD 36,000");
  });

  it("missed call revenue uses the unrounded missed new-patient calls", async () => {
    // 7.5 * 33.3% = 2.4975 calls; * 999.99 = 2,497.475 -> USD 2,497 (not 2.5 * 999.99 = 2,499.975)
    const r = await call("missed_call_calculator", { missed_calls_per_week: 7.5, new_patient_share_pct: 33.3, new_patient_value: 999.99 });
    const text = r.content[0].text;
    expect(text).toContain("Missed new-patient calls per week: 2.5");
    expect(text).toContain("at risk per week: USD 2,497");
    expect(text).toContain("at risk per year: USD 129,869");
  });

  it("marketing budget schema uses exclusiveMinimum 0 for monthly_revenue", async () => {
    const tool = ALL_TOOLS.find((t) => t.name === "marketing_budget_calculator")!;
    const prop = tool.inputSchema.properties.monthly_revenue;
    expect(prop.exclusiveMinimum).toBe(0);
    expect(prop.minimum).toBeUndefined();
    expect(prop.maximum).toBe(50000000);
    const zero = await call("marketing_budget_calculator", { practice_size: "small", goal: "reputation", monthly_revenue: 0 });
    expect(zero.isError).toBe(true);
  });
});
