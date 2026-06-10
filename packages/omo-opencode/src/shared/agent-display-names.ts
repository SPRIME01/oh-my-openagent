/**
 * Agent config keys to display names mapping.
 * Config keys are lowercase (e.g., "orchestrator", "dispatcher").
 * Display names include suffixes for UI/logs (e.g., "Orchestrator").
 *
 * Both canonical IDs (orchestrator, auditor, etc.) and legacy IDs
 * (sisyphus, oracle, etc.) are present. Canonical IDs produce the
 * ergonomic display name; legacy IDs are kept for backward compatibility
 * so `getAgentConfigKey("Sisyphus - ultraworker")` still resolves.
 *
 * IMPORTANT: Display names MUST NOT contain parentheses or other characters
 * that are invalid in HTTP header values per RFC 7230. OpenCode passes the
 * agent name in the `x-opencode-agent-name` header, and parentheses cause
 * header validation failures that prevent agents from appearing in the UI
 * type selector dropdown. Use ` - ` (space-dash-space) instead of `(...)`.
 */
export const AGENT_DISPLAY_NAMES: Record<string, string> = {
  // Canonical (ergonomic) IDs — primary user-facing names
  orchestrator: "Orchestrator",
  architect: "Architect",
  planner: "Planner",
  dispatcher: "Dispatcher",
  implementer: "Implementer",
  auditor: "Auditor",
  librarian: "Librarian",
  scout: "Scout",
  critic: "Critic",
  validator: "Validator",
  visualizer: "Visualizer",
  // Legacy IDs — kept for backward compatibility resolution
  sisyphus: "Sisyphus - ultraworker",
  hephaestus: "Hephaestus - Deep Agent",
  prometheus: "Prometheus - Plan Builder",
  atlas: "Atlas - Plan Executor",
  "sisyphus-junior": "Sisyphus-Junior",
  metis: "Metis - Plan Consultant",
  momus: "Momus - Plan Critic",
  oracle: "oracle",
  explore: "explore",
  "multimodal-looker": "multimodal-looker",
  // Non-renamed agents
  athena: "Athena - Council",
  "athena-junior": "Athena-Junior - Council",
  "council-member": "council-member",
}

const INVISIBLE_AGENT_CHARACTERS_REGEX = /[\u200B\u200C\u200D\uFEFF]/g
const VISIBLE_AGENT_LIST_SORT_PREFIX_REGEX = /^\d+\|/
const AGENT_WRAPPER_CHARS_REGEX = /^[\\/"']+|[\\/"']+$/g

export function stripInvisibleAgentCharacters(agentName: string): string {
  return agentName.replace(INVISIBLE_AGENT_CHARACTERS_REGEX, "")
}

export function stripAgentListSortPrefix(agentName: string): string {
  return stripInvisibleAgentCharacters(agentName).replace(VISIBLE_AGENT_LIST_SORT_PREFIX_REGEX, "").replace(AGENT_WRAPPER_CHARS_REGEX, "")
}

/**
 * Get display name for an agent config key.
 * Uses case-insensitive lookup for backward compatibility.
 * Returns original key if not found.
 *
 * @param overrides - Optional per-agent overrides map. If the agent has a `displayName`
 *   field set, it takes precedence over the hardcoded AGENT_DISPLAY_NAMES entry.
 *   This enables i18n: `agents.sisyphus.displayName = "总指挥"` in oh-my-openagent.json.
 */
export function getAgentDisplayName(
  configKey: string,
  overrides?: Record<string, { displayName?: string } | undefined>,
): string {
  // Check per-agent displayName override first (i18n support)
  if (overrides) {
    const override = overrides[configKey]
      ?? Object.entries(overrides).find(([k]) => k.toLowerCase() === configKey.toLowerCase())?.[1]
    if (override?.displayName) return override.displayName
  }

  // Try exact match first
  const exactMatch = AGENT_DISPLAY_NAMES[configKey]
  if (exactMatch !== undefined) return exactMatch

  // Fall back to case-insensitive search
  const lowerKey = configKey.toLowerCase()
  for (const [k, v] of Object.entries(AGENT_DISPLAY_NAMES)) {
    if (k.toLowerCase() === lowerKey) return v
  }

  // Unknown agent: return original key
  return configKey
}

/**
 * Thin alias for `getAgentDisplayName` preserved for external imports.
 *
 * Earlier versions injected zero-width prefixes here to bias OpenCode's
 * `agent.name` sort. Sort ordering is now enforced by
 * `src/shared/agent-sort-shim.ts`, so this function emits the canonical
 * display name verbatim. Kept exported because downstream modules still
 * import this symbol; do not collapse the call sites without coordinating.
 */
export function getAgentListDisplayName(
  configKey: string,
  overrides?: Record<string, { displayName?: string } | undefined>,
): string {
  return getAgentDisplayName(configKey, overrides)
}

const REVERSE_DISPLAY_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(AGENT_DISPLAY_NAMES).map(([key, displayName]) => [displayName.toLowerCase(), key]),
)

// Legacy parenthesized display names for backward compatibility.
// Old configs/sessions may reference these names; resolve them to canonical config keys.
const LEGACY_DISPLAY_NAMES: Record<string, string> = {
  "sisyphus (ultraworker)": "orchestrator",
  "hephaestus (deep agent)": "architect",
  "prometheus (plan builder)": "planner",
  "atlas (plan executor)": "dispatcher",
  "metis (plan consultant)": "critic",
  "momus (plan critic)": "validator",
  "athena (council)": "athena",
  "athena-junior (council)": "athena-junior",
  // Legacy dash-separated display names → canonical IDs
  "sisyphus - ultraworker": "orchestrator",
  "hephaestus - deep agent": "architect",
  "prometheus - plan builder": "planner",
  "atlas - plan executor": "dispatcher",
  "metis - plan consultant": "critic",
  "momus - plan critic": "validator",
}

// Legacy config keys that should resolve to canonical IDs.
const LEGACY_KEY_TO_CANONICAL: Record<string, string> = {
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

function resolveKnownAgentConfigKey(agentName: string): string | undefined {
  const lower = stripAgentListSortPrefix(agentName).trim().toLowerCase()
  const reversed = REVERSE_DISPLAY_NAMES[lower]
  if (reversed !== undefined) {
    return LEGACY_KEY_TO_CANONICAL[reversed] ?? reversed
  }
  const legacy = LEGACY_DISPLAY_NAMES[lower]
  if (legacy !== undefined) return legacy
  if (AGENT_DISPLAY_NAMES[lower] !== undefined) {
    return LEGACY_KEY_TO_CANONICAL[lower] ?? lower
  }
  return undefined
}

/**
 * Resolve an agent name (display name or config key) to its lowercase config key.
 * "Atlas - Plan Executor" -> "atlas", "Atlas (Plan Executor)" -> "atlas", "atlas" -> "atlas"
 */
export function getAgentConfigKey(agentName: string): string {
  const lower = stripAgentListSortPrefix(agentName).trim().toLowerCase()
  return resolveKnownAgentConfigKey(agentName) ?? lower
}

/**
 * Normalize an agent name for prompt APIs.
 * - Known display names -> canonical display names
 * - Known config keys (any case) -> canonical display names
 * - Unknown/custom names -> preserved as-is (trimmed)
 */
export function normalizeAgentForPrompt(agentName: string | undefined): string | undefined {
  if (typeof agentName !== "string") {
    return undefined
  }

  const trimmed = stripAgentListSortPrefix(agentName).trim()
  if (!trimmed) {
    return undefined
  }

  const configKey = resolveKnownAgentConfigKey(trimmed)
  if (configKey !== undefined) {
    return AGENT_DISPLAY_NAMES[configKey] ?? trimmed
  }

  return trimmed
}

export function normalizeAgentForPromptKey(agentName: string | undefined): string | undefined {
  if (typeof agentName !== "string") {
    return undefined
  }

  const trimmed = stripAgentListSortPrefix(agentName).trim()
  if (!trimmed) {
    return undefined
  }

  return resolveKnownAgentConfigKey(trimmed) ?? trimmed
}
