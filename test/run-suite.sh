#!/usr/bin/env bash
set -u
cd "$(dirname "$0")"
checkcase() {
  local name=$1
  node "$name.cjs" > "$name.log" 2>&1
  local result=$?
  if test "$result" = 0; then printf 'OK %s  ' "$name"; tail -n 1 "$name.log"
  else printf 'FAIL %s\n' "$name"; tail -c 1000 "$name.log"; fi
  return "$result"
}
failed=0
for pair in 'test screen' 'one perf' 'stress receiver' 'flow flow-unit'; do
 read -r first second <<< "$pair"
 checkcase "$first" & pid=$!
 checkcase "$second" || failed=1
 wait "$pid" || failed=1
done
exit "$failed"
