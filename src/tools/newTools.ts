import { renderMessages } from "./messagesContent";
import { buildScript, SCRIPT_LABELS } from "./scriptsContent";
import { CDT_EXTRAS, CATEGORY_EXAMPLES } from "./cdtContent";
import { ToolDefinition, requireEnum, optionalEnum, requireText, optionalText } from "../types";

export const patientMessageWriterTool: ToolDefinition = {
  name: "patient_message_writer",
  title: "Dental Patient Message Writer",
  description:
    "Generates reusable dental patient SMS or email message templates (recall, no-show, reactivation, review request, or appointment reminder) using safe placeholders, never patient details.",
  pageUrl: "https://getaron.ai/tools",
  annotations: {
    title: "Dental Patient Message Writer",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      message_type: {
        type: "string",
        enum: ["recall", "no_show", "reactivation", "review_request", "appointment_reminder"],
        description: "Purpose of the patient message.",
      },
      channel: {
        type: "string",
        enum: ["sms", "email"],
        description: "Delivery channel (sms or email). Defaults to sms.",
      },
      tone: {
        type: "string",
        enum: ["warm", "professional", "friendly", "concise"],
        description: "Message tone. Defaults to warm.",
      },
    },
    required: ["message_type"],
    additionalProperties: false,
  },
  run(args) {
    const type = requireEnum(args, "message_type", ["recall", "no_show", "reactivation", "review_request", "appointment_reminder"]);
    const channel = optionalEnum(args, "channel", ["sms", "email"], "sms");
    const tone = optionalEnum(args, "tone", ["warm", "professional", "friendly", "concise"], "warm");

    return renderMessages(type, channel, tone);
  },
};

export const frontDeskScriptGeneratorTool: ToolDefinition = {
  name: "front_desk_script_generator",
  title: "Dental Front-Desk Phone Script Generator",
  description:
    "Creates structured front-desk phone scripts for dental offices covering new patients, after-hours calls, insurance questions, billing questions or patients upset about a bill, emergencies, and cancellations.",
  pageUrl: "https://getaron.ai/tools",
  annotations: {
    title: "Dental Front-Desk Phone Script Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      scenario: {
        type: "string",
        enum: ["new_patient", "after_hours", "insurance_question", "billing_question", "emergency", "cancellation_reschedule"],
        description: "Front-desk call scenario.",
      },
      practice_name: {
        type: "string",
        description: "Optional practice name to insert into the script (defaults to [Practice Name]).",
      },
    },
    required: ["scenario"],
    additionalProperties: false,
  },
  run(args) {
    const scenario = requireEnum(args, "scenario", ["new_patient", "after_hours", "insurance_question", "billing_question", "emergency", "cancellation_reschedule"]);
    const practice = optionalText(args, "practice_name", 80, "[Practice Name]");

    return [
      "Dental Front-Desk Phone Script: " + SCRIPT_LABELS[scenario],
      "Practice: " + practice,
      "",
      ...buildScript(scenario, practice),
      "",
      "Aron's 24/7 AI receptionist answers calls, handles common questions, and books appointments automatically: https://getaron.ai/features/ai-receptionist-for-dentists",
    ].join("\n");
  },
};

const CDT_AND_INSURANCE_GLOSSARY: Record<string, { title: string; summary: string; frontDeskNote: string }> = {
  D0120: {
    title: "D0120: Periodic Oral Evaluation (Established Patient)",
    summary: "Routine checkup exam performed for an existing patient to check for changes in dental and medical health.",
    frontDeskNote: "Plans often pair this with frequency limits (commonly twice per year or once every 6 months).",
  },
  D0140: {
    title: "D0140: Limited Oral Evaluation (Problem-Focused)",
    summary: "Focused exam for a specific dental concern, such as a toothache, chipped tooth, or emergency visit.",
    frontDeskNote: "Verify whether the patient's plan counts limited exams toward their annual exam frequency limit.",
  },
  D0150: {
    title: "D0150: Comprehensive Oral Evaluation (New or Established Patient)",
    summary: "Thorough baseline examination of teeth, gums, bite, and oral tissues, usually at a new-patient visit.",
    frontDeskNote: "Many plans limit D0150 to once every 3 to 5 years per office.",
  },
  D0210: {
    title: "D0210: Intraoral Complete Series of Radiographic Images (FMX)",
    summary: "Full mouth series of dental X-rays used to evaluate all teeth and supporting bone.",
    frontDeskNote: "Often subject to a 3-year or 5-year frequency limit and may share frequency with a panoramic X-ray (D0330).",
  },
  D0274: {
    title: "D0274: Bitewings, Four Radiographic Images",
    summary: "Four bitewing X-rays used to check for cavities between back teeth and monitor bone levels.",
    frontDeskNote: "Commonly covered once per calendar year or once every 12 months, depending on the plan.",
  },
  D0330: {
    title: "D0330: Panoramic Radiographic Image",
    summary: "Single wide-view X-ray showing the full upper and lower jaws, wisdom teeth, and sinus areas.",
    frontDeskNote: "Check whether the plan shares frequency limits between D0330 and D0210.",
  },
  D1110: {
    title: "D1110: Prophylaxis, Adult",
    summary: "Routine preventive dental cleaning for adults to remove plaque, tartar, and surface stains above the gumline.",
    frontDeskNote: "Usually classified under preventive care; confirm whether the plan uses calendar-year or rolling 6-month intervals.",
  },
  D1120: {
    title: "D1120: Prophylaxis, Child",
    summary: "Routine preventive dental cleaning for children with primary or transitional dentition.",
    frontDeskNote: "Check the plan's age cutoff for D1120 vs D1110 (often age 12, 13, or 14 depending on the payer).",
  },
  D1206: {
    title: "D1206: Topical Application of Fluoride Varnish",
    summary: "Protective fluoride varnish applied to teeth to strengthen enamel and help prevent decay.",
    frontDeskNote: "Check age limits on the patient's plan; adult fluoride is sometimes not covered unless medically indicated.",
  },
  D1351: {
    title: "D1351: Sealant, Per Tooth",
    summary: "Thin protective coating placed on the chewing grooves of back teeth to help prevent cavities.",
    frontDeskNote: "Plans typically restrict coverage by patient age and tooth type (often permanent molars).",
  },
  D2391: {
    title: "D2391: Resin-Based Composite, One Surface, Posterior",
    summary: "Tooth-colored filling on one surface of a back tooth.",
    frontDeskNote: "Some plans apply an alternate benefit (downgrade) to amalgam on posterior teeth, leaving the patient responsible for the difference.",
  },
  D2392: {
    title: "D2392: Resin-Based Composite, Two Surfaces, Posterior",
    summary: "Tooth-colored filling covering two surfaces of a back tooth.",
    frontDeskNote: "Check for posterior composite downgrade clauses during benefits verification.",
  },
  D2740: {
    title: "D2740: Crown, Porcelain/Ceramic",
    summary: "Full-coverage tooth-colored ceramic crown used to restore a damaged or heavily filled tooth.",
    frontDeskNote: "Typically classified as Major restorative; check waiting periods, replacement frequency (often 5 to 7 years), and pre-authorization rules.",
  },
  D2750: {
    title: "D2750: Crown, Porcelain Fused to High Noble Metal",
    summary: "Crown combining a metal substructure with a tooth-colored porcelain exterior.",
    frontDeskNote: "Typically Major restorative; confirm whether pre-treatment X-rays and clinical narratives are required.",
  },
  D2950: {
    title: "D2950: Core Buildup, Including Any Pins When Required",
    summary: "Foundation material placed inside a damaged tooth so a crown has enough structure to stay secure.",
    frontDeskNote: "Some payers bundle D2950 with the crown unless documentation shows substantial missing tooth structure.",
  },
  D3330: {
    title: "D3330: Endodontic Therapy, Molar Tooth",
    summary: "Root canal therapy on a back molar tooth to remove infected pulp and save the tooth.",
    frontDeskNote: "Check whether the plan categorizes endodontics as Basic or Major and whether a waiting period applies.",
  },
  D4341: {
    title: "D4341: Periodontal Scaling and Root Planing, Four or More Teeth Per Quadrant",
    summary: "Deep cleaning below the gumline in one quadrant of the mouth to treat periodontal (gum) disease.",
    frontDeskNote: "Payers generally require periodontal charting and X-rays showing bone loss; check quadrant-per-day limits.",
  },
  D4910: {
    title: "D4910: Periodontal Maintenance",
    summary: "Ongoing maintenance cleaning for patients who have previously been treated for periodontal disease.",
    frontDeskNote: "Confirm how many D4910 visits per year are covered and whether they share frequency with D1110.",
  },
  D6010: {
    title: "D6010: Surgical Placement of Implant Body, Endosteal Implant",
    summary: "Surgical placement of a dental implant post into the jawbone to replace a missing tooth root.",
    frontDeskNote: "Always verify whether the plan includes implant coverage, missing tooth clauses, and annual maximums.",
  },
  D7140: {
    title: "D7140: Extraction, Erupted Tooth or Exposed Root",
    summary: "Routine (simple) removal of a visible tooth.",
    frontDeskNote: "Usually categorized under Basic oral surgery; verify deductible application.",
  },
  D7210: {
    title: "D7210: Extraction, Erupted Tooth Requiring Removal of Bone and/or Sectioning",
    summary: "Surgical removal of a tooth that requires sectioning or bone removal.",
    frontDeskNote: "May require X-ray documentation; check whether the plan classifies surgical extractions as Basic or Major.",
  },
  D8080: {
    title: "D8080: Comprehensive Orthodontic Treatment of the Adolescent Dentition",
    summary: "Full orthodontic treatment (such as braces or clear aligners) for adolescents.",
    frontDeskNote: "Orthodontic benefits usually have a separate lifetime maximum rather than an annual maximum, and pay out over time.",
  },
  D8090: {
    title: "D8090: Comprehensive Orthodontic Treatment of the Adult Dentition",
    summary: "Full orthodontic treatment for adult patients.",
    frontDeskNote: "Verify adult orthodontic eligibility and age limits, as many plans cover children only.",
  },
  D9944: {
    title: "D9944: Occlusal Guard, Hard Appliance, Full Arch",
    summary: "Custom hard nightguard covering a full arch to protect teeth from grinding or clenching.",
    frontDeskNote: "Check if the plan covers occlusal guards only for bruxism or after periodontal/restorative treatment, and check frequency limits.",
  },
  DEDUCTIBLE: {
    title: "Deductible",
    summary: "The fixed amount a patient pays out of pocket each benefit year before the dental plan begins sharing costs on applicable services.",
    frontDeskNote: "Many dental plans waive the deductible for preventive care (exams, cleanings, X-rays) and apply it to Basic and Major care.",
  },
  "ANNUAL MAXIMUM": {
    title: "Annual Maximum",
    summary: "The total amount a dental insurance plan will pay toward a patient's covered dental care during a single benefit year.",
    frontDeskNote: "Once a patient reaches their annual maximum, remaining treatment costs for that year are the patient's responsibility.",
  },
  "WAITING PERIOD": {
    title: "Waiting Period",
    summary: "A set length of time (often 6 to 12 months) after a plan starts before Basic or Major procedures become eligible for coverage.",
    frontDeskNote: "Always check waiting periods for new-plan patients before presenting a Major treatment estimate.",
  },
  "FREQUENCY LIMITATION": {
    title: "Frequency Limitation",
    summary: "A plan rule limiting how often a procedure is covered within a given period (for example, cleanings twice per year or crowns once every 5 years).",
    frontDeskNote: "Check whether the plan counts by calendar year or exact rolling months (e.g. 6 months + 1 day).",
  },
  EOB: {
    title: "Explanation of Benefits (EOB)",
    summary: "The statement sent by the dental insurer after processing a claim showing billed amount, allowed fee, plan payment, and patient responsibility.",
    frontDeskNote: "Remind patients that an EOB is not a bill from the insurer; it explains how the claim was processed.",
  },
  "PRE-AUTHORIZATION": {
    title: "Pre-Authorization (Pre-Determination of Benefits)",
    summary: "A request submitted to the insurer before treatment to get an estimate of what the plan expects to cover.",
    frontDeskNote: "Clarify to patients that a pre-determination is an estimate, not a guarantee of payment.",
  },
  "MISSING TOOTH CLAUSE": {
    title: "Missing Tooth Clause",
    summary: "A policy rule under which a plan will not cover replacing a tooth that was already missing before the patient's coverage began.",
    frontDeskNote: "Check this clause before estimating bridges, partial dentures, or dental implants.",
  },
  DOWNGRADE: {
    title: "Alternate Benefit / Downgrade",
    summary: "When a plan pays based on a lower-cost covered alternative (such as an amalgam filling instead of a tooth-colored composite on a molar), and the patient pays the difference.",
    frontDeskNote: "Explain downgrades upfront so patients understand why their estimated copay differs from the base percentage.",
  },
  COB: {
    title: "Coordination of Benefits (COB)",
    summary: "Rules that determine which dental plan pays first (primary) and second (secondary) when a patient has two dental plans.",
    frontDeskNote: "Check whether the secondary plan has a non-duplication of benefits clause, which can limit secondary payouts.",
  },
  UCR: {
    title: "Usual, Customary, and Reasonable (UCR)",
    summary: "The fee ceiling an insurer uses to calculate reimbursement for out-of-network dental services in a given geographic area.",
    frontDeskNote: "For out-of-network visits, if the office fee exceeds the plan's UCR allowance, the patient may be responsible for the difference.",
  },
};

export const cdtInsuranceExplainerTool: ToolDefinition = {
  name: "cdt_insurance_explainer",
  title: "CDT Code & Dental Insurance Explainer",
  description:
    "Explains any CDT dental procedure code, such as D1110 (adult cleaning) or D2740 (porcelain crown), and how dental insurance typically covers it, plus common dental insurance terms, in plain English for front-desk staff (informational only, not billing or clinical advice).",
  pageUrl: "https://getaron.ai/tools",
  annotations: {
    title: "CDT Code & Dental Insurance Explainer",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "A CDT code (e.g. D0120, D1110, D2740, D4341) or dental insurance term (e.g. deductible, annual maximum, waiting period, downgrade, COB, EOB).",
      },
    },
    required: ["query"],
    additionalProperties: false,
  },
  run(args) {
    const raw = requireText(args, "query", 120);

    const upper = raw.toUpperCase().trim();
    const codeMatch = upper.match(/\bD\d{4}\b/);

    // Match only an exact code, an exact term, or a query of 3+ characters found inside a title.
    let entry = codeMatch ? CDT_AND_INSURANCE_GLOSSARY[codeMatch[0]] : CDT_AND_INSURANCE_GLOSSARY[upper];
    if (!entry && !codeMatch) {
      for (const [key, val] of Object.entries(CDT_AND_INSURANCE_GLOSSARY)) {
        if (val.title.toUpperCase() === upper || key === upper) {
          entry = val;
          break;
        }
      }
    }
    if (!entry && !codeMatch && upper.length >= 3) {
      for (const val of Object.values(CDT_AND_INSURANCE_GLOSSARY)) {
        if (val.title.toUpperCase().includes(upper)) {
          entry = val;
          break;
        }
      }
    }

    if (entry) {
      const key = Object.keys(CDT_AND_INSURANCE_GLOSSARY).find((k) => CDT_AND_INSURANCE_GLOSSARY[k] === entry) || "";
      const extra = CDT_EXTRAS[key];
      const lines = [entry.title];
      if (extra) lines.push("Category: " + extra.category);
      lines.push("", "Plain-English explanation: " + entry.summary, "");
      if (extra) lines.push("Related codes the front desk may see: " + extra.related, "");
      lines.push("Front-desk tip: " + entry.frontDeskNote);
      if (extra) {
        lines.push("", "What to verify on the plan", ...extra.verify.map((v) => "- " + v));
        lines.push("", "Common reasons claims are delayed", ...extra.delayed.map((v) => "- " + v));
        lines.push("", "How to explain it to a patient", '"' + extra.explain + '"');
      }
      lines.push(
        "",
        "Note: This explanation is for general front-desk education only and is not billing, coding, or clinical advice. Always verify current CDT guidelines and each patient's plan details.",
        "",
        "Aron automates dental insurance verification before the patient arrives: https://getaron.ai/features/insurance-verification-for-dentists"
      );
      return lines.join("\n");
    }

    // Fallback for unlisted CDT codes by category prefix
    let categoryNote = "This term or code is not in the quick-reference glossary.";
    if (codeMatch) {
      const prefix = codeMatch[0].slice(0, 2);
      const categories: Record<string, string> = {
        D0: "Diagnostic (exams, X-rays, diagnostic imaging)",
        D1: "Preventive (cleanings, fluoride, sealants)",
        D2: "Restorative (fillings, crowns, inlays/onlays)",
        D3: "Endodontics (root canal therapy)",
        D4: "Periodontics (gum disease therapy and maintenance)",
        D5: "Prosthodontics, removable (dentures and partials)",
        D6: "Implant services and fixed prosthodontics (implants, bridges)",
        D7: "Oral and maxillofacial surgery (extractions, biopsies)",
        D8: "Orthodontics (braces, aligners, retainers)",
        D9: "Adjunctive general services (anesthesia, occlusal guards, palliative care)",
      };
      const cat = categories[prefix];
      if (cat) {
        categoryNote = codeMatch[0] + " falls under the CDT " + prefix + "xxx category: " + cat + ".";
      }
    }

    const examples = codeMatch ? CATEGORY_EXAMPLES[codeMatch[0].slice(0, 2)] || [] : [];
    const exampleLines = examples.length
      ? ["", "Common codes in this category that this tool explains:", ...examples.map((c) => "- " + CDT_AND_INSURANCE_GLOSSARY[c].title)]
      : [];

    return [
      "CDT / Insurance Lookup: " + raw,
      "",
      categoryNote,
      ...exampleLines,
      "",
      "Front-desk checklist:",
      "- Confirm the code description in your current ADA CDT manual.",
      "- Verify the patient's plan benefits: frequency limits, waiting periods, downgrade rules, and pre-authorization requirements.",
      "- Check how much of the annual maximum remains and whether the deductible applies.",
      "- Document clinical necessity where required.",
      "",
      "Common reasons claims are delayed",
      "- Missing X-rays or clinical notes requested by the payer.",
      "- Frequency or replacement limit not met.",
      "- Coordination of benefits information missing when the patient has two plans.",
      "",
      "Note: This guidance is for general front-desk education only and is not billing, coding, or clinical advice.",
      "",
      "Aron automates dental insurance verification before the patient arrives: https://getaron.ai/features/insurance-verification-for-dentists",
    ].join("\n");
  },
};

export const aboutAronTool: ToolDefinition = {
  name: "about_aron",
  title: "About Aron Dental AI",
  description:
    "Returns the official company profile for Aron Dental AI, including who built Aron Dental Tools and links to getaron.ai.",
  pageUrl: "https://getaron.ai/about",
  annotations: {
    title: "About Aron Dental AI",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
  run() {
    return [
      "About Aron Dental AI",
      "",
      "Aron Dental AI is made by Aron Digital LLC, founded in January 2026 in New York. Haroon Bhutta is Founder and CEO. Aron is an all-in-one AI front desk and growth platform for dental practices, and a HIPAA-compliant platform.",
      "",
      "Links:",
      "- Website: https://getaron.ai",
      "- About Aron: https://getaron.ai/about",
      "- Free Dental Tools: https://getaron.ai/tools",
      "- Schedule a Demo: https://getaron.ai/schedule-demo",
    ].join("\n");
  },
};
