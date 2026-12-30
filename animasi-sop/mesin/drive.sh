#!/bin/bash
# bash drive.sh [LEBAR TINGGI PROSES FOLDER]  -> render 24 potongan x 186 frame (7,75 dtk); aman diulang: potongan DONE dilewati, yang gagal diulang sampai 3 kali
cd "$(dirname "$0")"; export LEBAR=${1:-1920} TINGGI=${2:-1080}; P=${3:-4}; export DIR=${4:-r_final}; mkdir -p $DIR
one() { n=$1; out=$DIR/p$(printf %02d $n).mp4
  for try in 1 2 3; do grep -q '^DONE' $out.log 2>/dev/null && exit 0; node render.js $((n*186)) $(((n+1)*186)) $out > /dev/null 2>&1; done; }
export -f one
seq 0 23 | xargs -P$P -I{} bash -c 'one {}'
