import axios from "axios";

const SENSITIVE = /(token|authorization|password|secret|credential|message|body|recipient|email|phone)/i;

export interface LogPayload {
  event: string;
  timestamp: string;
  duration_ms: number;
  service: string;
  level: "error" | "warn" | "info" | "debug";
  msg: string;
  [key: string]: unknown;
}

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE.test(key) ? "[redacted]" : sanitizeValue(nested);
    }
    return result;
  }
  return value;
}

export function logDecision(event: string, data: Record<string, unknown> = {}): void {
  const sanitized = sanitizeValue(data) as Record<string, unknown>;
  const level = sanitized.level === "error" || sanitized.level === "warn" || sanitized.level === "debug" ? sanitized.level : "info";
  const payload: LogPayload = {
    event,
    timestamp: new Date().toISOString(),
    duration_ms: typeof sanitized.duration_ms === "number" ? sanitized.duration_ms : 0,
    service: process.env.SERVICE_NAME || "crm-microservice",
    level,
    msg: event,
    ...sanitized
  };

  process.stdout.write(JSON.stringify(payload) + "\n");

  const base = (process.env.LOGGING_SERVICE_URL || "").trim();
  if (!base) return;
  const path = process.env.LOGGING_SERVICE_PATH || "/api/logs";
  const url = base.replace(/\/$/, "") + (path.startsWith("/") ? path : "/" + path);
  const token = process.env.LOGGING_SERVICE_TOKEN;
  void axios.post(url, {
    level: payload.level,
    msg: payload.msg,
    service: payload.service,
    timestamp: payload.timestamp,
    duration_ms: payload.duration_ms,
    metadata: payload
  }, { timeout: 3000, headers: token ? { Authorization: "Bearer " + token } : undefined }).catch(() => {
    process.stdout.write(JSON.stringify({
      event: "audit_log_forward_failed",
      timestamp: new Date().toISOString(),
      service: process.env.SERVICE_NAME || "crm-microservice",
      level: "error",
      msg: "audit_log_forward_failed",
      duration_ms: 0
    }) + "\n");
  });
}
