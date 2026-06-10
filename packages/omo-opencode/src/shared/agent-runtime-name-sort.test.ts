/// <reference types="bun-types" />

import { afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test"

import {
  AGENT_DISPLAY_NAMES,
  getAgentListDisplayName,
  normalizeAgentForPromptKey,
} from "./agent-display-names"
import { installAgentSortShim, setAgentSortOrder } from "./agent-sort-shim"

type AgentListItem = {
  name: string
  default_agent?: boolean
}

function compareOpenCodeAgentListItems(left: AgentListItem, right: AgentListItem): number {
  const leftDefault = left.default_agent ? 1 : 0
  const rightDefault = right.default_agent ? 1 : 0
  if (leftDefault !== rightDefault) return rightDefault - leftDefault
  if (left.name < right.name) return -1
  if (left.name > right.name) return 1
  return 0
}

function simulateOpencodeSort(agentNames: string[], defaultName: string): string[] {
  const agents = agentNames.map((name): AgentListItem => ({
    name,
    default_agent: name === defaultName,
  }))

  return [...agents].sort(compareOpenCodeAgentListItems).map((agent) => agent.name)
}

describe("OpenCode Agent.list() sort with runtime display names", () => {
  beforeAll(() => {
    installAgentSortShim()
  })

  beforeEach(() => {
    setAgentSortOrder(undefined)
  })

  afterEach(() => {
    setAgentSortOrder(undefined)
  })

  describe("#given the four core agents and a mix of non-core agents", () => {
    test("#when sorted using OpenCode-style ordering #then core agents come first in canonical order", () => {
      const orchestrator = getAgentListDisplayName("orchestrator")
      const architect = getAgentListDisplayName("architect")
      const planner = getAgentListDisplayName("planner")
      const dispatcher = getAgentListDisplayName("dispatcher")

      const allAgents = [
        orchestrator,
        architect,
        planner,
        dispatcher,
        "athena",
        "Scout",
        "Critic",
        "Auditor",
      ]

      const sorted = simulateOpencodeSort(allAgents, orchestrator)
      const orderedConfigKeys = sorted.map((name) => normalizeAgentForPromptKey(name))

      expect(orderedConfigKeys).toEqual([
        "orchestrator",
        "architect",
        "planner",
        "dispatcher",
        "auditor",
        "critic",
        "scout",
        "athena",
      ])
    })

    test("#when default_agent is unset #then canonical core order still holds via the sort shim", () => {
      const orchestrator = getAgentListDisplayName("orchestrator")
      const architect = getAgentListDisplayName("architect")
      const planner = getAgentListDisplayName("planner")
      const dispatcher = getAgentListDisplayName("dispatcher")

      const allAgents = [architect, planner, dispatcher, orchestrator, "athena", "oracle"]

      const sorted = simulateOpencodeSort(allAgents, "no-such-default-agent")
      const orderedConfigKeys = sorted.map((name) => normalizeAgentForPromptKey(name))

      expect(orderedConfigKeys.slice(0, 4)).toEqual([
        "orchestrator",
        "architect",
        "planner",
        "dispatcher",
      ])
    })
  })

  describe("#given runtime names containing only core agents", () => {
    test("#when sorted #then orchestrator, architect, planner, dispatcher in that order", () => {
      const orchestrator = getAgentListDisplayName("orchestrator")
      const architect = getAgentListDisplayName("architect")
      const planner = getAgentListDisplayName("planner")
      const dispatcher = getAgentListDisplayName("dispatcher")

      const sorted = simulateOpencodeSort([dispatcher, planner, architect, orchestrator], orchestrator)
      const orderedConfigKeys = sorted.map((name) => normalizeAgentForPromptKey(name))

      expect(orderedConfigKeys).toEqual([
        "orchestrator",
        "architect",
        "planner",
        "dispatcher",
      ])
    })
  })

  describe("#given runtime names are rendered", () => {
    test("#then they do not include invisible sort-prefix characters", () => {
      const runtimeNames = Object.keys(AGENT_DISPLAY_NAMES).map(getAgentListDisplayName)
      const invisibleCharsRegex = /[\u200B\u200C\u200D\uFEFF]/

      for (const name of runtimeNames) {
        expect(invisibleCharsRegex.test(name)).toBe(false)
      }
    })
  })
})
