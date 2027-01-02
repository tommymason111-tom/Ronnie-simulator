#!/bin/bash
# The people who are only along for the ride in ROCKET LEAGUE, made again from nothing: Harry's little girl, and the team on the parade bus (docs/cars/making.md "Somebody who isn't driving").
#   bash tools/salad/folk/make.sh girl | team | p1 ... p6 | join        (needs the network for npm the first time; about 30 s a person. team: two at a time)
# Who each of them is: the .json files here (ara3d's settings: age, hair, kit). Nobody real
set -e; HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../../.." && pwd); W=${WORK:-${TMPDIR:-/tmp}/folk}; mkdir -p "$W/glb" "$W/raw" "$W/men"; cd "$ROOT"; export ARA3D_TELEMETRY=0 RAW="$W/raw" GLB="$W/glb"
glb() { [ -f "$W/glb/$1.glb" ] || npx -y ara3d@0.34.0 export --params "$HERE/$1.json" --animations idle,sit_passenger,wave,cheer,clap --out "$W/glb" | tail -1; }
R='"RightArm|RightForeArm|Right"'; L='"LeftArm|LeftForeArm|Left"'
job() { case $1 in
  girl) echo '{"id":"harrysgirl","clip":"Sit (passenger)","over":"Wave","flip":1,"bones":'$L',"t":[0.4,0.2,0.6],"head":1.25,"brows":0,"warm":[1,0.95,0.9],"shirt":[246,150,186],"turn":{"LeftLeg":[1.15,0,0],"RightLeg":[1.15,0,0]}}';;
  p1) echo '{"id":"p1","shut":1,"hair":0.3,"clip":"Idle","t":[0.5,0.5,0.5],"at":0.5,"legs":0,"reach":{"Left":[0.265,0.40,0.425],"Right":[-0.223,0.40,0.425]}}';;      # (a hand on each ear of the cup: tools/salad/cars/connor2.mjs CUP)
  p2|p5) echo '{"id":"'$1'","hair":0.3,"clip":"Cheer","t":[0.35,0.15,0.55],"legs":0}';;
  p3) echo '{"id":"p3","shut":1,"hair":0.3,"clip":"Idle","over":"Wave","bones":'$R',"t":[0.4,0.2,0.6],"legs":0}';;
  p4) echo '{"id":"p4","shut":1,"hair":0.3,"clip":"Clap","t":[0.3,0.1,0.5],"legs":0}';;
  p6) echo '{"id":"p6","shut":1,"hair":0.3,"clip":"Idle","over":"Wave","flip":1,"bones":'$L',"t":[0.4,0.2,0.6],"legs":0}';; esac; }
one() { glb $1; node tools/salad/folk_raw.mjs "$(job $1)" | cut -c1-90; OUT="$W/men" TRIS=1700 FAR=430 SIZE=512 SMALL=256 node tools/salad/men.mjs $1 | tail -1 | cut -c1-200; }
# (where each of them stands: connor2.mjs TEAM, as it is once the car's been fitted, and sunk till the sides of the bus are at their hips: they've no legs)
join() { IN="$W/men" node tools/salad/folk_join.mjs theteam "$(W="$W" python3 -c '
import json,os
T=[[0.238,.085,-.105,0],[0,.085,-.105,0],[-.238,.085,-.105,-.2],[.238,.15,-.39,.45],[0,.15,-.39,0],[-.238,.15,-.39,-.45]]; k=.46; out=[]
for (x,y,z,t),w in zip(T,["p1","p3","p2","p4","p6","p5"]):
  h=json.load(open(os.environ["W"]+"/raw/%s.man.json"%w))["info"]["hip"][1]; out.append(dict(who=w,at=[round(x*.9852,4),round(y*.9675+.0145+h*k-.125,4),round(z*.9915+.0078,4)],turn=t,k=k,back=1 if w in("p2","p6") else 0))
print(json.dumps(out))')" 512 256; }
case $1 in
  girl) glb harrysgirl; node tools/salad/folk_raw.mjs "$(job girl)" | cut -c1-90; TRIS=4200 FAR=1400 node tools/salad/men.mjs harrysgirl | tail -1 | cut -c1-200;;
  team) for q in "p1 p2" "p3 p4" "p5 p6"; do set -- $q; one $1 & one $2 & wait; done; join;;
  join) join;; p*) one $1;; *) sed -n 2,5p "$0";; esac
