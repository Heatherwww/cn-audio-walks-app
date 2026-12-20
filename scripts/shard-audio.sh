#!/usr/bin/env bash
# Audio full-library regen shard runner: node scripts/export-audio-assets.mjs --engine=edge --route=<id> --stop=all
# Usage: shard-audio.sh <shardIndex 0-4>
cd "C:/Users/heather.wang/Documents/cn rivers" || exit 1
SHARD=$1
IDS="C:/Users/heather.wang/AppData/Local/Temp/route-ids.txt"
LOG="C:/Users/heather.wang/AppData/Local/Temp/audio-shard-$SHARD.log"
: > "$LOG"
i=0
while read -r rid; do
  i=$((i+1))
  if [ $((i % 5)) -ne "$SHARD" ]; then continue; fi
  echo "=== [$SHARD] $rid $(date +%H:%M:%S)" >> "$LOG"
  # yungang is editorial-frozen (current.json pointer) — the export script refuses it
  if [ "$rid" = "yungang" ]; then echo "SKIP editorial-frozen $rid" >> "$LOG"; continue; fi
  node scripts/export-audio-assets.mjs --engine=edge --route="$rid" --stop=all >> "$LOG" 2>&1 || echo "FAIL $rid" >> "$LOG"
done < "$IDS"
echo "shard $SHARD done $(date +%H:%M:%S)" >> "$LOG"
