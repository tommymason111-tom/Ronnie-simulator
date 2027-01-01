#!/bin/bash
# check.sh <who> [tests...]: the recipe's checks on somebody's new body; whatever fails is run again on today's, so it's plain whose it is. One line a test at the end. On GitHub, a job a person: checkall.sh
cd "$(dirname "$0")/../../../tests" || exit 1; W=$1; shift; T=("$@"); [ ${#T[@]} = 0 ] && T=(newbody rig. anatomy joints. elbows forearm grips fingers handpose foodholds fpfits)
export NB_WHO=$W RIG_WHO=$W ANATOMY=$W JOINTS_WHO=$W WHO=$W FA_WHO=$W GRIP_WHO=$W FINGER_WHO=$W HAND_WHO=$W FITS_CHARS=$W BB_WHO=$W FP_CHARS=$W; O=$(mktemp -d); bad=0
for t in "${T[@]}"; do
  if [ $t = newbody ]; then timeout 1200 node run.mjs newbody < /dev/null > $O/$t.1 2>&1; else RS_SS=rs_newbody=1 timeout 1200 node run.mjs $t < /dev/null > $O/$t.1 2>&1; fi; r=$?
  grep -E "^(ok|FAIL|   -|    [a-z])" $O/$t.1 | cut -c1-420 | head -14 | sed 's/^/NEW  /'
  if [ $r = 0 ]; then echo "$t: passes" >> $O/sum; continue; fi
  if [ $t = newbody ]; then echo "newbody: FAILS" >> $O/sum; bad=1; continue; fi
  RS_SS=rs_newbody=0 timeout 1200 node run.mjs $t < /dev/null > $O/$t.0 2>&1; q=$?; grep -E "^(ok|FAIL|   -|    [a-z])" $O/$t.0 | cut -c1-420 | head -14 | sed 's/^/TODAY /'; n() { grep -c "^   -" $O/$t.$1; }
  if [ $q = 0 ]; then echo "$t: FAILS, today's passes ($(n 1) faults)" >> $O/sum; bad=1; else echo "$t: fails on both ($(n 1) faults, today's $(n 0))" >> $O/sum; fi
done
sed "s/^/SUM $W /" $O/sum; exit $bad
