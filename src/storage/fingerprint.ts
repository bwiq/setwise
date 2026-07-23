/**
 * A content fingerprint for a bundled festival.
 *
 * The seeder compares the fingerprint of a bundled JSON file against the one
 * stored the last time it seeded, to decide whether the bundle changed. Hashing
 * the content — rather than trusting a hand-bumped `revision` field — means the
 * check can never be forgotten when someone edits a festival file.
 *
 * FNV-1a over a key-sorted stringification. This is a change-detector, not a
 * security primitive: collisions would at worst skip an update, and the space
 * of bundled festivals is tiny, so 32 bits is plenty.
 */

/**
 * Deterministic JSON: object keys are emitted in sorted order at every level so
 * that re-ordering fields in a source file doesn't read as a content change.
 * Array order is meaningful and preserved.
 */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null'
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }

  const entries = Object.keys(value as Record<string, unknown>)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`)

  return `{${entries.join(',')}}`
}

export function fingerprint(value: unknown): string {
  const text = stableStringify(value)

  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    // FNV prime, via imul so the multiply stays in 32 bits.
    hash = Math.imul(hash, 0x01000193)
  }

  return (hash >>> 0).toString(16).padStart(8, '0')
}
