// Run against a running production build: npm run test:rendered-csp -- http://127.0.0.1:3000
import assert from "node:assert/strict";

const origin = process.argv[2] ?? "http://127.0.0.1:3000";

async function checkLoginResponse() {
  const url = new URL("/login?error=failed-token-refresh", origin);
  const response = await fetch(url, { redirect: "error", cache: "no-store" });
  assert.equal(response.status, 200);
  const csp = response.headers.get("content-security-policy");
  const scriptPolicy = csp?.split(";").map((rule) => rule.trim()).find((rule) => rule.startsWith("script-src "));
  const nonce = scriptPolicy?.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce, "The response must have a script nonce");
  assert.doesNotMatch(scriptPolicy, /'unsafe-(?:inline|eval)'/);
  const html = await response.text();
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>/gi)].filter(([, attributes]) => !/\s+src\s*=/i.test(attributes));
  assert.ok(inlineScripts.length > 0, "Next must emit inline bootstrap scripts");
  for (const [, attributes] of inlineScripts) {
    const scriptNonce = attributes.match(/\s+nonce\s*=\s*["']([^"']+)["']/i)?.[1];
    assert.equal(scriptNonce, nonce, "Every inline script must be authorized by its response's CSP");
  }
  return { nonce, count: inlineScripts.length };
}

const first = await checkLoginResponse();
const second = await checkLoginResponse();
assert.notEqual(first.nonce, second.nonce, "Nonces must not be reused across responses");
console.log(`Rendered CSP check passed (${first.count} and ${second.count} inline scripts; unique nonces).`);
