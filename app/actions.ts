"use server"

import { headers } from "next/headers"
import { checkSignup } from "@/lib/metatrail"

export interface SignupState {
  status: "idle" | "created" | "pending" | "rejected" | "invalid"
  message: string
}

// The first address of x-forwarded-for is the client, when your host sets the header
// (Vercel and most proxies do). Do not trust it for anything but this check.
async function clientIp(): Promise<string | undefined> {
  const h = await headers()
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined
}

export async function signup(_prev: SignupState, form: FormData): Promise<SignupState> {
  const email = String(form.get("email") ?? "").trim()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { status: "invalid", message: "Enter a valid email address." }
  }

  const trust = await checkSignup(email, { clientIp: await clientIp() })

  if (trust.verdict === "block") {
    // A throwaway mail service. Do not say more than this: the reasons are for your logs.
    console.info("signup blocked", { reasons: trust.reasons })
    return { status: "rejected", message: "Please use your work or personal email address." }
  }

  // TODO: make the account in your own database here.
  // await db.user.create({ email, needsReview: trust.verdict === "review" })

  if (trust.verdict === "review") {
    // Let the person in, and hold what costs you money (free credits, sending, trials)
    // until someone looks or the email address is confirmed.
    console.info("signup held for review", { reasons: trust.reasons, score: trust.score })
    return { status: "pending", message: "Account made. Confirm your email address to continue." }
  }
  return { status: "created", message: "Account made. Welcome!" }
}
