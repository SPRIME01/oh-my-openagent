# Ergonomic Agent ID Implementation Plan

## Current Architecture

### Agent ID Resolution Chain

1. **Config key migration**: `src/shared/migration/agent-names.ts` → `AGENT_NAME_MAP` maps legacy/variant names to canonical names. Used by `migrateConfigFile()` for config rewriting.
2. **Display name resolution**: `src/shared/agent-display-names.ts` → `getAgentConfigKey()` resolves display names to config keys; `getAgentDisplayName()` maps config keys to display names.
3. **Agent matching in delegation**: `src/tools/delegate-task/subagent-discovery.ts` → `matchesRequestedAgent()` uses both `getAgentDisplayName()` and `getAgentConfigKey()` for fuzzy matching.
4. **Agent matching in call_omo_agent**: `src/tools/call-omo-agent/tools.ts` → validates against `ALLOWED_AGENTS` (hardcoded `["explore", "librarian"]`).
5. **Plan family**: `src/tools/delegate-task/constants.ts` → `isPlanFamily()` uses `getAgentConfigKey()` then exact string match against `PLAN_FAMILY_NAMES = ["plan", "prometheus"]`.
6. **Team Mode eligibility**: `src/features/team-mode/types.ts` → `AGENT_ELIGIBILITY_REGISTRY` keyed on legacy IDs.

### Schema

- `BuiltinAgentNameSchema`: enum of 11 legacy IDs (sisyphus, hephaestus, prometheus, oracle, librarian, explore, multimodal-looker, metis, momus, atlas, sisyphus-junior)
- `OverridableAgentNameSchema`: same + "build", "plan", "OpenCode-Builder"
- `AgentOverridesSchema`: per-key overrides, has `catchall` for custom agents

### Display Names

`AGENT_DISPLAY_NAMES` maps legacy config keys to display strings like "Sisyphus - ultraworker".

### Agent Sort Order

`DEFAULT_AGENT_ORDER = ["sisyphus", "hephaestus", "prometheus", "atlas"]` — enforced by shim.

## Implementation Plan

### Phase 1: canonicalizeAgentId() — Shared Normalization

**File**: `src/shared/migration/agent-names.ts`

Add `CANONICAL_AGENT_IDS` map and `canonicalizeAgentId()` function:

```typescript
export const LEGACY_TO_CANONICAL: Record<string, string> = {
  sisyphus: "orchestrator",
  hephaestus: "architect",
  prometheus: "planner",
  atlas: "dispatcher",
  "sisyphus-junior": "implementer",
  oracle: "auditor",
  librarian: "librarian",       // identity - no entry needed
  explore: "scout",
  metis: "critic",
  momus: "validator",
  "multimodal-looker": "visualizer",
}

export const CANONICAL_AGENT_IDS = new Set(Object.values(LEGACY_TO_CANONICAL))
// Add librarian (identity mapping)
CANONICAL_AGENT_IDS.add("librarian")

export function canonicalizeAgentId(id: string): string {
  const lower = id.toLowerCase().trim()
  if (CANONICAL_AGENT_IDS.has(lower)) return lower
  return LEGACY_TO_CANONICAL[lower] ?? lower
}
```

Update `BUILTIN_AGENT_NAMES` to include both legacy and canonical.

Update `migrateAgentNames()` to map legacy → canonical (in addition to existing variant → legacy mappings).

### Phase 2: Update AGENT_NAME_MAP for Config Migration

Extend `AGENT_NAME_MAP` so legacy IDs also map to canonical IDs. The migration function already handles this.

**Conflict rule**: If both legacy and canonical keys exist in config, canonical wins (preserved, not overwritten). This matches existing migration behavior where the last-write wins during iteration.

### Phase 3: Update Zod Schema

**File**: `src/config/schema/agent-names.ts`

Add canonical IDs to `BuiltinAgentNameSchema` and `OverridableAgentNameSchema`.

**File**: `src/config/schema/agent-overrides.ts`

Add canonical ID keys to `AgentOverridesSchema`.

### Phase 4: Update Display Names

**File**: `src/shared/agent-display-names.ts`

Add canonical ID entries with ergonomic display names:
- orchestrator → "Orchestrator"
- architect → "Architect"
- planner → "Planner"
- dispatcher → "Dispatcher"
- implementer → "Implementer"
- auditor → "Auditor"
- scout → "Scout"
- critic → "Critic"
- validator → "Validator"
- visualizer → "Visualizer"

Keep legacy entries for backward compatibility (resolving legacy IDs → legacy display names still works).

**File**: `src/shared/model-requirements.ts`

Add canonical ID entries to `AGENT_MODEL_REQUIREMENTS` alongside existing legacy keys so model fallback chains resolve for both legacy and canonical agent IDs.

### Phase 5: Update call_omo_agent

**File**: `src/tools/call-omo-agent/constants.ts`

Update `ALLOWED_AGENTS` to use canonical IDs: `["scout", "librarian"]`.

**File**: `src/tools/call-omo-agent/tools.ts`

Normalize incoming `subagent_type` via `canonicalizeAgentId()` before validation. This means both "explore" and "scout" resolve to "scout" and match against the canonical `ALLOWED_AGENTS`.

### Phase 6: Update delegate-task

No changes needed to `subagent-discovery.ts` or `subagent-resolver.ts` — they already use `getAgentConfigKey()` which will resolve through the updated display-name map.

But the agent names in the OpenCode session API use the display name from the agent config. The agent config names come from `createBuiltinAgents()` which uses hardcoded legacy keys in the `result` object. These need to use canonical IDs.

**File**: `src/agents/builtin-agents.ts`

The `agentSources` record keys and `result` object keys are the agent IDs sent to OpenCode. They need canonical IDs.

### Phase 7: Fix Plan Family

**File**: `src/tools/delegate-task/constants.ts`

Update `PLAN_FAMILY_NAMES` to include canonical: `["plan", "planner"]`.
Add canonical "planner" to `PLAN_AGENT_NAMES`.

`isPlanFamily()` already uses `getAgentConfigKey()` then exact match, so it will work once the display-name map includes canonical IDs.

### Phase 8: Update Team Mode Eligibility

**File**: `src/features/team-mode/types.ts`

Add canonical ID entries to `AGENT_ELIGIBILITY_REGISTRY` with same verdicts.
Add normalization in `parseMember()` so legacy IDs get canonicalized before lookup.

### Phase 9: Update Agent Sort Order

**File**: `src/shared/agent-ordering.ts`

`DEFAULT_AGENT_ORDER` uses config keys. Update to canonical: `["orchestrator", "architect", "planner", "dispatcher"]`.

### Phase 10: Prompt Governance

Distribute role-specific prompts across agent files. Each agent factory already has its own prompt file. The common contract goes into a shared prompt fragment.

### Phase 11: Tests

Co-located tests for:
- `canonicalizeAgentId()` in `agent-names.test.ts`
- Config migration of legacy → canonical in `config-migration.test.ts`
- Schema validation with canonical IDs
- `isPlanFamily()` with canonical and legacy
- Display name resolution for canonical IDs
- call_omo_agent with legacy "explore" still working
- delegate-task with legacy IDs still routing correctly

## Risks

1. **OpenCode agent registration uses legacy IDs internally** — changing the keys in `result` object changes what OpenCode sees. Must ensure both legacy and canonical names resolve.
2. **Agent sort shim** uses display names — must update display-name map and sort-order in sync.
3. **Model requirements** keyed on legacy IDs — `AGENT_MODEL_REQUIREMENTS` in `model-requirements.ts` needs canonical key entries. **Addressed in Phase 4** (add canonical ID entries alongside legacy keys).

## Rollback

All changes are additive (adding canonical IDs, aliases). Legacy IDs remain valid throughout. Revert any single phase without breaking others.
