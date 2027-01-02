#!/bin/bash
# pushlive.sh <release commit> <commit that should be live now>: run from a clean checkout ON the live branch. Pushes only if live is what you say, never a test commit, never by force; then waits for the page to be put up (about a minute)
R=tommymason111-tom/Ronnie-simulator B=claude/ronnie-webxr-quest-x7q4x5
[ "$(git branch --show-current)" = $B ] || { echo "not on $B"; exit 1; }
H=$(git rev-parse "$1") E=$(git rev-parse "$2") L=$(git ls-remote origin refs/heads/$B | cut -c1-40)
case "$(git log -1 --format=%s $H)" in "CI only"*) echo "THAT IS A TEST COMMIT, NOT THE RELEASE: nothing pushed"; exit 1;; esac
[ "$L" = "$E" ] || { echo "LIVE IS ${L:0:8}, NOT ${E:0:8}: nothing pushed"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "checkout not clean"; exit 1; }
git merge -q --ff-only $H || exit 1; timeout 40 git push -q origin HEAD:$B 2>&1 | grep -vE "^remote|negotiation|acknowledgments"
echo "live now $(git ls-remote origin refs/heads/$B | cut -c1-8); to undo: tools/release/undo.sh <new version> ${E:0:8}"
sleep 5; for i in $(seq 1 11); do gh run list -R $R -b $B -L 6 --json databaseId,name,status -q '.[]|select(.name=="tests" and .status!="completed")|.databaseId' | while read t; do gh run cancel $t -R $R >/dev/null 2>&1; done
id=$(gh run list -R $R -b $B -L 6 --json databaseId,name,headSha -q "[.[]|select((.name|test(\"pages\")) and .headSha==\"$H\")][0].databaseId"); s=$(gh run view $id -R $R --json status,conclusion -q '.status+" "+(.conclusion//"")' 2>/dev/null); case "$s" in completed*) break;; esac; sleep 4; done
echo "$(date -u +%H:%M:%S) $(python3 -c "import json;print(json.load(open('version.json'))['v'])") publish: $s"
