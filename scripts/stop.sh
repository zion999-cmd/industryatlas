#!/usr/bin/env bash
# Industry Atlas 停止脚本：读取 .run/atlas.pid，先停子进程再停主进程。
#   ./scripts/stop.sh           # 正常停止
#   ./scripts/stop.sh --force   # 5 秒未退出则强杀
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT/.run"
PID_FILE="$RUN_DIR/atlas.pid"
META_FILE="$RUN_DIR/atlas.meta"
LOG_FILE="$RUN_DIR/atlas.log"

FORCE=0
for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    -h|--help) echo "用法：./scripts/stop.sh [--force]"; exit 0 ;;
    *) echo "未知参数：$arg" >&2; exit 1 ;;
  esac
done

if [ ! -f "$PID_FILE" ]; then
  echo "没有找到 PID 文件，Industry Atlas 可能未启动。"
  rm -f "$META_FILE"
  exit 0
fi

PID="$(cat "$PID_FILE" 2>/dev/null || true)"
MODE="?"; HOST="127.0.0.1"; PORT="?"
if [ -f "$META_FILE" ]; then
  # shellcheck disable=SC1090
  . "$META_FILE"
fi

if [ -z "$PID" ] || ! kill -0 "$PID" 2>/dev/null; then
  echo "进程 $PID 已不在运行，清理 pid 文件。"
  rm -f "$PID_FILE" "$META_FILE"
  exit 0
fi

echo "正在停止（模式：${MODE}，PID ${PID}，地址：http://$HOST:${PORT}）…"

# 先停子进程（Vite/esbuild 等），再停主进程，避免端口残留
pkill -TERM -P "$PID" 2>/dev/null || true
kill -TERM "$PID" 2>/dev/null || true

for _ in $(seq 1 10); do
  if ! kill -0 "$PID" 2>/dev/null; then
    break
  fi
  sleep 1
done

if kill -0 "$PID" 2>/dev/null; then
  if [ "$FORCE" = "1" ]; then
    echo "进程未退出，强制结束。"
    pkill -KILL -P "$PID" 2>/dev/null || true
    kill -KILL "$PID" 2>/dev/null || true
  else
    echo "进程未在 10 秒内退出，可执行 ./scripts/stop.sh --force 强制结束。" >&2
    exit 1
  fi
fi

rm -f "$PID_FILE" "$META_FILE"

if command -v lsof >/dev/null 2>&1 && [ "$PORT" != "?" ] && \
   lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "提醒：端口 $PORT 仍被其他进程占用（不是本次启动的 PID）。" >&2
  lsof -nP -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | awk 'NR==2 {printf "  占用进程：PID %s（%s），可用 kill %s 结束\n", $2, $1, $2}' >&2
fi

echo "已停止。日志保留在 $LOG_FILE"
