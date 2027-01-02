#!/bin/bash
# filmall.sh <who>: their whole film (film.mjs, ten pieces and the join) -> docs/newbodies/<who>.mp4. SECS=3. Two pieces at a time. All sixteen at once, a GitHub job each, when the arms are finished and not before:
#   python3 tools/rig/newbody/checkall.py /tmp/f.yml "tools/rig/newbody/filmall.sh {who}" "" "docs/newbodies/*.mp4" ; tools/release/pushci.sh <commit> ci-newfilms /tmp/f.yml "films"
#   python3 tools/rig/newbody/checkall.py --fetch ci-newfilms docs/newbodies      (the finished ones, put in that folder)
cd "$(dirname "$0")/../../.." || exit 1; W=$1; D=$(mktemp -d); export SECS=${SECS:-3}; one() { for n in 1 2; do timeout 600 node tools/rig/newbody/film.mjs $W $D ${1%_*} ${1#*_} < /dev/null && return; done; echo "FAILED $W $1"; }; export -f one; export W D
printf '%s\n' {walk,pint,gun,emote,car}_{new,old} | xargs -P ${AT_ONCE:-2} -I{} bash -c 'one {}'
rm -f docs/newbodies/$W.mp4; node tools/rig/newbody/film.mjs $W $D join && ls -la docs/newbodies/$W.mp4
