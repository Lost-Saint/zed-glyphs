# Glyph for Zed

Glyph packages the upstream [Symbols](https://github.com/miguelsolorio/vscode-symbols)
file and folder artwork as native Zed icon themes. The repository ships Glyph Dark and Glyph
Light. Users install the checked-in extension directly. Bun and the generator are maintainer tools,
not runtime dependencies.

## What makes Glyph special?

### 1. Open at the core

Glyph is open and reproducible. The repository pins the exact upstream source and includes the code
that produces every generated artifact. Users should be able to inspect, reproduce, and fork it.

### 2. Performance without compromise

Glyph is a native Zed icon theme with no runtime dependencies. Account for extension size,
generated theme size, and editor performance in every change.

## A note from Lost Saint

I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity
because it already exists or introduce machinery because it looks impressive. Understand the real
constraint, then choose the smallest model that makes the correct behavior unsurprising.

Channel both "measure twice, cut once" and "yagni." Fight scope creep. Honor the developer's intent
in a minimal and realistic fashion. These instructions are good defaults. Explicit developer
direction wins when it conflicts with them.

## Generated files and upstream updates

- `bun run build` regenerates the theme and referenced SVGs from the commit in `upstream.json`.
- `bun run build:check` verifies generated files without rewriting them.
- `bun run update:icons` is the deliberate networked operation. It resolves upstream `HEAD`, updates
  `upstream.json`, and regenerates the artifacts. Run it only when the task is an upstream update.
- `.cache/symbols` is a disposable, gitignored checkout used by the generator. The generator refuses
  to proceed when it contains local changes. Inspect those changes and preserve them unless the
  developer authorizes their removal.
- Keep the upstream copyright and permission notice in `LICENSE.md`.
- An upstream update is complete only after the pinned commit, license, and full generated diff have
  been reviewed. Every generated change must be explained by the new pin or an intentional generator
  change.

## Cover every output

Converter behavior can differ across related outputs. Before calling a converter change complete,
account for every applicable case:

- Glyph Dark and Glyph Light, including inherited base mappings and light-only overrides.
- File names, file suffixes, folder names, and default icons.
- Collapsed and expanded folder states.
- Zed's case-sensitive matching and the safe aliases added for upstream mappings.
- Generated JSON and every referenced SVG under `icon_themes/` and `icons/`.

Add a focused test for each changed behavior. The test should assert an observable conversion or
validation result, not restate the implementation.

## Verifying changes

Install dependencies with `bun install --frozen-lockfile`.

Use the smallest proof that covers the change while iterating:

- `bun test <test-file>` for focused converter or validation behavior.
- `bun run check` for Biome formatting and linting.
- `bun run typecheck` for TypeScript.
- `bun run build:check` when generator code, manifests, upstream metadata, themes, or icons may have
  changed.

Before finishing a code, manifest, or generated-artifact change, run the same checks as CI:

```sh
bun run check
bun run typecheck
bun test
bun run build:check
```

This project has no web app to exercise. Open Zed for visual verification only when the developer
explicitly asks for it.

## How it works

`src/generate-icon-theme.ts` owns the filesystem and Git boundary. It validates local metadata,
checks out the pinned Symbols commit in the cache, converts the VS Code theme, validates the result
against Zed's schema, and then writes or checks the committed artifacts. Validation happens before
writes so bad metadata cannot produce a partial build.

`src/symbols-theme-converter.ts` is the pure conversion layer. It combines base and light mappings,
adds safe casing aliases for Zed's case-sensitive matching, resolves folder states, and rejects
missing definitions or paths outside the bundled SVG tree.

## Where code lives

- `src/generate-icon-theme.ts` contains the build, update, and check CLI plus filesystem and Git
  operations.
- `src/input-validation.ts` validates upstream data and project manifests at runtime.
- `src/symbols-theme-converter.ts` converts Symbols themes to Zed themes.
- `src/language-associations.ts` lists the filenames and extensions that stand in for upstream's
  VS Code language mappings.
- `src/types/` contains the input and output data shapes.
- `schemas/icon-theme.json` is the vendored Zed output schema used during generation.
- `upstream.json` records the exact Symbols repository and commit.
- `extension.toml` and `package.json` contain extension metadata. Their versions must match.
- `icon_themes/` and `icons/` are the generated, committed extension payload.

## Documentation and work artifacts

- Most code changes do not need documentation. Types, tests, and code record implementation details.
- Update `README.md` when installation or maintainer workflows change, or when existing guidance
  becomes inaccurate.
- Keep local implementation reasoning in a nearby code comment. Comments describe why or how a
  function is used, not each line of behavior.
- Rewrite or remove stale guidance instead of appending a second account.
- Keep implementation plans, research notes, cache contents, screenshots, and agent scratch files
  outside commits.

## Pull requests

- Create a pull request only when the developer explicitly asks.
- Keep one concern per change. If a description needs "also," split the work.
- Use conventional, plain-language titles when requested.
- Describe the problem and the fix. Do not narrate every edited file.

## Taste

- Put complexity at the adapter boundary and keep conversion logic pure.
- Prefer inferred types. Avoid `any`.
- Preserve upstream artwork and mappings unless the task explicitly requires a compatibility repair.
- Ask for developer approval when a task requires breaking a rule in this file.
