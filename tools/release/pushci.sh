#!/bin/bash
# pushci.sh <commit> <branch> <yml from mkci.py> <message>: puts that commit on claude/<branch> with those tests as its workflow, and starts them. What it prints is the TEST commit: never put that one live
cd "$(dirname "$0")/../.." || exit 1; C=$1 B=$2 Y=$3 M=$4
export GIT_INDEX_FILE=$(mktemp -u); git read-tree $C; git update-index --cacheinfo 100644,$(git hash-object -w "$Y"),.github/workflows/tests.yml; t=$(git write-tree) || exit 1; unset GIT_INDEX_FILE
P="-p $(git rev-parse $C)"; o=$(git ls-remote origin refs/heads/claude/$B | cut -f1); [ -n "$o" ] && P="-p $o $P"
c=$(git commit-tree $t $P -m "CI only: $M

$(git log -1 --format='%(trailers)' $C)") || exit 1; timeout 60 git push -q origin $c:refs/heads/claude/$B 2>&1 | grep -iE "error|reject"; echo "$B ${c:0:8}"
