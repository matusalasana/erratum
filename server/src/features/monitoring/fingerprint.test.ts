import { describe, expect, it } from "vitest";
import { getEventFingerprint } from "./fingerprint.js";

describe("telemetry fingerprints", () => {
  it("groups matching errors when messages contain changing identifiers", () => {
    const first = getEventFingerprint(
      "Order 124 failed for user 9f0e2f33-529a-4f3e-b84b-e219b9e88976",
      "checkout.ts:142",
    );
    const second = getEventFingerprint(
      "Order 875 failed for user 801fce24-1190-4dd2-a347-64a8a54876f6",
      "checkout.ts:142",
    );
    expect(first).toBe(second);
  });

  it("keeps different sources in separate groups", () => {
    expect(getEventFingerprint("Payment failed", "billing.ts")).not.toBe(
      getEventFingerprint("Payment failed", "checkout.ts"),
    );
  });
});
