#!/bin/bash
# bash finish.sh  -> gabung 24 potongan, pasang audio, x265 (utama) + versi WhatsApp 720p. Keluaran di ../out/
set -e; cd "$(dirname "$0")"; O=../out; mkdir -p $O
for i in $(seq 0 23); do f=r_final/p$(printf %02d $i).mp4; grep -q '^DONE' $f.log || { echo "potongan $i belum selesai"; exit 1; }; echo "file '$PWD/$f'"; done > $O/daftar.txt
AF="afade=t=in:st=0:d=1.5,afade=t=out:st=182.5:d=3.5"
ffmpeg -y -v error -f concat -safe 0 -i $O/daftar.txt -i ../audio/audio.wav -map 0:v -map 1:a -af "$AF" -c:v libx265 -preset medium -crf 21 -pix_fmt yuv420p -tag:v hvc1 -x265-params log-level=error -c:a aac -b:a 192k -movflags +faststart -shortest $O/Animasi-SOP-Anak-Kandang-1080p.mp4
ffmpeg -y -v error -i $O/Animasi-SOP-Anak-Kandang-1080p.mp4 -vf scale=1280:720 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -profile:v main -c:a aac -b:a 128k -movflags +faststart $O/Animasi-SOP-Anak-Kandang-WhatsApp.mp4
ls -la $O/*.mp4 | awk '{print $5,$9}'
