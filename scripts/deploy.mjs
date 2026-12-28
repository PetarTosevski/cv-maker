// Deploys the backend to Convex and the web app to Vercel, in that order.
//
//   pnpm deploy:prod          deploy
//   pnpm deploy:prod --check  only say whether a deploy would be allowed
//
// Refuses unless the commit is pushed, CI passed on it and the deployment has
// its settings. The web app is built here and only the build is uploaded, so
// nothing else in this folder (such as /private/) leaves the machine.
import { execFileSync } from "node:child_process";
import console from "node:console";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

const BACKEND = "packages/backend";
/** The production deployment of the Convex project `cv-maker` (Europe, Ireland). */
const DEPLOYMENT = "loyal-weasel-291";
const REQUIRED = [
  "ANTHROPIC_API_KEY",
  "AUTH_RESEND_KEY",
  "JWKS",
  "JWT_PRIVATE_KEY",
  "MAIL_FROM",
  "SITE_URL",
];
/** Only ever read on a local backend, so it has no business on a real one. */
const FORBIDDEN = ["TEST_SIGN_IN_SECRET"];

const read = (command, args, cwd) =>
  execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: "inherit" });

function refuse(reason) {
  console.error(`Not deploying: ${reason}`);
  process.exit(1);
}

function checkCommit() {
  if (read("git", ["status", "--porcelain"]).trim()) refuse("there are uncommitted changes.");
  const commit = read("git", ["rev-parse", "HEAD"]).trim();
  read("git", ["fetch", "--quiet", "origin", "master"]);
  if (read("git", ["rev-parse", "origin/master"]).trim() !== commit) {
    refuse("this commit is not the pushed master.");
  }
  const runs = JSON.parse(
    read("gh", [
      "run",
      "list",
      "--workflow",
      "CI",
      "--commit",
      commit,
      "--json",
      "status,conclusion",
    ]),
  );
  if (runs.length === 0) refuse("CI has not run on this commit.");
  if (runs.some((ci) => ci.status !== "completed")) refuse("CI is still running on this commit.");
  if (runs[0].conclusion !== "success") refuse("CI failed on this commit.");
  return commit;
}

function checkSettings() {
  // The list shows `NAME=value`, or only the name when an agent runs it.
  const names = read("npx", ["convex", "env", "list", "--deployment", DEPLOYMENT], BACKEND)
    .split("\n")
    .map((line) => line.split("=")[0].trim());
  const missing = REQUIRED.filter((name) => !names.includes(name));
  if (missing.length > 0) refuse(`the deployment has no ${missing.join(", ")}.`);
  const forbidden = FORBIDDEN.filter((name) => names.includes(name));
  if (forbidden.length > 0) refuse(`the deployment must not have ${forbidden.join(", ")}.`);
}

function deployBackend(commit) {
  // The backend folder's own .env.local points at the local backend, so the
  // target is named in a file that overrides it.
  const folder = mkdtempSync(join(tmpdir(), "cv-deploy-"));
  const target = join(folder, "target.env");
  try {
    writeFileSync(target, `CONVEX_DEPLOYMENT=prod:${DEPLOYMENT}\n`);
    run("npx", ["convex", "deploy", "--env-file", target, "--message", commit], BACKEND);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function deployWeb() {
  run("vercel", ["pull", "--yes", "--environment", "production"]);
  run("vercel", ["build", "--prod"]);
  run("vercel", ["deploy", "--prebuilt", "--prod"]);
}

const commit = checkCommit();
checkSettings();
if (process.argv.includes("--check")) {
  console.log(`Ready to deploy ${commit.slice(0, 7)}.`);
} else {
  deployBackend(commit);
  deployWeb();
}
