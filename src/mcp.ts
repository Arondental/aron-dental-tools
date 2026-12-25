import { ALL_TOOLS, TOOLS_BY_NAME } from "./tools";
import { ToolContext, tagGetaronLinks } from "./types";

export const SERVER_INFO = {
  name: "ai.getaron/aron-dental-tools",
  title: "Aron Dental Tools",
  version: "1.0.0",
  websiteUrl: "https://getaron.ai/ai-tools",
  icons: [{ src: "https://tools.getaron.ai/icon.png", mimeType: "image/png", sizes: ["512x512"] }],
};

const LATEST_PROTOCOL = "2025-06-18";
const SUPPORTED_PROTOCOLS = new Set([LATEST_PROTOCOL, "2025-03-26", "2024-11-05"]);

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export async function handleJsonRpcMessage(
  msg: JsonRpcRequest,
  ctx: ToolContext
): Promise<JsonRpcResponse | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return {
      jsonrpc: "2.0",
      id: msg && typeof msg === "object" && "id" in msg ? (msg.id ?? null) : null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
    };
  }

  // Notifications carry no id and expect no JSON-RPC response body
  const isNotification = msg.id === undefined;

  if (msg.method === "notifications/initialized" || msg.method === "notifications/cancelled") {
    return null;
  }

  if (isNotification) {
    return null;
  }

  const id = msg.id ?? null;

  try {
    if (msg.method === "initialize") {
      const requested = typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : LATEST_PROTOCOL;
      // Echo a supported version; otherwise offer the latest version this server supports.
      const protocolVersion = SUPPORTED_PROTOCOLS.has(requested) ? requested : LATEST_PROTOCOL;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: SERVER_INFO,
        },
      };
    }

    if (msg.method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }

    if (msg.method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: ALL_TOOLS.map((t) => ({
            name: t.name,
            title: t.title,
            description: t.description,
            inputSchema: t.inputSchema,
            annotations: t.annotations,
          })),
        },
      };
    }

    if (msg.method === "tools/call") {
      const toolName = typeof msg.params?.name === "string" ? msg.params.name : "";
      const tool = TOOLS_BY_NAME[toolName];
      if (!tool) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Unknown tool: " + toolName },
        };
      }

      const rawArgs = msg.params?.arguments;
      const args = rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)
        ? (rawArgs as Record<string, unknown>)
        : {};

      try {
        const text = tagGetaronLinks(await tool.run(args, ctx), tool.name);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text }],
            isError: false,
          },
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Tool execution failed.";
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: "Error: " + message }],
            isError: true,
          },
        };
      }
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: "Method not found: " + msg.method },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message },
    };
  }
}
