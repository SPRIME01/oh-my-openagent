/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import { AGENT_NAME_MAP, migrateAgentNames, canonicalizeAgentId, LEGACY_TO_CANONICAL, CANONICAL_AGENT_IDS } from "./agent-names"

describe("AGENT_NAME_MAP variant aliases map to canonical IDs", () => {
  test("maps Sisyphus (Ultraworker) to orchestrator", () => {
    // given
    const alias = "Sisyphus (Ultraworker)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("orchestrator")
  })

  test("maps Hephaestus (Deep Agent) to architect", () => {
    // given
    const alias = "Hephaestus (Deep Agent)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("architect")
  })

  test("maps Prometheus (Plan Builder) to planner", () => {
    // given
    const alias = "Prometheus (Plan Builder)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("planner")
  })

  test("maps Atlas (Plan Executor) to dispatcher", () => {
    // given
    const alias = "Atlas (Plan Executor)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("dispatcher")
  })

  test("maps Metis (Plan Consultant) to critic", () => {
    // given
    const alias = "Metis (Plan Consultant)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("critic")
  })

  test("maps Momus (Plan Critic) to validator", () => {
    // given
    const alias = "Momus (Plan Critic)"

    // when
    const result = AGENT_NAME_MAP[alias]

    // then
    expect(result).toBe("validator")
  })
})

describe("AGENT_NAME_MAP legacy IDs map to canonical IDs", () => {
  test("maps sisyphus to orchestrator", () => {
    expect(AGENT_NAME_MAP["sisyphus"]).toBe("orchestrator")
  })

  test("maps hephaestus to architect", () => {
    expect(AGENT_NAME_MAP["hephaestus"]).toBe("architect")
  })

  test("maps prometheus to planner", () => {
    expect(AGENT_NAME_MAP["prometheus"]).toBe("planner")
  })

  test("maps atlas to dispatcher", () => {
    expect(AGENT_NAME_MAP["atlas"]).toBe("dispatcher")
  })

  test("maps sisyphus-junior to implementer", () => {
    expect(AGENT_NAME_MAP["sisyphus-junior"]).toBe("implementer")
  })

  test("maps oracle to auditor", () => {
    expect(AGENT_NAME_MAP["oracle"]).toBe("auditor")
  })

  test("maps librarian to librarian (identity)", () => {
    expect(AGENT_NAME_MAP["librarian"]).toBe("librarian")
  })

  test("maps explore to scout", () => {
    expect(AGENT_NAME_MAP["explore"]).toBe("scout")
  })

  test("maps metis to critic", () => {
    expect(AGENT_NAME_MAP["metis"]).toBe("critic")
  })

  test("maps momus to validator", () => {
    expect(AGENT_NAME_MAP["momus"]).toBe("validator")
  })

  test("maps multimodal-looker to visualizer", () => {
    expect(AGENT_NAME_MAP["multimodal-looker"]).toBe("visualizer")
  })
})

describe("canonicalizeAgentId", () => {
  test("canonical IDs pass through", () => {
    // given
    const canonicalIds = ["orchestrator", "architect", "planner", "dispatcher",
      "implementer", "auditor", "librarian", "scout", "critic", "validator", "visualizer"]

    // when/then
    for (const id of canonicalIds) {
      expect(canonicalizeAgentId(id)).toBe(id)
    }
  })

  test("legacy IDs resolve to canonical", () => {
    // given
    const cases: Array<[string, string]> = [
      ["oracle", "auditor"],
      ["auditor", "auditor"],
      ["momus", "validator"],
      ["validator", "validator"],
      ["multimodal-looker", "visualizer"],
      ["visualizer", "visualizer"],
      ["librarian", "librarian"],
      ["sisyphus", "orchestrator"],
      ["hephaestus", "architect"],
      ["prometheus", "planner"],
      ["atlas", "dispatcher"],
      ["sisyphus-junior", "implementer"],
      ["explore", "scout"],
      ["metis", "critic"],
    ]

    // when/then
    for (const [input, expected] of cases) {
      expect(canonicalizeAgentId(input)).toBe(expected)
    }
  })

  test("unknown IDs pass through lowercased", () => {
    expect(canonicalizeAgentId("custom-agent")).toBe("custom-agent")
  })

  test("case-insensitive", () => {
    expect(canonicalizeAgentId("Oracle")).toBe("auditor")
    expect(canonicalizeAgentId("EXPLORE")).toBe("scout")
    expect(canonicalizeAgentId("Orchestrator")).toBe("orchestrator")
  })

  test("whitespace-trimmed", () => {
    expect(canonicalizeAgentId("  oracle  ")).toBe("auditor")
  })
})

describe("LEGACY_TO_CANONICAL", () => {
  test("maps all legacy IDs", () => {
    const legacyIds = ["sisyphus", "hephaestus", "prometheus", "atlas",
      "sisyphus-junior", "oracle", "explore", "metis", "momus", "multimodal-looker"]
    for (const id of legacyIds) {
      expect(LEGACY_TO_CANONICAL[id]).toBeDefined()
      expect(CANONICAL_AGENT_IDS.has(LEGACY_TO_CANONICAL[id])).toBe(true)
    }
  })

  test("librarian is not in LEGACY_TO_CANONICAL (identity)", () => {
    expect(LEGACY_TO_CANONICAL["librarian"]).toBeUndefined()
    expect(CANONICAL_AGENT_IDS.has("librarian")).toBe(true)
  })
})

describe("migrateAgentNames with variant aliases", () => {
  test("migrates all variant aliases to canonical names", () => {
    // given
    const legacyAgents = {
      "Sisyphus (Ultraworker)": { model: "claude-opus-4" },
      "Hephaestus (Deep Agent)": { model: "gpt-5.4" },
      "Prometheus (Plan Builder)": { model: "claude-opus-4" },
      "Atlas (Plan Executor)": { model: "kimi-k2.5" },
      "Metis (Plan Consultant)": { model: "claude-opus-4" },
      "Momus (Plan Critic)": { model: "claude-opus-4" },
    }

    // when
    const { migrated, changed } = migrateAgentNames(legacyAgents)

    // then
    expect(changed).toBe(true)
    expect(migrated.orchestrator).toEqual({ model: "claude-opus-4" })
    expect(migrated.architect).toEqual({ model: "gpt-5.4" })
    expect(migrated.planner).toEqual({ model: "claude-opus-4" })
    expect(migrated.dispatcher).toEqual({ model: "kimi-k2.5" })
    expect(migrated.critic).toEqual({ model: "claude-opus-4" })
    expect(migrated.validator).toEqual({ model: "claude-opus-4" })
    expect(migrated["Sisyphus (Ultraworker)"]).toBeUndefined()
    expect(migrated["Hephaestus (Deep Agent)"]).toBeUndefined()
  })

  test("migrates legacy IDs to canonical IDs", () => {
    // given
    const legacyAgents = {
      oracle: { model: "gpt-5.5" },
      explore: { model: "gpt-5.4-mini" },
      momus: { model: "gpt-5.5" },
    }

    // when
    const { migrated, changed } = migrateAgentNames(legacyAgents)

    // then
    expect(changed).toBe(true)
    expect(migrated.auditor).toEqual({ model: "gpt-5.5" })
    expect(migrated.scout).toEqual({ model: "gpt-5.4-mini" })
    expect(migrated.validator).toEqual({ model: "gpt-5.5" })
    expect(migrated.oracle).toBeUndefined()
    expect(migrated.explore).toBeUndefined()
  })

  test("preserves canonical IDs unchanged", () => {
    // given
    const canonicalAgents = {
      orchestrator: { model: "claude-opus-4" },
      auditor: { model: "gpt-5.5" },
      librarian: { model: "gpt-5.4-mini" },
    }

    // when
    const { migrated, changed } = migrateAgentNames(canonicalAgents)

    // then
    expect(changed).toBe(false)
    expect(migrated.orchestrator).toEqual({ model: "claude-opus-4" })
    expect(migrated.auditor).toEqual({ model: "gpt-5.5" })
    expect(migrated.librarian).toEqual({ model: "gpt-5.4-mini" })
  })

  test("canonical wins when both legacy and canonical keys exist", () => {
    // given
    const bothAgents = {
      oracle: { model: "x" },
      auditor: { model: "y" },
    }

    // when
    const { migrated, changed } = migrateAgentNames(bothAgents)

    // then
    expect(changed).toBe(true)
    expect(migrated.auditor).toEqual({ model: "y" })
    expect(migrated.oracle).toBeUndefined()
  })

  test("preserves user values during migration", () => {
    // given
    const legacyAgents = {
      oracle: { model: "gpt-5.5", temperature: 0.1, skills: ["security-research"] },
    }

    // when
    const { migrated } = migrateAgentNames(legacyAgents)

    // then
    expect(migrated.auditor).toEqual({ model: "gpt-5.5", temperature: 0.1, skills: ["security-research"] })
  })
})
