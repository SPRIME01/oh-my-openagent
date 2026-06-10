import type { ModelRequirement } from "./model-requirement-types"

// Canonical IDs are primary; legacy IDs kept as compatibility aliases.
// Canonical entries are defined first; legacy entries alias them.
const orchestrator: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-opus-4-7",
      variant: "max",
    },
    { providers: ["opencode-go", "vercel"], model: "kimi-k2.6" },
    { providers: ["kimi-for-coding"], model: "k2p5" },
    {
      providers: [
        "opencode",
        "bailian-coding-plan",
        "moonshotai",
        "moonshotai-cn",
        "firmware",
        "ollama-cloud",
        "aihubmix",
        "vercel",
      ],
      model: "kimi-k2.5",
    },
    { providers: ["openai", "github-copilot", "opencode", "vercel"], model: "gpt-5.5", variant: "medium" },
    { providers: ["zai-coding-plan", "opencode", "bailian-coding-plan", "vercel"], model: "glm-5" },
    { providers: ["opencode"], model: "big-pickle" },
  ],
  requiresAnyModel: true,
}

const architect: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["openai", "github-copilot", "venice", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "medium",
    },
  ],
  requiresProvider: ["openai", "github-copilot", "venice", "opencode", "vercel"],
}

const auditor: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "high",
    },
    {
      providers: ["google", "github-copilot", "opencode", "vercel"],
      model: "gemini-3.1-pro",
      variant: "high",
    },
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-opus-4-7",
      variant: "max",
    },
    { providers: ["opencode-go", "vercel"], model: "glm-5.1" },
  ],
}

const librarian: ModelRequirement = {
  fallbackChain: [
    { providers: ["openai"], model: "gpt-5.4-mini-fast" },
    { providers: ["opencode-go", "bailian-coding-plan"], model: "qwen3.5-plus" },
    { providers: ["vercel"], model: "minimax-m2.7-highspeed" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m3" },
    { providers: ["minimax-coding-plan", "minimax-cn-coding-plan"], model: "MiniMax-M3" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m2.7" },
    { providers: ["anthropic", "vercel"], model: "claude-haiku-4-5" },
    { providers: ["openai", "vercel"], model: "gpt-5.4-nano" },
  ],
}

const scout: ModelRequirement = {
  fallbackChain: [
    { providers: ["openai"], model: "gpt-5.4-mini-fast" },
    { providers: ["opencode-go", "bailian-coding-plan"], model: "qwen3.5-plus" },
    { providers: ["vercel"], model: "minimax-m2.7-highspeed" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m3" },
    { providers: ["minimax-coding-plan", "minimax-cn-coding-plan"], model: "MiniMax-M3" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m2.7" },
    { providers: ["anthropic", "vercel"], model: "claude-haiku-4-5" },
    { providers: ["openai", "vercel"], model: "gpt-5.4-nano" },
  ],
}

const visualizer: ModelRequirement = {
  fallbackChain: [
    { providers: ["openai", "opencode", "vercel"], model: "gpt-5.5", variant: "medium" },
    { providers: ["opencode-go", "vercel"], model: "kimi-k2.6" },
    { providers: ["zai-coding-plan", "vercel"], model: "glm-4.6v" },
    { providers: ["openai", "github-copilot", "opencode", "vercel"], model: "gpt-5-nano" },
  ],
}

const planner: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-opus-4-7",
      variant: "max",
    },
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "high",
    },
    { providers: ["opencode-go", "vercel"], model: "glm-5.1" },
    {
      providers: ["google", "github-copilot", "opencode", "vercel"],
      model: "gemini-3.1-pro",
    },
  ],
}

const critic: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-sonnet-4-6",
    },
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-opus-4-7",
      variant: "max",
    },
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "high",
    },
    { providers: ["opencode-go", "vercel"], model: "glm-5.1" },
    { providers: ["kimi-for-coding"], model: "k2p5" },
  ],
}

const validator: ModelRequirement = {
  fallbackChain: [
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "xhigh",
    },
    {
      providers: ["anthropic", "github-copilot", "opencode", "vercel"],
      model: "claude-opus-4-7",
      variant: "max",
    },
    {
      providers: ["google", "github-copilot", "opencode", "vercel"],
      model: "gemini-3.1-pro",
      variant: "high",
    },
    { providers: ["opencode-go", "vercel"], model: "glm-5.1" },
  ],
}

const dispatcher: ModelRequirement = {
  fallbackChain: [
    { providers: ["anthropic", "github-copilot", "opencode", "vercel"], model: "claude-sonnet-4-6" },
    { providers: ["opencode-go", "vercel"], model: "kimi-k2.6" },
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "medium",
    },
    { providers: ["opencode-go", "vercel"], model: "minimax-m3" },
    { providers: ["minimax-coding-plan", "minimax-cn-coding-plan"], model: "MiniMax-M3" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m2.7" },
  ],
}

const implementer: ModelRequirement = {
  fallbackChain: [
    { providers: ["anthropic", "github-copilot", "opencode", "vercel"], model: "claude-sonnet-4-6" },
    { providers: ["opencode-go", "vercel"], model: "kimi-k2.6" },
    {
      providers: ["openai", "github-copilot", "opencode", "vercel"],
      model: "gpt-5.5",
      variant: "medium",
    },
    { providers: ["opencode-go", "vercel"], model: "minimax-m3" },
    { providers: ["minimax-coding-plan", "minimax-cn-coding-plan"], model: "MiniMax-M3" },
    { providers: ["opencode-go", "vercel"], model: "minimax-m2.7" },
    { providers: ["opencode"], model: "big-pickle" },
  ],
}

export const AGENT_MODEL_REQUIREMENTS: Record<string, ModelRequirement> = {
  // Canonical (ergonomic) IDs
  orchestrator,
  architect,
  planner,
  dispatcher,
  implementer,
  auditor,
  librarian,
  scout,
  critic,
  validator,
  visualizer,
  // Legacy IDs — compatibility aliases pointing to same requirements
  sisyphus: orchestrator,
  hephaestus: architect,
  prometheus: planner,
  atlas: dispatcher,
  "sisyphus-junior": implementer,
  oracle: auditor,
  explore: scout,
  metis: critic,
  momus: validator,
  "multimodal-looker": visualizer,
}
