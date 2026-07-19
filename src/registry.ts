import type { AgentDefinition } from "@anthropic-ai/claude-agent-sdk";
import { a11yReviewer } from "./agents/a11y-reviewer.js";
import { competitiveTeardown } from "./agents/competitive-teardown.js";
import { designSystemAuditor } from "./agents/design-system-auditor.js";
import { uxWritingReviewer } from "./agents/ux-writing-reviewer.js";

/**
 * Drop directly into `query({ prompt, options: { agents } })` from
 * `@anthropic-ai/claude-agent-sdk` to make these available via the Agent tool.
 */
export const agents: Record<string, AgentDefinition> = {
  "design-system-auditor": designSystemAuditor,
  "a11y-reviewer": a11yReviewer,
  "ux-writing-reviewer": uxWritingReviewer,
  "competitive-teardown": competitiveTeardown,
};

export { a11yReviewer, competitiveTeardown, designSystemAuditor, uxWritingReviewer };
