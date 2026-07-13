import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const summaryMode = process.argv.includes("--summary");
const sourceProjectName = ["classroom", "lab", "tzk"].join("-");

const requiredFiles = [
  "SKILL.md",
  "README.md",
  "package.json",
  ".gitignore",
  ".env.example",
  "agents/openai.yaml",
  "references/01-target-confirmation.md",
  "references/02-environment-readiness.md",
  "references/03-preflight-safety.md",
  "references/04-publish-execution.md",
  "references/05-post-publish-verification.md",
];

const errors = [];

async function exists(relativePath) {
  try {
    await stat(path.join(root, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function readText(relativePath) {
  return readFile(path.join(root, relativePath), "utf8");
}

async function walk(dir = root) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(root, fullPath).replaceAll(path.sep, "/");

    if (entry.isDirectory()) {
      if ([".git", "node_modules"].includes(entry.name)) {
        continue;
      }
      files.push(...await walk(fullPath));
    } else if (entry.isFile()) {
      files.push(relativePath);
    }
  }

  return files;
}

function fail(message) {
  errors.push(message);
}

function checkIncludes(text, needle, label) {
  if (!text.includes(needle)) {
    fail(`${label} is missing: ${needle}`);
  }
}

function extractMarkdownLinks(text) {
  const links = [];
  const linkPattern = /\[[^\]]*]\(([^)]+)\)/g;
  let match;

  while ((match = linkPattern.exec(text)) !== null) {
    const rawTarget = match[1].trim();
    const target = rawTarget.split("#")[0];

    if (
      !target ||
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("mailto:") ||
      target.startsWith("#")
    ) {
      continue;
    }

    links.push(target);
  }

  return links;
}

for (const file of requiredFiles) {
  if (!await exists(file)) {
    fail(`Required file missing: ${file}`);
  }
}

const packageJson = JSON.parse(await readText("package.json"));
if (packageJson.name !== "gdk-publish2github-tzk") {
  fail("package.json name must be gdk-publish2github-tzk");
}

for (const scriptName of ["validate", "lint", "test", "build", "start"]) {
  if (!packageJson.scripts?.[scriptName]) {
    fail(`package.json missing script: ${scriptName}`);
  }
}

const skill = await readText("SKILL.md");
checkIncludes(skill, "name: publish-to-github", "SKILL.md frontmatter");
checkIncludes(skill, 'GITHUB_REPOSITORY: "gdk-publish2github-tzk"', "SKILL.md project variables");
checkIncludes(skill, 'GITHUB_ACCOUNT: "kisaraki"', "SKILL.md project variables");

const agentPreset = await readText("agents/openai.yaml");
checkIncludes(agentPreset, "$publish-to-github", "agents/openai.yaml");

const envExample = await readText(".env.example");
checkIncludes(envExample, "GITHUB_REPOSITORY=gdk-publish2github-tzk", ".env.example");

const files = await walk();
const sourceProjectReferences = [];
for (const file of files) {
  if (!/\.(md|json|yaml|yml|mjs|example|gitignore)$/i.test(file) && file !== ".env.example") {
    continue;
  }

  const text = await readText(file);
  if (text.includes(sourceProjectName)) {
    sourceProjectReferences.push(file);
  }

  if (file.endsWith(".md")) {
    for (const target of extractMarkdownLinks(text)) {
      const absoluteTarget = path.resolve(root, path.dirname(file), target);
      if (!absoluteTarget.startsWith(root)) {
        fail(`Markdown link escapes project root in ${file}: ${target}`);
      } else {
        try {
          await stat(absoluteTarget);
        } catch {
          fail(`Broken Markdown link in ${file}: ${target}`);
        }
      }
    }
  }
}

if (sourceProjectReferences.length > 0) {
  fail(`Unexpected source project reference found in: ${sourceProjectReferences.join(", ")}`);
}

if (errors.length > 0) {
  console.error("gdk-publish2github-tzk validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("gdk-publish2github-tzk validation passed.");

if (summaryMode) {
  console.log("");
  console.log("Required files:");
  for (const file of requiredFiles) {
    console.log(`- ${file}`);
  }
}
