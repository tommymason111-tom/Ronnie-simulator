#!/bin/bash
# A gun made again from nothing, both files: tools/weapons/make/make.sh <gun> [work folder] [0 | 1: just that file]. Needs Blender's Python module (docs/weapons/README.md): BL=<its python>
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; G=$1; W=${2:-/tmp/guns}/$G${APART:+_apart}; PY=${BL:-python3}; mkdir -p "$W"; D="$HERE/../../../assets/weapons"; [ -z "$APART$DRAFT" ] || D="$W"      # (APART=1: in pieces, for its page (moves.mjs): stays in the work folder)
for T in ${3:-0 1}; do M=
  if [ "$T" = 0 ]; then S=2048; case $G in ketchup) S=1536;; brown|mustard) S=1280;; bat) S=1024;; esac; SPP=${SPP:-8}; C=35; N=29; case $G in xbow|flamer|gravy) C=32; N=25; M=24;; esac; else S=1024; SPP=6; C=50; N=50; case $G in xbow|flamer|gravy) C=46; N=44; M=30;; esac; fi
  [ -z "$DRAFT" ] || { [ "$T" = 0 ] && S=1024; SPP=4; }      # (DRAFT=1: your own gun's at half size and quickly, to look at; never the one that's kept)
  [ -n "$PAINT" ] || "$PY" "$HERE/bake.py" "$G" "$W" "$T" "$S" "$SPP" 2>&1 | grep "^\[\|Error\|error\|failed" || true
  case $G$T in xbow0|flamer0|gravy0) "$PY" "$HERE/flats.py" "$G" "$W" 0;; esac      # (big flats shaded flat: flats.py)
  "$PY" "$HERE/paint.py" "$G" "$W" "$T" | tail -3; "$PY" "$HERE/pack.py" "$G" "$W" "$T" "$D/${G}_$T.gun" $C $N $M
done
[ -n "$PAINT$APART" ] || [ "${3:-1}" = 0 ] || echo "its near shape's new: the saved holds are for the old one. ONLY=$G node tools/hands/fpfits.mjs"
