// Spec 03: stage-specific business plan outlines for dental_business_plan_outline.

type Stage = "startup" | "acquisition" | "expansion" | "growth";

interface Specialty {
  key: string;
  label: string;
  services: string;
  market: string;
  team: string;
  notes: string[];
}

const SPECIALTIES: Specialty[] = [
  {
    key: "orthodont",
    label: "Orthodontic Practice Notes",
    services: "braces, clear aligners, early treatment, retainers",
    market: "Nearby orthodontists and general dentists offering aligners.",
    team: "Orthodontist schedule, treatment coordinators, orthodontic assistants, front desk.",
    notes: [
      "Plan consultation flow and case presentation for parents and adult patients.",
      "Plan recall and adjustment scheduling capacity as active patients grow.",
      "Plan retention visits and retainer replacement policies.",
    ],
  },
  {
    key: "pediatric",
    label: "Pediatric Practice Notes",
    services: "first visits, preventive care and sealants, children's emergency care, comfort options",
    market: "Nearby pediatric dentists and general dentists who see children.",
    team: "Pediatric dentist schedule, hygienists, dental assistants, front desk.",
    notes: [
      "Plan a welcoming first visit and parent communication.",
      "Plan recall scheduling around school calendars.",
      "Plan referral relationships with pediatricians and local schools.",
    ],
  },
  {
    key: "cosmetic",
    label: "Cosmetic Practice Notes",
    services: "whitening, veneers, bonding, smile makeovers",
    market: "Nearby practices offering cosmetic dentistry.",
    team: "Dentist schedule, treatment coordinators, dental assistants, front desk.",
    notes: [
      "Plan consultation flow and case presentation for elective treatment.",
      "Plan before and after photo use with documented patient consent.",
      "Plan financing conversations for higher-value treatment.",
    ],
  },
  {
    key: "oral surg",
    label: "Oral Surgery Practice Notes",
    services: "extractions, dental implants, wisdom teeth removal",
    market: "Nearby oral surgeons and general dentists.",
    team: "Oral surgeon schedule, surgical assistants, referral coordinators, front desk.",
    notes: [
      "Plan referral relationships with general dentists and specialists.",
      "Plan consultation and follow-up flow for surgical patients.",
      "Plan sedation and safety protocols.",
    ],
  },
  {
    key: "periodon",
    label: "Periodontal Practice Notes",
    services: "gum therapy, scaling and root planing, periodontal maintenance, implants",
    market: "Nearby periodontists and general dentists.",
    team: "Periodontist schedule, hygienists, referral coordinators, front desk.",
    notes: [
      "Plan referral relationships with general dentists.",
      "Plan periodontal maintenance recall scheduling.",
      "Plan patient education for ongoing gum care.",
    ],
  },
  {
    key: "endodon",
    label: "Endodontic Practice Notes",
    services: "root canal therapy, retreatment, emergency visits",
    market: "Nearby endodontists and general dentists.",
    team: "Endodontist schedule, dental assistants, referral coordinators, front desk.",
    notes: [
      "Plan referral relationships with general dentists.",
      "Plan scheduling for urgent and referred patients.",
      "Plan follow-up communication with referring dentists.",
    ],
  },
  {
    key: "multi",
    label: "Multi-Location Practice Notes",
    services: "shared core services across locations",
    market: "Nearby groups and practices in each location's service area.",
    team: "Provider schedules by location, regional managers, front desk teams.",
    notes: [
      "Plan consistent patient experience and branding across locations.",
      "Plan centralized phones, scheduling and reporting.",
      "Plan a location page for each office.",
    ],
  },
];

function detectSpecialty(practiceType: string): Specialty | null {
  const p = practiceType.toLowerCase();
  if (/ortho/.test(p)) return SPECIALTIES[0];
  if (/pediatric|paediatric|kids|children/.test(p)) return SPECIALTIES[1];
  if (/cosmetic/.test(p)) return SPECIALTIES[2];
  if (/oral surg|implant/.test(p)) return SPECIALTIES[3];
  if (/perio/.test(p)) return SPECIALTIES[4];
  if (/endo/.test(p)) return SPECIALTIES[5];
  if (/multi|dso|group/.test(p)) return SPECIALTIES[6];
  return null;
}

const STAGE_FOCUS: Record<Stage, string> = {
  startup: "Site selection, build-out budget, equipment financing, credentialing timeline, and pre-launch local SEO.",
  acquisition: "Chart audit, hygiene retention plan, staff transition, patient communication letter, and lender cash-flow coverage.",
  expansion: "Adding operatories or a second location, associate hiring plan, centralized phone coverage, and cross-location marketing.",
  growth: "Reducing missed calls, improving case acceptance, reactivating overdue recall patients, and scaling Google reviews.",
};

export function renderBusinessPlan(stage: Stage, practiceType: string, goals: string, goalsGiven: boolean): string {
  const sp = detectSpecialty(practiceType);
  const startup = stage === "startup";
  const lines: string[] = [
    "Dental Business Plan Outline (" + stage.toUpperCase() + ")",
    "Practice type: " + practiceType,
    "Goals: " + goals,
    "Stage focus: " + STAGE_FOCUS[stage],
    "",
    "1. Executive Summary",
    startup ? "- Mission, ownership structure, location and opening target." : "- Mission, ownership structure, location and planning horizon.",
    "- The problem you solve for patients in your area and why your practice is the right choice.",
    "- 1-year and 3-year targets.",
    "",
    "2. Practice and Clinical Services",
    "- Core services: " + (sp ? sp.services : "preventive care, restorative care, emergency care and cosmetic options") + ".",
    "- Treatment approach, technology and patient experience.",
    sp && sp.key === "orthodont" ? "- Fee and insurance mix, including orthodontic payment plans." : "- Fee and insurance mix, including payment options.",
    "",
    "3. Local Market and Competitor Analysis",
    sp && sp.key === "orthodont" ? "- Service area demographics, including families with school-age children." : "- Service area demographics and patient needs.",
    "- " + (sp ? sp.market : "Nearby dental practices and specialists."),
    "- Referral sources: " + (sp && sp.key === "orthodont" ? "general dentists, pediatric dentists and schools." : "other dental practices, physicians and community partners."),
    "",
    "4. Patient Acquisition and Marketing Plan",
    "- Google Business Profile, local SEO, service pages and nearby city pages.",
    sp && sp.key === "orthodont" ? "- Website conversion, online booking and free consultation requests." : "- Website conversion, online booking and appointment requests.",
    "- Review generation and referral relationships with local dentists.",
  ];
  if (startup) lines.push("- Pre-launch timeline: website and profile live before opening.");
  if (stage === "expansion") lines.push("- Cross-location marketing and a location page plan for each office.");
  if (stage === "growth") lines.push("- Missed calls, reviews and overdue recall reactivation as growth levers.");

  lines.push(
    "",
    "5. Front-Desk and Operations Plan",
    "- Phone coverage, including after-hours calls.",
    sp && sp.key === "orthodont" ? "- Consultation scheduling and follow-up for undecided patients." : "- Appointment scheduling and follow-up for undecided patients.",
    "- Digital intake forms, insurance verification and payment plan setup."
  );
  if (stage === "expansion") lines.push("- Centralized phones and scheduling across locations.");
  if (stage === "acquisition") lines.push("- Staff and patient transition letter plan.");

  lines.push(
    "",
    "6. Team and Staffing Plan",
    "- " + (sp ? sp.team : "Provider schedule, hygienists, dental assistants, front desk."),
    startup ? "- Hiring timeline and training before opening." : "- Hiring plan, training and role coverage.",
    "",
    "7. Financial Projections",
    startup ? "- Build-out, equipment and working capital needs." : "- Capital needs, equipment and working capital.",
    "- Monthly overhead, break-even patient volume, production vs collections.",
    "- 3-year cash-flow forecast and funding sources."
  );
  if (stage === "acquisition") lines.push("- Lender cash-flow coverage for the purchase.");

  lines.push("", "8. Risks and Mitigation");
  if (startup) lines.push("- Build-out delays, credentialing delays, hiring, slower-than-planned new patient flow.");
  else if (stage === "acquisition") lines.push("- Patient attrition after the sale, staff turnover, records transition, slower-than-planned collections.");
  else if (stage === "expansion") lines.push("- Construction or lease delays, associate hiring, uneven demand across locations.");
  else lines.push("- Staffing continuity, payer mix shifts, missed calls, slower recall response.");
  lines.push("- Compliance: HIPAA, OSHA and state dental board requirements.");

  const stageSections: Record<Stage, string[]> = {
    startup: [
      "9. Startup Milestones for a 12-Month Opening",
      "- Months 1 to 3: business plan, funding conversations, site search.",
      "- Months 4 to 6: lease, design, permits, equipment orders, lender documents.",
      "- Months 7 to 9: build-out, credentialing, hiring, website and Google Business Profile.",
      "- Months 10 to 12: staff training, pre-launch marketing, open house, opening.",
    ],
    acquisition: [
      "9. Acquisition Checklist",
      "- Chart audit checklist: active patients, overdue recall, incomplete treatment and record quality.",
      "- Hygiene retention review: recall schedule, reappointment habits and hygiene capacity.",
      "- Staff and patient transition letter plan.",
      "- Seller transition period: introductions, schedule overlap and handover of vendor relationships.",
      "- Lender cash-flow coverage: documents and questions to prepare.",
    ],
    expansion: [
      "9. Expansion Decisions",
      "- Operatories vs second location decision: space, demand, staffing and timeline.",
      "- Associate hiring: role, schedule and onboarding.",
      "- Centralized phones and scheduling.",
      "- Cross-location marketing.",
      "- Location page plan for each office.",
    ],
    growth: [
      "9. Growth Priorities",
      "- Missed calls: measure and plan coverage, including after hours.",
      "- Case acceptance: consultation flow and follow-up for undecided patients.",
      "- Overdue recall reactivation.",
      "- Reviews: ask every patient the same way and reply to every review.",
      "- Schedule utilization.",
      "- Goals such as fee-for-service transition with a patient communication plan.",
    ],
  };
  lines.push("", ...stageSections[stage]);

  let n = 10;
  if (sp) {
    lines.push("", n + ". " + sp.label, ...sp.notes.map((x) => "- " + x));
    n += 1;
  }

  const ninety: Record<Stage, string[]> = {
    startup: [
      "- Days 1 to 30: confirm the plan, budget and funding path.",
      "- Days 31 to 60: advance site search, design and lender documents.",
      "- Days 61 to 90: set the opening timeline and pre-launch marketing plan.",
    ],
    acquisition: [
      "- First 90 days after closing: meet the team and introduce yourself to patients.",
      "- Review charts, recall and hygiene schedules.",
      "- Keep schedules, systems and patient communication steady during the transition.",
    ],
    expansion: [
      "- Days 1 to 30: compare adding operatories with opening a second location.",
      "- Days 31 to 60: plan associate hiring and centralized phones and scheduling.",
      "- Days 61 to 90: draft the cross-location marketing and location page plan.",
    ],
    growth: [
      "- Days 1 to 30: review missed calls, schedule utilization and overdue recall.",
      "- Days 31 to 60: improve case acceptance follow-up and review requests.",
      "- Days 61 to 90: reactivate overdue recall patients and review progress against goals.",
    ],
  };
  lines.push("", n + ". 90-Day Action List", ...ninety[stage]);

  lines.push("", "Goals to plan for: " + goals + "." + (startup ? " Tie each milestone above to a target date." : " Tie each action above to a target date."));
  if (goalsGiven) lines.push("Action tied to your goals: add one measurable step for \"" + goals + "\" to the 90-day action list and review it monthly.");

  const docs: Record<Stage, string[]> = {
    startup: [
      "- Business plan, personal financial statement, resume or CV, license and credentials.",
      "- Site plans and build-out estimates, equipment quotes, cash-flow projections.",
    ],
    acquisition: [
      "- Business plan, personal financial statement, resume or CV, license and credentials.",
      "- Practice financial statements, production and collections reports, chart audit summary, purchase agreement draft.",
    ],
    expansion: [
      "- Business plan, financial statements, resume or CV, license and credentials.",
      "- Space or site plans, equipment quotes, cash-flow projections.",
    ],
    growth: [
      "- Business plan, financial statements, production and collections reports.",
      "- Marketing plan, schedule utilization summary, cash-flow projections.",
    ],
  };
  lines.push("", "Documents to prepare", ...docs[stage]);
  lines.push("", "Generate a full plan on the site: https://getaron.ai/tools/dental-business-plan");
  return lines.join("\n");
}
