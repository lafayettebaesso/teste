export function fuzzyScore(str: string, pattern: string): number {
  if (!pattern) return 1
  const s = str.toLowerCase()
  const p = pattern.toLowerCase()

  const idx = s.indexOf(p)
  if (idx === 0) return 100 + (1000 - str.length) // starts with → best
  if (idx > 0) return 50 + (1000 - str.length)   // contains

  // fuzzy match: all chars of pattern appear in order
  let si = 0
  let pi = 0
  while (si < s.length && pi < p.length) {
    if (s[si] === p[pi]) pi++
    si++
  }
  if (pi === p.length) return 10
  return 0
}

export function fuzzyFilter<T>(items: T[], getLabel: (item: T) => string, pattern: string): T[] {
  if (!pattern.trim()) return items
  return items
    .map(item => ({ item, score: fuzzyScore(getLabel(item), pattern) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.item)
}
