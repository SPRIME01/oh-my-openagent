import { describe, it, expect } from "bun:test"
import { AGENT_DISPLAY_NAMES, getAgentConfigKey, getAgentDisplayName, getAgentListDisplayName, normalizeAgentForPrompt, normalizeAgentForPromptKey, stripAgentListSortPrefix } from "./agent-display-names"

describe("getAgentDisplayName", () => {
  it("returns ergonomic display name for canonical config key", () => {
    // given canonical config key "orchestrator"
    const configKey = "orchestrator"

    // when getAgentDisplayName called
    const result = getAgentDisplayName(configKey)

    // then returns "Orchestrator"
    expect(result).toBe("Orchestrator")
  })

  it("returns legacy display name for legacy config key (backward compat)", () => {
    // given legacy config key "sisyphus"
    const configKey = "sisyphus"

    // when getAgentDisplayName called
    const result = getAgentDisplayName(configKey)

    // then returns "Sisyphus - ultraworker" (legacy display name)
    expect(result).toBe("Sisyphus - ultraworker")
  })

  it("returns display name for all canonical IDs", () => {
    // given canonical IDs
    const cases: Record<string, string> = {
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
    }

    // when/then
    for (const [key, expected] of Object.entries(cases)) {
      expect(getAgentDisplayName(key)).toBe(expected)
    }
  })

  it("returns original key for unknown agents (fallback)", () => {
    expect(getAgentDisplayName("custom-agent")).toBe("custom-agent")
  })

  it("preserves CJK display-name overrides verbatim", () => {
    expect(getAgentDisplayName("orchestrator", { orchestrator: { displayName: "Orchestrator - 主脑" } })).toBe("Orchestrator - 主脑")
    expect(getAgentDisplayName("architect", { architect: { displayName: "아키텍트" } })).toBe("아키텍트")
    expect(getAgentDisplayName("dispatcher", { dispatcher: { displayName: "ディスパッチャー" } })).toBe("ディスパッチャー")
  })
})

describe("getAgentConfigKey", () => {
  it("resolves canonical display name to canonical config key", () => {
    // given ergonomic display name "Orchestrator"
    // when/then
    expect(getAgentConfigKey("Orchestrator")).toBe("orchestrator")
    expect(getAgentConfigKey("Auditor")).toBe("auditor")
    expect(getAgentConfigKey("Scout")).toBe("scout")
  })

  it("resolves legacy display names to canonical config keys", () => {
    // given legacy display names
    // when/then each resolves to its canonical config key
    expect(getAgentConfigKey("Sisyphus - ultraworker")).toBe("orchestrator")
    expect(getAgentConfigKey("Hephaestus - Deep Agent")).toBe("architect")
    expect(getAgentConfigKey("Prometheus - Plan Builder")).toBe("planner")
    expect(getAgentConfigKey("Atlas - Plan Executor")).toBe("dispatcher")
    expect(getAgentConfigKey("Sisyphus-Junior")).toBe("implementer")
    expect(getAgentConfigKey("Metis - Plan Consultant")).toBe("critic")
    expect(getAgentConfigKey("Momus - Plan Critic")).toBe("validator")
  })

  it("resolves legacy config keys to canonical config keys", () => {
    expect(getAgentConfigKey("sisyphus")).toBe("orchestrator")
    expect(getAgentConfigKey("hephaestus")).toBe("architect")
    expect(getAgentConfigKey("prometheus")).toBe("planner")
    expect(getAgentConfigKey("atlas")).toBe("dispatcher")
    expect(getAgentConfigKey("sisyphus-junior")).toBe("implementer")
    expect(getAgentConfigKey("oracle")).toBe("auditor")
    expect(getAgentConfigKey("explore")).toBe("scout")
    expect(getAgentConfigKey("metis")).toBe("critic")
    expect(getAgentConfigKey("momus")).toBe("validator")
    expect(getAgentConfigKey("multimodal-looker")).toBe("visualizer")
  })

  it("identity-maps librarian (not renamed)", () => {
    expect(getAgentConfigKey("librarian")).toBe("librarian")
    expect(getAgentConfigKey("Librarian")).toBe("librarian")
  })

  it("resolves display name case-insensitively", () => {
    expect(getAgentConfigKey("atlas - plan executor")).toBe("dispatcher")
  })

  it("resolves legacy parenthesized display names to canonical keys", () => {
    expect(getAgentConfigKey("Sisyphus (Ultraworker)")).toBe("orchestrator")
    expect(getAgentConfigKey("Atlas (Plan Executor)")).toBe("dispatcher")
  })

  it("canonical config keys pass through", () => {
    expect(getAgentConfigKey("orchestrator")).toBe("orchestrator")
    expect(getAgentConfigKey("auditor")).toBe("auditor")
    expect(getAgentConfigKey("scout")).toBe("scout")
  })

  it("returns lowercased unknown agents", () => {
    expect(getAgentConfigKey("Custom-Agent")).toBe("custom-agent")
  })

  it("resolves display names even when zero-width characters are embedded", () => {
    expect(getAgentConfigKey("Sisyphus\u200B - Ultraworker")).toBe("orchestrator")
    expect(getAgentConfigKey("\uFEFFAtlas - Plan Executor")).toBe("dispatcher")
  })
})

describe("getAgentListDisplayName", () => {
  it("returns ergonomic display name for canonical IDs", () => {
    expect(getAgentListDisplayName("orchestrator")).toBe("Orchestrator")
    expect(getAgentListDisplayName("auditor")).toBe("Auditor")
    expect(getAgentListDisplayName("scout")).toBe("Scout")
  })

  it("returns legacy display name for legacy IDs (backward compat)", () => {
    expect(getAgentListDisplayName("sisyphus")).toBe("Sisyphus - ultraworker")
  })

  it("is a thin alias for getAgentDisplayName", () => {
    expect(getAgentListDisplayName("orchestrator")).toBe(getAgentDisplayName("orchestrator"))
  })
})

describe("stripAgentListSortPrefix", () => {
  it("strips legacy zero-width sort prefixes baked into v3.14.0-v3.16.0 sessions", () => {
    expect(stripAgentListSortPrefix("\u200B\u200BHephaestus - Deep Agent")).toBe("Hephaestus - Deep Agent")
  })

  it("strips leading and trailing wrapper characters after sort prefix removal", () => {
    expect(stripAgentListSortPrefix("\\Hephaestus - Deep Agent\\")).toBe("Hephaestus - Deep Agent")
  })
})

describe("normalizeAgentForPrompt", () => {
  it("returns ergonomic display name for canonical IDs", () => {
    expect(normalizeAgentForPrompt("orchestrator")).toBe("Orchestrator")
    expect(normalizeAgentForPrompt("auditor")).toBe("Auditor")
  })

  it("resolves legacy display names to ergonomic canonical display names", () => {
    expect(normalizeAgentForPrompt(getAgentListDisplayName("sisyphus"))).toBe("Orchestrator")
    expect(normalizeAgentForPrompt(getAgentListDisplayName("hephaestus"))).toBe("Architect")
  })

  it("removes zero-width characters and returns canonical display name", () => {
    expect(normalizeAgentForPrompt("Sisyphus\u200B - Ultraworker")).toBe("Orchestrator")
  })

  it("converts legacy parenthesized names to canonical display names", () => {
    expect(normalizeAgentForPrompt("Atlas (Plan Executor)")).toBe("Dispatcher")
  })
})

describe("normalizeAgentForPromptKey", () => {
  it("converts legacy display names to canonical config keys", () => {
    expect(normalizeAgentForPromptKey("Sisyphus (Ultraworker)")).toBe("orchestrator")
  })

  it("returns canonical config key for canonical input", () => {
    expect(normalizeAgentForPromptKey("orchestrator")).toBe("orchestrator")
    expect(normalizeAgentForPromptKey("auditor")).toBe("auditor")
  })

  it("strips UI ordering prefixes before returning config keys", () => {
    expect(normalizeAgentForPromptKey(getAgentListDisplayName("dispatcher"))).toBe("dispatcher")
  })

  it("preserves custom agents", () => {
    expect(normalizeAgentForPromptKey("MyCustomAgent")).toBe("MyCustomAgent")
  })
})

describe("AGENT_DISPLAY_NAMES", () => {
  it("contains all canonical ID entries", () => {
    const canonicalIds = ["orchestrator", "architect", "planner", "dispatcher",
      "implementer", "auditor", "librarian", "scout", "critic", "validator", "visualizer"]
    for (const id of canonicalIds) {
      expect(AGENT_DISPLAY_NAMES[id]).toBeDefined()
    }
  })

  it("contains all legacy ID entries for backward compatibility", () => {
    const legacyIds = ["sisyphus", "hephaestus", "prometheus", "atlas",
      "sisyphus-junior", "oracle", "explore", "metis", "momus", "multimodal-looker"]
    for (const id of legacyIds) {
      expect(AGENT_DISPLAY_NAMES[id]).toBeDefined()
    }
  })

  it("all display names must be HTTP-header-safe (no parentheses)", () => {
    const httpHeaderUnsafe = /[()]/
    for (const [, displayName] of Object.entries(AGENT_DISPLAY_NAMES)) {
      expect(httpHeaderUnsafe.test(displayName)).toBe(false)
    }
  })
})
