import { describe, expect, it } from "vitest";
import { agents } from "../src/registry.js";
import { hasErrors, validateAgentDefinition } from "../src/validate.js";

describe("agents registry", () => {
  it("has at least one agent", () => {
    expect(Object.keys(agents).length).toBeGreaterThan(0);
  });

  for (const [name, def] of Object.entries(agents)) {
    it(`${name}: passes validation with no errors`, () => {
      const issues = validateAgentDefinition(name, def);
      expect(hasErrors(issues), JSON.stringify(issues, null, 2)).toBe(false);
    });
  }

  it("every registered key matches its exported definition's expected slug format", () => {
    for (const name of Object.keys(agents)) {
      expect(name).toMatch(/^[a-z][a-z0-9-]*$/);
    }
  });
});
