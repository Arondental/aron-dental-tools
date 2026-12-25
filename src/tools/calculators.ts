import { ToolDefinition, InputError, formatUsd, formatUsdInput, formatInputNumber, requireEnum, requireNumberInRange, optionalNumberInRange } from "../types";

export const missedCallCalculatorTool: ToolDefinition = {
  name: "missed_call_calculator",
  title: "Dental Missed-Call Calculator",
  description:
    "Estimates weekly, monthly, and yearly new-patient production at risk from missed calls using only the numbers your dental practice enters.",
  pageUrl: "https://getaron.ai/tools/missed-call-calculator",
  annotations: {
    title: "Dental Missed-Call Calculator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      missed_calls_per_week: {
        type: "number",
        description: "Number of unanswered phone calls per week (0 to 10,000).",
        minimum: 0,
        maximum: 10000,
      },
      new_patient_share_pct: {
        type: "number",
        description: "Percentage of missed calls that are from new patients (0 to 100).",
        minimum: 0,
        maximum: 100,
      },
      new_patient_value: {
        type: "number",
        description: "Average value of a new patient in USD, 0 to 100,000 (for example, first-year production from your practice software).",
        minimum: 0,
        maximum: 100000,
      },
    },
    required: ["missed_calls_per_week", "new_patient_share_pct", "new_patient_value"],
    additionalProperties: false,
  },
  run(args) {
    const missedPerWeek = requireNumberInRange(args, "missed_calls_per_week", 0, 10000);
    const sharePct = requireNumberInRange(args, "new_patient_share_pct", 0, 100);
    const patientValue = requireNumberInRange(args, "new_patient_value", 0, 100000);

    const newPatientCallsPerWeek = missedPerWeek * (sharePct / 100);
    const perWeek = newPatientCallsPerWeek * patientValue;
    const perMonth = (perWeek * 52) / 12;
    const perYear = perWeek * 52;

    return [
      "Dental Missed-Call Estimate",
      "",
      "Inputs used (no built-in averages):",
      "- Missed calls per week: " + formatInputNumber(missedPerWeek),
      "- New-patient share: " + formatInputNumber(sharePct) + "%",
      "- Average new-patient value: " + formatUsdInput(patientValue),
      "",
      "Results:",
      "- Missed new-patient calls per week: " + newPatientCallsPerWeek.toFixed(1),
      "- Estimated new-patient production at risk per week: " + formatUsd(perWeek),
      "- Estimated new-patient production at risk per month: " + formatUsd(perMonth),
      "- Estimated new-patient production at risk per year: " + formatUsd(perYear),
      "",
      "Note: This estimate counts every missed new-patient call as one missed new patient, so treat it as an upper estimate. Some callers call back or book online later. It shows production at risk, not collected revenue.",
      "",
      "Interactive tool: https://getaron.ai/tools/missed-call-calculator",
      "Aron answers calls 24/7 and books new patients automatically: https://getaron.ai/features/ai-receptionist-for-dentists",
    ].join("\n");
  },
};

export const patientRecallCalculatorTool: ToolDefinition = {
  name: "patient_recall_calculator",
  title: "Dental Patient Recall Calculator",
  description:
    "Estimates annual revenue left on the table from inactive dental patients and projected recovery from a patient recall campaign.",
  pageUrl: "https://getaron.ai/tools/free-dental-patient-recall-calculator",
  annotations: {
    title: "Dental Patient Recall Calculator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      inactive_patients: {
        type: "number",
        description: "Number of inactive or overdue patients in your practice software (0 to 1,000,000).",
        minimum: 0,
        maximum: 1000000,
      },
      avg_patient_value: {
        type: "number",
        description: "Average annual revenue per returning patient in USD (0 to 100,000).",
        minimum: 0,
        maximum: 100000,
      },
      reactivation_rate_pct: {
        type: "number",
        description: "Optional expected reactivation rate percentage (defaults to 15, matching the calculator on getaron.ai).",
        minimum: 0,
        maximum: 100,
      },
    },
    required: ["inactive_patients", "avg_patient_value"],
    additionalProperties: false,
  },
  run(args) {
    const inactive = requireNumberInRange(args, "inactive_patients", 0, 1000000);
    const avgValue = requireNumberInRange(args, "avg_patient_value", 0, 100000);
    const ratePct = optionalNumberInRange(args, "reactivation_rate_pct", 0, 100, 15);

    const rate = ratePct / 100;
    const annualLostRevenue = inactive * avgValue;
    // Revenue uses the unrounded reactivated count; the count is displayed to 1 decimal.
    const recoveredPatients = inactive * rate;
    const recoveredRevenue = recoveredPatients * avgValue;

    return [
      "Dental Patient Recall Estimate",
      "",
      "Inputs:",
      "- Inactive patients: " + formatInputNumber(inactive),
      "- Average annual patient value: " + formatUsdInput(avgValue),
      "- Assumed reactivation rate: " + formatInputNumber(ratePct) + "%",
      "",
      "Results:",
      "- Annual revenue left on the table: " + formatUsd(annualLostRevenue),
      "- Projected reactivated patients: " + recoveredPatients.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      "- Projected recovered revenue: " + formatUsd(recoveredRevenue),
      "",
      "Note: Results depend on how overdue patients are and how you reach them. Combining SMS, email, and phone outreach typically performs better than a single channel. Adjust the reactivation rate to compare against your own results.",
      "",
      "Interactive tool: https://getaron.ai/tools/free-dental-patient-recall-calculator",
      "Aron runs automated patient reactivation campaigns across SMS and email: https://getaron.ai/features/patient-reactivation-for-dentists",
    ].join("\n");
  },
};

const PRACTICE_SIZES: Record<string, { label: string; monthlyRevenue: number }> = {
  solo: { label: "Solo Practice (1 dentist)", monthlyRevenue: 50000 },
  small: { label: "Small Group (2-3 dentists)", monthlyRevenue: 120000 },
  medium: { label: "Medium Group (4-6 dentists)", monthlyRevenue: 250000 },
  large: { label: "Large Group (7+ dentists)", monthlyRevenue: 500000 },
  dso: { label: "DSO / Multi-Location", monthlyRevenue: 1000000 },
};

const GOALS: Record<string, { label: string; weights: Record<string, number> }> = {
  "new-patients": {
    label: "Get More New Patients",
    weights: { seo: 0.30, ppc: 0.30, social: 0.10, reviews: 0.10, website: 0.10, content: 0.10 },
  },
  retain: {
    label: "Improve Patient Retention",
    weights: { seo: 0.10, ppc: 0.05, social: 0.25, reviews: 0.20, website: 0.15, content: 0.25 },
  },
  reputation: {
    label: "Build Online Reputation",
    weights: { seo: 0.15, ppc: 0.05, social: 0.15, reviews: 0.35, website: 0.10, content: 0.20 },
  },
  visibility: {
    label: "Increase Local Visibility",
    weights: { seo: 0.35, ppc: 0.20, social: 0.15, reviews: 0.10, website: 0.10, content: 0.10 },
  },
  all: {
    label: "All of the Above",
    weights: { seo: 0.25, ppc: 0.20, social: 0.15, reviews: 0.15, website: 0.10, content: 0.15 },
  },
};

export const marketingBudgetCalculatorTool: ToolDefinition = {
  name: "marketing_budget_calculator",
  title: "Dental Marketing Budget Calculator",
  description:
    "Recommends a monthly dental marketing budget and channel-by-channel breakdown based on practice size (or custom monthly revenue) and primary goal.",
  pageUrl: "https://getaron.ai/tools/free-dental-marketing-budget-calculator",
  annotations: {
    title: "Dental Marketing Budget Calculator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_size: {
        type: "string",
        enum: ["solo", "small", "medium", "large", "dso"],
        description: "Practice size tier: solo (1 dentist), small (2-3), medium (4-6), large (7+), or dso (multi-location).",
      },
      goal: {
        type: "string",
        enum: ["new-patients", "retain", "reputation", "visibility", "all"],
        description: "Primary marketing goal.",
      },
      monthly_revenue: {
        type: "number",
        description: "Optional custom monthly practice revenue in USD, greater than 0 and up to 50,000,000. Overrides the default revenue tier for practice_size.",
        exclusiveMinimum: 0,
        maximum: 50000000,
      },
    },
    required: ["practice_size", "goal"],
    additionalProperties: false,
  },
  run(args) {
    const sizeKey = requireEnum(args, "practice_size", ["solo", "small", "medium", "large", "dso"]);
    const goalKey = requireEnum(args, "goal", ["new-patients", "retain", "reputation", "visibility", "all"]);
    const size = PRACTICE_SIZES[sizeKey];
    const goal = GOALS[goalKey];
    const revenueGiven =
      args.monthly_revenue !== undefined &&
      args.monthly_revenue !== null &&
      !(typeof args.monthly_revenue === "string" && args.monthly_revenue.trim() === "");
    const customRev = optionalNumberInRange(args, "monthly_revenue", 0, 50000000, 0);
    if (revenueGiven && customRev === 0) {
      throw new InputError(
        "monthly_revenue must be greater than 0. Omit monthly_revenue to use the default revenue for " + sizeKey + " (" + formatUsd(size.monthlyRevenue) + ")."
      );
    }
    const monthlyRevenue = customRev > 0 ? customRev : size.monthlyRevenue;

    const basePercent = goalKey === "all" ? 0.07 : 0.05;
    const total = Math.round(monthlyRevenue * basePercent);
    const w = goal.weights;

    const breakdown = {
      seo: Math.round(total * w.seo),
      ppc: Math.round(total * w.ppc),
      social: Math.round(total * w.social),
      reviews: Math.round(total * w.reviews),
      website: Math.round(total * w.website),
      content: Math.round(total * w.content),
    };

    return [
      "Dental Marketing Budget Breakdown",
      "",
      "Profile:",
      "- Practice size: " + size.label,
      "- Monthly revenue basis: " + formatUsd(monthlyRevenue),
      "- Primary goal: " + goal.label,
      "- Allocation model: " + Math.round(basePercent * 100) + "% of monthly revenue",
      "",
      "Recommended monthly total: " + formatUsd(total) + " (" + formatUsd(total * 12) + " per year)",
      "",
      "Channel breakdown:",
      "- Local SEO & Google Business Profile (" + Math.round(w.seo * 100) + "%): " + formatUsd(breakdown.seo),
      "- Paid Search / PPC (" + Math.round(w.ppc * 100) + "%): " + formatUsd(breakdown.ppc),
      "- Social Media (" + Math.round(w.social * 100) + "%): " + formatUsd(breakdown.social),
      "- Review Generation & Reputation (" + Math.round(w.reviews * 100) + "%): " + formatUsd(breakdown.reviews),
      "- Website & Conversion Optimization (" + Math.round(w.website * 100) + "%): " + formatUsd(breakdown.website),
      "- Content & Patient Education (" + Math.round(w.content * 100) + "%): " + formatUsd(breakdown.content),
      "",
      "Interactive tool: https://getaron.ai/tools/free-dental-marketing-budget-calculator",
      "Aron brings local SEO, reviews, social media, and marketing automation into one platform: https://getaron.ai/features/marketing-automation-for-dentists",
    ].join("\n");
  },
};
