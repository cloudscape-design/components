# AGENTS.md

React component library for [Cloudscape Design System](https://cloudscape.design/) — an open source design system for building accessible, inclusive web experiences at scale.

## Getting Started

See [docs/SETUP.md](docs/SETUP.md) for setup, building, and running locally.

## Docs Index

See [docs/CLOUDSCAPE_COMPONENTS_GUIDE.md](docs/CLOUDSCAPE_COMPONENTS_GUIDE.md) for guides on component conventions, styling, writing tests, and more.
For running tests and configs, see [docs/RUNNING_TESTS.md](docs/RUNNING_TESTS.md).

## Agent skills

Task skills live in [.agents/skills/](.agents/skills/) ([Agent Skills](https://agentskills.io/specification) format). `.claude/skills` and `.kiro/skills` link to the same folder. If your tool doesn't load skills, read the `SKILL.md` that matches the task:

- [contributing-design-tokens](.agents/skills/contributing-design-tokens/SKILL.md): adding, publishing or making design tokens themeable.

## Coding conventions

Conventions for writing and reviewing code in this repo live in
[.github/copilot-instructions.md](.github/copilot-instructions.md) (repo-wide) and
[.github/instructions/](.github/instructions/) (file-scoped: component structure & public API, tests,
SCSS, dev pages, test-utils). Tools that support these files apply them automatically; they also serve as
the review bar for hand-written code. Follow them when writing or changing code here.

## Conventions to watch

- **PR titles: `type: subject`, no scope.** The PR-title lint (`cloudscape-design/actions/.github/workflows/lint-pr.yml`) allows exactly these types: `chore`, `feat`, `fix`, `refactor`, `test`, `revert`. The title must start with `type:` followed by the subject (for example `feat: Add multi-column sort`). Scope parentheses are not supported (`feat(table): …` fails the check), and other Conventional Commits types such as `docs` or `style` are not allowed — use `chore:` for documentation and tooling changes. Only the PR title is checked; individual commit messages are not.
