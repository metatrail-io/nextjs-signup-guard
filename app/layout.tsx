import type { ReactNode } from "react"

export const metadata = {
  title: "Signup guard",
  description: "A Next.js signup form that stops disposable email, with the Metatrail trust API.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 440, margin: "4rem auto", padding: "0 1rem" }}>
        {children}
      </body>
    </html>
  )
}
