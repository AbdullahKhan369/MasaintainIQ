// Generates a code like "ELE-2026-483" from a category name.
// Example: generateAssetCode("Electronics") -> "ELE-2026-483"
export function generateAssetCode(category) {
  const prefix = (category || 'GEN').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'GEN'
  const year = new Date().getFullYear()
  const random = Math.floor(100 + Math.random() * 900) // 3-digit number
  return `${prefix}-${year}-${random}`
}
