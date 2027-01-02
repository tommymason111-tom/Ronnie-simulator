#!/bin/bash
# undo.sh <new version> <good commit>: run from a clean spare worktree, NOT the live checkout. Makes (doesn't push) a commit on top of live whose game is the good commit's, with a newer number so every phone moves onto it
set -e; V=$1 G=$2 T=$(cd "$(dirname "$0")" && pwd) B=claude/ronnie-webxr-quest-x7q4x5; [ -n "$G" ] || { sed -n 2p "$0"; exit 1; }
[ "$(git branch --show-current)" != $B ] || { echo "that's the live checkout: use a spare worktree"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "not clean"; exit 1; }
K=$(mktemp -d); cp "$T/bump.py" $K; git fetch -q origin $B; L=$(git rev-parse FETCH_HEAD); M=$(git log -1 --format='%(trailers)' $L); git checkout -q --detach $L; git read-tree -u --reset $G
[ -f js/updates.js ] || { echo "that commit's from before js/updates.js: put the version and the note in js/menu.js by hand, then tools/stamp.py and commit"; exit 1; }
python3 $K/bump.py . $V "BACK TO THE LAST GOOD ONE: the version from before today's update, while we fix it."; python3 tools/stamp.py | tail -1; git add -A; git commit -qm "$V: back to the game as it was in $G

$M"; git rev-parse HEAD
