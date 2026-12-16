import { existsSync, readFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";

export function embeddedSuperprojectRoot(clientDir: string): string | null {
  try {
    const pointer = readFileSync(join(clientDir, ".git"), "utf8").trim();
    const named = /^gitdir:\s*(.+)$/.exec(pointer);
    if (!named) return null;

    const gitDir = resolve(clientDir, named[1]);
    const marker = sep + ".git" + sep;
    const index = gitDir.indexOf(marker);
    if (index === -1) return null;

    // Standalone client worktrees also have a .git pointer.
    const segments = gitDir.slice(index + marker.length).split(sep);
    const submodule = segments[0] === "modules";
    const worktreeSubmodule = segments[0] === "worktrees" && segments[2] === "modules";
    return submodule || worktreeSubmodule ? gitDir.slice(0, index) : null;
  } catch {
    return null;
  }
}

export function embeddedPackageDir(clientDir: string, name: string): string {
  const sibling = join(clientDir, "..", name);
  if (existsSync(sibling)) return sibling;

  const root = embeddedSuperprojectRoot(clientDir);
  if (root) {
    const inSuperproject = join(root, "packages", name);
    if (existsSync(inSuperproject)) return inSuperproject;
  }

  return sibling;
}
