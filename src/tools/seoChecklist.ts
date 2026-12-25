import { ToolDefinition, optionalText } from "../types";

const MAX_HTML_BYTES = 512 * 1024;
const MAX_TEXT_BYTES = 64 * 1024;
const FETCH_TIMEOUT_MS = 6000;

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

async function fetchCappedText(
  url: string,
  maxBytes: number,
  fetchFn: typeof fetch
): Promise<{ ok: boolean; status: number; text: string; bytes: number; contentType: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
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
    const sliced = bytes > maxBytes ? buf.slice(0, maxBytes) : buf;
    const text = new TextDecoder("utf-8").decode(sliced);
    return { ok: res.ok, status: res.status, text, bytes, contentType: res.headers.get("content-type") || "" };
  } catch {
    return { ok: false, status: 0, text: "", bytes: 0, contentType: "" };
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
    "- Title tag (50 to 60 characters) with primary specialty + city (e.g., Family Dentist" + (city ? " in " + city : " in [City]") + ").",
    "- Meta description (120 to 160 characters) with a clear call to action and phone or booking mention.",
    "- Single clear H1 heading on the homepage describing what you do and where you are located.",
    "- Mobile viewport meta tag and fast, lightweight homepage.",
    "",
    "2. Schema & AI Search Readiness:",
    "- Add Dentist or LocalBusiness JSON-LD schema with exact Name, Address, Phone (NAP), hours, and geo coordinates.",
    "- Allow AI search crawlers in robots.txt (OAI-SearchBot, PerplexityBot, Claude-SearchBot).",
    "- Publish an /llms.txt file summarizing your core services, locations, doctors, and booking URL.",
    "",
    "3. Local SEO & Google Business Profile:",
    "- Keep Name, Address, and Phone (NAP) identical across your website footer, Google Business Profile, and directories.",
    "- Choose the right primary Google Business Profile category (e.g. Dentist, Orthodontist, Pediatric Dentist) and add secondary categories.",
    "- Maintain a steady flow of recent Google reviews and reply to every review.",
    "",
    "4. High-Intent Pages:",
    "- Dedicated service pages for top treatments (cleanings, implants, emergency care, clear aligners, crowns, cosmetic).",
    "- Dedicated city and neighborhood pages" + (city ? " targeting " + city + " and nearby suburbs" : " for surrounding areas you serve") + ".",
    "",
    "Next step: Pass your practice website URL to this tool for a live technical audit, or explore Aron Dental SEO Services: https://getaron.ai/dental-seo-services",
    "Aron helps dental practices rank higher on Google Maps and AI search: https://getaron.ai/features/local-ai-seo-for-dentists",
  ].join("\n");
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

    // Check cache if available (10 minute TTL)
    const cacheKey = new Request("https://seo-audit-cache.internal/?origin=" + encodeURIComponent(origin) + "&city=" + encodeURIComponent(city));
    if (ctx.cache) {
      const cached = await ctx.cache.match(cacheKey);
      if (cached) {
        return await cached.text();
      }
    }

    const [home, robots, llms] = await Promise.all([
      fetchCappedText(homepageUrl, MAX_HTML_BYTES, fetchFn),
      fetchCappedText(origin + "/robots.txt", MAX_TEXT_BYTES, fetchFn),
      fetchCappedText(origin + "/llms.txt", MAX_TEXT_BYTES, fetchFn),
    ]);

    if (!home.ok || !home.text) {
      throw new Error("Could not fetch the public homepage at " + homepageUrl + " (status " + home.status + "). Check that the site is publicly reachable.");
    }

    const html = home.text;
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";

    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const metaDesc = descMatch ? descMatch[1].trim() : "";

    const hasH1 = /<h1[\s>]/i.test(html);
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    const weightKb = Math.round(home.bytes / 1024);
    const hasDentistSchema =
      /application\/ld\+json/i.test(html) &&
      /["']@type["']\s*:\s*(?:\[[^\]]*)?["'](?:Dentist|DentalClinic|LocalBusiness|MedicalBusiness)["']/i.test(html);
    const llmsBody = llms.text.replace(/^\uFEFF/, "").trim();
    const hasLlmsTxt =
      llms.ok &&
      llmsBody.length > 0 &&
      !/text\/html/i.test(llms.contentType) &&
      !llmsBody.startsWith("<");

    const aiBots = ["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"];
    const blockedBots = robots.ok
      ? aiBots.filter((bot) => isBotBlockedInRobots(robots.text, bot))
      : [];

    const hasPhone = /(?:tel:|\(\d{3}\)\s*\d{3}[-.\s]\d{4}|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b)/.test(html);
    const hasReviewsHint = /review|testimonial|google/i.test(html);
    const hasServicesHint = /services|implants|invisalign|cleaning|orthodont|cosmetic|emergency/i.test(html);
    const hasCityMention = city ? html.toLowerCase().includes(city.toLowerCase()) : true;

    let score = 0;
    const tips: string[] = [];

    if (title.length >= 20 && title.length <= 70) {
      score += 15;
    } else if (title.length > 0) {
      score += 8;
      tips.push("Tune your <title> tag length (currently " + title.length + " chars; aim for 50 to 60 chars with specialty + city).");
    } else {
      tips.push("Add a descriptive <title> tag with your practice name, specialty, and city.");
    }

    if (metaDesc.length >= 70 && metaDesc.length <= 170) {
      score += 12;
    } else if (metaDesc.length > 0) {
      score += 6;
      tips.push("Refine your meta description length (currently " + metaDesc.length + " chars; aim for 120 to 160 chars).");
    } else {
      tips.push("Add a meta description summarizing your services, city, and booking call to action.");
    }

    if (hasH1) score += 10;
    else tips.push("Add a clear H1 heading on the homepage naming your specialty and city.");

    if (hasViewport) score += 10;
    else tips.push("Add a mobile viewport meta tag so the site renders properly on phones.");

    if (weightKb <= 250) {
      score += 8;
    } else {
      score += 4;
      tips.push("Trim homepage HTML weight (currently ~" + weightKb + " KB) for faster mobile loads.");
    }

    if (hasDentistSchema) score += 15;
    else tips.push("Add Dentist / LocalBusiness JSON-LD schema with exact Name, Address, Phone, and opening hours.");

    if (hasLlmsTxt) score += 10;
    else tips.push("Publish an /llms.txt file summarizing your practice, services, locations, and booking link for AI assistants.");

    if (blockedBots.length === 0) {
      score += 12;
    } else {
      tips.push("Update robots.txt to allow AI search crawlers currently blocked: " + blockedBots.join(", ") + ".");
    }

    if (hasPhone && hasServicesHint) score += 8;
    else tips.push("Display a clickable phone number and links to dedicated treatment/service pages on the homepage.");

    if (city && !hasCityMention) {
      tips.push("Include '" + city + "' naturally in your homepage headline, body copy, and dedicated city/service pages.");
    }

    const report = [
      "Dental SEO & AI-Search Audit for " + origin + (city ? " (" + city + ")" : ""),
      "Score: " + score + " / 100",
      "",
      "Checks:",
      "- Title tag: " + (title ? "Present (" + title.length + " chars)" : "Missing"),
      "- Meta description: " + (metaDesc ? "Present (" + metaDesc.length + " chars)" : "Missing"),
      "- H1 heading: " + (hasH1 ? "Present" : "Missing"),
      "- Mobile viewport: " + (hasViewport ? "Present" : "Missing"),
      "- Homepage HTML weight: ~" + weightKb + " KB",
      "- Dentist / LocalBusiness schema: " + (hasDentistSchema ? "Detected" : "Not detected"),
      "- /llms.txt: " + (hasLlmsTxt ? "Found" : "Not found"),
      "- AI search crawlers in robots.txt (OAI-SearchBot, PerplexityBot, Claude-SearchBot): " +
        (blockedBots.length === 0 ? "Allowed" : "Blocked: " + blockedBots.join(", ")),
      "- Phone / NAP signal on homepage: " + (hasPhone ? "Detected" : "Not detected"),
      "- Reviews & service cues on homepage: " + (hasReviewsHint && hasServicesHint ? "Detected" : "Partial"),
      "",
      "Prioritized next steps:",
      ...(tips.length > 0
        ? tips.map((t, i) => (i + 1) + ". " + t)
        : ["1. Technical basics look solid. Focus next on growing recent Google reviews, dedicated service pages, and nearby city pages."]),
      "",
      "Local SEO reminders:",
      "- Keep Name, Address, and Phone (NAP) identical across your site footer, Google Business Profile, and directories.",
      "- Maintain a complete Google Business Profile with accurate categories, photos, hours, and regular review replies.",
      "- Build dedicated service pages and city pages for every core treatment and nearby area you serve.",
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
