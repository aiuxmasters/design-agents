#!/usr/bin/env node
import { agents } from "./registry.js";
import { hasErrors, validateAgentDefinition } from "./validate.js";

let anyErrors = false;

for (const [name, def] of Object.entries(agents)) {
  const issues = validateAgentDefinition(name, def);
  for (const issue of issues) {
    const tag = issue.severity === "error" ? "ERROR" : "WARN";
    console.log(`[${tag}] ${name} (${issue.field}): ${issue.message}`);
  }
  if (hasErrors(issues)) anyErrors = true;
}

if (anyErrors) {
  console.error("\nOne or more agent definitions failed validation.");
  process.exit(1);
} else {
  console.log(`\nAll ${Object.keys(agents).length} agent definitions are valid.`);
}
