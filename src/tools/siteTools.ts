import {
  ToolDefinition,
  InputError,
  requireEnum,
  optionalEnum,
  requireText,
  optionalText,
} from "../types";

/** Rough rendered width of bold text, in px, at a given font size. */
function estimateTextWidth(text: string, fontSize: number): number {
  let units = 0;
  for (const ch of text) {
    if (/[iljI.,'!|:; ]/.test(ch)) units += 0.32;
    else if (/[A-ZMW@&]/.test(ch)) units += 0.78;
    else if (/[mw]/.test(ch)) units += 0.85;
    else units += 0.58;
  }
  return units * fontSize;
}

/** Splits a name into two balanced lines at the space nearest the middle. */
function splitTwoLines(name: string): [string, string] | null {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = [a, b];
    }
  }
  return best;
}

export function layoutLogoName(name: string, availableWidth: number): { lines: string[]; fontSize: number } {
  for (let size = 30; size >= 16; size -= 1) {
    if (estimateTextWidth(name, size) <= availableWidth) return { lines: [name], fontSize: size };
  }
  const split = splitTwoLines(name);
  if (split) {
    const longest = split[0].length >= split[1].length ? split[0] : split[1];
    for (let size = 28; size >= 12; size -= 1) {
      if (estimateTextWidth(longest, size) <= availableWidth) return { lines: split, fontSize: size };
    }
    return { lines: split, fontSize: 12 };
  }
  // Single long word: shrink until it fits, down to 10px.
  let size = 16;
  while (size > 10 && estimateTextWidth(name, size) > availableWidth) size -= 1;
  return { lines: [name], fontSize: size };
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function nextMonthName(now: Date = new Date()): string {
  return MONTH_NAMES[(now.getUTCMonth() + 1) % 12];
}

const SPANISH_MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

/** Accepts an English month name or abbreviation, or a Spanish month name, in any case (optionally with a year). Returns the full month name in the language given. */
function normalizeMonth(value: string): string {
  const cleaned = value.trim().replace(/[,]?\s+\d{4}$/, "").replace(/\.$/, "").trim().toLowerCase();
  for (const name of MONTH_NAMES) {
    const lower = name.toLowerCase();
    if (cleaned === lower || cleaned === lower.slice(0, 3) || (lower === "september" && cleaned === "sept")) return name;
  }
  for (const name of SPANISH_MONTH_NAMES) {
    if (cleaned === name.toLowerCase() || (name === "Septiembre" && cleaned === "setiembre")) return name;
  }
  throw new InputError("month '" + value.slice(0, 30) + "' is not a valid month. Use a month name such as January or October.");
}

function parseWeeks(v: unknown): number {
  if (v === undefined || v === null || v === "") return 2;
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
  if (![1, 2, 4].includes(n)) {
    throw new InputError("weeks must be one of: 1, 2, 4.");
  }
  return n;
}


function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseGoogleReviewInput(raw: string): {
  kind: "place_id" | "review_link" | "none";
  placeId?: string;
  reviewLink?: string;
} {
  const input = raw.trim();
  if (!input) return { kind: "none" };
  let decoded = input;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    decoded = input;
  }

  const placePattern = /(ChIJ[A-Za-z0-9_-]{10,})/;
  const gpageMatch = decoded.match(/https?:\/\/g\.page\/r\/[A-Za-z0-9_-]+\/review\/?/i);
  if (gpageMatch) {
    return { kind: "review_link", reviewLink: gpageMatch[0] };
  }

  const placeMatch = decoded.match(placePattern);
  if (placeMatch) {
    const placeId = placeMatch[1];
    return {
      kind: "place_id",
      placeId,
      reviewLink: "https://search.google.com/local/writereview?placeid=" + encodeURIComponent(placeId),
    };
  }

  return { kind: "none" };
}

export const googleReviewLinkGeneratorTool: ToolDefinition = {
  name: "google_review_link_generator",
  title: "Google Review Link Generator",
  description:
    "Builds a direct Google review link from a Place ID or g.page review URL, or provides a Google Maps search link, Place ID lookup steps, and QR code ideas.",
  pageUrl: "https://getaron.ai/tools/google-review-link",
  annotations: {
    title: "Google Review Link Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_name: {
        type: "string",
        description: "Name of the dental practice.",
      },
      city: {
        type: "string",
        description: "City (and optional state) where the practice is located.",
      },
      place_id_or_link: {
        type: "string",
        description: "Optional Google Place ID (starts with ChIJ), Google Business Profile g.page review link, or Google Maps URL.",
      },
    },
    required: ["practice_name", "city"],
    additionalProperties: false,
  },
  run(args) {
    const practiceName = requireText(args, "practice_name", 80);
    const city = requireText(args, "city", 80);
    const rawLink = optionalText(args, "place_id_or_link", 500);

    if (!practiceName || !city) {
      throw new Error("practice_name and city are required.");
    }

    const searchQuery = encodeURIComponent(practiceName + " " + city + " dentist");
    const mapsSearchUrl = "https://www.google.com/maps/search/?api=1&query=" + searchQuery;
    const parsed = parseGoogleReviewInput(rawLink);

    const lines: string[] = [
      "Google Review Link for " + practiceName + " (" + city + ")",
      "",
    ];

    if (parsed.reviewLink) {
      lines.push("Direct Google review link:");
      lines.push(parsed.reviewLink);
      if (parsed.placeId) {
        lines.push("Detected Place ID: " + parsed.placeId);
      }
      lines.push("");
    } else if (rawLink) {
      lines.push("The Place ID or link you gave looks invalid: no Google Place ID (Place IDs usually start with ChIJ) or g.page review link was detected in it.");
      lines.push("Google Maps search link to locate your listing:");
      lines.push(mapsSearchUrl);
      lines.push("");
      lines.push("How to get your direct review link for free:");
      lines.push("In your Google Business Profile, open Read reviews, choose Get more reviews, and copy that link. Or copy your Place ID from Google's Place ID Finder.");
      lines.push("");
    } else {
      lines.push("No Place ID or g.page review link was provided (or detected in the pasted link).");
      lines.push("Google Maps search link to locate your listing:");
      lines.push(mapsSearchUrl);
      lines.push("");
      lines.push("How to get your direct review link for free:");
      lines.push("In your Google Business Profile, open Read reviews, choose Get more reviews, and copy that link. Or copy your Place ID from Google's Place ID Finder.");
      lines.push("");
    }

    lines.push("QR code placement ideas:");
    lines.push("- Front desk check-out counter stand");
    lines.push("- Printed visit summaries and receipts");
    lines.push("- Appointment reminder cards and new-patient welcome folders");
    lines.push("- Post-visit SMS and email follow-up messages");
    lines.push("");
    lines.push("Interactive tool: https://getaron.ai/tools/google-review-link");
    lines.push("Aron sends automated Google review requests after completed visits: https://getaron.ai/features/review-automation-for-dentists");

    return lines.join("\n");
  },
};

const PALETTES: Record<string, { bg: string; primary: string; accent: string; text: string }> = {
  blue: { bg: "#F8FAFC", primary: "#0284C7", accent: "#0EA5E9", text: "#0F172A" },
  teal: { bg: "#F0FDFA", primary: "#0D9488", accent: "#14B8A6", text: "#134E4A" },
  navy: { bg: "#0F172A", primary: "#EAB308", accent: "#FACC15", text: "#F8FAFC" },
  purple: { bg: "#FAF5FF", primary: "#7C3AED", accent: "#A78BFA", text: "#2E1065" },
  coral: { bg: "#FFF7ED", primary: "#EA580C", accent: "#FB923C", text: "#431407" },
  sleek: { bg: "#FFFFFF", primary: "#111827", accent: "#0284C7", text: "#111827" },
};

function pickPalette(colors: string) {
  const c = colors.toLowerCase();
  if (c.includes("teal") || c.includes("green")) return PALETTES.teal;
  if (c.includes("navy") || c.includes("gold")) return PALETTES.navy;
  if (c.includes("purple") || c.includes("lavender")) return PALETTES.purple;
  if (c.includes("coral") || c.includes("warm") || c.includes("orange")) return PALETTES.coral;
  if (c.includes("black") || c.includes("sleek")) return PALETTES.sleek;
  return PALETTES.blue;
}

function renderIconSvg(icon: string, primary: string, accent: string): string {
  const i = icon.toLowerCase();
  if (i.includes("none") || i.includes("no icon")) {
    return "";
  }
  if (i.includes("smile")) {
    return [
      '<circle cx="72" cy="80" r="34" fill="' + primary + '" opacity="0.14"/>',
      '<path d="M48 76 C56 96, 88 96, 96 76" fill="none" stroke="' + primary + '" stroke-width="6" stroke-linecap="round"/>',
      '<circle cx="60" cy="64" r="3.5" fill="' + accent + '"/>',
      '<circle cx="84" cy="64" r="3.5" fill="' + accent + '"/>',
    ].join("");
  }
  if (i.includes("shield") || i.includes("cross")) {
    return [
      '<path d="M72 44 L102 56 V80 C102 98 88 110 72 118 C56 110 42 98 42 80 V56 Z" fill="' + primary + '"/>',
      '<path d="M72 64 V94 M57 79 H87" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>',
    ].join("");
  }
  if (i.includes("abstract")) {
    return [
      '<circle cx="64" cy="76" r="24" fill="' + primary + '" opacity="0.9"/>',
      '<circle cx="84" cy="84" r="20" fill="' + accent + '" opacity="0.8"/>',
    ].join("");
  }
  // Default: clean modern tooth mark
  return [
    '<path d="M54 54 C46 54 42 64 44 76 C46 92 52 112 59 112 C64 112 67 96 72 96 C77 96 80 112 85 112 C92 112 98 92 100 76 C102 64 98 54 90 54 C83 54 78 58 72 58 C66 58 61 54 54 54 Z" fill="' + primary + '"/>',
    '<path d="M58 65 C62 63 66 64 70 66" fill="none" stroke="' + accent + '" stroke-width="3" stroke-linecap="round"/>',
  ].join("");
}

const LOGO_STYLES: Record<string, string[]> = {
  "modern minimalist": ["modern minimalist", "modern", "minimalist", "minimal", "clean"],
  "classic elegant": ["classic elegant", "classic", "elegant", "traditional"],
  "playful pediatric": ["playful pediatric", "playful", "pediatric", "fun", "kid friendly", "kids"],
  "luxury cosmetic": ["luxury cosmetic", "luxury", "cosmetic", "premium"],
  "bold professional": ["bold professional", "bold", "professional"],
};

const LOGO_COLORS: Record<string, string[]> = {
  "blue and white": ["blue and white", "blue", "white", "light blue", "sky blue"],
  "teal and green": ["teal and green", "teal", "green", "mint"],
  "navy and gold": ["navy and gold", "navy", "gold"],
  "purple and lavender": ["purple and lavender", "purple", "lavender"],
  "coral and warm": ["coral and warm", "coral", "warm", "orange", "peach"],
  "black and white": ["black and white", "black", "sleek", "monochrome", "gray", "grey"],
};

const LOGO_ICONS: Record<string, string[]> = {
  tooth: ["tooth", "teeth"],
  smile: ["smile", "smiley"],
  shield: ["shield", "cross", "shield with cross"],
  abstract: ["abstract", "circles", "shapes"],
  none: ["none", "no icon", "text only"],
};

function normalizeLogoChoice(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Resolves a logo option to a supported choice, or throws listing the allowed values. */
function resolveLogoChoice(field: string, value: string, choices: Record<string, string[]>): string {
  const norm = normalizeLogoChoice(value);
  for (const [canonical, aliases] of Object.entries(choices)) {
    if (aliases.includes(norm)) return canonical;
  }
  // Fall back to keyword matching for short phrases such as "soft teal palette".
  const words = new Set(norm.split(" "));
  for (const [canonical, aliases] of Object.entries(choices)) {
    if (aliases.some((a) => !a.includes(" ") && words.has(a))) return canonical;
  }
  throw new InputError(
    field + " '" + value.slice(0, 60) + "' is not supported. Allowed values: " + Object.keys(choices).join(", ") + "."
  );
}

export const dentalLogoGeneratorTool: ToolDefinition = {
  name: "dental_logo_generator",
  title: "Dental Logo Generator",
  description:
    "Generates a clean SVG logo concept from a dental practice name, style, color scheme, and icon preference, and links to the full AI logo generator on getaron.ai.",
  pageUrl: "https://getaron.ai/tools/free-dental-logo-generator",
  annotations: {
    title: "Dental Logo Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_name: {
        type: "string",
        description: "Name of the dental practice.",
      },
      style: {
        type: "string",
        description: "Design style: modern minimalist (default), classic elegant, playful pediatric, luxury cosmetic, or bold professional.",
        enum: ["modern minimalist", "classic elegant", "playful pediatric", "luxury cosmetic", "bold professional"],
      },
      colors: {
        type: "string",
        description: "Color scheme: blue and white (default), teal and green, navy and gold, purple and lavender, coral and warm, or black and white.",
        enum: ["blue and white", "teal and green", "navy and gold", "purple and lavender", "coral and warm", "black and white"],
      },
      icon: {
        type: "string",
        description: "Icon preference: tooth (default), smile, shield, abstract, or none.",
        enum: ["tooth", "smile", "shield", "abstract", "none"],
      },
    },
    required: ["practice_name"],
    additionalProperties: false,
  },
  run(args) {
    const practiceName = requireText(args, "practice_name", 60);
    const styleInput = optionalText(args, "style", 40, "modern minimalist");
    const colorsInput = optionalText(args, "colors", 40, "blue and white");
    const iconInput = optionalText(args, "icon", 40, "tooth");
    const style = resolveLogoChoice("style", styleInput, LOGO_STYLES);
    const colors = resolveLogoChoice("colors", colorsInput, LOGO_COLORS);
    const icon = resolveLogoChoice("icon", iconInput, LOGO_ICONS);

    const palette = pickPalette(colors);
    const fontFamily = style.toLowerCase().includes("classic") || style.toLowerCase().includes("luxury")
      ? "Georgia, serif"
      : "system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif";
    // The small line under the practice name is a fixed descriptor, never the style name.
    const safeSub = "DENTAL CARE";
    const iconMarkup = renderIconSvg(icon, palette.primary, palette.accent);
    const textX = iconMarkup ? 128 : 48;
    const layout = layoutLogoName(practiceName, 560 - textX - 32);

    let nameMarkup: string;
    let subY: number;
    if (layout.lines.length === 1) {
      nameMarkup =
        '  <text x="' + textX + '" y="84" font-family="' + fontFamily + '" font-size="' + layout.fontSize + '" font-weight="700" fill="' + palette.text + '">' + escapeXml(layout.lines[0]) + "</text>";
      subY = 110;
    } else {
      const lineGap = Math.round(layout.fontSize * 1.15);
      const firstY = 76 - Math.round(lineGap / 2) + 6;
      nameMarkup = [
        '  <text x="' + textX + '" y="' + firstY + '" font-family="' + fontFamily + '" font-size="' + layout.fontSize + '" font-weight="700" fill="' + palette.text + '">' + escapeXml(layout.lines[0]) + "</text>",
        '  <text x="' + textX + '" y="' + (firstY + lineGap) + '" font-family="' + fontFamily + '" font-size="' + layout.fontSize + '" font-weight="700" fill="' + palette.text + '">' + escapeXml(layout.lines[1]) + "</text>",
      ].join("\n");
      subY = Math.min(146, firstY + lineGap + 24);
    }

    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 160" width="560" height="160" role="img" aria-label="' + escapeXml(practiceName) + ' logo">',
      '  <rect width="560" height="160" rx="16" fill="' + palette.bg + '"/>',
      iconMarkup ? "  " + iconMarkup : "",
      nameMarkup,
      '  <text x="' + textX + '" y="' + subY + '" font-family="system-ui, sans-serif" font-size="11" font-weight="600" letter-spacing="2" fill="' + palette.primary + '">' + safeSub + "</text>",
      "</svg>",
    ].filter(Boolean).join("\n");

    return [
      "Dental Logo Concept for " + practiceName,
      "",
      "Style: " + style,
      "Colors: " + colors,
      "Icon: " + icon,
      "",
      "SVG Concept:",
      "```svg",
      svg,
      "```",
      "",
      "Generate the full AI logo and download high-resolution files: https://getaron.ai/tools/free-dental-logo-generator",
      "Aron builds custom websites and branding for dental practices: https://getaron.ai/features/website-for-dentists",
    ].join("\n");
  },
};

const FORM_TEMPLATES: Record<string, { title: string; sections: string[] }> = {
  intake: {
    title: "New Patient Intake Form",
    sections: [
      "1. Patient Contact Information: Full Legal Name, Preferred Name, Date of Birth, Phone, Email, Mailing Address, Preferred Contact Method",
      "2. Emergency Contact: Name, Relationship, Phone Number",
      "3. Dental Insurance Details (if applicable): Subscriber Name, Plan Name, Group Number, Member ID, Secondary Insurance (Yes/No)",
      "4. Reason for Today's Visit: Routine Exam & Cleaning, Specific Concern, Second Opinion, Cosmetic Consultation, Emergency",
      "5. Dental History: Date of Last Dental Visit, Previous Dentist, Comfort Preferences (e.g. dental anxiety notes)",
      "6. Patient Signature & Date",
    ],
  },
  medical_history: {
    title: "Medical History Questionnaire",
    sections: [
      "1. Primary Care Physician: Name, Phone, Date of Last Physical Exam",
      "2. Current Medications & Supplements: Medication Name, Dosage, Reason",
      "3. Allergies: Local Anesthetics, Latex, Penicillin/Antibiotics, Aspirin/NSAIDs, Metals, Other",
      "4. Medical Conditions Checklist: Heart Conditions, High Blood Pressure, Diabetes, Asthma, Bleeding Disorders, Thyroid Conditions, Pregnancy/Nursing, Joint Replacement, Bisphosphonate Use",
      "5. Tobacco & Alcohol Use",
      "6. Accuracy Certification, Signature & Date",
    ],
  },
  treatment_consent: {
    title: "General Consent for Dental Treatment",
    sections: [
      "1. Authorization for Examination, X-Rays, Diagnosis, and Preventive Care",
      "2. Discussion of Findings, Proposed Treatment Options, Alternatives, and Risks",
      "3. Local Anesthesia & Routine Procedures Consent",
      "4. Right to Ask Questions and Decline Any Proposed Treatment",
      "5. Patient or Legal Guardian Signature, Printed Name & Date",
    ],
  },
  hipaa_acknowledgment: {
    title: "HIPAA Notice of Privacy Practices Acknowledgment",
    sections: [
      "1. Confirmation that the practice's Notice of Privacy Practices was provided or made available",
      "2. Summary of Patient Privacy Rights (access, amendments, restrictions, confidential communications)",
      "3. Optional Authorized Family/Caregiver Communication List (Name, Relationship, Scope)",
      "4. Patient or Legal Guardian Signature & Date",
    ],
  },
  financial_policy: {
    title: "Financial Policy Agreement",
    sections: [
      "1. Payment Due at Time of Service & Accepted Payment Methods",
      "2. Insurance Filing Policy (practice submits claims as a courtesy; patient remains responsible for uncovered balances)",
      "3. Appointment Cancellation & Rescheduling Notice Policy",
      "4. Payment Plan & Past-Due Balance Terms",
      "5. Financially Responsible Party Signature & Date",
    ],
  },
  cosmetic_consent: {
    title: "Cosmetic Dental Treatment Consent",
    sections: [
      "1. Proposed Cosmetic Procedure(s) (e.g. Whitening, Veneers, Bonding, Clear Aligners)",
      "2. Expected Outcomes & Natural Variation in Shade or Longevity",
      "3. Potential Risks, Sensitivity, and Maintenance Requirements",
      "4. Alternative Treatment Options Discussed",
      "5. Patient Signature & Date",
    ],
  },
};

export const dentalFormsGeneratorTool: ToolDefinition = {
  name: "dental_forms_generator",
  title: "Dental Forms Generator",
  description:
    "Generates a structured dental patient form template (intake, medical history, treatment consent, HIPAA acknowledgment, financial policy, or cosmetic consent) with blank placeholders.",
  pageUrl: "https://getaron.ai/tools/dental-forms-generator",
  annotations: {
    title: "Dental Forms Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      form_type: {
        type: "string",
        enum: ["intake", "medical_history", "treatment_consent", "hipaa_acknowledgment", "financial_policy", "cosmetic_consent"],
        description: "Type of dental form to generate.",
      },
      practice_name: {
        type: "string",
        description: "Practice name to place in the form header.",
      },
      city: {
        type: "string",
        description: "Optional practice city/state.",
      },
      phone: {
        type: "string",
        description: "Optional practice phone number.",
      },
    },
    required: ["form_type", "practice_name"],
    additionalProperties: false,
  },
  run(args) {
    const typeKey = requireEnum(args, "form_type", [
      "intake",
      "medical_history",
      "treatment_consent",
      "hipaa_acknowledgment",
      "financial_policy",
      "cosmetic_consent",
    ]);
    const practiceName = requireText(args, "practice_name", 80);
    const city = optionalText(args, "city", 80);
    const phone = optionalText(args, "phone", 40);

    const tpl = FORM_TEMPLATES[typeKey];
    const headerParts = [practiceName, city, phone].filter(Boolean).join(" | ");

    return [
      tpl.title,
      headerParts,
      "",
      "Template Sections (all fields use blank placeholders; never enter patient PHI into public tools):",
      ...tpl.sections.map((s) => "- " + s),
      "",
      "Note: Have your practice counsel or compliance advisor review consent and financial forms for your state requirements.",
      "",
      "Generate and customize printable or digital forms: https://getaron.ai/tools/dental-forms-generator",
      "Aron sends mobile digital patient forms that sync straight into your schedule: https://getaron.ai/features/digital-forms-for-dentists",
    ].join("\n");
  },
};

export const socialMediaCalendarTool: ToolDefinition = {
  name: "social_media_calendar",
  title: "Dental Social Media Calendar Generator",
  description:
    "Generates a dental social media content calendar with post ideas, captions, and platform recommendations by practice type and month.",
  pageUrl: "https://getaron.ai/tools/free-dental-social-media-calendar",
  annotations: {
    title: "Dental Social Media Calendar Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_type: {
        type: "string",
        description: "Type of dental practice (e.g. general dentistry, orthodontics, pediatric, cosmetic, oral surgery, periodontics).",
      },
      month: {
        type: "string",
        description: "Target month name in English (e.g. January, October), English abbreviation (e.g. Jan, Oct), or Spanish (e.g. Enero, Diciembre). Defaults to next month.",
      },
      weeks: {
        type: "number",
        enum: [1, 2, 4],
        description: "Calendar length in weeks (1, 2, or 4). Defaults to 2.",
      },
      tone: {
        type: "string",
        description: "Brand voice (e.g. warm and family-oriented, educational, professional and friendly, fun).",
      },
    },
    required: ["practice_type"],
    additionalProperties: false,
  },
  run(args) {
    const practiceType = requireText(args, "practice_type", 60);
    const month = normalizeMonth(optionalText(args, "month", 30, nextMonthName()));
    const weeks = parseWeeks(args.weeks);
    const tone = optionalText(args, "tone", 60, "warm and professional");
    const article = /^[aeiou]/i.test(practiceType) ? "an" : "a";

    const postTemplates = [
      { day: "Week 1, Mon", platform: "Instagram & Facebook", theme: "Patient Education", caption: "Quick tip from our " + practiceType + " team for " + month + ": consistent daily habits and routine checkups prevent bigger surprises later. Have a question for the doctor? Drop it in the comments." },
      { day: "Week 1, Wed", platform: "Instagram Reels / TikTok", theme: "Behind the Scenes", caption: "Ever wondered what happens during a visit at [Practice Name]? Take a 20-second tour of our office and meet the team who keeps your visits comfortable." },
      { day: "Week 1, Fri", platform: "Google Business Profile", theme: "Appointment Availability", caption: "Looking for " + article + " " + practiceType + " appointment in " + month + "? We have new-patient and routine openings available. Book online or call [Phone Number]." },
      { day: "Week 2, Mon", platform: "Instagram & Facebook", theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel welcome every day at [Practice Name]. Say hello at your next visit!" },
      { day: "Week 2, Wed", platform: "Facebook & Google Business", theme: "FAQ Answer", caption: "Patients often ask how often they should schedule routine " + practiceType + " checkups. Here is how our team tailors visit intervals to each patient." },
      { day: "Week 2, Fri", platform: "Instagram Carousel", theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your care. Read more patient stories on our Google profile." },
      { day: "Week 3, Mon", platform: "Instagram Reels / TikTok", theme: "Myth vs Fact", caption: "Common dental myth vs fact from our " + practiceType + " team. Save this post for your next visit!" },
      { day: "Week 3, Wed", platform: "Google Business Profile", theme: "Service Highlight", caption: "Learn how our " + practiceType + " services help patients in [City] stay comfortable and confident year-round." },
      { day: "Week 3, Fri", platform: "Instagram & Facebook", theme: "Community Connection", caption: "Proud to serve families across [City] this " + month + ". Wishing everyone a healthy weekend!" },
      { day: "Week 4, Mon", platform: "Instagram Carousel", theme: "Comfort & Technology", caption: "Modern tools and a gentle approach make visits smoother than ever. Ask our front desk about comfort options before your next appointment." },
      { day: "Week 4, Wed", platform: "Facebook & Instagram", theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming cleaning or consultation before calendars fill up." },
      { day: "Week 4, Fri", platform: "Google Business Profile", theme: "Direct Booking CTA", caption: "Ready to schedule? Book your next " + practiceType + " visit online in minutes at [Website URL]." },
    ];

    const count = weeks === 1 ? 3 : weeks === 4 ? 12 : 6;
    const selected = postTemplates.slice(0, count);

    return [
      "Dental Social Media Calendar (" + month + ")",
      "Practice type: " + practiceType + " | Tone: " + tone + " | Length: " + weeks + (weeks === 1 ? " week" : " weeks"),
      "",
      ...selected.map((p) => "- " + p.day + " (" + p.platform + ") [" + p.theme + "]: " + p.caption),
      "",
      "Reminder: Never post patient photos or testimonials without documented patient consent.",
      "",
      "Build a full custom calendar: https://getaron.ai/tools/free-dental-social-media-calendar",
      "Aron schedules dental social media posts and Google Business updates automatically: https://getaron.ai/features/social-media-for-dentists",
    ].join("\n");
  },
};

export const dentalBusinessPlanOutlineTool: ToolDefinition = {
  name: "dental_business_plan_outline",
  title: "Dental Business Plan Outline Generator",
  description:
    "Creates a structured dental practice business plan outline tailored to your practice stage (startup, acquisition, expansion, or growth) and goals.",
  pageUrl: "https://getaron.ai/tools/dental-business-plan",
  annotations: {
    title: "Dental Business Plan Outline Generator",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_stage: {
        type: "string",
        enum: ["startup", "acquisition", "expansion", "growth"],
        description: "Current stage of the practice.",
      },
      practice_type: {
        type: "string",
        description: "Optional specialty (e.g. general dentistry, orthodontics, pediatric, multi-specialty).",
      },
      goals: {
        type: "string",
        description: "Optional primary goals (e.g. add 2 operatories, increase new patients, transition to fee-for-service).",
      },
    },
    required: ["practice_stage"],
    additionalProperties: false,
  },
  run(args) {
    const stage = requireEnum(args, "practice_stage", ["startup", "acquisition", "expansion", "growth"]);
    const practiceType = optionalText(args, "practice_type", 60, "general dental practice");
    const goals = optionalText(args, "goals", 300, "steady new-patient growth, high schedule utilization, and strong patient retention");

    const stageFocus: Record<string, string> = {
      startup: "Site selection, build-out budget, equipment financing, credentialing timeline, and pre-launch local SEO.",
      acquisition: "Chart audit, hygiene retention plan, staff transition, patient communication letter, and lender cash-flow coverage.",
      expansion: "Adding operatories or a second location, associate hiring plan, centralized phone coverage, and cross-location marketing.",
      growth: "Reducing missed calls, improving case acceptance, reactivating overdue recall patients, and scaling Google reviews.",
    };

    return [
      "Dental Business Plan Outline (" + stage.toUpperCase() + ")",
      "Practice type: " + practiceType,
      "Goals: " + goals,
      "Stage focus: " + stageFocus[stage],
      "",
      "1. Executive Summary: Mission, ownership structure, location overview, and 1-year and 3-year targets.",
      "2. Practice & Clinical Services: Core procedures, specialty positioning, technology differentiators, and fee/insurance mix.",
      "3. Local Market & Competitor Analysis: Service area demographics, nearby dental practices, local map-pack gaps, and referral sources.",
      "4. Patient Acquisition & Marketing Plan: Google Business Profile, local SEO, website conversion, online booking, review generation, and paid search.",
      "5. Front-Desk & Operations Plan: Phone coverage (including after-hours), scheduling rules, digital intake forms, insurance verification, and recall workflows.",
      "6. Team & Staffing Plan: Provider schedule, hygienists, assistants, front-desk roles, and hiring milestones.",
      "7. Financial Projections: Startup or capital costs, monthly overhead, break-even patient volume, production vs collections, and 3-year cash-flow forecast.",
      "8. Risks & Mitigation: Staffing continuity, payer mix shifts, missed calls, and compliance (HIPAA, OSHA, state dental board).",
      "",
      "Generate a full plan on the site: https://getaron.ai/tools/dental-business-plan",
      "Aron tracks practice financials, marketing ROI, and front-desk performance in one place: https://getaron.ai/features/practice-financials-for-dentists",
    ].join("\n");
  },
};

/**
 * "deeplink" prints per-template links (/tools/dental-website-templates?template=<id>).
 * Only use it once the gallery opens ?template=<id>. "gallery" prints the fallback wording.
 */
export const TEMPLATE_LINK_MODE: "deeplink" | "gallery" = "deeplink";

const NOT_A_DOWNLOAD_LINE =
  "These are not downloadable HTML, WordPress, Squarespace or Wix files. Each template is an Aron-hosted design: you pick one, and Aron builds and hosts it, with online booking, as the custom website included with any Aron plan.";

function conversionFeatures(blocks: string[]): string[] {
  const has = (t: string) => blocks.includes(t);
  const out: string[] = [];
  if (has("announcement-bar")) out.push("offer or announcement bar at the top");
  if (has("reviews-bar") || has("reviews-badge")) out.push("Google reviews bar");
  if (has("hero-form")) out.push("appointment request form in the hero");
  if (has("hero")) out.push("hero with a booking button");
  if (has("trust-badges")) out.push("trust badges");
  if (has("team-grid")) out.push("team section");
  if (has("gallery")) out.push("smile or before and after gallery");
  if (has("hours")) out.push("office hours section");
  if (has("patient-forms")) out.push("online patient forms section");
  if (has("chatbot-widget")) out.push("website chat");
  if (has("booking-widget")) out.push("booking across locations");
  if (has("faq")) out.push("FAQ section");
  if (has("cta-banner")) out.push("closing call-to-action banner");
  out.push("click-to-call phone button and booking button in the header", "mobile responsive layout");
  return out;
}


interface TemplateInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  headingFont: string;
  layout: string;
  bestFor: string;
  blocks: string[];
}

const TEMPLATES: TemplateInfo[] = [
  {
    id: "modern-minimal",
    name: "Modern Minimal",
    category: "general",
    description: "Clean lines, generous whitespace, and bold typography. Perfect for practices that want a sleek, contemporary look.",
    headingFont: "Inter",
    layout: "announcement bar, reviews bar, hero, trust badges, services grid, about split, reviews badge, testimonials, CTA banner, FAQ",
    bestFor: "modern general or family practices that want a clean, contemporary look.",
    blocks: ["announcement-bar", "reviews-bar", "hero", "trust-badges", "services-grid", "about-split", "reviews-badge", "testimonials", "cta-banner", "faq"],
  },
  {
    id: "warm-welcome",
    name: "Warm & Welcoming",
    category: "general",
    description: "Soft earth tones, rounded corners, and friendly imagery. Ideal for family and community-focused practices.",
    headingFont: "Georgia",
    layout: "announcement bar, reviews bar, hero with request form, about split, services grid, team grid, testimonials, hours, CTA banner",
    bestFor: "family and community practices that want a friendly first impression and a request form on the first screen.",
    blocks: ["announcement-bar", "reviews-bar", "hero-form", "about-split", "services-grid", "team-grid", "testimonials", "hours", "cta-banner"],
  },
  {
    id: "premium-practice",
    name: "Premium Practice",
    category: "cosmetic",
    description: "Dark accents, gold touches, and luxury aesthetics. Built for high-end cosmetic and implant practices.",
    headingFont: "Playfair Display",
    layout: "announcement bar, reviews bar, hero, trust badges, services grid, about split, testimonials, smile gallery, CTA banner",
    bestFor: "cosmetic and implant practices selling higher-value treatment.",
    blocks: ["announcement-bar", "reviews-bar", "hero", "trust-badges", "services-grid", "about-split", "testimonials", "gallery", "cta-banner"],
  },
  {
    id: "pediatric-fun",
    name: "Pediatric Fun",
    category: "pediatric",
    description: "Playful colors, friendly illustrations, and kid-approved design. Makes little patients feel right at home.",
    headingFont: "Nunito",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner, parent FAQ",
    bestFor: "pediatric practices that want a playful, kid-friendly feel.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner", "faq"],
  },
  {
    id: "clinical-professional",
    name: "Clinical Professional",
    category: "general",
    description: "Structured layouts, clinical blues, and trust-building elements. Great for specialists and multi-doctor offices.",
    headingFont: "Merriweather",
    layout: "hero, trust badges, services grid, team grid, about split, testimonials, contact info, CTA banner",
    bestFor: "multi-doctor and multi-specialty offices, including referral-based practices.",
    blocks: ["hero", "trust-badges", "services-grid", "team-grid", "about-split", "testimonials", "contact-info", "cta-banner"],
  },
  {
    id: "ortho-clear",
    name: "Clear & Confident",
    category: "orthodontics",
    description: "Clean, aspirational design for orthodontic practices. Highlights Invisalign, braces, and smile transformations.",
    headingFont: "Poppins",
    layout: "hero, trust badges, services grid, about split, testimonials, FAQ, CTA banner",
    bestFor: "orthodontic practices focused on Invisalign, braces and smile results.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "faq", "cta-banner"],
  },
  {
    id: "ortho-bold",
    name: "Bold & Youthful",
    category: "orthodontics",
    description: "Energetic, Gen-Z-friendly orthodontic template with bold colors and playful copy. Great for teen-focused practices.",
    headingFont: "Space Grotesk",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner",
    bestFor: "teen and young adult orthodontic practices.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner"],
  },
  {
    id: "oral-surgery",
    name: "Summit Surgical",
    category: "oral-surgery",
    description: "Authoritative, trust-building design for oral surgery practices. Referral-focused with surgeon credentials front and center.",
    headingFont: "Merriweather",
    layout: "hero, trust badges, services grid, about split, team grid, testimonials, CTA banner, FAQ",
    bestFor: "oral surgery practices that rely on referrals and surgeon credentials.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "team-grid", "testimonials", "cta-banner", "faq"],
  },
  {
    id: "perio-specialist",
    name: "Gum Health Experts",
    category: "periodontics",
    description: "Clean, clinical design for periodontal practices. Emphasizes laser therapy, implants, and gum disease treatment.",
    headingFont: "DM Sans",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner",
    bestFor: "periodontal practices focused on gum therapy and implants.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner"],
  },
  {
    id: "endo-specialist",
    name: "Root Canal Experts",
    category: "endodontics",
    description: "Professional, reassuring design for endodontic practices. Addresses patient anxiety while showcasing advanced technology.",
    headingFont: "Libre Baskerville",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner",
    bestFor: "endodontic practices that need to reassure anxious patients.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner"],
  },
  {
    id: "wellness-holistic",
    name: "Nature Wellness",
    category: "general",
    description: "Organic, calming design for holistic and biological dentistry practices. Earthy tones and wellness-focused messaging.",
    headingFont: "Cormorant Garamond",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner",
    bestFor: "holistic and wellness-focused dental practices.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner"],
  },
  {
    id: "dso-enterprise",
    name: "Multi-Location Network",
    category: "multi-specialty",
    description: "Enterprise-grade template for DSOs and multi-location practices. Highlights locations, careers, and network-wide services.",
    headingFont: "Plus Jakarta Sans",
    layout: "hero, trust badges, services grid, about split, testimonials, CTA banner",
    bestFor: "DSOs and multi-location groups.",
    blocks: ["hero", "trust-badges", "services-grid", "about-split", "testimonials", "cta-banner"],
  },
  {
    id: "tiny-teeth-pediatric",
    name: "Tiny Teeth Pediatric",
    category: "pediatric",
    description: "Conversion-optimized pediatric template with hero intake form, sensory-friendly messaging, and parent-focused trust signals.",
    headingFont: "Fredoka",
    layout: "announcement bar, reviews bar, hero with scheduling form, trust badges, services grid, about split, team grid, testimonials, patient forms, CTA banner, parent FAQ",
    bestFor: "pediatric practices that want parents to request a visit right from the hero.",
    blocks: ["announcement-bar", "reviews-bar", "hero-form", "trust-badges", "services-grid", "about-split", "team-grid", "testimonials", "patient-forms", "cta-banner", "faq"],
  },
  {
    id: "implant-surgical-center",
    name: "Prestige Implant Center",
    category: "oral-surgery",
    description: "High-converting implant & oral surgery template with free consult offer, referral messaging, and before/after gallery.",
    headingFont: "Playfair Display",
    layout: "announcement bar, reviews bar, hero with consultation form, trust badges, services grid, about split, team grid, testimonials, before and after gallery, chat widget, CTA banner, FAQ",
    bestFor: "implant and oral surgery practices that want consultation requests and before and after proof.",
    blocks: ["announcement-bar", "reviews-bar", "hero-form", "trust-badges", "services-grid", "about-split", "team-grid", "testimonials", "gallery", "chatbot-widget", "cta-banner", "faq"],
  },
  {
    id: "clearpath-orthodontics",
    name: "ClearPath Ortho",
    category: "orthodontics",
    description: "Conversion-optimized orthodontic template with free assessment offer, Invisalign focus, student specials, and smile gallery.",
    headingFont: "Outfit",
    layout: "announcement bar, reviews bar, hero with assessment form, trust badges, services grid, about split, smile gallery, testimonials, chat widget, CTA banner, FAQ",
    bestFor: "orthodontic practices that want assessment requests, a smile gallery and chat.",
    blocks: ["announcement-bar", "reviews-bar", "hero-form", "trust-badges", "services-grid", "about-split", "gallery", "testimonials", "chatbot-widget", "cta-banner", "faq"],
  },
  {
    id: "apex-multi-location",
    name: "Apex Dental Group",
    category: "multi-specialty",
    description: "Enterprise multi-location template with location finder, unified branding, careers messaging, and cross-location booking.",
    headingFont: "Sora",
    layout: "announcement bar, reviews bar, hero, trust badges, services grid, about split, team grid, testimonials, booking widget, CTA banner, FAQ",
    bestFor: "multi-location groups that want location search and booking at any location.",
    blocks: ["announcement-bar", "reviews-bar", "hero", "trust-badges", "services-grid", "about-split", "team-grid", "testimonials", "booking-widget", "cta-banner", "faq"],
  },
  {
    id: "emergency-urgent-dental",
    name: "RapidCare Emergency",
    category: "general",
    description: "Urgency-driven emergency dental template with walk-in messaging, extended hours, instant chat, and fast-relief positioning.",
    headingFont: "Archivo",
    layout: "announcement bar, reviews bar, hero with urgent request form, trust badges, services grid, about split, hours, testimonials, chat widget, CTA banner, FAQ",
    bestFor: "emergency and walk-in focused practices.",
    blocks: ["announcement-bar", "reviews-bar", "hero-form", "trust-badges", "services-grid", "about-split", "hours", "testimonials", "chatbot-widget", "cta-banner", "faq"],
  },
];

export const websiteTemplatesTool: ToolDefinition = {
  name: "website_templates",
  title: "Dental Website Templates",
  description:
    "Lists matching dental website templates by practice type (general, cosmetic, pediatric, orthodontics, oral surgery, periodontics, endodontics, or multi-specialty).",
  pageUrl: "https://getaron.ai/tools/dental-website-templates",
  annotations: {
    title: "Dental Website Templates",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      practice_type: {
        type: "string",
        description: "Optional practice specialty filter (general, cosmetic, pediatric, orthodontics, oral-surgery, periodontics, endodontics, multi-specialty).",
      },
    },
    additionalProperties: false,
  },
  run(args) {
    const TEMPLATE_TYPES = ["general", "cosmetic", "pediatric", "orthodontics", "oral-surgery", "periodontics", "endodontics", "multi-specialty"] as const;
    const ALIASES: Record<string, string> = {
      "general dentistry": "general",
      "family dentistry": "general",
      "family": "general",
      "cosmetic dentistry": "cosmetic",
      "pediatric dentistry": "pediatric",
      "orthodontic": "orthodontics",
      "orthodontist": "orthodontics",
      "ortho": "orthodontics",
      "oral surgery": "oral-surgery",
      "oral surgeon": "oral-surgery",
      "implants": "oral-surgery",
      "periodontics": "periodontics",
      "periodontist": "periodontics",
      "endodontics": "endodontics",
      "endodontist": "endodontics",
      "multi specialty": "multi-specialty",
      "multi-location": "multi-specialty",
      "dso": "multi-specialty",
    };
    const rawInput = optionalText(args, "practice_type", 60).toLowerCase();
    let matches = TEMPLATES;
    let raw = "";
    if (rawInput) {
      const normalized = ALIASES[rawInput] || rawInput.replace(/\s+/g, "-");
      if (!(TEMPLATE_TYPES as readonly string[]).includes(normalized)) {
        throw new InputError(
          "practice_type '" + rawInput.slice(0, 60) + "' is not supported. Allowed values: " + TEMPLATE_TYPES.join(", ") + ". Omit practice_type to see all templates."
        );
      }
      raw = normalized;
      matches = TEMPLATES.filter((t) => t.category === normalized);
    }

    const blocks = matches.map((t, i) =>
      [
        i + 1 + ". " + t.name + " [" + t.category + "]",
        TEMPLATE_LINK_MODE === "deeplink"
          ? "Preview: https://getaron.ai/tools/dental-website-templates?template=" + t.id
          : "Preview: open the gallery and choose " + t.name + ".",
        "Style: " + t.description + " Heading font: " + t.headingFont + ".",
        "Layout: " + t.layout + ". 7 pages: Home, About, Services, Our Team, Patient Resources, Contact, Blog.",
        "Best for: " + t.bestFor,
        "Built to convert: " + conversionFeatures(t.blocks).join(", ") + ".",
      ].join("\n")
    );

    return [
      "Dental Website Templates" + (raw ? " matching '" + raw + "'" : " (All Specialties)"),
      "",
      blocks.join("\n\n"),
      "",
      NOT_A_DOWNLOAD_LINE,
      "",
      ...(TEMPLATE_LINK_MODE === "deeplink"
        ? ["Aron builds and hosts conversion-focused dental websites with online booking: https://getaron.ai/features/website-for-dentists"]
        : ["Preview live templates: https://getaron.ai/tools/dental-website-templates"]),
    ].join("\n");
  },
};

export const adaWidgetInfoTool: ToolDefinition = {
  name: "ada_widget_info",
  title: "Free ADA Compliance Widget Info",
  description:
    "Explains how Aron's free ADA accessibility widget for dental websites works, its 8 accessibility tools, and how to get the one-line install snippet.",
  pageUrl: "https://getaron.ai/tools/free-ada-compliance-widget",
  annotations: {
    title: "Free ADA Compliance Widget Info",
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
      "Free ADA Website Accessibility Widget for Dental Practices",
      "",
      "What it includes (8 patient-facing accessibility tools):",
      "- Adjustable text size",
      "- High contrast mode",
      "- Grayscale mode",
      "- Highlight links",
      "- Readable font",
      "- Big cursor",
      "- Pause animations",
      "- Reset and focus outline",
      "",
      "Installation:",
      "- Add one line of code to your dental website.",
      "- Works with WordPress, Wix, and custom-built dental websites.",
      "- Most practices can install it in a few minutes.",
      "",
      "Get the free widget and install snippet: https://getaron.ai/tools/free-ada-compliance-widget",
      "Aron builds modern, accessible websites for dental practices: https://getaron.ai/features/website-for-dentists",
    ].join("\n");
  },
};

export const hipaaEmailChecklistTool: ToolDefinition = {
  name: "hipaa_email_checklist",
  title: "HIPAA Email PHI Checklist",
  description:
    "Returns a practical checklist for spotting Protected Health Information (PHI) in dental office emails. Does not accept pasted email text so no patient data is transmitted.",
  pageUrl: "https://getaron.ai/tools/hipaa-email-checker",
  annotations: {
    title: "HIPAA Email PHI Checklist",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: {
    type: "object",
    properties: {
      email_category: {
        type: "string",
        enum: ["general", "appointment_reminder", "billing", "marketing"],
        description: "Optional category of dental email to tailor the checklist.",
      },
    },
    additionalProperties: false,
  },
  run(args) {
    const category = optionalEnum(args, "email_category", ["general", "appointment_reminder", "billing", "marketing"], "general");

    const categoryTip: Record<string, string> = {
      appointment_reminder: "Reminder tip: Keep subject lines generic (for example, 'Upcoming visit reminder') and omit specific procedure names.",
      billing: "Billing tip: Link to a secure payment portal instead of attaching itemized treatment statements or insurance EOBs in standard email.",
      marketing: "Marketing tip: Never segment or reference a patient's specific clinical diagnosis or treatment history in promotional emails, and verify opt-in consent.",
      general: "General tip: When in doubt, use encrypted messaging or a secure patient portal rather than standard unencrypted email.",
    };

    return [
      "HIPAA Email PHI Checklist (Checklist Only, No Patient Data Accepted)",
      "",
      "Before sending an unencrypted email from a dental office, verify none of these items appear in the subject line, body, or attachments:",
      "1. Direct patient identifiers: Full name paired with appointment or clinical details, date of birth, Social Security number, chart/MRN number, or account number.",
      "2. Clinical information: Diagnoses, tooth numbers, treatment plans, X-rays, intraoral photos, or specific procedures (such as root canal, extraction, or crown).",
      "3. Medications: Prescription names, dosages, or pharmacy instructions.",
      "4. Insurance details: Member ID, policy number, group number, or claim status.",
      "5. Recipient check: Confirm the email address matches the patient's verified record and avoid CCing multiple patients (always use BCC or a compliant platform for bulk outreach).",
      "6. Subject line check: Remember that email subject lines are typically not encrypted even when the message body is.",
      "",
      categoryTip[category] || categoryTip.general,
      "",
      "Note: This checklist is for educational front-desk use and is not legal advice. Never paste real patient data into public AI tools.",
      "",
      "More on HIPAA email safety: https://getaron.ai/tools/hipaa-email-checker",
      "Aron is a HIPAA-compliant platform for dental patient communication: https://getaron.ai/features/patient-communication-for-dentists",
    ].join("\n");
  },
};

export const practiceScorecardInfoTool: ToolDefinition = {
  name: "practice_scorecard_info",
  title: "Dental Practice Scorecard Info",
  description:
    "Explains what Aron's free Dental Practice Scorecard checks against nearby competitors and links to run a report at getaron.ai/scorecard.",
  pageUrl: "https://getaron.ai/scorecard",
  annotations: {
    title: "Dental Practice Scorecard Info",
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
      "Aron Free Dental Practice Scorecard",
      "",
      "What the free local competitor report checks (5 areas, scored out of 100):",
      "1. Google Maps ranking across your local area compared with nearby dental practices",
      "2. Google reviews volume, rating, and recent review activity",
      "3. Online booking availability for new and existing patients",
      "4. Website speed and key patient-conversion elements",
      "5. How your practice appears in AI search answers for your city and specialty",
      "",
      "Details:",
      "- Free to run with no account or sign-in required.",
      "- Takes about 1 to 2 minutes to generate.",
      "- Compares your practice against nearby offices in your city and specialty.",
      "",
      "Run your free scorecard: https://getaron.ai/scorecard",
      "Aron helps dental offices climb Google Maps and AI search results: https://getaron.ai/features/local-ai-seo-for-dentists",
    ].join("\n");
  },
};
