import { ToolDefinition, optionalText } from "../types";

const MAX_HTML_BYTES = Math.round(1.5 * 1024 * 1024);
const MAX_SITEMAP_BYTES = Math.round(1.5 * 1024 * 1024);
const MAX_TEXT_BYTES = 64 * 1024;
const FETCH_TIMEOUT_MS = 6000;
const SITEMAP_TIMEOUT_MS = 5000;
const AUDIT_DEADLINE_MS = 15000;
const MAX_OUTBOUND_REQUESTS = 9;
const CACHE_VERSION = "v2";
const FULL_POINTS = 85;

interface FetchResult {
  ok: boolean;
  status: number;
  text: string;
  bytes: number;
  contentType: string;
  ms: number;
  finalUrl: string;
  truncated: boolean;
}

/**
 * Validate that a user-supplied URL is a public HTTP/HTTPS address
 * and does not target localhost, loopback, link-local, or private ranges.
 */
export function validatePublicUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error("Invalid website URL. Please provide a public http or https URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs with embedded credentials are not allowed.");
  }
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    throw new Error("Only standard ports 80 and 443 are allowed.");
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || !host.includes(".")) {
    throw new Error("Please enter a valid public domain name.");
  }
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa") ||
    host.endsWith(".lan")
  ) {
    throw new Error("Private or internal hostnames are not allowed.");
  }

  // Block IPv6 literals (bracketed or colon-containing)
  if (host.startsWith("[") || host.includes(":")) {
    throw new Error("Direct IPv6 addresses are not allowed.");
  }

  // Block IPv4 literals altogether (public dental sites use domain names; blocking raw IPs prevents private-range bypasses)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    throw new Error("Direct IP addresses are not allowed. Please enter your practice domain name.");
  }

  return parsed;
}

interface Budget {
  requests: number;
  deadline: number;
}

async function fetchCappedText(
  url: string,
  maxBytes: number,
  fetchFn: typeof fetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
  budget?: Budget
): Promise<FetchResult> {
  const started = Date.now();
  const fail = (): FetchResult => ({ ok: false, status: 0, text: "", bytes: 0, contentType: "", ms: Date.now() - started, finalUrl: url, truncated: false });
  if (budget) {
    if (budget.requests >= MAX_OUTBOUND_REQUESTS) return fail();
    budget.requests += 1;
  }
  try {
    validatePublicUrl(url);
  } catch {
    return fail();
  }
  let effectiveTimeout = timeoutMs;
  if (budget) {
    const remaining = budget.deadline - Date.now();
    if (remaining <= 250) return fail();
    effectiveTimeout = Math.min(timeoutMs, remaining);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), effectiveTimeout);
  try {
    const res = await fetchFn(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "AronDentalToolsSEOAudit/1.0 (+https://getaron.ai/tools)",
        Accept: "text/html,text/plain;q=0.9,*/*;q=0.1",
      },
    });
    // Re-validate final URL after redirects to prevent SSRF via open redirect
    if (res.url) {
      validatePublicUrl(res.url);
    }
    const buf = await res.arrayBuffer();
    const bytes = buf.byteLength;
    const truncated = bytes > maxBytes;
    const sliced = truncated ? buf.slice(0, maxBytes) : buf;
    const text = new TextDecoder("utf-8").decode(sliced);
    return {
      ok: res.ok,
      status: res.status,
      text,
      bytes,
      contentType: res.headers.get("content-type") || "",
      ms: Date.now() - started,
      finalUrl: res.url || url,
      truncated,
    };
  } catch {
    return fail();
  } finally {
    clearTimeout(timer);
  }
}

function isBotBlockedInRobots(robotsTxt: string, botName: string): boolean {
  const lines = robotsTxt.split(/\r?\n/).map((l) => l.replace(/#.*$/, "").trim());
  const target = botName.toLowerCase();
  let inTarget = false;
  let inWildcard = false;
  let targetExplicitlyAllowed = false;
  let targetBlocked = false;
  let wildcardBlocked = false;

  for (const line of lines) {
    if (!line) {
      inTarget = false;
      inWildcard = false;
      continue;
    }
    const m = line.match(/^([a-zA-Z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === "user-agent") {
      const ua = val.toLowerCase();
      inTarget = ua === target;
      inWildcard = ua === "*";
    } else if (key === "disallow") {
      if (inTarget && val === "/") targetBlocked = true;
      if (inWildcard && val === "/") wildcardBlocked = true;
    } else if (key === "allow") {
      if (inTarget && (val === "/" || val === "")) targetExplicitlyAllowed = true;
    }
  }

  if (targetBlocked) return true;
  if (targetExplicitlyAllowed) return false;
  return wildcardBlocked;
}

function buildGeneralChecklist(city: string): string {
  const cityLabel = city ? " in " + city : "";
  return [
    "Dental SEO Checklist" + cityLabel,
    "",
    "1. On-Page Essentials:",
    "- Title tag (30 to 65 characters) that names your main specialty or service and your city (e.g., Family Dentist" + (city ? " in " + city : " in [City]") + ").",
    "- Meta description (110 to 165 characters) with your city or a service, a clear call to action and phone or booking mention.",
    "- Single clear H1 heading on the homepage that names what you do and where you are located.",
    "- Mobile viewport meta tag, a canonical tag, Open Graph tags (og:title, og:description and og:image), alt text on every homepage image, and a fast, lightweight homepage.",
    "",
    "2. Schema & AI Search Readiness:",
    "- Add Dentist or LocalBusiness JSON-LD schema with exact Name, Address, Phone (NAP), hours, and geo coordinates.",
    "- Add an FAQ section with FAQPage schema answering common patient questions.",
    "- Allow AI search crawlers in robots.txt (OAI-SearchBot, PerplexityBot, Claude-SearchBot).",
    "- Publish an /llms.txt file summarizing your core services, locations, doctors, and booking URL.",
    "",
    "3. Local SEO & Google Business Profile:",
    "- Keep Name, Address, and Phone (NAP) identical across your website footer, Google Business Profile, and directories.",
    "- Choose the right primary Google Business Profile category (e.g. Dentist, Orthodontist, Pediatric Dentist) and add secondary categories.",
    "- Maintain a steady flow of recent Google reviews and reply to every review.",
    "",
    "4. High-Intent Pages:",
    "- Check your sitemap for dedicated service pages for every core treatment (cleanings, implants, emergency care, clear aligners, crowns, cosmetic).",
    "- Check your sitemap for dedicated city and neighborhood pages" + (city ? " targeting " + city + " and nearby suburbs" : " for surrounding areas you serve") + ".",
    "",
    "Next step: Pass your practice website URL to this tool for a live technical audit, or explore Aron Dental SEO Services: https://getaron.ai/dental-seo-services",
    "Aron helps dental practices rank higher on Google Maps and AI search: https://getaron.ai/features/local-ai-seo-for-dentists",
  ].join("\n");
}

// ---------- HTML helpers ----------

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: "...",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, ent: string) => {
    if (ent[0] === "#") {
      const code = ent[1].toLowerCase() === "x" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code < 0x110000) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return m;
        }
      }
      return m;
    }
    const v = NAMED_ENTITIES[ent.toLowerCase()];
    return v !== undefined ? v : m;
  });
}

function stripNonContent(html: string): string {
  return html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, " ");
}

function textOf(fragment: string): string {
  return decodeEntities(stripNonContent(fragment).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function attr(tag: string, name: string): string | null {
  const re = new RegExp("\\b" + name + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)'|([^\\s\"'>]+))", "i");
  const m = tag.match(re);
  if (!m) return null;
  return decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
}

function metaContent(html: string, key: "name" | "property", value: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const k = attr(tag, key);
    if (k && k.trim().toLowerCase() === value) {
      const c = attr(tag, "content");
      return c === null ? "" : c.trim();
    }
  }
  return null;
}

function canonicalHref(html: string): string | null {
  const links = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of links) {
    const rel = attr(tag, "rel");
    if (rel && rel.toLowerCase().split(/\s+/).includes("canonical")) {
      const href = attr(tag, "href");
      if (href) return href.trim();
    }
  }
  return null;
}

// ---------- Schema ----------

interface SchemaInfo {
  types: Set<string>;
  fields: Set<string>;
  faq: boolean;
}

function parseSchema(html: string): SchemaInfo {
  const info: SchemaInfo = { types: new Set(), fields: new Set(), faq: false };
  const blocks = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const walk = (o: unknown) => {
    if (Array.isArray(o)) {
      for (const v of o) walk(v);
      return;
    }
    if (o && typeof o === "object") {
      const obj = o as Record<string, unknown>;
      const ty = obj["@type"];
      for (const x of Array.isArray(ty) ? ty : [ty]) {
        if (typeof x === "string") {
          info.types.add(x);
          if (x === "FAQPage") info.faq = true;
        }
      }
      for (const k of Object.keys(obj)) info.fields.add(k);
      for (const v of Object.values(obj)) walk(v);
    }
  };
  for (const raw of blocks) {
    const body = raw.trim();
    let parsed: unknown = undefined;
    for (const candidate of [body, decodeEntities(body)]) {
      try {
        parsed = JSON.parse(candidate);
        break;
      } catch {
        // try next
      }
    }
    if (parsed !== undefined) {
      walk(parsed);
    } else {
      for (const m of body.matchAll(/"@type"\s*:\s*(\[[^\]]*\]|"[^"]+")/g)) {
        for (const t of m[1].matchAll(/"([^"]+)"/g)) {
          info.types.add(t[1]);
          if (t[1] === "FAQPage") info.faq = true;
        }
      }
      for (const m of body.matchAll(/"(address|geo|openingHours|openingHoursSpecification|aggregateRating|telephone)"\s*:/g)) info.fields.add(m[1]);
    }
  }
  return info;
}

// ---------- Sitemap and page classification ----------

const BLOGGY = /\/(blog|news|articles|resources\/articles|category|tag|author)(\/|$)|\/(19|20)\d\d(\/|$)/i;
const FILE_EXT = /\.(jpe?g|png|webp|gif|svg|pdf|xml)$/i;

interface SitemapResult {
  found: boolean;
  label: string;
  urlCount: number;
  paths: string[];
  unfinished: boolean;
}

function extractLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc\b[^>]*>\s*([\s\S]*?)\s*<\/loc>/gi)].map((m) => decodeEntities(m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim()));
}

function hostKey(h: string): string {
  return h.toLowerCase().replace(/^www\./, "");
}

function toPath(u: string, base: string): { host: string; path: string } | null {
  try {
    const p = new URL(u, base);
    return { host: p.hostname, path: p.pathname.toLowerCase() };
  } catch {
    return null;
  }
}

async function readSitemap(origin: string, robotsText: string, siteHost: string, fetchFn: typeof fetch, budget: Budget): Promise<SitemapResult> {
  const candidates: string[] = [];
  const fromRobots = [...robotsText.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1].trim());
  if (fromRobots.length > 0) {
    try {
      candidates.push(new URL(fromRobots[0], origin + "/").href);
    } catch {
      // ignore bad Sitemap line
    }
  }
  candidates.push(origin + "/sitemap.xml", origin + "/sitemap_index.xml");

  const seen = new Set<string>();
  let attempts = 0;
  for (const sm of candidates) {
    if (attempts >= 3) break;
    if (seen.has(sm)) continue;
    seen.add(sm);
    attempts += 1;
    if (Date.now() > budget.deadline) return { found: false, label: "", urlCount: 0, paths: [], unfinished: true };
    const res = await fetchCappedText(sm, MAX_SITEMAP_BYTES, fetchFn, SITEMAP_TIMEOUT_MS, budget);
    if (!res.ok || !/<loc\b/i.test(res.text) || /<html\b/i.test(res.text.slice(0, 500))) continue;
    const locs = extractLocs(res.text);
    let urls = locs;
    if (/<sitemapindex\b/i.test(res.text)) {
      const pref = (u: string) => (/location|office|dentist|service|page/i.test(u) ? 0 : 1);
      const children = locs
        .map((u, i) => ({ u, i }))
        .sort((a, b) => pref(a.u) - pref(b.u) || a.i - b.i)
        .slice(0, 3)
        .map((x) => x.u);
      const results = await Promise.all(children.map((c) => fetchCappedText(c, MAX_SITEMAP_BYTES, fetchFn, SITEMAP_TIMEOUT_MS, budget)));
      urls = [];
      for (const r of results) {
        if (r.ok) urls.push(...extractLocs(r.text));
      }
    }
    urls = [...new Set(urls)];
    const paths: string[] = [];
    for (const u of urls) {
      const p = toPath(u, res.finalUrl);
      if (!p) continue;
      if (hostKey(p.host) !== hostKey(siteHost)) continue;
      if (BLOGGY.test(p.path) || FILE_EXT.test(p.path)) continue;
      paths.push(p.path);
    }
    let label = sm;
    try {
      label = new URL(sm).pathname.replace(/^\//, "") || sm;
    } catch {
      // keep
    }
    return { found: true, label, urlCount: urls.length, paths: [...new Set(paths)], unfinished: false };
  }
  return { found: false, label: "", urlCount: 0, paths: [], unfinished: false };
}

function homepageLinkPaths(html: string, base: string, siteHost: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*>/gi)) {
    const href = attr(m[0], "href");
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) continue;
    const p = toPath(href, base);
    if (!p) continue;
    if (hostKey(p.host) !== hostKey(siteHost)) continue;
    if (BLOGGY.test(p.path) || FILE_EXT.test(p.path)) continue;
    out.push(p.path);
  }
  return [...new Set(out)];
}

type Specialty = "general" | "orthodontics" | "pediatric";

const CORE_SERVICES: Record<Specialty, { name: string; rx: RegExp }[]> = {
  general: [
    { name: "cleanings and exams", rx: /clean|preventive|hygiene|exam|checkup|check-up/ },
    { name: "dental implants", rx: /implant/ },
    { name: "emergency dentistry", rx: /emergency|urgent/ },
    { name: "cosmetic dentistry", rx: /cosmetic|veneer|whitening|smile-makeover/ },
    { name: "Invisalign or orthodontics", rx: /invisalign|orthodont|braces|aligner/ },
    { name: "crowns, bridges or dentures", rx: /crown|bridge|denture|restorative/ },
  ],
  orthodontics: [
    { name: "braces", rx: /braces/ },
    { name: "clear aligners or Invisalign", rx: /invisalign|aligner/ },
    { name: "early or interceptive treatment", rx: /early|interceptive|phase/ },
    { name: "teen orthodontics", rx: /teen/ },
    { name: "adult orthodontics", rx: /adult/ },
    { name: "retainers", rx: /retain/ },
  ],
  pediatric: [
    { name: "first visit or infant care", rx: /first-visit|first-dental|infant|baby/ },
    { name: "preventive care or sealants", rx: /prevent|sealant|fluoride|cleaning/ },
    { name: "children's emergency care", rx: /emergency|urgent/ },
    { name: "sedation or comfort options", rx: /sedation|comfort|anxious/ },
    { name: "early orthodontic screening", rx: /ortho/ },
  ],
};

const SPECIALTY_LABEL: Record<Specialty, string> = {
  general: "general dentistry",
  orthodontics: "orthodontics",
  pediatric: "pediatric dentistry",
};

function detectSpecialty(title: string, h1s: string[], host: string): Specialty {
  const sig = (title + " " + h1s.join(" ") + " " + host).toLowerCase();
  if (/orthodont|braces/.test(sig)) return "orthodontics";
  if (/pediatric|kids dentist|children's dentist|children’s dentist/.test(sig)) return "pediatric";
  return "general";
}

const HINT_EXCLUDE =
  /service|about|contact|blog|faq|team|review|financ|insur|sched|appoint|patient|new-|technolog|gallery|privacy|terms|accessib|offer|career|referr|payment|tour|smile|first|emergenc|special|disclaimer|doctor|dentist|treatment|pricing|price|video|location|office|resource|form|login|portal|search|sitemap|home|story|stories|job|event|promo|coupon|member|account|book|dental|ortho|implant|crown|veneer|whiten|clean|exam|sedation|laser|root|gum|perio|endo|surgery|extract|denture|bridge|braces|align|invisalign|kids|child/i;

function citySlugOf(city: string): string {
  return city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function classifyCityPages(paths: string[], city: string, servicePaths: Set<string>): { pages: string[]; hinted: string[] } {
  const citySlug = city ? citySlugOf(city) : "";
  const sure: string[] = [];
  const maybe: string[] = [];
  for (const p of paths) {
    if (p === "/" || p === "") continue;
    if (BLOGGY.test(p)) continue;
    if (/\/services?\//.test(p)) continue;
    const segs = p.split("/").filter(Boolean);
    let hit = false;
    if (/\/(locations?|areas?-we-serve|service-areas?|dental-offices|find-a-location|offices)\/[a-z0-9-]+/.test(p)) hit = true;
    else if (/^\/dentists?\/[a-z]{2}\/[a-z0-9-]+/.test(p)) hit = true;
    else if (segs.some((s) => /^(dentist|orthodontist|dentista)-[a-z]/.test(s) && !/^(dentist|orthodontist|dentista)-(near|in-your|en-|approved)/.test(s) && !/espanol|spanish|gift/.test(s))) hit = true;
    else if (/-in-[a-z-]+-[a-z]{2}\/?$/.test(p)) hit = true;
    else if (citySlug && p.includes(citySlug) && !servicePaths.has(p)) hit = true;
    if (hit) {
      sure.push(p);
      continue;
    }
    if (
      segs.length === 1 &&
      !HINT_EXCLUDE.test(segs[0]) &&
      !/^(dr-|meet-)/.test(segs[0]) &&
      !/\d/.test(segs[0]) &&
      segs[0].split("-").length <= 3 &&
      !servicePaths.has(p)
    ) {
      maybe.push(p);
    }
  }
  const hinted = sure.length === 0 && maybe.length >= 1 && maybe.length <= 12 ? maybe : [];
  return { pages: [...new Set([...sure, ...hinted])], hinted };
}

// ---------- Scoring ----------

const FULL_SERVICE_WORDS = /dentist|dentistry|orthodontist|orthodontics|braces|invisalign|aligners?|pediatric|implants?|cosmetic dentistry|family dentist|endodontist|periodontist|oral surgery/i;
const PARTIAL_SERVICE_WORDS = /dental|smile/i;
const ANY_SERVICE_WORDS = /dentist|dentistry|dental|orthodont|braces|invisalign|aligner|pediatric|implant|cosmetic|family|endodont|periodont|oral surg/i;
const PLACE_PATTERN = /,\s*[A-Z]{2}\b|\b(in|near|serving)\s+[A-Z][a-z]/;

interface CheckItem {
  key: string;
  area: string;
  points: number;
  max: number;
  fix: string;
  highGroup: boolean;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function band(score: number): string {
  if (score >= 85) return "Strong";
  if (score >= 70) return "Good, with clear gaps";
  if (score >= 50) return "Needs work";
  return "Weak";
}

function yesNo(b: boolean): string {
  return b ? "yes" : "no";
}

function looksLikeChallenge(status: number, html: string): boolean {
  if (status === 403 || status === 429 || status === 503) return true;
  const head = html.slice(0, 20000);
  return /<title>\s*(just a moment|attention required|access denied|robot check|are you a robot)/i.test(head) || /cf-browser-verification|challenge-platform|px-captcha/i.test(head);
}

export const dentalSeoChecklistTool: ToolDefinition = {
  name: "dental_seo_checklist",
  title: "Dental SEO & AI-Search Checklist",
  description:
    "Audits a dental practice's public homepage, robots.txt, and llms.txt for on-page SEO, Dentist schema, and AI search crawler access, or returns a general dental SEO checklist if no URL is provided.",
  pageUrl: "https://getaron.ai/dental-seo-services",
  annotations: {
    title: "Dental SEO & AI-Search Checklist",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
  },
  inputSchema: {
    type: "object",
    properties: {
      url: {
        type: "string",
        description: "Optional public website URL of the dental practice (for example, https://exampledental.com).",
      },
      city: {
        type: "string",
        description: "Optional city the practice serves, used for local SEO tips.",
      },
    },
    additionalProperties: false,
  },
  async run(args, ctx) {
    const rawUrl = optionalText(args, "url", 300);
    const city = optionalText(args, "city", 80);

    if (!rawUrl) {
      return buildGeneralChecklist(city);
    }

    const parsed = validatePublicUrl(rawUrl);
    const origin = parsed.origin;
    const homepageUrl = parsed.href;
    const fetchFn = ctx.fetchFn || fetch;
    const budget: Budget = { requests: 0, deadline: Date.now() + AUDIT_DEADLINE_MS };

    // Check cache if available (10 minute TTL). The version tag keeps pre-upgrade reports out.
    const cacheKey = new Request(
      "https://seo-audit-cache.internal/?v=" + CACHE_VERSION + "&origin=" + encodeURIComponent(origin) + "&city=" + encodeURIComponent(city)
    );
    if (ctx.cache) {
      const cached = await ctx.cache.match(cacheKey);
      if (cached) {
        return await cached.text();
      }
    }

    const [home, robots, llms] = await Promise.all([
      fetchCappedText(homepageUrl, MAX_HTML_BYTES, fetchFn, FETCH_TIMEOUT_MS, budget),
      fetchCappedText(origin + "/robots.txt", MAX_TEXT_BYTES, fetchFn, FETCH_TIMEOUT_MS, budget),
      fetchCappedText(origin + "/llms.txt", MAX_TEXT_BYTES, fetchFn, FETCH_TIMEOUT_MS, budget),
    ]);

    const firewallNote = " If your site blocks automated checks, a firewall rule may also be blocking some SEO crawlers.";
    if (!home.ok || !home.text) {
      throw new Error(
        "Could not fetch the public homepage at " + homepageUrl + " (status " + home.status + "). Check that the site is publicly reachable." + firewallNote
      );
    }
    if (looksLikeChallenge(home.status, home.text)) {
      throw new Error(
        "Could not fetch the public homepage at " + homepageUrl + " (status " + home.status + "). Check that the site is publicly reachable." + firewallNote
      );
    }

    const html = home.text;
    const finalUrl = home.finalUrl || homepageUrl;
    let siteHost = parsed.hostname;
    try {
      siteHost = new URL(finalUrl).hostname;
    } catch {
      // keep input host
    }
    let siteOrigin = origin;
    try {
      siteOrigin = new URL(finalUrl).origin;
    } catch {
      // keep
    }

    const robotsOk = robots.ok && robots.text.trim().length > 0 && !/^\s*</.test(robots.text) && !/text\/html/i.test(robots.contentType);
    const robotsText = robotsOk ? robots.text : "";

    const sitemap = await readSitemap(siteOrigin, robotsText, siteHost, fetchFn, budget);

    // Title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? textOf(titleMatch[1]) : "";

    // Meta description
    const metaDesc = metaContent(html, "name", "description") || "";

    // H1s, ignoring text inside inline SVG, style and script
    const h1Source = stripNonContent(html);
    const h1Tags = [...h1Source.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    const h1s = h1Tags.map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim());
    const h1NonEmpty = h1s.filter(Boolean);
    const h1Count = h1Tags.length;

    const hasViewport = /<meta[^>]+name=["']?viewport["']?/i.test(html);
    const canonical = canonicalHref(html);
    let canonicalOtherHost = "";
    if (canonical) {
      try {
        const ch = new URL(canonical, finalUrl).hostname;
        if (hostKey(ch) !== hostKey(siteHost) && hostKey(ch) !== hostKey(parsed.hostname)) canonicalOtherHost = ch;
      } catch {
        // ignore
      }
    }
    const ogTitle = metaContent(html, "property", "og:title");
    const ogDesc = metaContent(html, "property", "og:description");
    const ogImage = metaContent(html, "property", "og:image");
    const ogPresent = [ogTitle !== null && ogTitle !== "", ogDesc !== null && ogDesc !== "", ogImage !== null && ogImage !== ""];
    const ogCount = ogPresent.filter(Boolean).length;

    const imgs = stripNonContent(html).match(/<img\b[^>]*>/gi) || [];
    const missingAlt = imgs.filter((tag) => {
      const a = attr(tag, "alt");
      return a === null || a.trim() === "";
    }).length;

    const weightKb = Math.round(home.bytes / 1024);
    const downloadS = home.ms / 1000;

    const schema = parseSchema(html);
    const localTypes = ["Dentist", "DentalClinic", "LocalBusiness", "MedicalBusiness", "MedicalClinic"];
    const hasLocalType = localTypes.some((t) => schema.types.has(t));
    const hasAddress = schema.fields.has("address");
    const hasPhoneSchema = schema.fields.has("telephone");
    const hasGeo = schema.fields.has("geo");
    const hasHours = schema.fields.has("openingHours") || schema.fields.has("openingHoursSpecification");
    const hasRating = schema.fields.has("aggregateRating");

    const llmsBody = llms.text.replace(/^\uFEFF/, "").trim();
    const hasLlmsTxt = llms.ok && llmsBody.length > 0 && !/text\/html/i.test(llms.contentType) && !llmsBody.startsWith("<");

    const aiBots = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"];
    const blockedBots = robotsOk ? aiBots.filter((bot) => isBotBlockedInRobots(robotsText, bot)) : [];

    const hasPhone = /(?:tel:|\(\d{3}\)\s*\d{3}[-.\s]\d{4}|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b)/.test(html);
    const pageText = textOf(html);
    const pageTextLower = pageText.toLowerCase();
    const hasReviews = /review|testimonial/i.test(pageText);
    const cityLower = city.toLowerCase();
    const cityOnPage = city ? pageTextLower.includes(cityLower) : PLACE_PATTERN.test(pageText);

    const specialty = detectSpecialty(title, h1NonEmpty, siteHost);
    const core = CORE_SERVICES[specialty];

    // Page inventory
    let source: "sitemap" | "homepage" | "none" = "sitemap";
    let paths = sitemap.paths;
    if (!sitemap.found || paths.length === 0) {
      const links = homepageLinkPaths(html, finalUrl, siteHost);
      if (links.length > 0) {
        source = "homepage";
        paths = links;
      } else {
        source = "none";
        paths = [];
      }
    }
    const structureChecked = source !== "none";

    const coreFound = core.map((c) => ({ name: c.name, found: paths.some((p) => c.rx.test(p)) }));
    const nCore = coreFound.filter((c) => c.found).length;
    const servicePaths = new Set(paths.filter((p) => core.some((c) => c.rx.test(p)) || /\/services?(\/|$)/.test(p)));
    const serviceCount = servicePaths.size;
    const cityInfo = classifyCityPages(paths, city, servicePaths);
    const cityPages = cityInfo.pages.length;

    // City / service matching in title and H1
    const cityIn = (s: string) => (city ? s.toLowerCase().includes(cityLower) : PLACE_PATTERN.test(s));
    const titleCity = !!title && cityIn(title);
    const h1City = h1NonEmpty.some((h) => cityIn(h));
    const titleService = ANY_SERVICE_WORDS.test(title);
    const h1Full = h1NonEmpty.some((h) => FULL_SERVICE_WORDS.test(h));
    const h1Partial = !h1Full && h1NonEmpty.some((h) => PARTIAL_SERVICE_WORDS.test(h));
    const descCityOrService = !!metaDesc && (cityIn(metaDesc) || ANY_SERVICE_WORDS.test(metaDesc));

    const place = city || "[City]";
    const items: CheckItem[] = [];
    const add = (key: string, area: string, points: number, max: number, fix: string, highGroup = false) =>
      items.push({ key, area, points, max, fix, highGroup });

    // Title (10)
    add("title_present", "Title", title ? 3 : 0, 3, "Add a descriptive <title> tag with your practice name, specialty, and city.");
    add("title_len", "Title", title ? (title.length >= 30 && title.length <= 65 ? 2 : 1) : 0, 2,
      "Tune your <title> tag length (currently " + title.length + " chars; aim for 50 to 60 chars with specialty + city).");
    add("title_city", "Title", titleCity ? 3 : 0, 3,
      "Rewrite the title to include your main service and city, for example 'Family Dentist in " + place + " | [Practice Name]'.", true);
    add("title_service", "Title", titleService ? 2 : 0, 2,
      "Rewrite the title to include your main service and city, for example 'Family Dentist in " + place + " | [Practice Name]'.", true);

    // H1 (9)
    add("h1_present", "H1", h1Count > 0 ? 2 : 0, 2, "Add a clear H1 heading on the homepage naming your specialty and city.");
    add("h1_single", "H1", h1Count === 1 ? 1 : 0, 1, "Use exactly one H1 heading on the homepage (found " + h1Count + ").");
    add("h1_city", "H1", h1City ? 3 : 0, 3,
      "Change the H1 so it names what you do and where, for example 'Dentist in " + place + "' or 'Orthodontist in " + place + "'.", true);
    add("h1_service", "H1", h1Full ? 3 : h1Partial ? 1 : 0, 3,
      "Change the H1 so it names what you do and where, for example 'Dentist in " + place + "' or 'Orthodontist in " + place + "'.", true);

    // Meta description (5)
    const dl = metaDesc.length;
    add("desc_len", "Meta description", metaDesc ? (dl >= 110 && dl <= 165 ? 3 : 1) : 0, 3,
      metaDesc
        ? (dl > 165 ? "Shorten" : "Expand") + " the meta description to 120 to 160 characters with your city and a booking prompt."
        : "Add a meta description summarizing your services, city, and booking call to action.");
    add("desc_city_service", "Meta description", descCityOrService ? 2 : 0, 2,
      "Mention your city or a main service in the meta description.");

    // Technical (12)
    add("viewport", "Technical", hasViewport ? 1 : 0, 1, "Add a mobile viewport meta tag so the site renders properly on phones.");
    add("canonical", "Technical", canonical ? 2 : 0, 2, "Add a canonical tag to the homepage so search engines index the preferred URL.");
    add("og", "Technical", ogCount === 3 ? 3 : ogCount > 0 ? 1 : 0, 3,
      ogCount > 0 && ogPresent[0] && ogPresent[1] && !ogPresent[2]
        ? "Add og:image so shared links show a proper preview."
        : "Add og:title, og:description and og:image tags so shared links show a proper preview.");
    let altPts = 4;
    if (imgs.length > 0) {
      const ratio = missingAlt / imgs.length;
      altPts = missingAlt === 0 ? 4 : ratio <= 0.1 ? 3 : ratio <= 0.3 ? 1 : 0;
    }
    add("alt", "Technical", altPts, 4, missingAlt + " of " + imgs.length + " homepage images have no alt text. Add short descriptions that say what the image shows.");
    add("html_weight", "Technical", weightKb <= 150 ? 3 : weightKb <= 300 ? 2 : weightKb <= 600 ? 1 : 0, 3,
      "Homepage HTML is about " + weightKb + " KB. Remove unused scripts and inline data to speed up mobile loads.");
    add("download", "Technical", downloadS <= 0.8 ? 2 : downloadS <= 1.8 ? 1 : 0, 2,
      "The homepage took " + downloadS.toFixed(1) + " s to download. Check hosting, caching and redirects.");

    // Schema (11)
    add("schema_type", "Schema", hasLocalType ? 3 : 0, 3,
      "Add Dentist JSON-LD schema with name, address, phone, geo coordinates and opening hours.", true);
    const missingSchemaFields: string[] = [];
    if (!hasAddress) missingSchemaFields.push("address");
    add("schema_address", "Schema", hasAddress ? 2 : 0, 2, "");
    if (!hasPhoneSchema) missingSchemaFields.push("phone");
    add("schema_phone", "Schema", hasPhoneSchema ? 1 : 0, 1, "");
    if (!hasGeo) missingSchemaFields.push("geo coordinates");
    add("schema_geo", "Schema", hasGeo ? 2 : 0, 2, "");
    if (!hasHours) missingSchemaFields.push("opening hours");
    add("schema_hours", "Schema", hasHours ? 2 : 0, 2, "");
    if (!hasRating) missingSchemaFields.push("aggregateRating");
    add("schema_rating", "Schema", hasRating ? 1 : 0, 1, "");

    // AI readiness (9)
    add("faq", "AI readiness", schema.faq ? 3 : 0, 3, "Add an FAQ section with FAQPage schema answering common patient questions.");
    add("llms", "AI readiness", hasLlmsTxt ? 2 : 0, 2,
      "Publish an /llms.txt file summarizing your practice, services, locations, and booking link for AI assistants.");
    add("ai_bots", "AI readiness", blockedBots.length === 0 ? 4 : 0, 4,
      "Update robots.txt to allow AI search crawlers currently blocked: " + blockedBots.join(", ") + ".");

    // Local signals (5)
    add("phone", "Local signals", hasPhone ? 2 : 0, 2, "Display a clickable phone number and links to dedicated treatment/service pages on the homepage.");
    add("city_on_page", "Local signals", cityOnPage ? 2 : 0, 2,
      city ? "Include '" + city + "' naturally in your homepage headline, body copy, and dedicated city/service pages." : "Name your city on the homepage.");
    add("reviews", "Local signals", hasReviews ? 1 : 0, 1, "Show patient reviews or testimonials on the homepage.");

    // Site structure (20)
    const missingCore = coreFound.filter((c) => !c.found).map((c) => c.name);
    if (structureChecked) {
      add("sitemap", "Site structure", sitemap.found ? 2 : 0, 2, "Publish an XML sitemap and list it in robots.txt so search engines can find every page.");
      add("core_services", "Site structure", Math.round((10 * nCore) / core.length), 10,
        missingCore.map((s) => "Add a dedicated page for " + s + ", linked from the homepage and main menu.").join(" "), true);
      add("service_count", "Site structure", serviceCount >= 8 ? 4 : serviceCount >= 5 ? 3 : serviceCount >= 3 ? 2 : serviceCount >= 1 ? 1 : 0, 4,
        "Build dedicated service pages for every core treatment you offer.");
      add("city_pages", "Site structure", cityPages >= 3 ? 5 : cityPages >= 1 ? 3 : 0, 5,
        "Add pages for nearby areas you serve" + (city ? " in and around " + city : "") + ", each with unique local content.", true);
    }

    const earned = items.reduce((a, b) => a + b.points, 0);
    const possible = items.reduce((a, b) => a + b.max, 0);
    // The rubric's listed weights add up to 85, not 100. Report raw points earned so the
    // calibrated scores in the spec hold (lvdm.net 68, bowiebraces.com about 70).
    const score = structureChecked ? earned : Math.round((earned / possible) * FULL_POINTS);

    // Prioritized fixes
    interface Fix {
      lost: number;
      high: boolean;
      text: string;
    }
    const fixes: Fix[] = [];
    const lostOf = (keys: string[]) => items.filter((i) => keys.includes(i.key)).reduce((a, i) => a + (i.max - i.points), 0);
    const itemOf = (key: string) => items.find((i) => i.key === key);

    const titleLost = lostOf(["title_city", "title_service"]);
    if (titleLost > 0) fixes.push({ lost: titleLost, high: true, text: itemOf("title_city")!.fix });
    const h1Lost = lostOf(["h1_city", "h1_service"]);
    if (h1Lost > 0) {
      const h1Item = itemOf("h1_service")!;
      const cityItem = itemOf("h1_city")!;
      fixes.push({ lost: h1Lost, high: true, text: h1Item.points < h1Item.max ? h1Item.fix : cityItem.fix });
    }
    if (structureChecked) {
      const coreItem = itemOf("core_services")!;
      if (coreItem.points < coreItem.max) {
        for (const s of missingCore) {
          fixes.push({ lost: (coreItem.max - coreItem.points) / missingCore.length, high: true, text: "Add a dedicated page for " + s + ", linked from the homepage and main menu." });
        }
      }
      const cpItem = itemOf("city_pages")!;
      if (cpItem.points < cpItem.max) fixes.push({ lost: cpItem.max - cpItem.points, high: true, text: cpItem.fix });
    }
    const schemaTypeItem = itemOf("schema_type")!;
    if (schemaTypeItem.points < schemaTypeItem.max) fixes.push({ lost: schemaTypeItem.max - schemaTypeItem.points, high: true, text: schemaTypeItem.fix });
    if (hasLocalType && missingSchemaFields.length > 0) {
      const lost = lostOf(["schema_address", "schema_phone", "schema_geo", "schema_hours", "schema_rating"]);
      const list = missingSchemaFields.length === 1 ? missingSchemaFields[0] : missingSchemaFields.slice(0, -1).join(", ") + " and " + missingSchemaFields[missingSchemaFields.length - 1];
      fixes.push({ lost, high: false, text: "Add " + list + " to your Dentist schema." });
    }
    const grouped = new Set(["title_city", "title_service", "h1_city", "h1_service", "core_services", "city_pages", "schema_type", "schema_address", "schema_phone", "schema_geo", "schema_hours", "schema_rating"]);
    for (const it of items) {
      if (grouped.has(it.key)) continue;
      if (it.points < it.max && it.fix) fixes.push({ lost: it.max - it.points, high: it.highGroup, text: it.fix });
    }
    const rank = (f: Fix) => (f.high || f.lost >= 4 ? 0 : f.lost >= 2 ? 1 : 2);
  fixes.sort((a, b) => rank(a) - rank(b) || b.lost - a.lost);
    const impact = (f: Fix) => (f.high || f.lost >= 4 ? "High impact" : f.lost >= 2 ? "Medium impact" : "Low impact");
    const topFixes = fixes.slice(0, 6);

    const h1Display = h1NonEmpty[0] || "";
    const h1ServiceLabel = h1Full ? "yes" : h1Partial ? "partial (only 'dental' or 'smile')" : "no";
    const ogLabel = (() => {
      const names = ["og:title", "og:description", "og:image"];
      const found = names.filter((_, i) => ogPresent[i]);
      const missing = names.filter((_, i) => !ogPresent[i]);
      if (missing.length === 0) return "og:title, og:description and og:image found.";
      if (found.length === 0) return "og:title, og:description and og:image missing.";
      return found.join(" and ") + " found, " + missing.join(" and ") + " missing.";
    })();

    const structureHeader =
      source === "sitemap"
        ? "Service and city pages (from " + sitemap.label + ", " + sitemap.urlCount + " URLs, blog posts excluded):"
        : source === "homepage"
          ? "Service and city pages (Based on homepage links only (no sitemap found), blog posts excluded):"
          : "Service and city pages (Could not check: no sitemap or homepage links found):";

    const structureLines = structureChecked
      ? [
          "- Service pages found: " + serviceCount + ".",
          "- Core services with a dedicated page: " + nCore + " of " + core.length + "." + (nCore > 0 ? " " + coreFound.filter((c) => c.found).map((c) => cap(c.name)).join(", ") + "." : ""),
          "- Missing core service pages: " + (missingCore.length > 0 ? missingCore.join(", ") + "." : "none."),
          "- Nearby city or location pages: " + cityPages + "." + (cityInfo.hinted.length > 0 ? " Counted as possible location pages: " + cityInfo.hinted.join(", ") + "." : cityPages > 0 ? " " + cityInfo.pages.slice(0, 5).join(", ") + "." : ""),
        ]
      : ["- Could not check. Site structure is scored out of what could be checked."];

    const report = [
      "Dental SEO & AI-Search Audit for " + origin + (city ? " (" + city + ")" : ""),
      "Detected specialty: " + SPECIALTY_LABEL[specialty],
      "Score: " + score + " / 100 (" + band(score) + ")",
      ...(structureChecked ? [] : ["Note: site structure could not be checked, so the score is out of what could be checked."]),
      "",
      "Homepage basics:",
      "- Title: " + (title ? '"' + title + '" (' + title.length + " chars)" : "Missing") + ". City: " + yesNo(titleCity) + ". Service: " + yesNo(titleService) + ".",
      "- H1: " + (h1Count > 0 ? '"' + h1Display + '"' + (h1Count > 1 ? " (" + h1Count + " H1 headings)" : "") : "Missing") + ". City: " + yesNo(h1City) + ". Service: " + h1ServiceLabel + ".",
      "- Meta description: " + (metaDesc ? dl + " chars" : "Missing") + ". Mentions city or service: " + yesNo(descCityOrService) + ".",
      "- Mobile viewport: " + yesNo(hasViewport) + ". Canonical: " + (canonical ? "yes" + (canonicalOtherHost ? " (points to a different host, " + canonicalOtherHost + ")" : "") : "no") + ".",
      "- Open Graph: " + ogLabel,
      "- Images missing alt text: " + missingAlt + " of " + imgs.length + ".",
      "- Speed proxy: HTML about " + weightKb + " KB, downloaded in about " + downloadS.toFixed(1) + " s (measured from our server, not a Core Web Vitals test).",
      ...(!city && !(titleCity || h1City) ? ["- Pass your city to check local targeting."] : []),
      "",
      "Schema and AI search:",
      "- Dentist / LocalBusiness schema: " + (hasLocalType ? "found" : "not found") + ". Address: " + (hasAddress ? "yes" : "missing") + ". Phone: " + (hasPhoneSchema ? "yes" : "missing") + ". Geo: " + (hasGeo ? "yes" : "missing") + ". Opening hours: " + (hasHours ? "yes" : "missing") + ". Aggregate rating: " + (hasRating ? "yes" : "missing") + ".",
      "- FAQ schema: " + (schema.faq ? "found" : "not found") + ".",
      "- /llms.txt: " + (hasLlmsTxt ? "found" : "not found") + ".",
      "- AI search crawlers (OAI-SearchBot, PerplexityBot, Claude-SearchBot): " +
        (!robotsOk ? "allowed. No robots.txt found (crawlers allowed by default)" : blockedBots.length === 0 ? "allowed" : "blocked: " + blockedBots.join(", ")) + ".",
      "",
      structureHeader,
      ...structureLines,
      "",
      "Local signals:",
      "- Phone on homepage: " + yesNo(hasPhone) + ". City named on homepage: " + yesNo(cityOnPage) + ". Reviews or testimonials mentioned: " + yesNo(hasReviews) + ".",
      "",
      "Prioritized fixes:",
      ...(topFixes.length > 0 ? topFixes.map((f, i) => i + 1 + ". [" + impact(f) + "] " + f.text) : ["1. No points lost on the checks in this audit. Keep reviews, service pages, and nearby city pages growing."]),
      "",
      "Local SEO reminders:",
      "- Keep Name, Address, and Phone (NAP) identical across your site footer, Google Business Profile, and directories.",
      "- Maintain a complete Google Business Profile with accurate categories, photos, hours, and regular review replies.",
      "",
      "Next step: https://getaron.ai/dental-seo-services",
      "Aron helps dental practices improve local Google Maps rank and AI search visibility: https://getaron.ai/features/local-ai-seo-for-dentists",
    ].join("\n");

    if (ctx.cache) {
      await ctx.cache.put(
        cacheKey,
        new Response(report, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=600" },
        })
      );
    }

    return report;
  },
};
