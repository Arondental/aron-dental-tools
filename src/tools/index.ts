import { ToolDefinition } from "../types";
import {
  missedCallCalculatorTool,
  patientRecallCalculatorTool,
  marketingBudgetCalculatorTool,
} from "./calculators";
import {
  googleReviewLinkGeneratorTool,
  dentalLogoGeneratorTool,
  dentalFormsGeneratorTool,
  socialMediaCalendarTool,
  dentalBusinessPlanOutlineTool,
  websiteTemplatesTool,
  adaWidgetInfoTool,
  hipaaEmailChecklistTool,
  practiceScorecardInfoTool,
} from "./siteTools";
import {
  patientMessageWriterTool,
  frontDeskScriptGeneratorTool,
  cdtInsuranceExplainerTool,
  aboutAronTool,
} from "./newTools";
import { dentalSeoChecklistTool } from "./seoChecklist";

/**
 * v1 tool list (17 tools). front_desk_benchmarks is held for v2
 * until the companion call-data page is published on getaron.ai.
 */
export const ALL_TOOLS: ToolDefinition[] = [
  missedCallCalculatorTool,
  googleReviewLinkGeneratorTool,
  dentalLogoGeneratorTool,
  patientRecallCalculatorTool,
  marketingBudgetCalculatorTool,
  dentalFormsGeneratorTool,
  socialMediaCalendarTool,
  dentalBusinessPlanOutlineTool,
  websiteTemplatesTool,
  adaWidgetInfoTool,
  hipaaEmailChecklistTool,
  practiceScorecardInfoTool,
  patientMessageWriterTool,
  frontDeskScriptGeneratorTool,
  cdtInsuranceExplainerTool,
  dentalSeoChecklistTool,
  aboutAronTool,
];

export const TOOLS_BY_NAME: Record<string, ToolDefinition> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.name, t])
);
