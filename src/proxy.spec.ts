import { NextRequest } from "next/server";
import { MaybeAsync, Just, Nothing } from "purify-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";
import { getUser } from "@/lib/auth/get-user";

vi.mock("@/lib/env.server", () => ({
  AWS_BUCKET_NAME: "synthetic", AWS_REGION: "us-east-1", NODE_ENV: "production",
}));
vi.mock("@/lib/auth/get-user", () => ({ getUser: vi.fn() }));

describe("page CSP", () => {
  beforeEach(() => {
    vi.mocked(getUser).mockReturnValue(MaybeAsync.liftMaybe(Just({ username: "synthetic" })));
  });

  it("passes the same per-request policy and nonce to Next rendering and the browser", async () => {
    const makeRequest = () => new NextRequest("https://example.com/journals/new?today=1", {
      headers: { "content-security-policy": "script-src 'unsafe-inline'", "x-nonce": "provided-by-client" },
    });
    const first = await proxy(makeRequest());
    const next = await proxy(makeRequest());
    const csp = first.headers.get("content-security-policy")!;
    const nonce = first.headers.get("x-middleware-request-x-nonce");
    expect(nonce).toBeTruthy();
    expect(nonce).not.toBe("provided-by-client");
    expect(csp).toContain(`script-src 'self' 'nonce-${nonce}'`);
    expect(csp).toContain(`style-src 'self' 'nonce-${nonce}'`);
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
    expect(next.headers.get("x-middleware-request-x-nonce")).not.toBe(nonce);
    expect(next.headers.get("x-middleware-request-content-security-policy")).toBe(next.headers.get("content-security-policy"));
  });

  it("keeps the sign-in redirect and response policy for anonymous protected routes", async () => {
    vi.mocked(getUser).mockReturnValue(MaybeAsync.liftMaybe<{ username: string }>(Nothing));
    const response = await proxy(new NextRequest("https://example.com/journals?foo=bar"));
    const url = new URL(response.headers.get("location")!);
    expect(url.pathname).toBe("/api/auth/refresh");
    expect(url.searchParams.get("redirect")).toBe("/journals?foo=bar");
    expect(response.headers.get("content-security-policy")).toContain("script-src 'self' 'nonce-");
  });
});
