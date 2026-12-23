import { describe, expect, it } from "vitest";
import { buildSecurityHeaders } from "./security-headers";

const policy = (isDevelopment: boolean) =>
  buildSecurityHeaders(isDevelopment).find(({ key }) => key === "Content-Security-Policy")?.value;

describe("buildSecurityHeaders", () => {
  it("forbids framing and sends nothing to other origins", () => {
    expect(policy(false)).toContain("frame-ancestors 'none'");
    expect(policy(false)).toContain("connect-src 'self';");
  });

  it("allows eval only during development", () => {
    expect(policy(false)).not.toContain("unsafe-eval");
    expect(policy(true)).toContain("unsafe-eval");
  });
});
