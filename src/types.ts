export interface ToolAnnotations {
  title: string;
  readOnlyHint: true;
  destructiveHint: false;
  idempotentHint: true;
  openWorldHint: boolean;
}

export interface JsonSchema {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface ToolContext {
  clientIp?: string;
  fetchFn?: typeof fetch;
  cache?: Cache | null;
}

export interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  annotations: ToolAnnotations;
  pageUrl: string;
  run: (args: Record<string, unknown>, ctx: ToolContext) => Promise<string> | string;
}

export function formatUsd(amount: number): string {
  const rounded = Math.round(amount);
  return "USD " + rounded.toLocaleString("en-US");
}

/** Formats a numeric input at the precision actually used in the math (no rounding). */
export function formatInputNumber(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 20 });
}

/** Formats a USD input at the precision actually used: whole dollars as usual, otherwise with cents or more decimals. */
export function formatUsdInput(n: number): string {
  if (Number.isInteger(n)) return formatUsd(n);
  return "USD " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 20 });
}

export function asNumber(val: unknown, fallback?: number): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const n = Number(val.trim().replace(/,/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return fallback !== undefined ? fallback : null;
}

export function asString(val: unknown, fallback = ""): string {
  if (typeof val === "string") return val.trim();
  return fallback;
}

/** Thrown for invalid or missing tool inputs; surfaced as isError with the message. */
export class InputError extends Error {}

export function requireEnum(args: Record<string, unknown>, field: string, allowed: readonly string[]): string {
  const v = args[field];
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) {
    throw new InputError(field + " is required. Allowed values: " + allowed.join(", ") + ".");
  }
  if (typeof v !== "string") {
    throw new InputError(field + " must be a string. Allowed values: " + allowed.join(", ") + ".");
  }
  const norm = v.trim().toLowerCase();
  if (!allowed.includes(norm)) {
    throw new InputError(field + " '" + v.trim().slice(0, 60) + "' is not supported. Allowed values: " + allowed.join(", ") + ".");
  }
  return norm;
}

export function optionalEnum(
  args: Record<string, unknown>,
  field: string,
  allowed: readonly string[],
  fallback: string
): string {
  const v = args[field];
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) return fallback;
  if (typeof v !== "string") {
    throw new InputError(field + " must be a string. Allowed values: " + allowed.join(", ") + ".");
  }
  const norm = v.trim().toLowerCase();
  if (!allowed.includes(norm)) {
    throw new InputError(field + " '" + v.trim().slice(0, 60) + "' is not supported. Allowed values: " + allowed.join(", ") + ".");
  }
  return norm;
}

export function requireText(args: Record<string, unknown>, field: string, maxLen: number): string {
  const v = args[field];
  if (v !== undefined && v !== null && typeof v !== "string") {
    throw new InputError(field + " must be a string.");
  }
  if (typeof v !== "string" || v.trim() === "") {
    throw new InputError(field + " is required.");
  }
  const t = v.trim();
  if (t.length > maxLen) {
    throw new InputError(field + " must be " + maxLen + " characters or fewer.");
  }
  return t;
}

/** Optional free text, capped at maxLen characters. */
export function optionalText(args: Record<string, unknown>, field: string, maxLen: number, fallback = ""): string {
  const v = args[field];
  if (v === undefined || v === null) return fallback;
  if (typeof v !== "string") {
    throw new InputError(field + " must be a string.");
  }
  const t = v.trim();
  if (t.length > maxLen) {
    throw new InputError(field + " must be " + maxLen + " characters or fewer.");
  }
  return t || fallback;
}

export function requireNumberInRange(
  args: Record<string, unknown>,
  field: string,
  min: number,
  max: number
): number {
  const v = args[field];
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) {
    throw new InputError(field + " is required and must be a number from " + min + " to " + max.toLocaleString("en-US") + ".");
  }
  if (typeof v !== "number" && typeof v !== "string") {
    throw new InputError(field + " must be a number.");
  }
  const n = asNumber(v);
  if (n === null || n < min || n > max) {
    throw new InputError(field + " must be a number from " + min + " to " + max.toLocaleString("en-US") + ".");
  }
  return n;
}

export function optionalNumberInRange(
  args: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
  fallback: number
): number {
  const v = args[field];
  if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) return fallback;
  if (typeof v !== "number" && typeof v !== "string") {
    throw new InputError(field + " must be a number.");
  }
  const n = asNumber(v);
  if (n === null || n < min || n > max) {
    throw new InputError(field + " must be a number from " + min + " to " + max.toLocaleString("en-US") + ".");
  }
  return n;
}

/** Adds UTM tags to every https://getaron.ai link in a tool output. */
export function tagGetaronLinks(text: string, toolName: string): string {
  return text.replace(/https:\/\/getaron\.ai[^\s)\]"'<>]*/g, (url) => {
    if (url.includes("utm_source=")) return url;
    const sep = url.includes("?") ? "&" : "?";
    return url + sep + "utm_source=aron-dental-tools&utm_medium=mcp&utm_campaign=" + encodeURIComponent(toolName);
  });
}
