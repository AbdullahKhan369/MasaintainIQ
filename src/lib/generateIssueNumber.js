// Generates a code like "ISS-2026-4831" for a new issue.
export function generateIssueNumber() {
  const year = new Date().getFullYear()
  const random = Math.floor(1000 + Math.random() * 9000) // 4-digit number
  return `ISS-${year}-${random}`
}
