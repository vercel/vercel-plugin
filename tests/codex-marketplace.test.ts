import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

async function readJson(path: string) {
  return JSON.parse(await readFile(join(ROOT, path), "utf8"));
}

describe("Codex marketplace", () => {
  test("lists this repository as the vercel plugin", async () => {
    const marketplace = await readJson(".agents/plugins/marketplace.json");
    const manifest = await readJson(".claude-plugin/plugin.json");

    expect(marketplace.name).toBe("vercel");
    expect(marketplace.plugins).toHaveLength(1);
    // Codex refuses to install an entry whose name differs from plugin.json.
    expect(marketplace.plugins[0]).toMatchObject({
      name: manifest.name,
      source: { source: "local", path: "./" },
    });
  });
});
