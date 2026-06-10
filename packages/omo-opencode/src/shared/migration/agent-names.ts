/**
 * Legacy agent IDs mapped to canonical ergonomic IDs.
 * Legacy IDs remain accepted as aliases indefinitely.
 * Identity mappings (librarian) are omitted.
 */
export const LEGACY_TO_CANONICAL: Record<string, string> = {
  sisyphus: "orchestrator",
  hephaestus: "architect",
  prometheus: "planner",
  atlas: "dispatcher",
  "sisyphus-junior": "implementer",
  oracle: "auditor",
  explore: "scout",
  metis: "critic",
  momus: "validator",
  "multimodal-looker": "visualizer",
}

/** All valid canonical agent IDs. */
export const CANONICAL_AGENT_IDS: ReadonlySet<string> = new Set([
  ...Object.values(LEGACY_TO_CANONICAL),
  "librarian",
  "build",
])

/**
 * Normalize an agent ID (legacy, canonical, or variant) to its canonical form.
 * Returns the input unchanged if it is not a recognized legacy or canonical ID.
 */
export function canonicalizeAgentId(id: string): string {
  const lower = id.toLowerCase().trim()
  if (CANONICAL_AGENT_IDS.has(lower)) return lower
  return LEGACY_TO_CANONICAL[lower] ?? id.toLowerCase().trim()
}

/**
 * Map of legacy/variant agent names to their canonical ID.
 * Used by config migration to rewrite agent config keys.
 *
 * Two-phase resolution: variant names → legacy IDs → canonical IDs.
 * The AGENT_NAME_MAP maps all known variants (including legacy IDs) directly to canonical IDs.
 */
export const AGENT_NAME_MAP: Record<string, string> = {
  // Sisyphus variants → "orchestrator"
  omo: "orchestrator",
  OmO: "orchestrator",
  Sisyphus: "orchestrator",
  "Sisyphus (Ultraworker)": "orchestrator",
  sisyphus: "orchestrator",

  // Hephaestus variants → "architect"
  "Hephaestus (Deep Agent)": "architect",
  "Hephaestus - Deep Agent": "architect",
  hephaestus: "architect",

  // Prometheus variants → "planner"
  "OmO-Plan": "planner",
  "omo-plan": "planner",
  "Planner-Sisyphus": "planner",
  "planner-sisyphus": "planner",
  "Prometheus - Plan Builder": "planner",
  "Prometheus (Plan Builder)": "planner",
  prometheus: "planner",

  // Atlas variants → "dispatcher"
  "orchestrator-sisyphus": "dispatcher",
  Atlas: "dispatcher",
  "Atlas (Plan Executor)": "dispatcher",
  "Atlas - Plan Executor": "dispatcher",
  atlas: "dispatcher",

  // Metis variants → "critic"
  "plan-consultant": "critic",
  "Metis - Plan Consultant": "critic",
  "Metis (Plan Consultant)": "critic",
  metis: "critic",

  // Momus variants → "validator"
  "Momus - Plan Critic": "validator",
  "Momus (Plan Critic)": "validator",
  momus: "validator",

  // Sisyphus-Junior → "implementer"
  "Sisyphus-Junior": "implementer",
  "sisyphus-junior": "implementer",

  // Oracle variants → "auditor"
  oracle: "auditor",

  // Explore variants → "scout"
  explore: "scout",

  // Multimodal-looker variants → "visualizer"
  "multimodal-looker": "visualizer",

  // Identity mappings (no rename)
  build: "build",
  librarian: "librarian",
}

export const BUILTIN_AGENT_NAMES = new Set([
  "orchestrator",
  "architect",
  "planner",
  "dispatcher",
  "implementer",
  "auditor",
  "librarian",
  "scout",
  "critic",
  "validator",
  "visualizer",
  "build",
  // Legacy IDs kept for backward compatibility
  "sisyphus",
  "hephaestus",
  "prometheus",
  "atlas",
  "sisyphus-junior",
  "oracle",
  "explore",
  "metis",
  "momus",
  "multimodal-looker",
])

export function migrateAgentNames(
  agents: Record<string, unknown>
): { migrated: Record<string, unknown>; changed: boolean } {
  const migrated: Record<string, unknown> = {}
  let changed = false

  // First pass: collect all keys after mapping
  const mappedEntries: Array<{ originalKey: string; canonicalKey: string; value: unknown }> = []
  for (const [key, value] of Object.entries(agents)) {
    const canonicalKey = AGENT_NAME_MAP[key.toLowerCase()] ?? AGENT_NAME_MAP[key] ?? key
    mappedEntries.push({ originalKey: key, canonicalKey, value })
    if (canonicalKey !== key) {
      changed = true
    }
  }

  // Second pass: canonical wins on conflict (canonical key entries take precedence over legacy key entries)
  // This handles the case where config has both "oracle" and "auditor"
  for (const entry of mappedEntries) {
    // If the canonical key was also present as an original key, that entry wins
    const hasCanonicalOriginal = mappedEntries.some(
      (e) => e.originalKey === entry.canonicalKey
    )
    if (hasCanonicalOriginal && entry.originalKey !== entry.canonicalKey) {
      // Skip legacy entry when canonical original exists
      continue
    }
    migrated[entry.canonicalKey] = entry.value
  }

  return { migrated, changed }
}
