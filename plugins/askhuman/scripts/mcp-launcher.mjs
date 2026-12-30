#!/usr/bin/env node
// Resolve the AskHuman executable and hand this stdio stream to `AskHuman mcp`.
//
// Resolution order:
//   1. ASKHUMAN_BINARY / HUMANINLOOP_BINARY (plugin userConfig `binary_path` maps to ASKHUMAN_BINARY)
//   2. the `askhuman` npm package's bundled resolver (getBinaryPath), in global node_modules
//   3. AskHuman on PATH
//   4. common install locations
//
// `--check` prints the resolution result as JSON without starting the MCP server.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const isWindows = process.platform === "win32";
const EXE_NAME = isWindows ? "AskHuman.exe" : "AskHuman";

function isFile(candidate) {
  try {
    return statSync(candidate).isFile();
  } catch {
    return false;
  }
}

function nonEmpty(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function expandHome(value) {
  if (value === "~") return homedir();
  if (value.startsWith("~/") || value.startsWith("~\\")) {
    return path.join(homedir(), value.slice(2));
  }
  return value;
}

function fromEnv() {
  for (const key of ["ASKHUMAN_BINARY", "HUMANINLOOP_BINARY"]) {
    const raw = nonEmpty(process.env[key]);
    if (!raw) continue;
    const candidate = path.resolve(expandHome(raw));
    if (isFile(candidate)) return { path: candidate, source: `env ${key}` };
  }
  return null;
}

function npmGlobalRoots() {
  const home = homedir();
  const roots = [];
  if (isWindows) {
    const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
    roots.push(path.join(appData, "npm", "node_modules"));
    if (process.env.ProgramFiles) {
      roots.push(path.join(process.env.ProgramFiles, "nodejs", "node_modules"));
    }
  } else {
    roots.push(
      "/usr/local/lib/node_modules",
      "/usr/lib/node_modules",
      "/opt/homebrew/lib/node_modules",
      path.join(home, ".npm-global", "lib", "node_modules"),
      path.join(home, ".local", "lib", "node_modules"),
      path.join(home, ".local", "share", "pnpm", "global", "5", "node_modules"),
      path.join(home, "Library", "pnpm", "global", "5", "node_modules"),
    );
    const versionsDir = path.join(process.env.NVM_DIR || path.join(home, ".nvm"), "versions", "node");
    if (existsSync(versionsDir)) {
      try {
        for (const version of readdirSync(versionsDir)) {
          roots.push(path.join(versionsDir, version, "lib", "node_modules"));
        }
      } catch {
        // ignore unreadable nvm directories
      }
    }
  }
  return roots;
}

function binaryFromPackage(packageDir) {
  if (!isFile(path.join(packageDir, "index.js"))) return null;
  try {
    const require = createRequire(path.join(packageDir, "package.json"));
    const { getBinaryPath } = require(packageDir);
    const resolved = typeof getBinaryPath === "function" ? getBinaryPath() : null;
    if (resolved && isFile(resolved)) return resolved;
  } catch {
    // package is malformed or has no platform binary installed
  }
  return null;
}

function fromNpmPackage() {
  const roots = npmGlobalRoots();
  // A custom npm prefix is not in the default roots; ask npm only as a fallback.
  try {
    const npm = spawnSync("npm", ["root", "-g"], {
      shell: isWindows,
      encoding: "utf8",
      timeout: 5000,
      windowsHide: true,
    });
    const root = nonEmpty(npm.stdout);
    if (root) roots.push(root);
  } catch {
    // npm is not available; default roots still apply
  }
  for (const root of roots) {
    const resolved = binaryFromPackage(path.join(root, "askhuman"));
    if (resolved) return { path: resolved, source: `npm package ${root}` };
  }
  try {
    const require = createRequire(import.meta.url);
    const { getBinaryPath } = require("askhuman");
    const resolved = typeof getBinaryPath === "function" ? getBinaryPath() : null;
    if (resolved && isFile(resolved)) return { path: resolved, source: "npm package (resolved)" };
  } catch {
    // askhuman is not reachable from the plugin directory
  }
  return null;
}

function looksLikeNodeShim(candidate) {
  if (/\.(?:c?js|mjs)$/i.test(candidate)) return true;
  try {
    const head = readFileSync(candidate).subarray(0, 64).toString("utf8");
    return head.startsWith("#!") && /\bnode\b/.test(head.split("\n")[0]);
  } catch {
    return false;
  }
}

function fromPath() {
  const names = isWindows ? ["AskHuman.exe"] : ["AskHuman", "askhuman"];
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (!dir) continue;
    for (const name of names) {
      const candidate = path.join(dir, name);
      if (!isFile(candidate)) continue;
      if (isWindows && !/\.exe$/i.test(candidate)) continue;
      if (looksLikeNodeShim(candidate)) {
        return { path: candidate, source: `PATH ${dir}`, nodeScript: true };
      }
      return { path: candidate, source: `PATH ${dir}` };
    }
  }
  return null;
}

function commonLocations() {
  const home = homedir();
  const candidates = isWindows
    ? [
        path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "Programs", "AskHuman", "AskHuman.exe"),
        path.join(process.env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "AskHuman", "AskHuman.exe"),
        path.join(process.env.ProgramFiles || "C:\\Program Files", "AskHuman", "AskHuman.exe"),
        path.join(home, ".local", "bin", "AskHuman.exe"),
      ]
    : [
        path.join(home, ".local", "bin", "AskHuman"),
        path.join(home, ".local", "bin", "askhuman"),
        "/usr/local/bin/AskHuman",
        "/opt/homebrew/bin/AskHuman",
        "/usr/bin/AskHuman",
        path.join(home, ".cargo", "bin", "AskHuman"),
        "/Applications/AskHuman.app/Contents/MacOS/AskHuman",
        path.join(home, "Applications", "AskHuman.app", "Contents", "MacOS", "AskHuman"),
      ];
  for (const candidate of candidates) {
    if (isFile(candidate)) return { path: candidate, source: "common location" };
  }
  return null;
}

export function resolveBinary() {
  return fromEnv() || fromNpmPackage() || fromPath() || commonLocations();
}

function runMcpServer(binary) {
  const nodeScript = binary.nodeScript || looksLikeNodeShim(binary.path);
  const command = nodeScript ? process.execPath : binary.path;
  const args = nodeScript ? [binary.path, "mcp"] : ["mcp"];
  const child = spawn(command, args, { stdio: "inherit", windowsHide: true });

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, () => {
      try {
        child.kill(signal);
      } catch {
        // child already exited
      }
    });
  }

  child.on("error", (error) => {
    process.stderr.write(`askhuman plugin: failed to start ${binary.path}: ${error.message}\n`);
    process.exit(1);
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
    } else {
      process.exit(code == null ? 0 : code);
    }
  });
}

const invokedDirectly =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (process.argv.includes("--check")) {
  const binary = resolveBinary();
  process.stdout.write(
    JSON.stringify({ found: Boolean(binary), path: binary?.path ?? null, source: binary?.source ?? null, platform: process.platform, arch: process.arch }, null, 2) + "\n",
  );
  process.exit(binary ? 0 : 1);
}

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  process.stdout.write(
    [
      "Usage: node mcp-launcher.mjs [--check]",
      "",
      "Starts `AskHuman mcp` (STDIO MCP server) using the AskHuman executable found via",
      "ASKHUMAN_BINARY, the npm package \"askhuman\", PATH or common install locations.",
      "--check  print the resolved executable as JSON and exit (0 found, 1 missing).",
    ].join("\n") + "\n",
  );
  process.exit(0);
}

if (!invokedDirectly) {
  // Imported for resolveBinary() (tests); do not start a server.
} else {
  const binary = resolveBinary();
  if (!binary) {
    process.stderr.write(
      [
        "askhuman plugin: no AskHuman executable found.",
        "Install AskHuman with `npm i -g askhuman` and run `AskHuman setup`, then restart ZCode.",
        'Or set the plugin userConfig `binary_path` (Settings -> Plugins -> AskHuman) or the ASKHUMAN_BINARY environment variable.',
        "Looked for: ASKHUMAN_BINARY / HUMANINLOOP_BINARY, the npm package \"askhuman\", PATH, and common install locations.",
      ].join("\n") + "\n",
    );
    process.exit(1);
  }
  runMcpServer(binary);
}
