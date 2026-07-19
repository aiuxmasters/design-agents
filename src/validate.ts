import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";

/**
 * Built-in tool names, derived from the `ToolInputSchemas` union in
 * `@anthropic-ai/claude-agent-sdk`'s `sdk-tools.d.ts`. Kept as a small,
 * explicit list (rather than importing the SDK's internal union) so a typo'd
 * tool name in `tools: [...]` fails validation instead of silently no-op'ing
 * at runtime — that's the actual "is this agent stable" gate.
 */
export const KNOWN_TOOLS = [
  "Task",
  "Bash",
  "Read",
  "Write",
  "Edit",
  "Glob",
  "Grep",
  "TodoWrite",
  "WebFetch",
  "WebSearch",
  "NotebookEdit",
] as const;

const DEPRECATED_TOOLS = new Set(["Skill"]);
const PLACEHOLDER_MARKERS = ["TODO", "{{", "Lorem ipsum", "FIXME"];
const KNOWN_MODEL_ALIASES = new Set(["inherit", "fable", "opus", "sonnet", "haiku"]);
const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;
const MIN_PROMPT_LENGTH = 200;

export interface ValidationIssue {
  field: string;
  message: string;
  severity: "error" | "warning";
}

function isKnownTool(tool: string): boolean {
  return (
    (KNOWN_TOOLS as readonly string[]).includes(tool) ||
    DEPRECATED_TOOLS.has(tool) ||
    tool.startsWith("mcp__")
  );
}

/**
 * Validates a registry entry — the agent's registered `name` plus its
 * `AgentDefinition` — against the shape `query()`'s `options.agents` actually
 * expects, so a broken definition is caught in CI instead of at agent-invoke
 * time.
 */
export function validateAgentDefinition(name: string, def: AgentDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!NAME_PATTERN.test(name)) {
    issues.push({
      field: "name",
      message: `"${name}" must be kebab-case, matching ${NAME_PATTERN}`,
      severity: "error",
    });
  }

  if (!def.description || def.description.trim().length === 0) {
    issues.push({ field: "description", message: "description is required", severity: "error" });
  } else if (def.description.trim() === name) {
    issues.push({
      field: "description",
      message: "description just restates the name — it should say when to use this agent",
      severity: "warning",
    });
  }

  if (!def.prompt || def.prompt.trim().length < MIN_PROMPT_LENGTH) {
    issues.push({
      field: "prompt",
      message: `prompt must be at least ${MIN_PROMPT_LENGTH} characters — a substantive system prompt, not a stub`,
      severity: "error",
    });
  } else {
    for (const marker of PLACEHOLDER_MARKERS) {
      if (def.prompt.includes(marker)) {
        issues.push({
          field: "prompt",
          message: `prompt contains placeholder marker "${marker}"`,
          severity: "error",
        });
      }
    }
  }

  if (def.tools) {
    if (def.tools.length === 0) {
      issues.push({
        field: "tools",
        message: "tools is an empty array — omit the field entirely to inherit all tools, or list at least one",
        severity: "warning",
      });
    }
    for (const tool of def.tools) {
      if (!isKnownTool(tool)) {
        issues.push({
          field: "tools",
          message: `"${tool}" is not a recognized built-in tool name or mcp__ prefix — check for a typo`,
          severity: "error",
        });
      } else if (DEPRECATED_TOOLS.has(tool)) {
        issues.push({
          field: "tools",
          message: `"${tool}" is deprecated — use the "skills" field instead`,
          severity: "warning",
        });
      }
    }
  }

  if (def.model && !KNOWN_MODEL_ALIASES.has(def.model) && !def.model.startsWith("claude-")) {
    issues.push({
      field: "model",
      message: `"${def.model}" is neither a known alias (${[...KNOWN_MODEL_ALIASES].join(", ")}) nor a "claude-" model ID`,
      severity: "warning",
    });
  }

  return issues;
}

export function hasErrors(issues: ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
