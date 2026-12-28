"use client"

import { useActionState } from "react"
import { signup, type SignupState } from "./actions"

const start: SignupState = { status: "idle", message: "" }

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, start)
  return (
    <main>
      <h1>Create your account</h1>
      <form action={action}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          style={{ display: "block", width: "100%", padding: 8, margin: "8px 0 16px" }}
        />
        <button type="submit" disabled={pending}>
          {pending ? "Checking..." : "Sign up"}
        </button>
      </form>
      {state.message && (
        <p role="status" data-status={state.status} style={{ marginTop: 16 }}>
          {state.message}
        </p>
      )}
    </main>
  )
}
