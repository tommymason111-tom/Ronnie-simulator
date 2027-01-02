#!/bin/bash
# ci.sh <branch> ...: how each test job's doing.   ci.sh J <branch> <job> <pattern> [lines]: a job's log (failures: "^   -")
R=tommymason111-tom/Ronnie-simulator
if [ "$1" = J ]; then i=$(gh run list -R $R -b claude/$2 -L 1 --json databaseId -q '.[0].databaseId'); id=$(gh run view $i -R $R --json jobs -q ".jobs[]|select(.name==\"$3\")|.databaseId"); echo "== $2 $3"; gh api repos/$R/actions/jobs/$id/logs 2>/dev/null | sed 's/^[^ ]* //' | grep -E "$4" | cut -c1-600 | tail -${5:-14}; exit; fi
for b in "$@"; do (i=$(gh run list -R $R -b claude/$b -L 1 --json databaseId -q '.[0].databaseId'); echo "$b: $(gh run view $i -R $R --json jobs -q '.jobs[]|"\(.name)=\(if .conclusion=="" then .status else .conclusion end)"' | sort | tr '\n' ' ')") & done; wait
