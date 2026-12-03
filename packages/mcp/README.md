# dsds-mcp

An MCP server for the [Design System Documentation Spec (DSDS)](https://designsystemdocspec.org). Exposes DSDS tooling to any MCP-compatible client (Claude Desktop, Cursor, etc.).

Three use cases:
- **Authoring** — help a team document their design system in DSDS format
- **Building** — let agents query an existing DSDS document to build UI with the design system
- **Answering** — let agents answer questions about how to use the design system, grounded in its authored documentation

The DSDS spec is bundled at the version listed below. The server checks for updates on startup and surfaces a notice in tool responses when a newer version is available.

**Bundled spec version:** 0.24.0

Validation runs the spec's own reference validator, vendored with its schema in `src/spec/dsds-<version>/`, so `dsds_validate` reports exactly what `npx dsds-validate` would. Re-vendor a release with `npm run update-schema -- <path-to-spec-checkout>`.

---

## Quick start (no coding required)

This gets the design-system tools running inside your AI assistant (Claude Desktop, Cursor, or Claude Code). You won't write any code — you'll copy a small block of text into a settings file.

**What you need:**

- An AI app that supports MCP — **Claude Desktop**, **Cursor**, or **Claude Code**.
- A **DSDS file** for your design system: one `.dsds.json` file that documents your components, tokens, and guidelines. Don't have one yet? See [I don't have a DSDS file yet](#i-dont-have-a-dsds-file-yet) below — you can use this tool to create one.

### Step 1 — Install Node.js

The server runs on Node.js, a free program that lets your computer run tools like this one.

1. Go to **[nodejs.org](https://nodejs.org)** and download the version labeled **"LTS"**.
2. Open the downloaded installer and click through with the default options.

You only do this once.

### Step 2 — Copy your DSDS file's location

You need the full location ("path") of your `.dsds.json` file:

- **macOS:** find the file in Finder, right-click it, hold the **Option** key, then choose **"Copy … as Pathname"**.
- **Windows:** find the file, hold **Shift**, right-click it, then choose **"Copy as path"**.

It will look something like `/Users/you/design-system/my-system.dsds.json`. You'll paste it in Step 4.

### Step 3 — Open your AI app's settings file

Open the configuration for the app you use:

- **Claude Desktop:** Settings → Developer → **Edit Config**.
- **Cursor:** open (or create) a file named `.cursor/mcp.json` in your project folder.
- **Claude Code:** run `claude mcp add` in a terminal, or open `~/.claude.json`.

If the file is empty, that's fine — you'll paste the whole block in the next step.

### Step 4 — Add the design-system server

Copy this block into the file. (If the file already has an `"mcpServers"` section, add just the `"dsds"` part inside it.)

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "PASTE_YOUR_FILE_PATH_HERE"
      }
    }
  }
}
```

Replace `PASTE_YOUR_FILE_PATH_HERE` with the path you copied in Step 2 — keep the quotation marks around it. **Save the file.**

> 💡 **You don't need to install anything else.** The `npx` in the config downloads the server automatically the first time your app runs it, then reuses it afterward. The only thing you installed was Node.js in Step 1 — there's no `npm install` step.

### Step 5 — Restart your AI app

Fully quit the app and open it again so it loads the change. The first time it runs, it downloads the server on its own (this can take a few seconds — no extra steps).

### Step 6 — Check it worked

Ask your assistant:

> "Use the dsds tools to list the components in my design system."

If it lists your components, you're set. (In Claude Desktop you'll also see the tools under the tools/plug icon in the message box.)

### I don't have a DSDS file yet

You can use this tool to create one. Follow Steps 1, 3, and 5, but in Step 4 paste this shorter block (no file path needed):

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"]
    }
  }
}
```

Then ask your assistant: *"Help me document my design system in DSDS format."* It will walk you through it step by step. Once you've saved a `.dsds.json` file, go back to Step 4, add the `"env"` block with your file's path, and restart.

### Prefer to install it instead?

`npx` needs no maintenance and is the easiest option, but you can install the server if you'd rather:

- **Pin a version** so it never changes unexpectedly — set `"args": ["dsds-mcp@0.2.0"]` in your config.
- **Install it globally** and skip `npx` — run `npm install -g dsds-mcp` in a terminal, then use `"command": "dsds-mcp"` with no `"args"`.

> **Power users:** the [Configuration](#configuration) section below covers every option (multiple files, linting, export checks, icon validation) and where each client stores its config.

---

## Integrity guard

`npm run check:integrity` verifies that every reference DSDS can return to an agent resolves:

- every import from the configured icon package (`ICON_PACKAGE`) in chunk code is a real export (catches hallucinated icons),
- no brief directs agents to an entity kind that returns nothing,
- every prop used in example code is a real prop of the documented component (catches docs teaching a build error, e.g. `<Tooltip content=…>` when the prop is `text`; intentional ✗ counter-examples are skipped),
- one spec version across `version.js`, the README, and the loaded DSDS files.

Run it with the same env the server uses, so the icon and kind checks have data:

```sh
DSDS_PATHS=/path/to/your.dsds.json \
ICON_PACKAGE=@your-org/icons \
PACKAGE_EXPORT_PATHS=@your-org/icons=/path/to/@your-org/icons \
npm run check:integrity
```

The icon check is opt-in: it runs only when `ICON_PACKAGE` is set and that package has a `PACKAGE_EXPORT_PATHS` entry. Without `DSDS_PATHS` it still runs the version check and skips the rest with a warning. Wire it into CI or a pre-commit hook to block a merge on a broken reference. The pure checks are covered by `tests/integrity.test.js` (run in `npm test`); the full guard also runs there when `DSDS_PATHS` is set.

---

## Requirements

- Node.js 18 or later
- An MCP-compatible client
- ESLint v9 or later (optional — only required if using the lint tools (`dsds_lint_by_path` / `dsds_lint_inline`))

---

## Setup

### Option 1: npx (no install required)

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"]
    }
  }
}
```

### Option 2: Clone and run locally

```bash
git clone https://github.com/somerandomdude/dsds-mcp.git
cd dsds-mcp
npm install
```

Then point your MCP client at the local path:

```json
{
  "mcpServers": {
    "dsds": {
      "command": "node",
      "args": ["/absolute/path/to/dsds-mcp/src/index.js"]
    }
  }
}
```

---

## Configuration

Configuration is done via environment variables passed through your MCP client config.

| Variable | Required | Description |
|----------|----------|-------------|
| `DSDS_PATHS` | No | Comma-separated paths to your DSDS file(s). Required for design system access tools. |
| `PACKAGE_EXPORT_PATHS` | No | Comma-separated `packageName=path` pairs pointing to each package root. Used by `dsds_check_exports` to verify components exist before importing. See below. |
| `DSDS_INTRO_PATHS` | No | Comma-separated paths to DSDS files loaded as design system introductions. Content from each entity is prepended to the server instructions and exposed via the `dsds-intro` prompt. `DSDS_INTRO_PATH` (singular) still works as a single-path alias. |
| `RESEARCH_MODE` | No | `thorough` (default) or `frugal`. How hard the server pushes an agent to economise on lookups when an intro is inlined. See [Research mode](#research-mode--thorough-or-frugal). |
| `DSDS_SCHEMA_VERSION` | No | Override the spec version string. Defaults to the bundled version. |
| `DSDS_FEEDBACK_DIR` | No | Directory where session feedback from `dsds_feedback` is written. Defaults to `feedback/` inside the dsds-mcp directory. |
| `DSDS_LOGS_DIR` | No | Directory where the lint tools write per-session lint logs. Defaults to `logs/` inside the dsds-mcp directory. |
| `LINT_PLUGINS` | No | Comma-separated ESLint plugin package names to use with the lint tools. Each name must be resolvable from `LINT_RESOLVE_DIR`. |
| `LINT_RESOLVE_DIR` | No | Absolute path the plugin names are resolved from (Node module resolution is anchored here). Point it at a project that has the plugins in `node_modules/`, or at a standalone plugin's own directory (see [Linting code](#linting-code-with-eslint-plugins)). `~` is expanded. Defaults to the current working directory. |
| `LINT_SOURCE_DIR` | No | Absolute path to the project whose code is being linted, used to resolve `dsds_lint_by_path({ path })` and as ESLint's working dir. Plugins are still resolved from `LINT_RESOLVE_DIR`. `~` is expanded. Defaults to unset. |
| `LINT_UI_CODEMODS` | No | Opt in to the lint-time codemod pass. Off unless set to a truthy value. |
| `LINT_UI_CODEMOD_PRESET` | No | Name of a preset under `src/codemod-presets/` supplying every field below — currently `sanity-ui`. Unknown names fail loudly at startup. |
| `LINT_UI_CODEMOD_PACKAGE` | No | Package holding the jscodeshift transforms, resolved from `LINT_RESOLVE_DIR`. |
| `LINT_UI_CODEMOD_TRANSFORMS` | No | Comma-separated transform names. Every name given is attempted. |
| `LINT_UI_CODEMOD_TRANSFORM_PATH` | No | How the package exposes one transform as a module, with `<pkg>`/`<name>` placeholders, e.g. `<pkg>/transforms/latest/<name>`. Nothing resolves without it. |
| `LINT_UI_CODEMOD_FROM_PACKAGE` | No | Import source the transforms migrate away from. |
| `LINT_UI_CODEMOD_TO_PACKAGE` | No | Import source they migrate to. |
| `LINT_UI_CODEMOD_TODO_MARKER` | No | Marker in the package's "double check this" comments, rewritten into a JSX-safe form. Omit to skip that pass. |

### Pointing at your design system

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "/path/to/my-design-system.dsds.json"
      }
    }
  }
}
```

Multiple files:

```json
"DSDS_PATHS": "/path/to/components.dsds.json,/path/to/tokens.dsds.json"
```

### Loading intro files on startup

`DSDS_INTRO_PATHS` loads one or more DSDS files when the server starts. Each entity's content is injected into the MCP server instructions so agents see it before any tool call. It also registers a `dsds-intro` prompt that clients can retrieve on demand.

Use this for a top-level system overview, a getting-started guide, or any reference you want agents to have as immediate context — without them needing to call a tool first.

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "/path/to/my-design-system.dsds.json",
        "DSDS_INTRO_PATHS": "/path/to/overview.dsds.json, /path/to/agent-reference.dsds.json"
      }
    }
  }
}
```

Each path can point to any file already in `DSDS_PATHS`, or to a separate document not included in the main file set.

The server renders content from both `documentBlocks` and `agentDocumentBlocks` when building the instructions text. Entities with `agentDocumentBlocks` will have their agent-optimized guidelines and sections included directly.

`DSDS_INTRO_PATH` (singular) still works as a backward-compatible alias for a single path.

An inlined intro is rendered before the tool catalog, so the guide is the first
thing an agent reads.

### Research mode — `thorough` or `frugal`

`RESEARCH_MODE` sets how hard the server pushes an agent to economise on
lookups once an intro is inlined. It has no effect with a compact index, since
there is nothing inlined to economise against.

| Mode | Behaviour |
|---|---|
| `thorough` (default) | No spending guidance. The agent verifies each component against the docs before using it. |
| `frugal` | Adds a research budget to the instructions: use what the inlined guides state, prefer `dsds_get_document_block(identifier, "api")` over full agent context, and stop researching after roughly five lookups. |

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "/path/to/my-design-system.dsds.json",
        "DSDS_INTRO_PATHS": "/path/to/api-essentials.dsds.yaml",
        "RESEARCH_MODE": "frugal"
      }
    }
  }
}
```

Or in `dsds.config.mjs`:

```js
export default {
  paths: ['./my-design-system.dsds.yaml'],
  introPaths: ['./overview/api-essentials.dsds.yaml'],
  researchMode: 'frugal',
}
```

#### Which to pick

This is a trade, not an optimisation. Measured on a 5-iteration-per-arm agent
build task with Opus, identical documentation in both modes:

| Mode | Lookups / iteration | Tokens / iteration | Type errors (5 iterations) |
|---|---:|---:|---:|
| `thorough` | ~13 | ~199,000 | 2–5 |
| `frugal` | ~4.6 | ~145,000 | ~23 |

Roughly 54,000 tokens per iteration buys about a 5x reduction in type errors.
Both modes completed every build; the difference is how much repair work the
agent needed on the way.

`thorough` is the default. An agent working unattended costs more in a failed
build and a debugging session than it does in tokens. Choose `frugal` when a
human is reviewing the output anyway, when the task is small enough that the
API surface is already familiar, or when a token budget is the binding
constraint.

One caveat worth stating: inlining a guide does **not** by itself reduce
lookups. Six attempts at that — expanding the guide, moving it above the tool
catalog, adding an explicit exemption from the lookup rule — left lookups
unchanged at ~13. Only the budget in `frugal` moved them, and it moved the
error count with them. Knowledge tells an agent what is true; a budget tells it
when to stop asking.

### Referencing tokens in documentation text

Reference a token the way DSDS does: its token entry's `id` in braces — `{space-3}`, `{color.action.primary}` — anywhere in a statement, description or freeform body. A reference names a documented `kind: token` entry, not a raw DTCG key, so a DTCG token no entry documents can't be referenced. The server serves it as "`space-3` (12px)", reading the value through the entry's `source`, so the value is never copied into the docs. Code spans, fenced blocks, and braces after `=` or `$` are left alone. `dsds doctor` fails on a reference that names no token and warns on pixel values in prose that duplicate one.

### Linting code with ESLint plugins

Two tools run ESLint against your code using plugins installed in your project. Both auto-apply fixable violations and return the corrected code alongside any remaining violations that need manual edits — letting an agent validate and fix component code against your design system's lint rules before finishing a task. Neither tool saves, creates, or modifies files (the harness-only `apply` flag is the sole exception):

- **`dsds_lint_by_path`** — lint files already written to disk, by path. Reads from disk; a missing path returns an error explaining the tool does not create files. This is the preferred tool.
- **`dsds_lint_inline`** — lint a source string in memory (read-only). Nothing is persisted; the result reports how many characters were checked and confirms no file was touched. Use only when the file is not yet on disk.

Splitting these two modes into separate tools removes an ambiguity: there is no single call where "a path and inline source together" is coherent, so a lint call can never be mistaken for a save.

**Prerequisites:**

1. Install `eslint` (v9 or later) in your project:
   ```bash
   npm install -D eslint
   ```
2. Install the ESLint plugin(s) you want to run:
   ```bash
   npm install -D eslint-plugin-your-design-system
   ```

**Configuration:**

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "/path/to/my-design-system.dsds.json",
        "LINT_PLUGINS": "eslint-plugin-your-design-system",
        "LINT_RESOLVE_DIR": "/path/to/your/project"
      }
    }
  }
}
```

Multiple plugins:

```json
"LINT_PLUGINS": "eslint-plugin-your-design-system,eslint-plugin-react"
```

**How plugin resolution works:**

Each name in `LINT_PLUGINS` is resolved with Node's normal module resolution, anchored at `LINT_RESOLVE_DIR` (it defaults to the current working directory). In other words, the MCP does the equivalent of `require("<plugin>")` *from* `LINT_RESOLVE_DIR` — so the plugin must be resolvable from there. **Do not install plugins into the dsds-mcp install directory** — when run via `npx`, that directory is transient, and for a clone it would mix your design-system config into the server's own dependencies. Point `LINT_RESOLVE_DIR` at a directory you own instead. You have three options:

1. **Plugin installed in your app (most common).** Set `LINT_RESOLVE_DIR` to the project that has the plugin in its `node_modules/` (the dir containing `package.json`):
   ```json
   "LINT_RESOLVE_DIR": "/path/to/your/app"
   ```

2. **A standalone plugin package, resolved from its own directory.** If your plugin is its own repo (not a dependency of any app), point `LINT_RESOLVE_DIR` at the plugin directory itself and let it resolve by name via a [package self-reference](https://nodejs.org/api/packages.html#self-referencing-a-package-using-its-name). This requires the plugin's `package.json` to have an `exports` field — add one if it only has `main`:
   ```jsonc
   // eslint-plugin-your-design-system/package.json
   {
     "name": "eslint-plugin-your-design-system",
     "main": "index.js",
     "exports": "./index.js"
   }
   ```
   ```json
   "LINT_RESOLVE_DIR": "/path/to/eslint-plugin-your-design-system"
   ```
   Without the `exports` field, Node cannot self-reference the package and resolution fails with `Cannot find module 'eslint-plugin-your-design-system'`.

3. **A linked plugin.** Run `npm link` in the plugin repo and `npm link eslint-plugin-your-design-system` in a project, then point `LINT_RESOLVE_DIR` at that project.

> The plugins only need to be **resolvable** from `LINT_RESOLVE_DIR` — they do not have to be a declared dependency. `LINT_SOURCE_DIR` (if set by the host) governs where the *code being linted* lives; plugins are always resolved from `LINT_RESOLVE_DIR`.

**How the rules are chosen:**

The MCP uses each plugin's `configs.recommended` ruleset if it exports one. If the plugin has no recommended config, all rules are enabled at `warn` level. No `eslint.config.js` from the filesystem is read — the MCP constructs the config purely from what's configured here.

**Usage by an agent:**

Once files are written to disk, lint them by path — pass every file in one call:

```
dsds_lint_by_path(files=[
  { path: "src/Card.tsx" },
  { path: "src/App.tsx" }
])
```

To lint a source string that is not yet on disk (read-only, nothing persisted):

```
dsds_lint_inline(code="<jsx string>", filename="Component.tsx")
```

The `filename` parameter drives parser inference (`.tsx` vs `.js`, etc.). For `dsds_lint_inline` it defaults to `Component.tsx`; for `dsds_lint_by_path` it defaults to the path.

When fixes are applied, the tool returns the corrected code directly — copy it back into your files. Remaining violations (those without an autofix) are listed after the corrected code.

### Checking package exports

`dsds_check_exports` verifies that specific components are actually exported from their packages before your agent imports them. This catches the common case where docs describe a component as `draft` (not yet shipped) and the agent tries to import it anyway.

**Configuration:**

```json
{
  "mcpServers": {
    "dsds": {
      "command": "npx",
      "args": ["dsds-mcp"],
      "env": {
        "DSDS_PATHS": "/path/to/my-design-system.dsds.json",
        "PACKAGE_EXPORT_PATHS": "@your-org/ui=/path/to/your-ui/packages/ui"
      }
    }
  }
}
```

Multiple packages (comma-separated):

```json
"PACKAGE_EXPORT_PATHS": "@your-org/ui=/path/to/your-ui/packages/ui,@your-org/icons=/path/to/your-icons"
```

Each path should point to the package root (the directory containing `package.json`). The tool reads `dist/index.d.ts` if present, or falls back to `src/index.ts`.

**Usage by an agent:**

```
dsds_check_exports(components=["Box", "TextInput", "Badge"])
```

Returns:
```
✓ Box — exported from `@your-org/ui`
✗ TextInput — not found in `@your-org/ui`
✓ Badge — exported from `@your-org/icons`
```

---

### Where to put this config

- **Claude Desktop** — `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS)
- **Cursor** — `.cursor/mcp.json` in your project root, or `~/.cursor/mcp.json` globally

---

## Tools

### Spec tools — always available, no configuration needed

These help a team author DSDS-compliant documentation.

| Tool | Description |
|------|-------------|
| `dsds_context_brief` | **Start here.** A structured briefing for the current use case — `"author"` (documenting a design system), `"build"` (implementing UI with it), or `"ask"` (answering a question about how to use it). Call this before any other tool. |
| `dsds_spec_overview` | Overview of DSDS: entity types, structure, and authoring workflow |
| `dsds_spec_entity_schema` | Full field definitions for a given entity kind (`component`, `token`, `theme`, etc.) |
| `dsds_spec_document_blocks` | Document block types valid for an entity kind, with descriptions |
| `dsds_spec_scaffold` | Minimal valid DSDS JSON template for an entity kind. Use `kind="system"` for a multi-entity document |
| `dsds_validate` | Validate a DSDS document with the spec's reference validator. Returns errors, warnings and documentation suggestions, each with its rule id |
| `dsds_style_check` | Check a document against the authoring style guide. Returns it in field order, from the spec's `dsds-format` (comments kept), and flags sections, guideline items and entries out of reading order (`DSDS-18`, `DSDS-19`, `DSDS-21`). Advisory only — never changes what `dsds_validate` says |

**Authoring workflow:**
```
dsds_context_brief(useCase="author") → dsds_spec_entity_schema → dsds_spec_scaffold → dsds_spec_document_blocks → dsds_validate → dsds_style_check
```

### Design system tools — require `DSDS_PATHS`

These let agents query an existing DSDS document.

| Tool | Description |
|------|-------------|
| `dsds_context_brief` | **Start here.** Use `useCase="build"` to get a briefing that includes what entities are loaded and how to query them. |
| `dsds_list_entities` | List all entities with identifier, kind, status, and summary |
| `dsds_search_entities` | Filter entities by kind, status, tags, or a text query |
| `dsds_get_entity` | Full documentation for an entity by identifier or name. Returns all `documentBlocks` and `agentDocumentBlocks`. |
| `dsds_get_document_block` | One specific block (e.g. `api`, `accessibility`) from an entity — faster than fetching the full entity |
| `dsds_get_agent_context` | Agent-optimized view of an entity. Leads with an **Allowed prop values** block — every closed value set (tones, numeric scales, booleans) as hard constraints, resolved from `schema.enum` → `values` → the `type` string. Then renders content from both `agentDocumentBlocks` and `documentBlocks` (guidelines, use cases, props, sections — minus verbose accessibility and import blocks). The primary tool for understanding how to use a component. |
| `dsds_get_tokens` | Token names and values, read from the DTCG `.tokens.json` files the corpus references through each token entry's `source`. Look up by `names` (`space-3`, `--radius-2`), `group` (`space`, `typography`, `heading`, `blue`) or `query`. Each row gives the CSS custom property the package's CSS declares, the value, and the entry's description. No configuration: a file the docs stop referencing stops being served. CLI: `dsds tokens`. |

| `dsds_build_component` | Interactive wizard for implementing a documented component: `step:"start"` lists every prop with its allowed values; `step:"finalize"` with an `answers` map returns type-valid JSX (numeric values braced, strings quoted, enum values validated). Value sets resolve `schema.enum` → `values` → `type` string, so systems documented either way get full options. Returns reference JSX only — it does not write files. |
| `dsds_author_component_doc` | Guided wizard that authors a DSDS component-documentation JSON entity from scratch — no schema knowledge needed. |

**Query workflow:**
```
dsds_context_brief(useCase="build") → dsds_list_entities → dsds_search_entities → dsds_get_agent_context or dsds_get_entity
```

**Answer workflow** (answering a question about using the design system):
```
dsds_context_brief(useCase="ask") → dsds_search_entities → dsds_get_agent_context → grounded, cited answer
```

### Lint tools — require `LINT_PLUGINS`

| Tool | Description |
|------|-------------|
| `dsds_lint_by_path` | Lint one or more files already on disk, by path, using the configured ESLint plugins. Auto-applies fixable violations and returns the corrected code; a missing path errors (it never creates the file). Pass all files in a single `files` array. Does not save, create, or modify files. |
| `dsds_lint_inline` | Lint a source string in memory (read-only). Returns findings and corrected code; nothing is read from or written to disk. Use `dsds_lint_by_path` once the file exists. |

### Export check — requires `PACKAGE_EXPORT_PATHS`

| Tool | Description |
|------|-------------|
| `dsds_check_exports` | Verify that specific components are actually exported from their packages. Returns a pass/fail for each name across all configured packages. Use before importing a component to catch `draft`-status components that are not yet shipped. |

### Feedback

| Tool | Description |
|------|-------------|
| `dsds_feedback` | Submit a session rating (1–5) and notes on what worked or was confusing. Call this at the end of any session where you used DSDS tools. Written to `DSDS_FEEDBACK_DIR`. |

---

## Codemod presets

The lint tools can run jscodeshift codemods before ESLint, moving components from an old package to a new one. The runner is generic: which transforms to run, how the package lays out its transform modules, and what its TODO comments look like are all configuration.

Design-system-specific knowledge lives in `src/codemod-presets/` as data, selected by name:

```
LINT_UI_CODEMODS=1
LINT_UI_CODEMOD_PRESET=sanity-ui
```

A preset supplies the package, the from/to import sources, the transform-module template, the vetted transform list, and the TODO marker. Every field is a default — an explicit `LINT_UI_CODEMOD_*` variable always wins, so a preset is a starting point rather than a lock-in. Configure the fields individually and no preset is needed at all.

Adding a design system means adding one file beside `sanity-ui.js` and registering it in that directory's `index.js`. Nothing in the runner, the config loader, or the tools changes.

A preset is also where a transform gets *excluded*, with the reason recorded beside it. `sanity-ui` leaves out `card` and `label` because both were verified to produce wrong output, and that finding is worth keeping where the next reader will see it. The runner itself no longer vets anything: before 0.20.1 it filtered the caller's transform list against a hardcoded nine-name `@sanity/ui` allowlist, so any other design system could configure the pass completely and still silently get zero transforms.

## DSDS file format

DSDS files are JSON documents. Every file needs `dsdsVersion` and either an `entity` (single entity) or `entityGroups` array (named groups of entities).

**Single entity:**
```json
{
  "$schema": "https://designsystemdocspec.org/v0.20.0/dsds.bundled.schema.json",
  "dsdsVersion": "0.20.0",
  "entity": {
    "kind": "component",
    "identifier": "button",
    "name": "Button",
    "description": "Triggers an action or event when activated.",
    "metadata": { "status": "stable" },
    "documentBlocks": [],
    "agentDocumentBlocks": []
  }
}
```

**Multi-entity:**
```json
{
  "$schema": "https://designsystemdocspec.org/v0.20.0/dsds.bundled.schema.json",
  "dsdsVersion": "0.20.0",
  "systemInfo": { "systemName": "My Design System" },
  "entityGroups": [
    { "$ref": "./components/button.dsds.json#/entity" },
    { "$ref": "./foundations/spacing.dsds.json#/entity" }
  ]
}
```

Use `dsds_spec_scaffold` to generate ready-to-fill templates, and `dsds_validate` to check them. Full spec: [designsystemdocspec.org](https://designsystemdocspec.org).

### `agentDocumentBlocks`

Every entity supports an optional `agentDocumentBlocks` array alongside `documentBlocks`. Both arrays accept the same block kinds. `agentDocumentBlocks` is never rendered for human readers — it exists solely for agent (LLM) consumption.

Use it to add generation constraints, anti-patterns, and disambiguation notes without adding noise to human-facing docs. `dsds_get_agent_context` renders content from both arrays; `dsds_get_entity` returns both arrays in raw JSON.

---

## Architecture

Everything this server advertises comes from `src/surface.js`. `createSurface()`
returns all four MCP capability groups as one object, and `src/server.js` is a
thin envelope of protocol handlers over it:

```
                    src/surface.js
       ┌────────────┬───────┴───────┬──────────────────┐
   registry.js   prompts.js     resources.js    instructions.js
   tools +       prompt         dsds://entity/  the briefing sent
   dispatch      catalog        resources       on connect
       └────────────┴───────┬───────┴──────────────────┘
                ┌───────────┴───────────┐
          src/server.js            dsds-cli
          MCP transport            shell transport
          + watcher                one-shot, no watcher
```

The [dsds CLI](../cli) builds the same surface, which is why `dsds prompt`,
`dsds resource`, and `dsds instructions` serve exactly what an MCP client
receives. Put logic in the surface, not in a transport: anything defined in
`server.js` is, by construction, unreachable from a shell.

## Development

```bash
npm install
npm test             # run tests once
npm run test:watch   # watch mode
npm run dev          # run the server directly (reads env vars from shell)
npm run update-schema  # fetch the latest published DSDS schema from designsystemdocspec.org
npm run logs         # view usage logs chronologically
npm run logs:top     # rank entries, sections, tools, errors and lint rules
```

The server records usage to `logs/YYYY-MM-DD.jsonl`:

- **Every tool call** — `{ type: "tool", tool, ok, durationMs }`
- **Content access** — any tool that serves an entry's content writes a
  `{ type: "access", tool, identifier, name, entityKind, sections, parts, … }` entry
- **Lint runs** — the lint tools write a detailed `{ type: "lint", … }` entry with per-file violations

### Content-access records

A `tool` record says a tool ran. An `access` record says what came back — which
entry, and which parts of it:

```json
{
  "type": "access", "tool": "dsds_get_agent_context",
  "identifier": "card", "name": "Card", "entityKind": "component",
  "mode": "compact",
  "sections": ["guidelines#When to use", "guidelines@agent"],
  "sectionCount": 2, "omitted": 2,
  "parts": ["traits", "api", "relationships"],
  "chars": 15651
}
```

| Field | Meaning |
| --- | --- |
| `identifier` / `name` | The resolved entry. `requested` appears only when the caller's input differed. |
| `sections` | Sections the response **carried**, labelled `kind`, `kind#Title`, `kind@audience`. `for: all` gets no `@` suffix, so an `@agent` always means something. |
| `parts` | Generated views the entry does not declare — `traits`, `combos`, `api`, `imports`, `relationships`, `code`. |
| `omitted` | Sections deliberately withheld, ex: human-only sections in a compact call. |
| `mode` | The view served, ex: `compact` / `verbose`. |
| `chars` | Response size — the cheapest proxy for context spend. |

Handlers never write logs. A handler attaches an `access` descriptor
(`accessRecord` in `src/logger.js`) to its result and `dispatch` writes it, then
strips the key before the result reaches the transport. One write site, both
the MCP server and the CLI, no I/O in a render path.

Instrumented: `dsds_get_agent_context`, `dsds_get_entity`,
`dsds_get_document_block`, `dsds_get_chunk`, `dsds_get_variants`,
`dsds_get_examples`, `dsds_get_skill`, `dsds_build_component` (`start` only).
A failed lookup writes nothing — no
content was served.

`type: "chunk"` is the pre-0.5 name for what `access` now covers; both readers
still accept it.

Read them back with `npm run logs`. Pass options after `--`:

```bash
npm run logs                      # last 7 days: lint + access detail, plus summaries
npm run logs -- --summary         # totals only, no per-entry detail
npm run logs -- --type tool       # per-call tool log + tool-usage breakdown
npm run logs -- --type lint       # only lint entries (or --type chunk)
npm run logs -- --days 30         # last 30 days
npm run logs -- --date 2026-06-18 # a single day
```

Tool calls always feed the **Tool usage** summary (counts and error totals per tool). They're omitted from the per-entry view in the combined `--type all` mode — where they'd duplicate the chunk/lint detail — but shown per call under `--type tool`.

For rankings rather than a timeline, use `npm run logs:top`. It reads the MCP
log dir, the pre-0.4 repo-root `logs/`, and `$DSDS_LOGS_DIR` together:

```bash
npm run logs:top                                # all six rankings
npm run logs:top -- --section kinds             # access grouped by entity kind
npm run logs:top -- --section sections          # which parts of which entries
npm run logs:top -- --section sections --entry card
npm run logs:top -- --section entries --kind component
npm run logs:top -- --section entries --top 0   # every entry, no cutoff
npm run logs:top -- --days 30 --json            # machine-readable
```

Both readers group content access by `entityKind` first, because a component,
a chunk and a guide are not comparable as a single ranked list. Records written
before 0.5 carry no `entityKind`; only `dsds_get_chunk` recorded an identifier
then, so those are shown as `chunk †` with the inference marked rather than
asserted.

The spec is vendored at `src/spec/dsds-<version>/` (its `schema/` plus the reference validator and resolver in `scripts/`). Re-vendor a release from a checkout of the spec repo with `npm run update-schema -- <path-to-spec-checkout>`. That copies the schema, scripts, skills and conformance fixtures, and sets `BUNDLED_VERSION` in `src/spec/version.js`. Remove the previous `src/spec/dsds-<old>/` and `tests/fixtures/conformance-<old>/` by hand, then run `npm test`. The server loads the vendored schema once at startup, so restart it after updating.

---

## License

Licensed under the [Apache License 2.0](./LICENSE). The bundled DSDS schema is also
Apache-2.0; see [NOTICE](./NOTICE) for attribution.
