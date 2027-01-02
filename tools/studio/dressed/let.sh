#!/bin/bash
# the clothes let out where he comes through them in any picture of his stand, start, walk and stop, then measured on every one, and the model written: let.sh <body.glb> <work> <walk> <out .glb>. (Each step under a minute.)
set -e; F="$(dirname "$0")/finish.py"; f() { python3 "$F" "$@"; }; f "$@" --begin
for r in 1 3 2; do f "$@" --look=$r/4; f "$@" --move | grep "let out" ; done
for r in 1 2 3 4; do f "$@" --look=$r/4; done; f "$@" --move | grep "let out"
for r in 1 2 3 4; do f "$@" --look=$r/4; done; f "$@" --write
