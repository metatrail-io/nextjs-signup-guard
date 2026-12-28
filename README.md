# Next.js signup guard

<p>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="lib/metatrail.ts"><img src="https://img.shields.io/badge/check-no_dependencies-1DD19B?style=flat-square" alt="No dependencies for the check"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3fb950?style=flat-square" alt="License: MIT"></a>
  <a href="https://metatrail.io"><img src="https://img.shields.io/badge/Site-metatrail.io-8B69FD?style=flat-square" alt="Site"></a>
  <a href="https://metatrail.io/docs/trust"><img src="https://img.shields.io/badge/Docs-trust_API-0969da?style=flat-square" alt="Docs"></a>
  <a href="https://app.metatrail.io/signup"><img src="https://img.shields.io/badge/API_key-free-1DD19B?style=flat-square" alt="Free API key"></a>
</p>

![How the signup check works: form, server action, trust API, three verdicts](docs/flow.png)

Stop disposable-email signups in a Next.js app with one API call. No list of domains to keep
up to date.

The form sends the email address to a server action. The action asks the
[Metatrail trust API](https://metatrail.io/docs/trust) about the domain of the address and
gets a verdict:

| Verdict | Example | What this app does |
| --- | --- | --- |
| `block` | a throwaway mail service, or a domain whose mail goes to one | Does not make the account |
| `review` | a domain registered this week, a domain with no mail server, a VPN | Makes the account, holds it until the email address is confirmed |
| `allow` | a company domain with history, or a free mail service such as Gmail | Makes the account |

The check reads the history of 75 million sites and the mail servers of the domain, so it also
finds a throwaway domain that was made today and is on no list.

## Run it

```bash
git clone https://github.com/metatrail-io/nextjs-signup-guard
cd nextjs-signup-guard
cp .env.example .env.local     # put your key in METATRAIL_KEY
pnpm install                   # or npm install
pnpm dev
```

A free key is at <https://app.metatrail.io/signup>. No card.

Open <http://localhost:3000> and try `someone@mailinator.com`, then your own address.

## The two files that matter

- [`lib/metatrail.ts`](lib/metatrail.ts): `checkSignup(email, { clientIp })`. 60 lines, no
  dependency. Copy it into your app.
- [`app/actions.ts`](app/actions.ts): the server action that uses it.

```ts
const trust = await checkSignup(email, { clientIp })

if (trust.verdict === "block") {
  return { status: "rejected", message: "Please use your work or personal email address." }
}
await db.user.create({ email, needsReview: trust.verdict === "review" })
```

## Decisions in this code

- **Only the domain leaves your server.** The API reads the part after the `@`, so the code
  sends that part and not the address.
- **It fails open.** With no key, a timeout or an error, the answer is `review`: the signup
  continues and the account is held. A check that is down must not stop your signups.
- **10 second timeout.** The first check of a mail server can take 6 seconds. The result is
  kept for 7 days, so the next one is fast.
- **The client address is optional.** With it, the answer also says if the person is on a VPN
  or a data-centre network. The API does not keep the address.
- **The person does not see the reasons.** They go to your log. A message that says why helps
  the next attempt.

## Tests

```bash
pnpm test
```

Node 22.18 or later runs the TypeScript test with no build step.

## Use your own rule

`verdict` is a recommendation. The answer also has `score` (0 to 100) and `reasons`, so your
rule can be stricter or softer:

```ts
const strict = trust.verdict !== "allow" || trust.score < 50
```

All reasons are in the [API reference](https://metatrail.io/docs/trust).

## Licence

MIT.
