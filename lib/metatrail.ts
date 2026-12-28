// One call to the Metatrail trust API: how much can you trust the email domain
// of a new signup? Docs: https://metatrail.io/docs/trust

const ENDPOINT = "https://api.metatrail.io/api/v1/trust"

export type Verdict = "allow" | "review" | "block"

export interface Trust {
  verdict: Verdict
  score: number // 0 to 100
  reasons: string[] // why the verdict is not "allow"
  // True when the API gave no answer and this is the safe default.
  failedOpen?: boolean
}

// A signup must not fail because a check was slow or down. With no answer the
// account is made and marked for a review.
const failOpen = (reason: string): Trust => ({
  verdict: "review",
  score: 0,
  reasons: [reason],
  failedOpen: true,
})

export interface Options {
  key?: string // default: process.env.METATRAIL_KEY
  clientIp?: string // the address of the person who signs up
  timeoutMs?: number // default 10 s: the first check of a mail server can take 6 s
  fetch?: typeof fetch // for tests
}

export async function checkSignup(
  email: string,
  opts: Options = {},
): Promise<Trust> {
  const key = opts.key ?? process.env.METATRAIL_KEY
  if (!key) return failOpen("no_api_key")
  const doFetch = opts.fetch ?? fetch

  // The API reads only the part after the @. Send that part, not the address.
  const domain = email.slice(email.lastIndexOf("@") + 1).trim().toLowerCase()
  if (!domain) return failOpen("no_domain")

  try {
    const res = await doFetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        domain,
        ...(opts.clientIp ? { client_ip: opts.clientIp } : {}),
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
    })
    if (!res.ok) return failOpen(`http_${res.status}`)
    const body = (await res.json()) as Partial<Trust>
    if (
      body.verdict !== "allow" &&
      body.verdict !== "review" &&
      body.verdict !== "block"
    ) {
      return failOpen("bad_answer")
    }
    return {
      verdict: body.verdict,
      score: typeof body.score === "number" ? body.score : 0,
      reasons: Array.isArray(body.reasons) ? body.reasons : [],
    }
  } catch {
    return failOpen("no_answer")
  }
}
