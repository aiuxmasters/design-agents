# design-agents

A library of [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk-typescript) subagent
definitions for design-org workflows, plus a validation gate that catches broken definitions (typo'd tool
names, stub prompts, malformed slugs) before they ship — the difference between "we have agents" and
"we have agents we trust."

## Agents

| Name | Use it when |
|---|---|
| `design-system-auditor` | Checking a codebase for token drift, duplicate primitives, or API drift against a design system's source of truth |
| `a11y-reviewer` | Reviewing a component or page against WCAG 2.2 AA before it ships |
| `ux-writing-reviewer` | Reviewing UI copy for tone consistency, clarity, and terminology drift |
| `competitive-teardown` | Analyzing how a competitor solves a specific UX problem, scoped to one flow |

Each is a real `AgentDefinition` from `@anthropic-ai/claude-agent-sdk` — `{ description, prompt, tools,
model }` — not a parallel format you'd have to translate.

## Install & use

```bash
npm install @aiuxmasters/design-agents
```

```ts
import { query } from "@anthropic-ai/claude-agent-sdk";
import { agents } from "@aiuxmasters/design-agents";

for await (const message of query({
  prompt: "Audit src/components for design-token drift, using the design-system-auditor agent.",
  options: { agents },
})) {
  console.log(message);
}
```

Or import a single agent:

```ts
import { designSystemAuditor } from "@aiuxmasters/design-agents";
```

## Stability gate

`validateAgentDefinition(name, def)` checks a definition against the shape `query()` actually expects:

- `name` is kebab-case
- `description` is present and isn't just the name restated
- `prompt` is a substantive system prompt (not a stub, no leftover `TODO`/`{{...}}` placeholders)
- every entry in `tools` is a real built-in tool name or an `mcp__`-prefixed tool — **this is the part that
  matters**: the SDK silently ignores an unrecognized tool name at runtime, so a typo like `"Wrte"` instead
  of `"Write"` fails quietly in production. This check catches it in CI instead.
- `model`, if set, is a known alias (`sonnet`, `opus`, `haiku`, `fable`, `inherit`) or a `claude-` model ID

```bash
npm run check-registry   # runs validateAgentDefinition against every agent in the registry
```

Every agent shipped in this package passes its own validation gate — enforced in `test/registry.test.ts`
and re-run on every CI build.

## What this isn't

This package defines and validates agents statically — it doesn't execute them. Running an agent against
Claude requires `@anthropic-ai/claude-agent-sdk`'s `query()` function and real API access, which isn't
something a CI job should do unattended. If you want executable evals (a fixture task + real model run +
assertions on the transcript), build them in your own project against these definitions, gated behind an
`ANTHROPIC_API_KEY` secret.

## Development

```bash
npm install
npm test              # validation logic + every shipped agent definition
npm run check-registry
npm run build
```

## License

MIT — see [LICENSE](./LICENSE).
