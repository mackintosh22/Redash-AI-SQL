#!/usr/bin/env bash
#
# StatusNeo Data Studio launcher.
#
#   ./run.sh            start with Docker if it is installed, otherwise locally
#   ./run.sh docker     start everything with Docker Compose
#   ./run.sh local      start without Docker (needs Python 3.13 or uv, Postgres, Redis)
#   ./run.sh ai         Docker mode plus a local AI model for "Ask your question"
#   ./run.sh stop       stop the services started by this script
#   ./run.sh help       show this help
#
# The first run creates a .env file with fresh random secrets.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="${ROOT_DIR}/.run"
cd "${ROOT_DIR}"

PORT="${PORT:-5000}"
LOCAL_DATABASE_URL="${REDASH_DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/statusneo}"
LOCAL_REDIS_URL="${REDASH_REDIS_URL:-redis://localhost:6379/0}"


log() {
  printf '\033[1;33m[statusneo]\033[0m %s\n' "$*"
}

fail() {
  printf '\033[1;31m[statusneo] %s\033[0m\n' "$*" >&2
  exit 1
}

have() {
  command -v "$1" >/dev/null 2>&1
}


random_secret() {
  if have openssl; then
    openssl rand -hex 32
  else
    python3 -c 'import secrets; print(secrets.token_hex(32))'
  fi
}


ensure_env_file() {
  if [ -f .env ]; then
    return
  fi

  log "Creating .env with new random secrets"
  {
    echo "PORT=${PORT}"
    echo "REDASH_COOKIE_SECRET=$(random_secret)"
    echo "REDASH_SECRET_KEY=$(random_secret)"
  } > .env
}


load_env_file() {
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
  PORT="${PORT:-5000}"
}


print_ready_message() {
  echo
  log "StatusNeo Data Studio is running at http://localhost:${PORT}"
  log "First visit: open the site, press 'Launch Platform' and create your admin account."
  echo
}


# ---------------------------------------------------------------------------
# Docker mode
# ---------------------------------------------------------------------------
docker_compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  elif have docker-compose; then
    docker-compose "$@"
  else
    fail "Docker Compose was not found. Install Docker Desktop or the compose plugin."
  fi
}


add_ai_settings() {
  local model="${AI_MODEL:-qwen2.5-coder:1.5b}"
  if ! grep -q "REDASH_AI_SQL_BASE_URL=" .env; then
    log "Adding the local AI settings to .env (model ${model})"
    {
      echo "REDASH_AI_SQL_BASE_URL=http://ollama:11434/v1"
      echo "REDASH_AI_SQL_MODEL=${model}"
    } >> .env
  fi
}


start_docker() {
  local with_ai="${1:-no}"

  have docker || fail "Docker is not installed. Install it or run: ./run.sh local"

  ensure_env_file
  load_env_file

  log "Building the images (the compiled web interface is included, so this is quick)"
  docker_compose build

  log "Creating the database tables"
  docker_compose run --rm server create_db

  if [ "${with_ai}" = "yes" ]; then
    add_ai_settings
    local model="${AI_MODEL:-qwen2.5-coder:1.5b}"
    log "Starting the services with the local AI"
    docker_compose --profile ai up -d
    log "Downloading the AI model ${model} (one time, about 1 GB for the default)"
    docker_compose --profile ai exec ollama ollama pull "${model}"
  else
    log "Starting the services"
    docker_compose up -d
  fi

  print_ready_message
  log "Follow the logs with: docker compose logs -f   |   Stop with: ./run.sh stop"
}


stop_docker() {
  if have docker; then
    docker_compose --profile ai down || true
  fi
}


# ---------------------------------------------------------------------------
# Local mode (no Docker)
# ---------------------------------------------------------------------------
check_local_requirements() {
  if [ ! -f client/dist/index.html ]; then
    have node || fail "Node.js 20 or newer is required to build the web interface."
  fi
  have uv || have python3 || fail "Python 3.13 (or the 'uv' tool) is required."
  have psql || log "psql was not found: the database must already exist."
  have redis-cli || log "redis-cli was not found: Redis must already be running."
}


install_frontend() {
  # The compiled web interface ships in client/dist, so nothing is built by default.
  if [ -f client/dist/index.html ] && [ "${REBUILD_FRONTEND:-0}" != "1" ]; then
    return
  fi

  have pnpm || npm install --global pnpm@10.30.3

  log "Installing frontend packages"
  pnpm install --frozen-lockfile

  log "Building the web interface (needs about 3 GB of free memory)"
  NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=3072}" pnpm run build
}


install_backend() {
  if [ -d .venv ]; then
    return
  fi

  log "Installing backend packages"
  if have uv; then
    uv sync --python 3.13 --frozen --no-dev
    # DuckDB (Parquet and .duckdb files) is part of the "all_ds" group that Docker installs
    # but plain `uv sync` skips, so add it here to keep the connector available.
    uv pip install --python .venv/bin/python "duckdb==1.5.5"
  else
    python3 -m venv .venv
    .venv/bin/pip install --quiet . "duckdb==1.5.5"
  fi
}


create_local_database() {
  if ! have psql; then
    return
  fi

  local admin_url="${LOCAL_DATABASE_URL%/*}/postgres"
  local db_name="${LOCAL_DATABASE_URL##*/}"

  if ! psql "${admin_url}" -tAc "SELECT 1 FROM pg_database WHERE datname='${db_name}'" | grep -q 1; then
    log "Creating database ${db_name}"
    psql "${admin_url}" -c "CREATE DATABASE ${db_name}" >/dev/null
  fi
}


start_local() {
  check_local_requirements
  ensure_env_file
  load_env_file

  export REDASH_DATABASE_URL="${LOCAL_DATABASE_URL}"
  export REDASH_REDIS_URL="${LOCAL_REDIS_URL}"
  export REDASH_HOST="http://localhost:${PORT}"
  export REDASH_VERSION_CHECK="false"

  install_frontend
  install_backend
  create_local_database

  log "Creating the database tables"
  .venv/bin/python manage.py database create_tables

  mkdir -p "${RUN_DIR}"

  log "Starting the web server, the worker and the scheduler"
  nohup .venv/bin/gunicorn -b "0.0.0.0:${PORT}" -w 2 --timeout 120 redash.wsgi:app \
    > "${RUN_DIR}/server.log" 2>&1 &
  echo $! > "${RUN_DIR}/server.pid"

  nohup .venv/bin/python manage.py rq worker \
    > "${RUN_DIR}/worker.log" 2>&1 &
  echo $! > "${RUN_DIR}/worker.pid"

  nohup .venv/bin/python manage.py rq scheduler \
    > "${RUN_DIR}/scheduler.log" 2>&1 &
  echo $! > "${RUN_DIR}/scheduler.pid"

  wait_for_server
  print_ready_message
  log "Logs are in .run/   |   Stop with: ./run.sh stop"
}


wait_for_server() {
  local attempt
  for attempt in $(seq 1 60); do
    if curl -fs -o /dev/null "http://localhost:${PORT}/login"; then
      return
    fi
    sleep 1
  done
  fail "The server did not start. See .run/server.log"
}


stop_local() {
  local name pid_file
  for name in server worker scheduler; do
    pid_file="${RUN_DIR}/${name}.pid"
    if [ -f "${pid_file}" ]; then
      kill "$(cat "${pid_file}")" 2>/dev/null || true
      rm -f "${pid_file}"
    fi
  done
}


show_help() {
  sed -n '3,12p' "$0" | sed 's/^# \{0,1\}//'
}


main() {
  local command="${1:-auto}"

  case "${command}" in
    auto)
      if have docker; then
        start_docker
      else
        start_local
      fi
      ;;
    docker)
      start_docker no
      ;;
    ai)
      start_docker yes
      ;;
    local)
      start_local
      ;;
    stop)
      stop_local
      stop_docker
      log "Stopped"
      ;;
    help|-h|--help)
      show_help
      ;;
    *)
      show_help
      exit 1
      ;;
  esac
}


main "$@"
