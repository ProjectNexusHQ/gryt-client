import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { embeddedPackageDir, embeddedSuperprojectRoot } from "./lib/embedded-server-paths.ts";

const clientDir = fileURLToPath(new URL("../", import.meta.url));
const packages = ["server", "sfu", "image-worker"];
const attached = existsSync(join(clientDir, "..", "server")) || embeddedSuperprojectRoot(clientDir) !== null;
for (const name of packages) {
  const found = embeddedPackageDir(clientDir, name);
  if (attached) assert.ok(existsSync(found), "Could not resolve " + name + " from " + clientDir + " at " + found);
  else assert.equal(found, join(clientDir, "..", name));
}

const fixture = mkdtempSync(join(tmpdir(), "gryt-embedded-paths-"));
try {
  const client = join(fixture, "client-worktree");
  const umbrella = join(fixture, "umbrella");
  const standaloneGit = join(fixture, "standalone-client", ".git", "worktrees", "review");
  const submoduleGit = join(umbrella, ".git", "modules", "packages", "client");
  const worktreeSubmoduleGit = join(umbrella, ".git", "worktrees", "review", "modules", "packages", "client");
  const pointer = join(client, ".git");
  mkdirSync(client);

  writeFileSync(pointer, "gitdir: " + standaloneGit);
  assert.equal(embeddedSuperprojectRoot(client), null);
  assert.equal(embeddedPackageDir(client, "server"), join(fixture, "server"));

  for (const name of packages) mkdirSync(join(umbrella, "packages", name), { recursive: true });
  for (const metadata of [relative(client, submoduleGit), worktreeSubmoduleGit]) {
    writeFileSync(pointer, "gitdir: " + metadata);
    assert.equal(embeddedSuperprojectRoot(client), umbrella);
    for (const name of packages) assert.equal(embeddedPackageDir(client, name), join(umbrella, "packages", name));
  }

  mkdirSync(join(fixture, "server"));
  assert.equal(embeddedPackageDir(client, "server"), join(fixture, "server"));
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
console.log("Embedded server paths passed for standalone, sibling and submodule worktrees.");
