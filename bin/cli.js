#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGES = [
  "npm:pi-voice-ru",
  "npm:pi-memory",
  "npm:pi-subagents",
  "npm:pi-web-access",
  "npm:pi-mcp-adapter",
  "npm:billion-context",
  "npm:@narumitw/pi-usage",
  "npm:pi-zentui",
];

const here = dirname(fileURLToPath(import.meta.url));
const rulesSource = join(here, "..", "AGENTS.md");

const args = new Set(process.argv.slice(2));
const remove = args.has("--remove") || args.has("-r");
const withRules = args.has("--rules");
const help = args.has("--help") || args.has("-h");

if (help) {
  console.log(`recoilme-pi-preset — набор pi-пакетов одной командой

  npx recoilme-pi-preset            поставить недостающие пакеты
  npx recoilme-pi-preset --remove   снять пакеты набора
  npx recoilme-pi-preset --rules    положить AGENTS.md в профиль pi, если его там нет

Пакеты: ${PACKAGES.length}, обновляются штатно: pi update --extensions`);
  process.exit(0);
}

if (!which("pi")) {
  console.error("Не нашёл pi в PATH. Сначала поставь pi-coding-agent.");
  process.exit(1);
}

if (withRules) {
  const agentDir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
  const target = join(agentDir, "AGENTS.md");
  if (existsSync(target)) {
    console.log(`~ ${target} уже есть — не трогаю. Свежие правила: ${rulesSource}`);
  } else {
    mkdirSync(agentDir, { recursive: true });
    copyFileSync(rulesSource, target);
    console.log(`+ ${target}`);
  }
}

const verb = remove ? "remove" : "install";
const failed = [];
for (const source of PACKAGES) {
  const label = source.replace(/^npm:/, "");
  const result = spawnSync("pi", [verb, source], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  const ok = result.status === 0;
  console.log(`${ok ? (remove ? "-" : "+") : "!"} ${label}${ok ? "" : `: ${(result.stderr || result.stdout || "").trim().split("\n").pop()}`}`);
  if (!ok) failed.push(label);
}

if (failed.length > 0) {
  console.error(`\nНе удалось: ${failed.join(", ")}. Повтори команду — установка идемпотентна.`);
  process.exit(1);
}
console.log(remove ? "\nНабор снят." : "\nГотово. Обновление: pi update --extensions");

function which(command) {
  return spawnSync(process.platform === "win32" ? "where" : "which", [command], { stdio: "ignore" }).status === 0;
}
