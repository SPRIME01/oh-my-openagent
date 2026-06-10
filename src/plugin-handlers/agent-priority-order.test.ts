/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"

import {
  reorderAgentsByPriority,
  CANONICAL_CORE_AGENT_ORDER,
} from "./agent-priority-order"
import { getAgentDisplayName, getAgentListDisplayName } from "../shared/agent-display-names"

describe("agent-priority-order", () => {
  describe("CANONICAL_CORE_AGENT_ORDER", () => {
    // given: The canonical order constant must exist and be correct

    test("exports canonical order as readonly array", () => {
      // then
      expect(CANONICAL_CORE_AGENT_ORDER).toBeDefined()
      expect(Array.isArray(CANONICAL_CORE_AGENT_ORDER)).toBe(true)
    })

    test("canonical order is exactly [orchestrator, architect, planner, dispatcher]", () => {
      // then
      expect(CANONICAL_CORE_AGENT_ORDER).toEqual([
        "orchestrator",
        "architect",
        "planner",
        "dispatcher",
      ])
    })

    test("canonical order length is exactly 4", () => {
      // then
      expect(CANONICAL_CORE_AGENT_ORDER).toHaveLength(4)
    })
  })

  describe("reorderAgentsByPriority", () => {
    // given: display names for all core agents
    const orchestrator = getAgentListDisplayName("orchestrator")
    const architect = getAgentListDisplayName("architect")
    const planner = getAgentListDisplayName("planner")
    const dispatcher = getAgentListDisplayName("dispatcher")
    const auditor = getAgentDisplayName("auditor")
    const librarian = getAgentDisplayName("librarian")
    const scout = getAgentDisplayName("scout")

    describe("#given agents in random order", () => {
      test("#when all core agents present #then orders as orchestrator→architect→planner→dispatcher", () => {
        // given: agents in reverse order
        const agents: Record<string, unknown> = {
          [dispatcher]: { name: "dispatcher" },
          [planner]: { name: "planner" },
          [architect]: { name: "architect" },
          [orchestrator]: { name: "orchestrator" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        const keys = Object.keys(result)
        expect(keys[0]).toBe(orchestrator)
        expect(keys[1]).toBe(architect)
        expect(keys[2]).toBe(planner)
        expect(keys[3]).toBe(dispatcher)
      })

      test("#when custom agent order is provided #then follows configured core ordering", () => {
        // given
        const agents: Record<string, unknown> = {
          [dispatcher]: { name: "dispatcher" },
          [planner]: { name: "planner" },
          [architect]: { name: "architect" },
          [orchestrator]: { name: "orchestrator" },
        }

        // when
        const result = reorderAgentsByPriority(agents, [
          "architect",
          "orchestrator",
          "planner",
          "dispatcher",
        ])

        // then
        expect(Object.keys(result)).toEqual([architect, orchestrator, planner, dispatcher])
      })

      test("#when custom agent order contains invalid entries #then ignores them and keeps valid/default ordering", () => {
        // given
        const agents: Record<string, unknown> = {
          [dispatcher]: { name: "dispatcher" },
          [planner]: { name: "planner" },
          [architect]: { name: "architect" },
          [orchestrator]: { name: "orchestrator" },
        }

        // when
        const result = reorderAgentsByPriority(agents, [
          "not-real",
          "dispatcher",
          "architect",
          "dispatcher",
        ])

        // then
        expect(Object.keys(result)).toEqual([dispatcher, architect, orchestrator, planner])
      })

      test("#when core agents mixed with non-core #then core agents come first in canonical order", () => {
        // given: mixed order with non-core agents interleaved
        const agents: Record<string, unknown> = {
          [auditor]: { name: "auditor" },
          [dispatcher]: { name: "dispatcher" },
          [librarian]: { name: "librarian" },
          [planner]: { name: "planner" },
          [scout]: { name: "scout" },
          [architect]: { name: "architect" },
          custom: { name: "custom" },
          [orchestrator]: { name: "orchestrator" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        const keys = Object.keys(result)
        expect(keys.slice(0, 4)).toEqual([orchestrator, architect, planner, dispatcher])
      })
    })

    describe("#given 100 random permutations", () => {
      test("#when reordered #then result is ALWAYS identical", () => {
        // given: base agent config
        const baseAgents = {
          [orchestrator]: { name: "orchestrator" },
          [architect]: { name: "architect" },
          [planner]: { name: "planner" },
          [dispatcher]: { name: "dispatcher" },
          [auditor]: { name: "auditor" },
          [librarian]: { name: "librarian" },
          custom1: { name: "custom1" },
          custom2: { name: "custom2" },
        }

        // given: shuffle function
        const shuffle = <T>(array: T[]): T[] => {
          const result = [...array]
          for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[result[i], result[j]] = [result[j], result[i]]
          }
          return result
        }

        // when: run 100 times with different key orders
        const results: string[][] = []
        for (let i = 0; i < 100; i++) {
          const shuffledKeys = shuffle(Object.keys(baseAgents))
          const shuffledAgents: Record<string, unknown> = {}
          for (const key of shuffledKeys) {
            shuffledAgents[key] = baseAgents[key]
          }
          const result = reorderAgentsByPriority(shuffledAgents)
          results.push(Object.keys(result))
        }

        // then: all results should have identical key order
        const firstResult = results[0]
        for (let i = 1; i < results.length; i++) {
          expect(results[i]).toEqual(firstResult)
        }

        // then: core agents are always first 4 in canonical order
        expect(firstResult.slice(0, 4)).toEqual([
          orchestrator,
          architect,
          planner,
          dispatcher,
        ])
      })
    })

    describe("#given partial core agents", () => {
      test("#when only orchestrator and dispatcher present #then orders as orchestrator→dispatcher", () => {
        // given
        const agents: Record<string, unknown> = {
          [dispatcher]: { name: "dispatcher" },
          custom: { name: "custom" },
          [orchestrator]: { name: "orchestrator" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        const keys = Object.keys(result)
        const orchestratorIdx = keys.indexOf(orchestrator)
        const dispatcherIdx = keys.indexOf(dispatcher)
        expect(orchestratorIdx).toBeLessThan(dispatcherIdx)
        expect(orchestratorIdx).toBe(0)
      })

      test("#when only architect and planner present #then orders as architect→planner", () => {
        // given
        const agents: Record<string, unknown> = {
          [planner]: { name: "planner" },
          custom: { name: "custom" },
          [architect]: { name: "architect" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        const keys = Object.keys(result)
        const architectIdx = keys.indexOf(architect)
        const plannerIdx = keys.indexOf(planner)
        expect(architectIdx).toBeLessThan(plannerIdx)
        expect(architectIdx).toBe(0)
      })
    })

    describe("#given order field injection", () => {
      test("#when core agent is object #then injects order field", () => {
        // given
        const agents: Record<string, unknown> = {
          [orchestrator]: { name: "orchestrator", mode: "primary" },
          [architect]: { name: "architect", mode: "primary" },
          [planner]: { name: "planner", mode: "primary" },
          [dispatcher]: { name: "dispatcher", mode: "primary" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        expect(result[orchestrator]).toEqual({ name: "orchestrator", mode: "primary", order: 1 })
        expect(result[architect]).toEqual({ name: "architect", mode: "primary", order: 2 })
        expect(result[planner]).toEqual({ name: "planner", mode: "primary", order: 3 })
        expect(result[dispatcher]).toEqual({ name: "dispatcher", mode: "primary", order: 4 })
      })

      test("#when custom agent order is provided #then injects matching order fields", () => {
        // given
        const agents: Record<string, unknown> = {
          [orchestrator]: { name: "orchestrator", mode: "primary" },
          [architect]: { name: "architect", mode: "primary" },
        }

        // when
        const result = reorderAgentsByPriority(agents, ["architect", "orchestrator"])

        // then
        expect(result[architect]).toEqual({ name: "architect", mode: "primary", order: 1 })
        expect(result[orchestrator]).toEqual({ name: "orchestrator", mode: "primary", order: 2 })
      })

      test("#when core agent is non-object #then leaves value unchanged", () => {
        // given
        const agents: Record<string, unknown> = {
          [orchestrator]: "string-config",
          [dispatcher]: null,
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        expect(result[orchestrator]).toBe("string-config")
        expect(result[dispatcher]).toBe(null)
      })

      test("#when non-core agent #then does NOT inject order field", () => {
        // given
        const agents: Record<string, unknown> = {
          [auditor]: { name: "auditor", mode: "subagent" },
          custom: { name: "custom" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then
        expect(result[auditor]).toEqual({ name: "auditor", mode: "subagent" })
        expect(result.custom).toEqual({ name: "custom" })
      })
    })

    describe("#given non-core agent ordering", () => {
      test("#when multiple non-core agents #then sorted alphabetically after core agents", () => {
        // given: non-core agents in random order
        const agents: Record<string, unknown> = {
          zebra: { name: "zebra" },
          [orchestrator]: { name: "orchestrator" },
          apple: { name: "apple" },
          mango: { name: "mango" },
          [dispatcher]: { name: "dispatcher" },
        }

        // when
        const result = reorderAgentsByPriority(agents)

        // then: core agents first, then alphabetical
        const keys = Object.keys(result)
        expect(keys.slice(0, 2)).toEqual([orchestrator, dispatcher])
        expect(keys.slice(2)).toEqual(["apple", "mango", "zebra"])
      })
    })
  })
})
