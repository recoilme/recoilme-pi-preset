---
name: pi-preset
description: Установить, обновить или снять набор pi-пакетов recoilme-pi-preset — диктовка, память, субагенты, веб, MCP, сжатие контекста, расход токенов, тема. Use when the user asks to set up pi on a new machine, restore their usual extensions, or asks what the preset contains.
---

# recoilme-pi-preset

Набор из 8 пакетов, которые ставятся по отдельности — не бандлом. Поэтому нет дублей и конфликтов, и `pi update --extensions` обновляет каждый пакет до свежего.

| пакет | зачем |
| --- | --- |
| `pi-voice-ru` | диктовка голосом, локально, 21 язык |
| `pi-memory` | память, `#теги`, дневные логи |
| `pi-subagents` | субагенты, скиллы, скилл-каталоги |
| `pi-web-access` | поиск и чтение веба |
| `pi-mcp-adapter` | подключение MCP-серверов из `mcp.json` |
| `billion-context` | сжатие длинного контекста |
| `@narumitw/pi-usage` | расход токенов |
| `pi-zentui` | тема и статус-строка |

## Команды

```bash
npx recoilme-pi-preset            # доставить недостающее, уже стоящее не дублируется
npx recoilme-pi-preset --remove   # снять ровно этот набор
npx recoilme-pi-preset --rules    # положить AGENTS.md в профиль pi, если его там нет
```

`--rules` не перезаписывает существующий `<agent-dir>/AGENTS.md`, только сообщает путь к свежей копии. Каталог профиля берётся из `PI_CODING_AGENT_DIR`, иначе `~/.pi/agent`.

## Чего набор не делает

- Не кладёт MCP-серверы: их надо описать в `<agent-dir>/mcp.json` (chatzone, jit, gitlab и т.п.).
- Не ставит скиллы, привязанные к конкретной машине или поду.
- Не пинит версии: ставится последняя подходящая, обновление — штатное.
