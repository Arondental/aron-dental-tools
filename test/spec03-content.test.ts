import { describe, it, expect } from "vitest";
import { handleJsonRpcMessage } from "../src/mcp";

async function call(name: string, args: Record<string, unknown>) {
  const res = await handleJsonRpcMessage(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    {}
  );
  const r = res?.result as { content: { text: string }[]; isError: boolean };
  expect(r.isError, name + " " + JSON.stringify(args)).toBe(false);
  return r.content[0].text;
}

const BANNED = [
  "clearinghouse", "free trial", "risk-free", "no long-term contracts", "hipaa-aligned", "soc 2", "hipaa certified", "aaron", "\u2014", "$",
];

function links(text: string): string[] {
  return text.match(/https:\/\/getaron\.ai[^\s]*/g) || [];
}

function checkCommon(text: string, label: string) {
  const lower = text.toLowerCase();
  for (const b of BANNED) expect(lower.includes(b), label + " contains banned term " + JSON.stringify(b)).toBe(false);
  expect(text, label).not.toContain("Explore all free dental tools");
  expect(links(text).length, label + " CTA count").toBe(1);
}

describe("spec 03: content tools upgrades", () => {
  it("forms: every form type is a fill-in template with the review note and one CTA", async () => {
    for (const form_type of ["intake", "medical_history", "treatment_consent", "hipaa_acknowledgment", "financial_policy", "cosmetic_consent"]) {
      const text = await call("dental_forms_generator", { form_type, practice_name: "Bright Smile Dental", city: "Austin, TX", phone: "(512) 555-0100" });
      expect(text).toContain("Bright Smile Dental | Austin, TX | (512) 555-0100");
      expect(text).toContain("All fields are blank placeholders. Never enter patient information into public tools.");
      expect(text).toContain("______");
      expect(text).toContain("Template only. Have your attorney or compliance advisor review this form for your state requirements before use.");
      checkCommon(text, form_type);
    }
    const intake = await call("dental_forms_generator", { form_type: "intake", practice_name: "Bright Smile Dental" });
    expect(intake).toContain("2. Parent or Legal Guardian (if the patient is a minor)");
    expect(intake).toContain("[ ] Routine exam and cleaning");
    const med = await call("dental_forms_generator", { form_type: "medical_history", practice_name: "Bright Smile Dental" });
    for (const s of ["Pacemaker", "Bisphosphonate or osteoporosis medication", "Vaping", "Hospitalizations or Surgeries", "Changes Since Last Visit", "Guardian signature (for minors)"]) expect(med).toContain(s);
    const hipaa = await call("dental_forms_generator", { form_type: "hipaa_acknowledgment", practice_name: "Bright Smile Dental" });
    expect(hipaa).toContain("Patient declined to sign");
    const fin = await call("dental_forms_generator", { form_type: "financial_policy", practice_name: "Bright Smile Dental" });
    expect(fin).toContain("estimates are not guarantees".replace("estimates", "Estimates"));
    expect(fin).toContain("at least ______ hours notice");
  });

  it("scripts: readable scenario names, structure, identity check and safety wording", async () => {
    const labels: Record<string, string> = {
      new_patient: "New patient call",
      after_hours: "After-hours call",
      insurance_question: "Insurance question",
      billing_question: "Billing question",
      emergency: "Emergency call",
      cancellation_reschedule: "Cancellation or reschedule call",
    };
    for (const [scenario, label] of Object.entries(labels)) {
      const text = await call("front_desk_script_generator", { scenario, practice_name: "Bright Smile Dental" });
      expect(text.startsWith("Dental Front-Desk Phone Script: " + label)).toBe(true);
      expect(text).not.toContain("(" + scenario + ")");
      for (const s of ["Goal:", "Objection handling", "Close", "Quick tips"]) expect(text, scenario + " " + s).toContain(s);
      expect(text).toContain("Bright Smile Dental");
      checkCommon(text, scenario);
    }
    const ins = await call("front_desk_script_generator", { scenario: "insurance_question" });
    expect(ins).toContain("Let me check whether we participate with your plan");
    expect(ins).not.toContain("most major PPO");
    const bill = await call("front_desk_script_generator", { scenario: "billing_question" });
    expect(bill).toContain("Identity check");
    const em = await call("front_desk_script_generator", { scenario: "emergency" });
    expect(em).toContain("call 911 or go to the nearest emergency room");
    expect(em).toContain("Hold the tooth by the crown");
    const ah = await call("front_desk_script_generator", { scenario: "after_hours" });
    expect(ah).toContain("breathing or swallowing");
    expect(ah).toContain("[Time]");
  });

  it("messages: SMS has 3 variants with counts, email has 2 variants, follow-up and timing", async () => {
    for (const message_type of ["recall", "no_show", "reactivation", "review_request", "appointment_reminder"]) {
      for (const tone of ["warm", "professional", "friendly", "concise"]) {
        const sms = await call("patient_message_writer", { message_type, channel: "sms", tone });
        const counts = [...sms.matchAll(/^Variant [ABC], .* \((\d+) characters\)$/gm)].map((m) => Number(m[1]));
        expect(counts.length, message_type + " " + tone).toBe(3);
        expect(counts[0], message_type + " " + tone + " variant A length").toBeLessThanOrEqual(160);
        expect((sms.match(/Reply STOP to opt out\./g) || []).length).toBe(4);
        expect(sms).toContain("Follow-up");
        expect(sms).toContain("When to send");
        expect(sms).toContain("[Patient First Name]");
        checkCommon(sms, message_type + " sms " + tone);

        const email = await call("patient_message_writer", { message_type, channel: "email", tone });
        expect(email).toContain("Variant A, standard");
        expect(email).toContain("Variant B, short");
        expect((email.match(/Subject option 1:/g) || []).length).toBe(2);
        expect((email.match(/Preview text:/g) || []).length).toBe(2);
        expect(email).toContain("Follow-up");
        checkCommon(email, message_type + " email " + tone);
      }
    }
    const warm = await call("patient_message_writer", { message_type: "recall", tone: "warm" });
    const prof = await call("patient_message_writer", { message_type: "recall", tone: "professional" });
    expect(warm).not.toBe(prof);
    const review = await call("patient_message_writer", { message_type: "review_request" });
    expect(review).toContain("never offer anything in exchange for a review");
  });

  it("business plan: stage sections, specialty notes, goals and documents", async () => {
    for (const practice_stage of ["startup", "acquisition", "expansion", "growth"]) {
      const text = await call("dental_business_plan_outline", { practice_stage });
      expect(text).toContain("90-Day Action List");
      expect(text).toContain("Documents to prepare");
      expect(text).toContain("Goals to plan for:");
      checkCommon(text, practice_stage);
    }
    const startup = await call("dental_business_plan_outline", { practice_stage: "startup", practice_type: "orthodontics", goals: "open in 12 months" });
    expect(startup).toContain("10. Orthodontic Practice Notes");
    expect(startup).toContain("Goals to plan for: open in 12 months. Tie each milestone above to a target date.");
    const acq = await call("dental_business_plan_outline", { practice_stage: "acquisition", practice_type: "pediatric dentistry" });
    expect(acq).toContain("Chart audit checklist");
    expect(acq).toContain("Pediatric Practice Notes");
    const exp = await call("dental_business_plan_outline", { practice_stage: "expansion", practice_type: "multi-location" });
    expect(exp).toContain("Operatories vs second location decision");
    expect(exp).toContain("Multi-Location Practice Notes");
    const growth = await call("dental_business_plan_outline", { practice_stage: "growth" });
    expect(growth).toContain("Schedule utilization");
  });

  it("social: specialty banks, visuals, CTAs, hashtags, English month for Spanish input", async () => {
    for (const practice_type of ["general dentistry", "orthodontics", "pediatric", "cosmetic", "oral surgery", "periodontics", "endodontics", "unknown type"]) {
      for (const weeks of [1, 2, 4]) {
        const text = await call("social_media_calendar", { practice_type, weeks, month: "October" });
        const posts = (text.match(/^- Week \d, \w{3} \(/gm) || []).length;
        expect(posts, practice_type + " " + weeks).toBe(weeks === 1 ? 3 : weeks === 4 ? 12 : 6);
        expect((text.match(/Visual: /g) || []).length).toBe(posts);
        expect((text.match(/Call to action: /g) || []).length).toBe(posts);
        expect((text.match(/Hashtags: /g) || []).length).toBe(posts);
        expect(text).toContain("National Dental Hygiene Month");
        checkCommon(text, practice_type);
      }
    }
    const es = await call("social_media_calendar", { practice_type: "orthodontics", month: "Febrero", weeks: 1 });
    expect(es).toContain("Dental Social Media Calendar (February)");
    expect(es).not.toContain("Febrero");
    expect(es).toContain("Children's Dental Health Month");
    const fun = await call("social_media_calendar", { practice_type: "orthodontics", month: "August", weeks: 1, tone: "fun" });
    const prof = await call("social_media_calendar", { practice_type: "orthodontics", month: "August", weeks: 1, tone: "professional" });
    expect(fun).not.toBe(prof);
    expect(fun).toContain("[Back-to-School Smiles]");
  });

  it("CDT: known codes and terms get the fuller structure, unknown codes get category examples", async () => {
    const d2740 = await call("cdt_insurance_explainer", { query: "D2740" });
    expect(d2740).toContain("Category: Restorative (crowns)");
    expect(d2740).toContain("Related codes the front desk may see:");
    expect(d2740).toContain("What to verify on the plan");
    expect(d2740).toContain("Common reasons claims are delayed");
    expect(d2740).toContain("How to explain it to a patient");
    for (const q of ["D0120", "D1110", "D4341", "D8080", "deductible", "downgrade", "COB", "annual maximum"]) {
      const text = await call("cdt_insurance_explainer", { query: q });
      expect(text, q).toContain("What to verify on the plan");
      checkCommon(text, q);
    }
    const unknown = await call("cdt_insurance_explainer", { query: "D2751" });
    expect(unknown).toContain("D2xxx category: Restorative");
    expect(unknown).toContain("Common codes in this category that this tool explains:");
    expect(unknown).toContain("D2740: Crown, Porcelain/Ceramic");
    checkCommon(unknown, "unknown");
    const term = await call("cdt_insurance_explainer", { query: "a" });
    expect(term).toContain("not in the quick-reference glossary");
  });
});
