# gdk-publish2github-tzk

Standalone Codex skill project for safely publishing a local Git repository to a confirmed GitHub repository.

The skill entry point is [SKILL.md](./SKILL.md). Supporting workflow instructions live in [references/](./references), and the optional agent preset lives in [agents/openai.yaml](./agents/openai.yaml).

## Project Layout

```text
gdk-publish2github-tzk/
  SKILL.md
  agents/
    openai.yaml
  references/
    01-target-confirmation.md
    02-environment-readiness.md
    03-preflight-safety.md
    04-publish-execution.md
    05-post-publish-verification.md
  scripts/
    check-skill.mjs
  .env.example
  .gitignore
  package.json
```

## Setup

```powershell
npm install
npm run validate
```

There are no runtime npm dependencies. The validation script checks the skill metadata, required files, local Markdown links, expected project variables, and accidental source-project references.

## Scripts

- `npm run validate`: validate the skill project structure.
- `npm run lint`: alias for validation.
- `npm test`: alias for validation.
- `npm run build`: alias for validation because this is a documentation-driven Codex skill project.
- `npm start`: print a validation summary.

## Configuration

The canonical skill settings are in the project variables block inside [SKILL.md](./SKILL.md):

```yaml
GITHUB_ACCOUNT: "kisaraki"
GITHUB_REPOSITORY: "gdk-publish2github-tzk"
DEFAULT_BRANCH: "main"
REMOTE_NAME: "origin"
```

Update that block when this skill should target a different repository. `.env.example` is only a local reference; the skill reads its canonical defaults from `SKILL.md`.

## External Tools

Using the skill to publish a repository still depends on external command-line tools available in the target environment:

- Git
- GitHub CLI (`gh`) for repository identity checks, PR creation, and post-push verification
- Node.js only for this project's local validation script

No Git remote is configured by default after project initialization.
