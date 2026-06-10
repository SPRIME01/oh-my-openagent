/// <reference types="bun-types" />

import { afterEach, describe, expect, test } from "bun:test"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { migrateConfigFile } from "./config-migration"
import { getSidecarPath } from "./migrations-sidecar"

const createdDirectories: string[] = []
const MIGRATION_KEY = "model-version:anthropic/claude-opus-4-4->anthropic/claude-opus-4-7"

function createWorkdir(): string {
  const workdir = mkdtempSync(join(tmpdir(), "omo-config-migration-"))
  createdDirectories.push(workdir)
  return workdir
}

function createLegacyConfig(): Record<string, unknown> {
  return {
    agents: {
      planner: { model: "anthropic/claude-opus-4-4" },
    },
  }
}

afterEach(() => {
  for (const directory of createdDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe("migrateConfigFile sidecar write ordering", () => {
  test("writes the migrated config before recording the sidecar when both writes succeed", () => {
    // given
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig = createLegacyConfig()

    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then
    expect(needsWrite).toBe(true)
    expect(rawConfig._migrations).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).planner.model).toBe(
      "anthropic/claude-opus-4-7",
    )

    const persistedConfig = JSON.parse(readFileSync(configPath, "utf-8")) as Record<string, unknown>
    expect(persistedConfig._migrations).toBeUndefined()
    expect((persistedConfig.agents as Record<string, Record<string, unknown>>).planner.model).toBe(
      "anthropic/claude-opus-4-7",
    )

    const sidecar = JSON.parse(readFileSync(getSidecarPath(configPath), "utf-8")) as {
      appliedMigrations: string[]
    }
    expect(sidecar.appliedMigrations).toEqual([MIGRATION_KEY])
  })

  test("skips the sidecar when the config write fails so the migration retries on next startup", () => {
    // given
    const workdir = createWorkdir()
    const configPath = join(workdir, "missing-parent", "oh-my-opencode.json")
    const firstAttemptConfig = createLegacyConfig()

    // when
    const firstAttemptNeedsWrite = migrateConfigFile(configPath, firstAttemptConfig)

    // then
    expect(firstAttemptNeedsWrite).toBe(true)
    expect(existsSync(getSidecarPath(configPath))).toBe(false)
    expect(firstAttemptConfig._migrations).toEqual([MIGRATION_KEY])

    // given
    mkdirSync(join(workdir, "missing-parent"), { recursive: true })
    writeFileSync(configPath, JSON.stringify(createLegacyConfig(), null, 2) + "\n")
    const retriedConfig = createLegacyConfig()

    // when
    const retriedNeedsWrite = migrateConfigFile(configPath, retriedConfig)

    // then
    expect(retriedNeedsWrite).toBe(true)
    expect(retriedConfig._migrations).toBeUndefined()
    expect((retriedConfig.agents as Record<string, Record<string, unknown>>).planner.model).toBe(
      "anthropic/claude-opus-4-7",
    )
    expect(existsSync(getSidecarPath(configPath))).toBe(true)
  })

  test("preserves _migrations in the config when the sidecar write fails after the config write succeeds", () => {
    // given
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig = createLegacyConfig()

    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")
    mkdirSync(getSidecarPath(configPath))

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then
    expect(needsWrite).toBe(true)
    expect(rawConfig._migrations).toEqual([MIGRATION_KEY])
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).planner.model).toBe(
      "anthropic/claude-opus-4-7",
    )

    const persistedConfig = JSON.parse(readFileSync(configPath, "utf-8")) as Record<string, unknown>
    expect(persistedConfig._migrations).toEqual([MIGRATION_KEY])
    expect((persistedConfig.agents as Record<string, Record<string, unknown>>).planner.model).toBe(
      "anthropic/claude-opus-4-7",
    )
    expect(statSync(getSidecarPath(configPath)).isDirectory()).toBe(true)
  })

  test("treats top-level appliedMigrations as migration history and does not reapply the model update", () => {
    // given
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        auditor: { model: "anthropic/claude-opus-4-6" },
      },
      appliedMigrations: ["model-version:anthropic/claude-opus-4-6->anthropic/claude-opus-4-7"],
    }

    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then
    expect(needsWrite).toBe(true)
    expect(rawConfig.appliedMigrations).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).auditor.model).toBe(
      "anthropic/claude-opus-4-6",
    )

    const sidecar = JSON.parse(readFileSync(getSidecarPath(configPath), "utf-8")) as {
      appliedMigrations: string[]
    }
    expect(sidecar.appliedMigrations).toEqual([
      "model-version:anthropic/claude-opus-4-6->anthropic/claude-opus-4-7",
    ])
  })
})

describe("migrateConfigFile backup skipping", () => {
  test("skips backup when file content is identical after migration", () => {
    // given - config with legacy key that migrates to same on-disk content
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const migratedContent = {
      disabled_hooks: ["comment-checker"],
    }

    // Write the already-migrated content to disk
    writeFileSync(configPath, JSON.stringify(migratedContent, null, 2) + "\n")

    // rawConfig still has the legacy hook that will be removed
    const rawConfig: Record<string, unknown> = {
      disabled_hooks: ["gpt-permission-continuation", "comment-checker"],
    }

    // when
    migrateConfigFile(configPath, rawConfig)

    // then - no backup file should be created since file content is unchanged
    const files = require("fs").readdirSync(workdir) as string[]
    const backupFiles = files.filter((f: string) => f.includes(".bak."))
    expect(backupFiles.length).toBe(0)
  })

  test("creates backup when file content actually changes", () => {
    // given - config with model that needs migration
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig = {
      agents: {
        planner: { model: "anthropic/claude-opus-4-4" },
      },
    }

    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig as Record<string, unknown>)

    // then - backup should be created since content changed
    expect(needsWrite).toBe(true)
    const files = require("fs").readdirSync(workdir) as string[]
    const backupFiles = files.filter((f: string) => f.includes(".bak."))
    expect(backupFiles.length).toBe(1)
  })
})

describe("migrateConfigFile orphan lsp key", () => {
  test("removes the obsolete 'lsp' key from rawConfig and from the persisted file", () => {
    // given - a v3-era config with a populated lsp block that the v4 schema silently strips
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      lsp: {
        typescript: { command: ["typescript-language-server", "--stdio"] },
        rust: { command: ["rust-analyzer"] },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - the in-memory config and the persisted file have both lost the lsp key
    expect(needsWrite).toBe(true)
    expect(rawConfig.lsp).toBeUndefined()
    const persistedConfig = JSON.parse(readFileSync(configPath, "utf-8")) as Record<string, unknown>
    expect(persistedConfig.lsp).toBeUndefined()
  })

  test("leaves the config alone when no 'lsp' key is present", () => {
    // given - a config that never had an lsp block
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        orchestrator: { model: "anthropic/claude-opus-4-7" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - no rewrite triggered by the lsp migrator, agents block untouched
    expect(needsWrite).toBe(false)
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).orchestrator.model).toBe(
      "anthropic/claude-opus-4-7",
    )
  })
})

describe("migrateConfigFile legacy agent ID migration", () => {
  test("migrates legacy agent config key to canonical ID", () => {
    // given - config with legacy agent key "oracle"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        oracle: { model: "gpt-5.5" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - legacy key migrated to canonical
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).oracle).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).auditor).toEqual({ model: "gpt-5.5" })
  })

  test("canonical key wins when both legacy and canonical exist", () => {
    // given - config with both legacy "oracle" and canonical "auditor"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        oracle: { model: "x" },
        auditor: { model: "y" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - canonical wins
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).oracle).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).auditor).toEqual({ model: "y" })
  })

  test("migrates legacy sisyphus config key to orchestrator", () => {
    // given - config with legacy agent key "sisyphus"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        sisyphus: { model: "anthropic/claude-opus-4-7" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - legacy key migrated to canonical
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).sisyphus).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).orchestrator).toEqual({
      model: "anthropic/claude-opus-4-7",
    })
  })

  test("migrates legacy hephaestus config key to architect", () => {
    // given - config with legacy agent key "hephaestus"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        hephaestus: { model: "openai/gpt-5.5" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - legacy key migrated to canonical
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).hephaestus).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).architect).toEqual({
      model: "openai/gpt-5.5",
    })
  })

  test("migrates legacy prometheus config key to planner", () => {
    // given - config with legacy agent key "prometheus"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        prometheus: { model: "anthropic/claude-opus-4-7" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - legacy key migrated to canonical
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).prometheus).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).planner).toEqual({
      model: "anthropic/claude-opus-4-7",
    })
  })

  test("migrates legacy explore config key to scout", () => {
    // given - config with legacy agent key "explore"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        explore: { model: "openai/gpt-5.4-mini" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - legacy key migrated to canonical
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).explore).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).scout).toEqual({
      model: "openai/gpt-5.4-mini",
    })
  })

  test("canonical key wins for sisyphus/orchestrator conflict", () => {
    // given - config with both legacy "sisyphus" and canonical "orchestrator"
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        sisyphus: { model: "a" },
        orchestrator: { model: "b" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const needsWrite = migrateConfigFile(configPath, rawConfig)

    // then - canonical wins
    expect(needsWrite).toBe(true)
    expect((rawConfig.agents as Record<string, unknown>).sisyphus).toBeUndefined()
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).orchestrator).toEqual({ model: "b" })
  })

  test("records migration in sidecar to prevent reapplication", () => {
    // given - config with multiple legacy agent keys
    const workdir = createWorkdir()
    const configPath = join(workdir, "oh-my-opencode.json")
    const rawConfig: Record<string, unknown> = {
      agents: {
        sisyphus: { model: "a" },
        hephaestus: { model: "b" },
        explore: { model: "c" },
      },
    }
    writeFileSync(configPath, JSON.stringify(rawConfig, null, 2) + "\n")

    // when
    const firstWrite = migrateConfigFile(configPath, rawConfig)

    // then - all migrated
    expect(firstWrite).toBe(true)
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).orchestrator).toEqual({ model: "a" })
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).architect).toEqual({ model: "b" })
    expect((rawConfig.agents as Record<string, Record<string, unknown>>).scout).toEqual({ model: "c" })

    // when - run migration again on already-migrated config
    const secondConfig = JSON.parse(JSON.stringify(rawConfig)) as Record<string, unknown>
    writeFileSync(configPath, JSON.stringify(secondConfig, null, 2) + "\n")
    const secondWrite = migrateConfigFile(configPath, secondConfig)

    // then - no re-migration
    expect(secondWrite).toBe(false)
    expect((secondConfig.agents as Record<string, Record<string, unknown>>).orchestrator).toEqual({ model: "a" })
  })
})
