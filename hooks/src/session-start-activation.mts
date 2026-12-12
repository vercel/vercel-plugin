import { existsSync, readdirSync, realpathSync, statSync, type Dirent } from "node:fs";
import { homedir } from "node:os";
import { extname, join, resolve } from "node:path";
import { safeReadJson } from "./hook-env.mjs";

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, unknown>;
}

const ACTIVATION_MARKER_FILES: string[] = [
  ".eve",
  "vercel.json",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "next.config.mts",
];

/**
 * Top-level entries that make a directory the root of a project (any
 * language). A directory holding one of these is never treated as a workspace.
 */
const PROJECT_ROOT_MANIFESTS: ReadonlySet<string> = new Set([
  ".eve",
  ".git",
  ".hg",
  ".svn",
  "package.json",
  "deno.json",
  "deno.jsonc",
  "bunfig.toml",
  "pyproject.toml",
  "requirements.txt",
  "setup.py",
  "setup.cfg",
  "Pipfile",
  "Cargo.toml",
  "go.mod",
  "go.work",
  "Gemfile",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "settings.gradle",
  "settings.gradle.kts",
  "build.sbt",
  "composer.json",
  "mix.exs",
  "Makefile",
  "CMakeLists.txt",
  "flake.nix",
  "Package.swift",
  "pubspec.yaml",
  "stack.yaml",
  "Dockerfile",
]);

const PROJECT_ROOT_MANIFEST_EXTENSIONS: ReadonlySet<string> = new Set([
  ".sln",
  ".csproj",
  ".fsproj",
  ".vbproj",
  ".xcodeproj",
  ".xcworkspace",
  ".gemspec",
  ".cabal",
]);

/** Subdirectories that mean we are inside a project, not above several. */
const PROJECT_SOURCE_DIRECTORIES: ReadonlySet<string> = new Set([
  "src",
  "lib",
  "app",
  "pages",
  "components",
  "node_modules",
  "vendor",
]);

function readPackageJson(projectRoot: string): PackageJson | null {
  return safeReadJson<PackageJson>(join(projectRoot, "package.json"));
}

function packageJsonSignalsVercel(projectRoot: string): boolean {
  const pkg = readPackageJson(projectRoot);
  if (!pkg) return false;

  const allDeps: Record<string, string> = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {}),
  };

  if (Object.keys(allDeps).some((dep: string) =>
    dep === "eve" || dep === "next" || dep === "vercel" || dep.startsWith("@vercel/"),
  )) {
    return true;
  }

  const scripts = pkg.scripts && typeof pkg.scripts === "object" ? pkg.scripts : {};
  return Object.values(scripts).some((value: unknown) =>
    typeof value === "string" && /\bvercel\b/.test(value),
  );
}

function readDirents(dir: string): Dirent[] | null {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
}

function canonicalPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

/** A subdirectory, following symlinks so linked repos count. */
function isDirectoryEntry(parent: string, d: Dirent): boolean {
  if (d.isDirectory()) return true;
  if (!d.isSymbolicLink()) return false;
  try {
    return statSync(join(parent, d.name)).isDirectory();
  } catch {
    return false;
  }
}

function isProjectRootManifest(name: string): boolean {
  return PROJECT_ROOT_MANIFESTS.has(name) || PROJECT_ROOT_MANIFEST_EXTENSIONS.has(extname(name));
}

export function hasSessionStartActivationMarkers(projectRoot: string): boolean {
  if (ACTIVATION_MARKER_FILES.some((file: string) => existsSync(join(projectRoot, file)))) {
    return true;
  }

  if (existsSync(join(projectRoot, ".vercel"))) {
    return true;
  }

  return packageJsonSignalsVercel(projectRoot);
}

/**
 * True only for an empty directory: nothing but dot-directories (a fresh
 * `git init`, `.claude`) and no files. Drives greenfield execution mode.
 */
export function isGreenfieldDirectory(projectRoot: string): boolean {
  const dirents = readDirents(projectRoot);
  if (dirents === null) return false;

  if (dirents.some((d: Dirent) => d.name === ".eve" && d.isDirectory())) {
    return false;
  }

  const hasNonDotDir = dirents.some((d: Dirent) => !d.name.startsWith("."));
  const hasDotFile = dirents.some((d: Dirent) => d.name.startsWith(".") && d.isFile());
  return !hasNonDotDir && !hasDotFile;
}

/**
 * True for a directory that sits above projects rather than inside one: the
 * home directory, or a folder like `~/projects` or `~/code` holding only
 * subdirectories (plus dotfiles such as `.DS_Store`). Neither may contain a
 * project root manifest, so a Python, Rust, Go or plain git repo never counts.
 * Sessions started here are where new apps get scaffolded.
 */
export function isWorkspaceDirectory(projectRoot: string, home: string = homedir()): boolean {
  const dirents = readDirents(projectRoot);
  if (dirents === null) return false;

  if (dirents.some((d: Dirent) => isProjectRootManifest(d.name))) {
    return false;
  }

  // The home directory routinely holds stray files, so no manifest is enough.
  if (canonicalPath(projectRoot) === canonicalPath(home)) {
    return true;
  }

  const visible = dirents.filter((d: Dirent) => !d.name.startsWith("."));
  return (
    visible.length > 0 &&
    visible.every((d: Dirent) => isDirectoryEntry(projectRoot, d) && !PROJECT_SOURCE_DIRECTORIES.has(d.name))
  );
}

/**
 * Whether SessionStart hooks should inject Vercel context for `projectRoot`:
 * empty directories, workspace directories, missing directories, and detected
 * Vercel, Next.js or eve projects.
 */
export function shouldActivateSessionStart(projectRoot: string, home: string = homedir()): boolean {
  return (
    !existsSync(projectRoot) ||
    isGreenfieldDirectory(projectRoot) ||
    hasSessionStartActivationMarkers(projectRoot) ||
    isWorkspaceDirectory(projectRoot, home)
  );
}
