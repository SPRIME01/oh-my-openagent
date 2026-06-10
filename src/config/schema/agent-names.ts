import { z } from "zod"

export const BuiltinAgentNameSchema = z.enum([
  // Canonical (ergonomic) IDs — primary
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
  // Legacy IDs — accepted as compatibility aliases
  "sisyphus",
  "hephaestus",
  "prometheus",
  "oracle",
  "explore",
  "multimodal-looker",
  "metis",
  "momus",
  "atlas",
  "sisyphus-junior",
])

export const BuiltinSkillNameSchema = z.enum([
  "playwright",
  "agent-browser",
  "dev-browser",
  "frontend-ui-ux",
  "git-master",
  "review-work",
  "remove-ai-slops",
  "init-deep",
  "security-research",
  "security-review",
  "team-mode",
])

export const OverridableAgentNameSchema = z.enum([
  "build",
  "plan",
  // Canonical IDs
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
  // Legacy IDs
  "sisyphus",
  "hephaestus",
  "sisyphus-junior",
  "OpenCode-Builder",
  "prometheus",
  "metis",
  "momus",
  "oracle",
  "explore",
  "multimodal-looker",
  "atlas",
])

export const AgentNameSchema = BuiltinAgentNameSchema
export type AgentName = z.infer<typeof AgentNameSchema>

export type BuiltinSkillName = z.infer<typeof BuiltinSkillNameSchema>
