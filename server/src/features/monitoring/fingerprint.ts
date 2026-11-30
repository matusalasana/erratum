import { createHash } from "node:crypto";

export function getEventFingerprint(message: string, source: string): string {
  const firstLine = message.split(/\r?\n/, 1)[0] ?? message;
  const normalized = firstLine
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, "<uuid>")
    .replace(/\b\d+\b/g, "<n>")
    .trim()
    .toLowerCase();
  return createHash("sha256").update(`${source.trim().toLowerCase()}\n${normalized}`).digest("hex");
}
