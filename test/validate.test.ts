import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import { hasErrors, validateAgentDefinition } from "../src/validate.js";

const VALID: AgentDefinition = {
  description: "Use when doing the thing this agent is scoped to do, for a real reason stated here.",
  tools: ["Read", "Grep"],
  model: "sonnet",
  prompt: "x".repeat(210),
};

describe("validateAgentDefinition", () => {
  it("accepts a well-formed definition with no issues", () => {
    expect(validateAgentDefinition("my-agent", VALID)).toEqual([]);
  });

  it("rejects a non-kebab-case name", () => {
    const issues = validateAgentDefinition("MyAgent", VALID);
    expect(issues.some((i) => i.field === "name" && i.severity === "error")).toBe(true);
  });

  it("rejects a missing description", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, description: "" });
    expect(issues.some((i) => i.field === "description" && i.severity === "error")).toBe(true);
  });

  it("warns when the description just restates the name", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, description: "my-agent" });
    expect(issues.some((i) => i.field === "description" && i.severity === "warning")).toBe(true);
  });

  it("rejects a prompt that's too short to be a real system prompt", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, prompt: "Be helpful." });
    expect(issues.some((i) => i.field === "prompt" && i.severity === "error")).toBe(true);
  });

  it("rejects a prompt containing a placeholder marker", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, prompt: `${"x".repeat(210)} TODO: finish this` });
    expect(issues.some((i) => i.field === "prompt" && i.message.includes("TODO"))).toBe(true);
  });

  it("catches a typo'd tool name that would silently no-op at runtime", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, tools: ["Read", "Wrte"] });
    expect(issues.some((i) => i.field === "tools" && i.message.includes('"Wrte"') && i.severity === "error")).toBe(
      true,
    );
  });

  it("allows mcp__ prefixed tool names", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, tools: ["mcp__github__list_issues"] });
    expect(issues).toEqual([]);
  });

  it("warns (but does not error) on the deprecated Skill tool", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, tools: ["Skill"] });
    expect(hasErrors(issues)).toBe(false);
    expect(issues.some((i) => i.severity === "warning" && i.field === "tools")).toBe(true);
  });

  it("warns on an unrecognized model alias/ID", () => {
    const issues = validateAgentDefinition("my-agent", { ...VALID, model: "gpt-4" });
    expect(issues.some((i) => i.field === "model" && i.severity === "warning")).toBe(true);
  });
});

describe("hasErrors", () => {
  it("is true when any issue is an error", () => {
    expect(hasErrors([{ field: "x", message: "m", severity: "error" }])).toBe(true);
  });

  it("is false when all issues are warnings", () => {
    expect(hasErrors([{ field: "x", message: "m", severity: "warning" }])).toBe(false);
  });

  it("is false for an empty issue list", () => {
    expect(hasErrors([])).toBe(false);
  });
});
