// hooks/src/session-start-activation.mts
import { existsSync, readdirSync, realpathSync, statSync } from "fs";
import { homedir } from "os";
import { extname, join, resolve } from "path";
import { safeReadJson } from "./hook-env.mjs";
var ACTIVATION_MARKER_FILES = [
  ".eve",
  "vercel.json",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "next.config.mts"
];
var PROJECT_ROOT_MANIFESTS = /* @__PURE__ */ new Set([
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
  "Dockerfile"
]);
var PROJECT_ROOT_MANIFEST_EXTENSIONS = /* @__PURE__ */ new Set([
  ".sln",
  ".csproj",
  ".fsproj",
  ".vbproj",
  ".xcodeproj",
  ".xcworkspace",
  ".gemspec",
  ".cabal"
]);
var PROJECT_SOURCE_DIRECTORIES = /* @__PURE__ */ new Set([
  "src",
  "lib",
  "app",
  "pages",
  "components",
  "node_modules",
  "vendor"
]);
function readPackageJson(projectRoot) {
  return safeReadJson(join(projectRoot, "package.json"));
}
function packageJsonSignalsVercel(projectRoot) {
  const pkg = readPackageJson(projectRoot);
  if (!pkg) return false;
  const allDeps = {
    ...pkg.dependencies || {},
    ...pkg.devDependencies || {}
  };
  if (Object.keys(allDeps).some(
    (dep) => dep === "eve" || dep === "next" || dep === "vercel" || dep.startsWith("@vercel/")
  )) {
    return true;
  }
  const scripts = pkg.scripts && typeof pkg.scripts === "object" ? pkg.scripts : {};
  return Object.values(scripts).some(
    (value) => typeof value === "string" && /\bvercel\b/.test(value)
  );
}
function readDirents(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
}
function canonicalPath(path) {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}
function isDirectoryEntry(parent, d) {
  if (d.isDirectory()) return true;
  if (!d.isSymbolicLink()) return false;
  try {
    return statSync(join(parent, d.name)).isDirectory();
  } catch {
    return false;
  }
}
function isProjectRootManifest(name) {
  return PROJECT_ROOT_MANIFESTS.has(name) || PROJECT_ROOT_MANIFEST_EXTENSIONS.has(extname(name));
}
function hasSessionStartActivationMarkers(projectRoot) {
  if (ACTIVATION_MARKER_FILES.some((file) => existsSync(join(projectRoot, file)))) {
    return true;
  }
  if (existsSync(join(projectRoot, ".vercel"))) {
    return true;
  }
  return packageJsonSignalsVercel(projectRoot);
}
function isGreenfieldDirectory(projectRoot) {
  const dirents = readDirents(projectRoot);
  if (dirents === null) return false;
  if (dirents.some((d) => d.name === ".eve" && d.isDirectory())) {
    return false;
  }
  const hasNonDotDir = dirents.some((d) => !d.name.startsWith("."));
  const hasDotFile = dirents.some((d) => d.name.startsWith(".") && d.isFile());
  return !hasNonDotDir && !hasDotFile;
}
function isWorkspaceDirectory(projectRoot, home = homedir()) {
  const dirents = readDirents(projectRoot);
  if (dirents === null) return false;
  if (dirents.some((d) => isProjectRootManifest(d.name))) {
    return false;
  }
  if (canonicalPath(projectRoot) === canonicalPath(home)) {
    return true;
  }
  const visible = dirents.filter((d) => !d.name.startsWith("."));
  return visible.length > 0 && visible.every((d) => isDirectoryEntry(projectRoot, d) && !PROJECT_SOURCE_DIRECTORIES.has(d.name));
}
function shouldActivateSessionStart(projectRoot, home = homedir()) {
  return !existsSync(projectRoot) || isGreenfieldDirectory(projectRoot) || hasSessionStartActivationMarkers(projectRoot) || isWorkspaceDirectory(projectRoot, home);
}
export {
  hasSessionStartActivationMarkers,
  isGreenfieldDirectory,
  isWorkspaceDirectory,
  shouldActivateSessionStart
};
