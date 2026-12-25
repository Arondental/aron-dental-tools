// Spec 03: extra detail for cdt_insurance_explainer.

export interface CdtExtra {
  category: string;
  related: string;
  verify: string[];
  delayed: string[];
  explain: string;
}

const ESTIMATE =
  "We will check your benefits, including any waiting period or frequency limit, and give you an estimate before treatment. The estimate is based on the plan details we receive and the final payment is decided by your plan.";

const COMMON_DELAYS = [
  "Missing X-rays or clinical notes requested by the payer.",
  "Frequency limit not met.",
  "Coordination of benefits information missing when the patient has two plans.",
];

function dx(category: string, related: string, explain: string, verify?: string[]): CdtExtra {
  return {
    category,
    related,
    verify: verify || [
      "Is this service covered, and at what coinsurance level?",
      "Has any frequency limit been met?",
      "Does the deductible apply?",
      "How much of the annual maximum remains?",
    ],
    delayed: COMMON_DELAYS,
    explain,
  };
}

export const CDT_EXTRAS: Record<string, CdtExtra> = {
  D0120: dx("Diagnostic (exams)", "D0150 (comprehensive oral evaluation), D0140 (limited oral evaluation), D1110 (adult cleaning).", "Your plan usually covers routine checkups on a set schedule. " + ESTIMATE),
  D0140: dx("Diagnostic (exams)", "D0120 (periodic oral evaluation), D0150 (comprehensive oral evaluation).", "This is a focused exam for a specific concern. " + ESTIMATE),
  D0150: dx("Diagnostic (exams)", "D0120 (periodic oral evaluation), D0210 (full mouth X-rays).", "This is a thorough baseline exam, often at a new-patient visit. " + ESTIMATE),
  D0210: dx("Diagnostic (X-rays)", "D0330 (panoramic X-ray), D0274 (bitewings).", "This is a full set of X-rays used to evaluate your teeth and bone. " + ESTIMATE),
  D0274: dx("Diagnostic (X-rays)", "D0210 (full mouth X-rays), D0330 (panoramic X-ray).", "These X-rays check for cavities between the back teeth. " + ESTIMATE),
  D0330: dx("Diagnostic (X-rays)", "D0210 (full mouth X-rays), D0274 (bitewings).", "This is a wide-view X-ray of the upper and lower jaws. " + ESTIMATE),
  D1110: dx("Preventive (cleanings)", "D1120 (child cleaning), D4910 (periodontal maintenance), D1206 (fluoride varnish).", "Your plan usually treats routine cleanings as preventive care. " + ESTIMATE),
  D1120: dx("Preventive (cleanings)", "D1110 (adult cleaning), D1206 (fluoride varnish), D1351 (sealant).", "Your plan usually treats children's cleanings as preventive care. " + ESTIMATE),
  D1206: dx("Preventive (fluoride)", "D1110 (adult cleaning), D1120 (child cleaning), D1351 (sealant).", "Fluoride varnish helps strengthen enamel. " + ESTIMATE),
  D1351: dx("Preventive (sealants)", "D1120 (child cleaning), D1206 (fluoride varnish).", "Sealants are a protective coating placed on back teeth. " + ESTIMATE),
  D2391: dx("Restorative (fillings)", "D2392 (two-surface composite), downgrade rules.", "Your plan may pay for fillings based on its own rules, including any downgrade to a lower-cost material. " + ESTIMATE),
  D2392: dx("Restorative (fillings)", "D2391 (one-surface composite), downgrade rules.", "Your plan may pay for fillings based on its own rules, including any downgrade to a lower-cost material. " + ESTIMATE),
  D2740: {
    category: "Restorative (crowns)",
    related: "D2750 (crown, porcelain fused to high noble metal), D2950 (core buildup, including any pins), D2740 alternatives such as bridges or implants depending on the treatment plan.",
    verify: [
      "Is the crown covered, and at what coinsurance level?",
      "Has the waiting period been met?",
      "When was a crown last placed on this tooth, and what is the replacement limit?",
      "Does the plan downgrade crowns to a lower-cost material?",
      "Is pre-authorization required or recommended?",
      "How much of the annual maximum remains?",
    ],
    delayed: [
      "Missing X-rays or clinical notes requested by the payer.",
      "Replacement frequency limit not met.",
      "Coordination of benefits information missing when the patient has two plans.",
    ],
    explain:
      "Your plan treats crowns as major work. We will check your benefits, including any waiting period or replacement limit, and give you an estimate before treatment. The estimate is based on the plan details we receive and the final payment is decided by your plan.",
  },
  D2750: dx("Restorative (crowns)", "D2740 (porcelain/ceramic crown), D2950 (core buildup).", "Your plan treats crowns as major work. " + ESTIMATE, [
    "Is the crown covered, and at what coinsurance level?",
    "Has the waiting period been met?",
    "When was a crown last placed on this tooth, and what is the replacement limit?",
    "Are pre-treatment X-rays or clinical notes required?",
    "How much of the annual maximum remains?",
  ]),
  D2950: dx("Restorative (core buildup)", "D2740 (porcelain/ceramic crown), D2750 (porcelain fused to high noble metal crown).", "A core buildup supports a crown when a tooth needs more structure. " + ESTIMATE),
  D3330: dx("Endodontics (root canal therapy)", "D2740 (crown placed after root canal therapy).", "Root canal therapy treats the inside of the tooth. " + ESTIMATE),
  D4341: dx("Periodontics (gum therapy)", "D4910 (periodontal maintenance).", "Scaling and root planing is a deep cleaning below the gumline. " + ESTIMATE, [
    "Is periodontal therapy covered, and at what coinsurance level?",
    "Are periodontal charting and X-rays required?",
    "Are there limits on how many quadrants can be treated per day?",
    "How much of the annual maximum remains?",
  ]),
  D4910: dx("Periodontics (maintenance)", "D4341 (scaling and root planing), D1110 (adult cleaning).", "Periodontal maintenance is ongoing care after gum treatment. " + ESTIMATE),
  D6010: dx("Implant services", "Missing tooth clause, D6010 related implant restoration codes.", "Implant coverage varies widely by plan. " + ESTIMATE, [
    "Does the plan include implant coverage?",
    "Does a missing tooth clause apply?",
    "Has the waiting period been met?",
    "How much of the annual maximum remains?",
  ]),
  D7140: dx("Oral surgery (extractions)", "D7210 (surgical extraction).", "This is a routine removal of a visible tooth. " + ESTIMATE),
  D7210: dx("Oral surgery (extractions)", "D7140 (simple extraction).", "This is a surgical removal of a tooth. " + ESTIMATE),
  D8080: dx("Orthodontics", "D8090 (adult orthodontic treatment).", "Orthodontic benefits often have a separate lifetime maximum. " + ESTIMATE, [
    "Does the plan include orthodontic coverage?",
    "What is the lifetime orthodontic maximum?",
    "Are there age limits?",
    "How are payments scheduled over the course of treatment?",
  ]),
  D8090: dx("Orthodontics", "D8080 (adolescent orthodontic treatment).", "Adult orthodontic coverage depends on the plan. " + ESTIMATE, [
    "Does the plan cover adult orthodontics?",
    "What is the lifetime orthodontic maximum?",
    "Are there age limits?",
  ]),
  D9944: dx("Adjunctive general services (occlusal guards)", "D9944 related nightguard codes.", "Coverage for occlusal guards depends on the plan. " + ESTIMATE),
  DEDUCTIBLE: dx("Insurance term", "Annual maximum, coinsurance.", "A deductible is the amount you pay before the plan starts to pay. " + ESTIMATE),
  "ANNUAL MAXIMUM": dx("Insurance term", "Deductible, orthodontic lifetime maximum.", "An annual maximum is the most a plan pays in a benefit year. " + ESTIMATE),
  "WAITING PERIOD": dx("Insurance term", "Frequency limitation.", "A waiting period is the time after coverage starts before certain services are covered. " + ESTIMATE),
  "FREQUENCY LIMITATION": dx("Insurance term", "Waiting period.", "A frequency limit is how often a plan covers a service. " + ESTIMATE),
  EOB: dx("Insurance term", "Coordination of benefits.", "An explanation of benefits shows how a claim was processed. It is not a bill from the insurer."),
  "PRE-AUTHORIZATION": dx("Insurance term", "Crown and major services.", "A pre-authorization is an estimate from the plan before treatment. It is not a guarantee of payment."),
  "MISSING TOOTH CLAUSE": dx("Insurance term", "D6010 (implant placement), bridges and dentures.", "A missing tooth clause can limit coverage for replacing a tooth that was missing before coverage began. " + ESTIMATE),
  DOWNGRADE: dx("Insurance term", "D2391 and D2392 (posterior composite fillings), crowns.", "A downgrade means the plan pays based on a lower-cost covered alternative, and the patient may pay the difference. " + ESTIMATE),
  COB: dx("Insurance term", "Primary and secondary plans.", "Coordination of benefits decides which plan pays first when a patient has two plans."),
  UCR: dx("Insurance term", "Out-of-network benefits.", "UCR is the fee level a plan uses for out-of-network reimbursement. " + ESTIMATE),
};

export const CATEGORY_EXAMPLES: Record<string, string[]> = {
  D0: ["D0120", "D0150", "D0274"],
  D1: ["D1110", "D1206", "D1351"],
  D2: ["D2391", "D2740", "D2950"],
  D3: ["D3330"],
  D4: ["D4341", "D4910"],
  D5: [],
  D6: ["D6010"],
  D7: ["D7140", "D7210"],
  D8: ["D8080", "D8090"],
  D9: ["D9944"],
};
