#!/usr/bin/env bash
set -euo pipefail

mode=${1:?Expected dev or start}
if [[ $mode != dev && $mode != start ]]; then
  echo "Expected dev or start" >&2
  exit 1
fi
shopt -s nullglob
for file in .env*; do
  if [[ $file != .env.example ]]; then
    echo "Remove local env files or use a clean checkout." >&2
    exit 1
  fi
done
if [[ -n ${DATABASE_URL:-} ]]; then
  echo "Unset DATABASE_URL to use the synthetic demo." >&2
  exit 1
fi

export API_PORT=4000
export BANDLORDS_API_URL=http://127.0.0.1:4000
export BANDLORDS_ROUTE_TEST_URL=http://127.0.0.1:3000
export BANDLORDS_ORIGIN=$BANDLORDS_ROUTE_TEST_URL
command -v nc >/dev/null
for port in 4000 3000; do
  if nc -z 127.0.0.1 "$port"; then
    echo "Fixture port $port is already in use" >&2
    exit 1
  fi
done

pids=()
cleanup() {
  kill "${pids[@]}" 2>/dev/null || true
  wait
}
trap cleanup EXIT
trap 'exit 1' INT TERM

ready() {
  local deadline=$((SECONDS + 60))
  until curl -fs --max-time 5 "$1" >/dev/null; do
    if ! kill -0 "$2" || (( SECONDS >= deadline )); then
      echo "Fixture failed to start at $1" >&2
      return 1
    fi
    sleep 1
  done
  kill -0 "$2"
}

node --import tsx tests/http-fixture.ts &
pids+=("$!")
ready "$BANDLORDS_API_URL/health" "$!"

node_modules/.bin/next "$mode" --hostname 127.0.0.1 --port 3000 &
pids+=("$!")
ready "$BANDLORDS_ROUTE_TEST_URL/explore" "$!"

npm run test:integration
if [[ $mode == start ]]; then
  npm run test:browser
fi
