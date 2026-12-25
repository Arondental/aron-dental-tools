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
