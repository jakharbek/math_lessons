#!/usr/bin/env bash
# Проверка APK в эмуляторе: установка Ubuntu, Node.js и Claude Code и запуск сервера (без входа в Claude —
# для /health он не нужен). Запускается из android-emulator-runner.
#   bash android/tools/emulator-test.sh <apk> <папка для журналов>
set -uo pipefail
APK="$1"
OUT="${2:-emulator-out}"
PKG=uz.javharbek.claudeserver
mkdir -p "$OUT"

adb install -r -g "$APK"
adb logcat -c
adb shell am start -n "$PKG/.MainActivity" --ez autotest true
adb forward tcp:8137 tcp:8137

ok=0
for i in $(seq 1 120); do # до 40 минут
  sleep 20
  if curl -fsS --max-time 3 http://127.0.0.1:8137/health >"$OUT/health.json" 2>/dev/null; then ok=1; break; fi
  last=$(adb logcat -d -s ClaudeServer:I | tail -n 1)
  echo "[$((i * 20)) s] $last"
  # Шаг установки не удался — ждать дальше незачем.
  case "$last" in *"✗ "*) break ;; esac
done

adb exec-out screencap -p >"$OUT/screen.png" || true
adb logcat -d -s ClaudeServer:I >"$OUT/claude-server.log" || true
adb logcat -d >"$OUT/logcat.txt" || true

if [ "$ok" != 1 ]; then
  echo "::error::Сервер в эмуляторе не ответил на /health"
  tail -n 150 "$OUT/claude-server.log"
  exit 1
fi
echo "health: $(cat "$OUT/health.json")"
curl -fsS http://127.0.0.1:8137/v1/models | tee "$OUT/models.json"
echo
# Сайт курса — разрешённый Origin: сервер отвечает CORS, а чужому сайту — 403.
code_site=$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://jakharbek.github.io' \
  -H 'Access-Control-Request-Method: POST' http://127.0.0.1:8137/v1/chat/completions)
code_evil=$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://evil.example' \
  -H 'Access-Control-Request-Method: POST' http://127.0.0.1:8137/v1/chat/completions)
echo "preflight: course site $code_site, other site $code_evil"
[ "$code_site" = 204 ] || [ "$code_site" = 200 ] || { echo "::error::preflight с сайта курса: $code_site"; exit 1; }
[ "$code_evil" = 403 ] || { echo "::error::чужой сайт получил $code_evil вместо 403"; exit 1; }
grep -E 'Claude Code|claude --version|^[0-9]+\.[0-9]+\.[0-9]+' "$OUT/claude-server.log" | tail -n 3 || true
echo "OK"
