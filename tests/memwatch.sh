#!/bin/sh
# CI diagnostics only (scratch branch): the machine's memory and the three biggest processes every few seconds
while sleep "${1:-5}"; do
  echo "MEM $(date +%T) $(free -m | awk '/Mem:/{print "used " $3 "/" $2 "MB avail " $7}') | $(ps -eo rss=,args= --sort=-rss | head -4 | awk '{t=$2; sub(/.*\//, "", t); for (i = 3; i <= NF; i++) if ($i ~ /^--type=/) t = t substr($i, 7); printf "%s %dMB; ", substr(t, 1, 40), $1 / 1024}')"
done
