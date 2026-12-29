#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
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
const agentDir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
const rulesTarget = join(agentDir, "AGENTS.md");

const args = new Set(process.argv.slice(2));
const remove = args.has("--remove") || args.has("-r");
const rulesAlways = args.has("--rules");
const rulesNever = args.has("--no-rules");
const help = args.has("--help") || args.has("-h");

if (help) {
  console.log(`recoilme-pi-preset — набор pi-пакетов одной командой

  npx recoilme-pi-preset              поставить пакеты; про правила спросит
  npx recoilme-pi-preset --rules      поставить правила AGENTS.md без вопросов
  npx recoilme-pi-preset --no-rules   не трогать AGENTS.md и не спрашивать
  npx recoilme-pi-preset --remove     снять набор

Пакеты: ${PACKAGES.length}, обновление штатное: pi update --extensions
Правила кладутся в ${rulesTarget}; существующий файл уходит в бэкап рядом.`);
  process.exit(0);
}

if (!which("pi")) {
  console.error("Не нашёл pi в PATH. Сначала поставь pi-coding-agent.");
  process.exit(1);
}

const verb = remove ? "remove" : "install";
const failed = [];
for (const source of PACKAGES) {
  const label = source.replace(/^npm:/, "");
  const result = spawnSync("pi", [verb, source], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
  const ok = result.status === 0;
  console.log(`${ok ? (remove ? "-" : "+") : "!"} ${label}${ok ? "" : `: ${lastLine(result.stderr || result.stdout)}`}`);
  if (!ok) failed.push(label);
}
console.log(failed.length > 0 ? "" : remove ? "\nНабор снят." : "\nПакеты готовы. Обновление: pi update --extensions");

if (!remove && !rulesNever) await handleRules();

if (failed.length > 0) {
  console.error(`\nНе удалось: ${failed.join(", ")}. Повтори команду — установка идемпотентна.`);
  process.exit(1);
}

async function handleRules() {
  if (rulesAlways) {
    putRules();
    return;
  }
  if (!process.stdin.isTTY) {
    console.log(`\nПравила (AGENTS.md) не ставил: нет интерактивного терминала. Поставить — npx recoilme-pi-preset --rules`);
    return;
  }
  if (!existsSync(rulesSource)) {
    console.error(`! В пакете нет AGENTS.md: ${rulesSource}`);
    return;
  }

  const exists = existsSync(rulesTarget);
  if (exists) {
    console.log(`\nПравила уже есть: ${rulesTarget}`);
    showDiff();
    const answer = await ask(`Перезаписать с бэкапом? [y/N] `);
    if (!/^y(es)?$/i.test(answer.trim())) {
      console.log(`Оставил как есть. Свежая копия: ${rulesSource}`);
      return;
    }
  } else {
    console.log(`\nПравила — семь коротких правил работы, применяются ко всем сессиям.`);
    const answer = await ask(`Положить в ${rulesTarget}? [y/N] `);
    if (!/^y(es)?$/i.test(answer.trim())) {
      console.log(`Пропустил. Поставить позже: npx recoilme-pi-preset --rules`);
      return;
    }
  }
  putRules();
}

function putRules() {
  mkdirSync(agentDir, { recursive: true });
  if (existsSync(rulesTarget)) {
    const backup = `${rulesTarget}.bak-${new Date().toISOString().slice(0, 16).replace(":", "-")}`;
    copyFileSync(rulesTarget, backup);
    console.log(`~ старый файл сохранён: ${backup}`);
  }
  copyFileSync(rulesSource, rulesTarget);
  console.log(`+ ${rulesTarget}`);
}

function showDiff() {
  const result = spawnSync("diff", ["-u", rulesTarget, rulesSource], { encoding: "utf8" });
  if (result.status === 0) {
    console.log("Содержимое совпадает — переписывать нечего.");
    return;
  }
  if (result.status !== 1 || !result.stdout) {
    const size = (path) => (existsSync(path) ? statSync(path).size : 0);
    console.log(`Размеры: сейчас ${size(rulesTarget)} Б, в пакете ${size(rulesSource)} Б.`);
    return;
  }
  const lines = result.stdout.split("\n").slice(2, 42).join("\n");
  console.log(lines);
}

function ask(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const done = (answer) => {
      process.stdin.pause();
      resolve(answer);
    };
    process.stdin.resume();
    process.stdin.once("data", (chunk) => done(String(chunk).trim()));
    process.stdin.once("end", () => done(""));
  });
}

function lastLine(text) {
  const trimmed = (text ?? "").trim();
  return trimmed === "" ? "без вывода" : trimmed.split("\n").pop();
}

function which(command) {
  return spawnSync(process.platform === "win32" ? "where" : "which", [command], { stdio: "ignore" }).status === 0;
}
