import assert from "node:assert/strict"
import { test } from "node:test"
import { checkSignup } from "./metatrail.ts"

const answer = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch

test("sends the domain only, with the key and the client address", async () => {
  let sent: { url: string; init: RequestInit } | undefined
  const fake = (async (url: string, init: RequestInit) => {
    sent = { url, init }
    return new Response(JSON.stringify({ verdict: "allow", score: 82, reasons: [] }))
  }) as unknown as typeof fetch
  const t = await checkSignup("Jane.Doe@Example.com", { key: "k", clientIp: "203.0.113.10", fetch: fake })
  assert.deepEqual(t, { verdict: "allow", score: 82, reasons: [] })
  assert.equal(sent?.url, "https://api.metatrail.io/api/v1/trust")
  assert.deepEqual(JSON.parse(String(sent?.init.body)), { domain: "example.com", client_ip: "203.0.113.10" })
  assert.equal((sent?.init.headers as Record<string, string>).Authorization, "Bearer k")
})

test("gives the verdict and the reasons of a block", async () => {
  const t = await checkSignup("a@temp.example", {
    key: "k",
    fetch: answer(200, { verdict: "block", score: 5, reasons: ["disposable_email"] }),
  })
  assert.equal(t.verdict, "block")
  assert.deepEqual(t.reasons, ["disposable_email"])
})

test("fails open to review when the API has no answer", async () => {
  for (const [name, f] of [
    ["an error status", answer(503, { error: "lookup_failed" })],
    ["an answer with no verdict", answer(200, { ok: true })],
    ["a network error", (async () => { throw new Error("down") }) as unknown as typeof fetch],
  ] as const) {
    const t = await checkSignup("a@example.com", { key: "k", fetch: f })
    assert.equal(t.verdict, "review", name)
    assert.equal(t.failedOpen, true, name)
  }
  const noKey = await checkSignup("a@example.com", { key: "" })
  assert.deepEqual(noKey.reasons, ["no_api_key"])
})
