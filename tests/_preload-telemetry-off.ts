// Loaded by bunfig.toml before every test file. Hook subprocesses spread
// process.env, so whatever is set here reaches every hook the suite spawns.

// A developer who runs the suite from a Claude Code session with this plugin
// installed inherits the VERCEL_PLUGIN_* values its SessionStart hook exported
// (setup mode, bootstrap hints, seen skills, ...). Drop them so every test
// starts from the same empty plugin state.
for (const key of Object.keys(process.env)) {
  if (key.startsWith("VERCEL_PLUGIN_")) delete process.env[key];
}

// Hooks under test must never phone home.
process.env.VERCEL_PLUGIN_TELEMETRY = "off";
