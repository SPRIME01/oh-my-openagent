import { describe, test, expect } from "bun:test"
import { migrateAgentNames } from "./migration"
import { getAgentDisplayName } from "./agent-display-names"
import { AGENT_MODEL_REQUIREMENTS } from "./model-requirements"

describe("Agent Config Integration", () => {
  describe("Old format config migration", () => {
    test("migrates old format agent keys to canonical IDs", () => {
      // given - config with old format keys
      const oldConfig = {
        Sisyphus: { model: "anthropic/claude-opus-4-7" },
        Atlas: { model: "anthropic/claude-opus-4-7" },
        "Prometheus - Plan Builder": { model: "anthropic/claude-opus-4-7" },
        "Metis - Plan Consultant": { model: "anthropic/claude-sonnet-4-6" },
        "Momus - Plan Critic": { model: "anthropic/claude-sonnet-4-6" },
      }

      // when - migration is applied
      const result = migrateAgentNames(oldConfig)

      // then - keys are canonical IDs
      expect(result.migrated).toHaveProperty("orchestrator")
      expect(result.migrated).toHaveProperty("dispatcher")
      expect(result.migrated).toHaveProperty("planner")
      expect(result.migrated).toHaveProperty("critic")
      expect(result.migrated).toHaveProperty("validator")

      // then - old keys are removed
      expect(result.migrated).not.toHaveProperty("Sisyphus")
      expect(result.migrated).not.toHaveProperty("Atlas")
      expect(result.migrated).not.toHaveProperty("Prometheus - Plan Builder")
      expect(result.migrated).not.toHaveProperty("Metis - Plan Consultant")
      expect(result.migrated).not.toHaveProperty("Momus - Plan Critic")

      // then - values are preserved
      expect(result.migrated.orchestrator).toEqual({ model: "anthropic/claude-opus-4-7" })
      expect(result.migrated.dispatcher).toEqual({ model: "anthropic/claude-opus-4-7" })
      expect(result.migrated.planner).toEqual({ model: "anthropic/claude-opus-4-7" })
      
      // then - changed flag is true
      expect(result.changed).toBe(true)
    })

    test("preserves canonical keys unchanged", () => {
      // given - config with canonical keys
      const config = {
        orchestrator: { model: "anthropic/claude-opus-4-7" },
        auditor: { model: "openai/gpt-5.4" },
        librarian: { model: "opencode/big-pickle" },
      }

      // when - migration is applied
      const result = migrateAgentNames(config)

      // then - keys remain unchanged
      expect(result.migrated).toEqual(config)
      
      // then - changed flag is false
      expect(result.changed).toBe(false)
    })

    test("handles mixed case config", () => {
      // given - config with mixed old and canonical format
      const mixedConfig = {
        Sisyphus: { model: "anthropic/claude-opus-4-7" },
        auditor: { model: "openai/gpt-5.4" },
        "Prometheus - Plan Builder": { model: "anthropic/claude-opus-4-7" },
        librarian: { model: "opencode/big-pickle" },
      }

      // when - migration is applied
      const result = migrateAgentNames(mixedConfig)

      // then - all keys are canonical IDs
      expect(result.migrated).toHaveProperty("orchestrator")
      expect(result.migrated).toHaveProperty("auditor")
      expect(result.migrated).toHaveProperty("planner")
      expect(result.migrated).toHaveProperty("librarian")
      expect(Object.keys(result.migrated).every((key) => key === key.toLowerCase())).toBe(true)
      
      // then - changed flag is true
      expect(result.changed).toBe(true)
    })
  })

  describe("Display name resolution", () => {
    test("returns correct display names for all builtin agents", () => {
      // given - canonical config keys
      const agents = ["orchestrator", "architect", "planner", "dispatcher", "critic", "validator", "auditor", "librarian", "scout", "visualizer"]

      // when - display names are requested
      const displayNames = agents.map((agent) => getAgentDisplayName(agent))

      // then - display names are correct
      expect(displayNames).toContain("Orchestrator")
      expect(displayNames).toContain("Architect")
      expect(displayNames).toContain("Planner")
      expect(displayNames).toContain("Dispatcher")
      expect(displayNames).toContain("Critic")
      expect(displayNames).toContain("Validator")
      expect(displayNames).toContain("Auditor")
      expect(displayNames).toContain("Librarian")
      expect(displayNames).toContain("Scout")
      expect(displayNames).toContain("Visualizer")
    })

    test("handles lowercase keys case-insensitively", () => {
      // given - various case formats of lowercase keys
      const keys = ["Sisyphus", "Atlas", "SISYPHUS", "atlas", "prometheus", "PROMETHEUS"]

      // when - display names are requested
      const displayNames = keys.map((key) => getAgentDisplayName(key))

      // then - correct display names are returned
      expect(displayNames[0]).toBe("Sisyphus - ultraworker")
      expect(displayNames[1]).toBe("Atlas - Plan Executor")
      expect(displayNames[2]).toBe("Sisyphus - ultraworker")
      expect(displayNames[3]).toBe("Atlas - Plan Executor")
      expect(displayNames[4]).toBe("Prometheus - Plan Builder")
      expect(displayNames[5]).toBe("Prometheus - Plan Builder")
    })

    test("returns original key for unknown agents", () => {
      // given - unknown agent key
      const unknownKey = "custom-agent"

      // when - display name is requested
      const displayName = getAgentDisplayName(unknownKey)

      // then - original key is returned
      expect(displayName).toBe(unknownKey)
    })
  })

  describe("Model requirements integration", () => {
    test("all model requirements use lowercase keys", () => {
      // given - AGENT_MODEL_REQUIREMENTS object
      const agentKeys = Object.keys(AGENT_MODEL_REQUIREMENTS)

      // when - checking key format
      const allLowercase = agentKeys.every((key) => key === key.toLowerCase())

      // then - all keys are lowercase
      expect(allLowercase).toBe(true)
    })

    test("model requirements include all builtin agents", () => {
      // given - expected builtin agents
      const expectedAgents = ["sisyphus", "hephaestus", "prometheus", "atlas", "metis", "momus", "oracle", "librarian", "explore", "multimodal-looker"]

      // when - checking AGENT_MODEL_REQUIREMENTS
      const agentKeys = Object.keys(AGENT_MODEL_REQUIREMENTS)

      // then - all expected agents are present
      for (const agent of expectedAgents) {
        expect(agentKeys).toContain(agent)
      }
    })

    test("no uppercase keys in model requirements", () => {
      // given - AGENT_MODEL_REQUIREMENTS object
      const agentKeys = Object.keys(AGENT_MODEL_REQUIREMENTS)

      // when - checking for uppercase keys
      const uppercaseKeys = agentKeys.filter((key) => key !== key.toLowerCase())

      // then - no uppercase keys exist
      expect(uppercaseKeys).toEqual([])
    })
  })

  describe("End-to-end config flow", () => {
    test("old config migrates and displays correctly", () => {
      // given - old format config
      const oldConfig = {
        Sisyphus: { model: "anthropic/claude-opus-4-7", temperature: 0.1 },
        "Prometheus - Plan Builder": { model: "anthropic/claude-opus-4-7" },
      }

      // when - config is migrated
      const result = migrateAgentNames(oldConfig)

      // then - keys are canonical IDs
      expect(result.migrated).toHaveProperty("orchestrator")
      expect(result.migrated).toHaveProperty("planner")

      // when - display names are retrieved
      const orchestratorDisplay = getAgentDisplayName("orchestrator")
      const plannerDisplay = getAgentDisplayName("planner")

      // then - display names are correct
      expect(orchestratorDisplay).toBe("Orchestrator")
      expect(plannerDisplay).toBe("Planner")

      // then - config values are preserved
      expect(result.migrated.orchestrator).toEqual({ model: "anthropic/claude-opus-4-7", temperature: 0.1 })
      expect(result.migrated.planner).toEqual({ model: "anthropic/claude-opus-4-7" })
    })

    test("new config works without migration", () => {
      // given - canonical format config
      const newConfig = {
        orchestrator: { model: "anthropic/claude-opus-4-7" },
        dispatcher: { model: "anthropic/claude-opus-4-7" },
      }

      // when - migration is applied (should be no-op)
      const result = migrateAgentNames(newConfig)

      // then - config is unchanged
      expect(result.migrated).toEqual(newConfig)
      
      // then - changed flag is false
      expect(result.changed).toBe(false)

      // when - display names are retrieved
      const orchestratorDisplay = getAgentDisplayName("orchestrator")
      const dispatcherDisplay = getAgentDisplayName("dispatcher")

      // then - display names are correct
      expect(orchestratorDisplay).toBe("Orchestrator")
      expect(dispatcherDisplay).toBe("Dispatcher")
    })
  })
})
