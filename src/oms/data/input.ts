// Reads numbers as people type them. What is not clear is null and gets an error text: a dot or a
// comma in the wrong place must never turn into an order of another size.

/** Whole shares: 45000, 45,000 or 45 000. */
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim()
  if (!/^(\d+|\d{1,3}([, ]\d{3})+)$/.test(trimmed)) return null
  return Number(trimmed.replace(/[, ]/g, '')) || null
}

/** Euros with up to four decimals: 84.2, 84,20 or 1,084.20. */
export function parsePrice(text: string): number | null {
  const trimmed = text.trim()
  if (/^\d{1,3}(,\d{3})+(\.\d{1,4})?$/.test(trimmed)) return Number(trimmed.replaceAll(',', '')) || null
  return /^\d+([.,]\d{1,4})?$/.test(trimmed) ? Number(trimmed.replace(',', '.')) || null : null
}
