#!/bin/sh
# Every frame of the world, one file each: the opening, then the ending, then the two returns. Stop it any time; run it again and it carries on.
# usage: PY=python sh world/all.sh [folder] [width] [samples]
cd "$(dirname "$0")/.." || exit 1
OUT=${1:-build/world}; W=${2:-1120}; N=${3:-8}; PY=${PY:-python}
for try in 1 2 3; do
  for r in "0 31" "101 121" "43 50" "88 97"; do
    set -- $r
    nice -n 5 "$PY" world/film.py "$OUT" --w "$W" --spp "$N" --step 1 --from "$1" --to "$2" 2>&1 | grep --line-buffered -E "mean|built|Error|error"
  done
done
echo "all done"
