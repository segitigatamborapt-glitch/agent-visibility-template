#!/bin/bash
# bash finish4k.sh  -> gabung 24 potongan 4K, tanpa audio, x265. Keluaran ../out4k/ (utuh + 3 bagian di bawah 100 MB)
set -e; cd "$(dirname "$0")"; O=../out4k; mkdir -p $O
for i in $(seq 0 23); do f=r_4k/p$(printf %02d $i).mp4; grep -q '^DONE' $f.log || { echo "potongan $i belum selesai"; exit 1; }; echo "file '$PWD/$f'"; done > $O/daftar.txt
ffmpeg -y -v error -f concat -safe 0 -i $O/daftar.txt -map 0:v -an -c:v libx265 -preset fast -crf 24 -pix_fmt yuv420p -tag:v hvc1 -x265-params "log-level=error:keyint=48:min-keyint=24:open-gop=0" -movflags +faststart $O/Animasi-SOP-Sinematik-4K.mp4
ls -la $O/*.mp4 | awk '{print $5,$9}'
