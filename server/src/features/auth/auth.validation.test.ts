import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.validation.js";

describe("authentication request validation", () => {
  it("normalizes registration email and trims the display name", () => {
    expect(
      registerSchema.parse({
        name: "  Alex Rivera  ",
        email: "  Alex@Example.com ",
        password: "a-secure-password",
      }),
    ).toEqual({
      name: "Alex Rivera",
      email: "alex@example.com",
      password: "a-secure-password",
    });
  });

  it("rejects passwords outside the supported registration length", () => {
    expect(
      registerSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "x".repeat(73),
      }).success,
    ).toBe(false);
  });

  it("keeps login credentials case-normalized and allows existing short passwords", () => {
    expect(loginSchema.parse({ email: "ALEX@example.com", password: "legacy" })).toEqual({
      email: "alex@example.com",
      password: "legacy",
    });
  });
});
