#!/usr/bin/env bash
SHARD=$1
FAILED=0
while read -r r; do
  [ -z "$r" ] && continue
  echo "== $r =="
  node scripts/export-audio-assets.mjs --route="$r" --engine=edge --stop=all --intro >> "scripts/export-flow-$r.log" 2>&1
  if [ $? -ne 0 ]; then echo "FAILED: $r"; FAILED=1; fi
done < "scripts/.shard-$SHARD"
echo "SHARD_${SHARD}_DONE failed=$FAILED"
