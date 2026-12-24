// hooks/src/vercel-config.mts
import { safeReadFile } from "./hook-env.mjs";
var KEY_SKILL_MAP = {
  // Routing
  redirects: ["routing-middleware"],
  rewrites: ["routing-middleware"],
  headers: ["routing-middleware"],
  cleanUrls: ["routing-middleware"],
  trailingSlash: ["routing-middleware"],
  // Functions / compute
  functions: ["vercel-functions"],
  regions: ["vercel-functions"],
  // Build / CI-CD
  builds: ["deployments-cicd"],
  buildCommand: ["deployments-cicd"],
  installCommand: ["deployments-cicd"],
  outputDirectory: ["deployments-cicd"],
  framework: ["deployments-cicd"],
  devCommand: ["deployments-cicd"],
  ignoreCommand: ["deployments-cicd"],
  // Services
  services: ["vercel-services"],
  // Daemons
  daemons: ["daemons"],
  // Schedules (legacy Cron Jobs `crons` migrate to Schedules)
  schedules: ["vercel-schedules"],
  crons: ["vercel-schedules"],
  // Vercel CI
  ci: ["vercel-ci"]
};
var VERCEL_JSON_SKILLS = /* @__PURE__ */ new Set([
  "daemons",
  "deployments-cicd",
  "routing-middleware",
  "vercel-services",
  "vercel-ci",
  "vercel-functions",
  "vercel-schedules"
]);
function resolveVercelJsonSkills(filePath) {
  const content = safeReadFile(filePath);
  if (content === null) return null;
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const keys = Object.keys(parsed);
  const relevantSkills = /* @__PURE__ */ new Set();
  for (const key of keys) {
    const skills = KEY_SKILL_MAP[key];
    if (skills) {
      for (const s of skills) {
        relevantSkills.add(s);
      }
    }
  }
  return { relevantSkills, keys };
}
function isVercelJsonPath(filePath) {
  if (typeof filePath !== "string") return false;
  const normalized = filePath.replace(/\\/g, "/");
  const base = normalized.split("/").pop();
  return base === "vercel.json";
}
var TURBO_TAGS_ARRAY = /"tags"\s*:\s*\[([^\]]*)\]/g;
var TURBO_CI_TAG = /"(?:!?ci|ci:[^"\s]+)"/;
function stripJsoncComments(text) {
  return text.replace(
    /"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (match) => match.startsWith('"') ? match : ""
  );
}
function isTurboJsonPath(filePath) {
  if (typeof filePath !== "string") return false;
  const base = filePath.replace(/\\/g, "/").split("/").pop()?.toLowerCase();
  return base === "turbo.json" || base === "turbo.jsonc";
}
function hasTurboCiTag(content) {
  if (typeof content !== "string" || content === "") return false;
  const stripped = stripJsoncComments(content);
  for (const match of stripped.matchAll(TURBO_TAGS_ARRAY)) {
    if (TURBO_CI_TAG.test(match[1])) return true;
  }
  return false;
}
export {
  VERCEL_JSON_SKILLS,
  hasTurboCiTag,
  isTurboJsonPath,
  isVercelJsonPath,
  resolveVercelJsonSkills
};
