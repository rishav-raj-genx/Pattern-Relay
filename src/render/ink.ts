export function ink(hex: string, print: boolean): string {
  if (!print) return hex
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const grey = Math.round((299 * r + 587 * g + 114 * b) / 1000)
  return `rgb(${grey},${grey},${grey})`
}
