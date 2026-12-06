#!/usr/bin/env bash
# Industry Atlas 启动脚本
#
#   ./scripts/start.sh              # 生产模式：构建 + 本地服务（默认 127.0.0.1:4173）
#   ./scripts/start.sh --dev        # 开发模式：Vite（默认 127.0.0.1:5173，带热更新）
#   ./scripts/start.sh --dev --port 5180
#   ./scripts/start.sh --host 0.0.0.0 --port 8080   # 注意：会把服务暴露到网络
#
# 后台运行，PID 写入 .run/atlas.pid，日志写入 .run/atlas.log。
# 停止：./scripts/stop.sh  或 npm run stop
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MODE="prod"
PORT=""
HOST=""

usage() {
  sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dev) MODE="dev" ;;
    --port)
      [ $# -ge 2 ] || { echo "缺少 --port 的值" >&2; exit 1; }
      PORT="$2"; shift ;;
    --host)
      [ $# -ge 2 ] || { echo "缺少 --host 的值" >&2; exit 1; }
      HOST="$2"; shift ;;
    -h|--help) usage; exit 0 ;;
    *)
      echo "未知参数：$1（可用：--dev / --port / --host / --help）" >&2
      exit 1 ;;
  esac
  shift
done

MODE_FLAG=""
[ "$MODE" = "dev" ] && MODE_FLAG=" --dev"

RUN_DIR="$ROOT/.run"
PID_FILE="$RUN_DIR/atlas.pid"
META_FILE="$RUN_DIR/atlas.meta"
LOG_FILE="$RUN_DIR/atlas.log"
mkdir -p "$RUN_DIR"

is_running() {
  [ -f "$PID_FILE" ] || return 1
  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  [ -n "$pid" ] || return 1
  kill -0 "$pid" 2>/dev/null
}

if is_running; then
  pid="$(cat "$PID_FILE")"
  echo "Industry Atlas 已在运行（PID ${pid}）。"
  if [ -f "$META_FILE" ]; then
    # shellcheck disable=SC1090
    . "$META_FILE"
    echo "  模式：$MODE  地址：http://$HOST:$PORT"
  fi
  echo "如需重启：./scripts/stop.sh && ./scripts/start.sh${MODE_FLAG}"
  exit 0
fi

# 清理上次异常退出留下的 pid 文件
rm -f "$PID_FILE"

# 可选：加载项目根目录 .env（已被 .gitignore 忽略）
if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi

port_in_use() {
  local p="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1
  else
    (exec 3<>"/dev/tcp/127.0.0.1/$p") >/dev/null 2>&1 && { exec 3>&-; return 0; } || return 1
  fi
}

show_port_owner() {
  local p="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$p" -sTCP:LISTEN 2>/dev/null | awk 'NR==2 {printf "  占用进程：PID %s（%s）\n", $2, $1}'
  fi
}

if [ "$MODE" = "dev" ]; then
  PORT="${PORT:-5173}"
  HOST="${HOST:-127.0.0.1}"
  if [ ! -x "$ROOT/node_modules/.bin/vite" ]; then
    echo "未找到依赖，请先运行 npm ci" >&2
    exit 1
  fi
  CMD=(node "$ROOT/node_modules/vite/bin/vite.js" --host "$HOST" --port "$PORT" --strictPort)
  echo "[dev] 启动 Vite：$HOST:$PORT"
else
  PORT="${PORT:-4173}"
  HOST="${HOST:-127.0.0.1}"
  echo "[prod] 构建中…"
  npm run build
  CMD=(node "$ROOT/server/serve.mjs")
  export PORT HOST
fi

if port_in_use "$PORT"; then
  echo "端口 $PORT 已被占用，未启动。" >&2
  show_port_owner "$PORT" >&2
  echo "可换端口：./scripts/start.sh${MODE_FLAG} --port <端口>" >&2
  exit 1
fi

echo "--- started $(date '+%Y-%m-%d %H:%M:%S') mode=$MODE ---" >> "$LOG_FILE"
nohup "${CMD[@]}" >> "$LOG_FILE" 2>&1 &
APP_PID=$!
echo "$APP_PID" > "$PID_FILE"
printf 'MODE=%s\nHOST=%s\nPORT=%s\n' "$MODE" "$HOST" "$PORT" > "$META_FILE"

URL="http://$HOST:$PORT"
if [ "$HOST" = "0.0.0.0" ] || [ "$HOST" = "::" ]; then
  URL="http://127.0.0.1:$PORT"
fi

# 健康检查：最多等 60 秒
for _ in $(seq 1 60); do
  if ! kill -0 "$APP_PID" 2>/dev/null; then
    echo "启动失败，进程已退出。最近日志：" >&2
    tail -n 30 "$LOG_FILE" >&2
    rm -f "$PID_FILE" "$META_FILE"
    exit 1
  fi
  if curl -fsS --noproxy '*' --max-time 2 "$URL/api/copilot/status" >/dev/null 2>&1; then
    echo ""
    echo "Industry Atlas 已启动（模式：${MODE}，PID ${APP_PID}）"
    echo "  地址：$URL"
    echo "  日志：$LOG_FILE"
    echo "  停止：./scripts/stop.sh"
    port_in_use() {
  local p="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1
  else
    (exec 3<>"/dev/tcp/127.0.0.1/$p") >/dev/null 2>&1 && { exec 3>&-; return 0; } || return 1
  fi
}

show_port_owner() {
  local p="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$p" -sTCP:LISTEN 2>/dev/null | awk 'NR==2 {printf "  占用进程：PID %s（%s）\n", $2, $1}'
  fi
}

if [ "$MODE" = "dev" ]; then
      echo "  提示：Copilot 会自动复用本机 Pi 的 provider 配置（若已配置）。"
    fi
    exit 0
  fi
  sleep 1
done

echo "等待健康检查超时（60s）。最近日志：" >&2
tail -n 30 "$LOG_FILE" >&2
./scripts/stop.sh >/dev/null 2>&1 || true
exit 1
