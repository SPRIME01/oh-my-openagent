import { createHash } from "node:crypto"
import { describe, expect, test } from "bun:test"
import { createAtlasAgent, type AtlasPromptSource, type OrchestratorContext } from "./agent"

type VariantPromptCase = {
  readonly variant: AtlasPromptSource
  readonly model: string
  readonly expectedHash: string
  readonly expectedLength: number
}

const BASE_CONTEXT = {
  availableAgents: [
    {
      name: "oracle",
      description: "Read-only architecture reviewer",
      metadata: {
        category: "advisor",
        cost: "EXPENSIVE",
        triggers: [{ domain: "Architecture", trigger: "Need design review" }],
        promptAlias: "Oracle",
      },
    },
    {
      name: "explore",
      description: "Fast codebase searcher",
      metadata: {
        category: "exploration",
        cost: "CHEAP",
        triggers: [{ domain: "Code search", trigger: "Need repository context" }],
        promptAlias: "Explore",
      },
    },
  ],
  availableSkills: [
    {
      name: "programming",
      description: "Strict TypeScript implementation discipline",
      location: "user",
    },
    {
      name: "git-master",
      description: "Atomic git operations",
      location: "plugin",
    },
    {
      name: "frontend-ui-ux",
      description: "Premium UI guidance",
      location: "project",
    },
  ],
  userCategories: {
    custom: { description: "Custom deterministic category", temperature: 0.7 },
    quick: { description: "User quick override", temperature: 0.2 },
  },
} satisfies OrchestratorContext

const VARIANT_PROMPT_CASES = [
  {
    variant: "default",
    model: "anthropic/claude-sonnet-4-6",
    expectedHash: "316abf82f1d49ab4195f973ae8d6e714b801113978f76d178710052ce686c53d",
    expectedLength: 25853,
  },
  {
    variant: "gpt",
    model: "openai/gpt-5.5",
    expectedHash: "fa1a26cd99f44cc1cc584db0756bba93a67a972d88f35b3e68a2807a5f2520fa",
    expectedLength: 24713,
  },
  {
    variant: "gemini",
    model: "google/gemini-3.1-pro",
    expectedHash: "f20f3d08d5297858d15b7534e68c1bda8b366238a9b39194eb4d0b32d15d8120",
    expectedLength: 27585,
  },
  {
    variant: "kimi",
    model: "moonshotai/kimi-k2.6",
    expectedHash: "f9f6fa2c3a2495190872305041735e1ab9506af5e48db00031c4bb6201599d5a",
    expectedLength: 26113,
  },
  {
    variant: "opus-4-7",
    model: "anthropic/claude-opus-4-7",
    expectedHash: "47317ba5ee1c68ccbf78f4ae8f8162cc8e340058463736f1550ca4c84c5a641d",
    expectedLength: 26735,
  },
] satisfies readonly VariantPromptCase[]

const RUNTIME_PLACEHOLDERS = [
  "{CATEGORY_SECTION}",
  "{AGENT_SECTION}",
  "{DECISION_MATRIX}",
  "{SKILLS_SECTION}",
  "{{CATEGORY_SKILLS_DELEGATION_GUIDE}}",
] as const

describe("Atlas prompt byte preservation", () => {
  for (const promptCase of VARIANT_PROMPT_CASES) {
    test(`#given ${promptCase.variant} model #when Atlas prompt renders #then hash matches the baseline`, () => {
      const prompt = getAtlasPromptText({ ...BASE_CONTEXT, model: promptCase.model })

      expect(createHash("sha256").update(prompt).digest("hex")).toBe(promptCase.expectedHash)
      expect(prompt.length).toBe(promptCase.expectedLength)
    })
  }
})

describe("Atlas prompt runtime section injection", () => {
  test("#given unique live context markers #when prompt renders #then placeholders are resolved", () => {
    const prompt = getAtlasPromptText({
      model: "anthropic/claude-sonnet-4-6",
      availableAgents: [
        {
          name: "unique-agent-section-marker",
          description: "UNIQUE_AGENT_SECTION_VALUE",
          metadata: {
            category: "advisor",
            cost: "EXPENSIVE",
            triggers: [{ domain: "Runtime", trigger: "Unique agent marker" }],
          },
        },
      ],
      availableSkills: [
        {
          name: "unique-guide-skill-marker",
          description: "Unique guide skill marker",
          location: "user",
        },
      ],
      userCategories: {
        "unique-category-section-marker": {
          description: "UNIQUE_CATEGORY_SECTION_VALUE",
          temperature: 0.4,
        },
      },
    })

    expect(prompt).toContain("UNIQUE_CATEGORY_SECTION_VALUE")
    expect(prompt).toContain("UNIQUE_AGENT_SECTION_VALUE")
    expect(prompt).toContain("unique-guide-skill-marker")
    for (const placeholder of RUNTIME_PLACEHOLDERS) {
      expect(prompt).not.toContain(placeholder)
    }
  })
})

function getAtlasPromptText(ctx: OrchestratorContext): string {
  const prompt = createAtlasAgent(ctx).prompt
  if (typeof prompt === "string") return prompt
  throw new TypeError("Atlas prompt must be a string")
}
