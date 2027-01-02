#!/bin/bash
# Menyiapkan semua aset mesin render animasi SOP (tidak disimpan di repositori karena besar / bisa diunduh ulang).
# Syarat: node 22, npm, python3 dengan Pillow, ffmpeg, Chromium Playwright di /opt/pw-browsers.  Jalankan:  bash siapkan.sh
set -e
cd "$(dirname "$0")"
npm init -y >/dev/null 2>&1; npm install --silent three@0.160.0
# 1) Model tokoh dan ayam: Microsoft Rocketbox (lisensi MIT), unduh dari GitHub mentah
mkdir -p aset/rb/raw && cd aset/rb/raw
B=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets
for f in Avatars/Professions/Gardener_Male_01/Export/Gardener_Male_01.fbx Avatars/Professions/Chef_Female_01/Export/Chef_Female_01.fbx Avatars/Professions/Delivery_Male_01/Export/Delivery_Male_01.fbx Animals/Bird_Chicken_Brown_01/Export/Bird_Chicken_Brown_01.fbx \
  Avatars/Professions/Gardener_Male_01/Textures/m106_{body_color,body_normal,head_color,head_normal,opacity_color}.tga Avatars/Professions/Chef_Female_01/Textures/f110_{body_color,body_normal,head_color_a,head_normal_a}.tga \
  Avatars/Professions/Delivery_Male_01/Textures/m112_{body_color,body_normal,head_color,head_normal}.tga Animals/Bird_Chicken_Brown_01/Textures/chicken_brown_{color,bump}.tga; do curl -sS -fL -O "$B/$f"; done
cd .. && python3 - <<'PY'
from PIL import Image
import glob, os
for f in sorted(glob.glob('raw/*.tga')):
    n = os.path.basename(f)[:-4]; im = Image.open(f)
    if n.endswith('opacity_color'): im.convert('L').resize((1024, 1024)).save(n + '.png')
    elif 'normal' in n or 'bump' in n: im.convert('RGB').resize((1024, 1024)).save(n + '.jpg', quality=90)
    else: im.convert('RGB').resize((2048, 2048) if im.size[0] >= 2048 else im.size).save(n + '.jpg', quality=92)
PY
cp raw/*.fbx . && cd ../..
# 2) Pohon: dibangkitkan dengan ez-tree (MIT) lewat Chromium
mkdir -p gen/work && cd gen/work && cp ../gen_trees.html ../gen_trees.js . && npm init -y >/dev/null 2>&1 && npm install --silent @dgreenheck/ez-tree three@0.167.1 && mkdir -p ../../aset/pohon && node gen_trees.js ../../aset/pohon && cd ../..
# 3) Font overlay: Poppins dan Nunito (SIL OFL), dari repositori google/fonts
mkdir -p aset/font && cd aset/font && F=https://raw.githubusercontent.com/google/fonts/main/ofl
for f in poppins/Poppins-ExtraBold.ttf poppins/Poppins-Bold.ttf poppins/Poppins-SemiBold.ttf; do curl -sS -fL -O "$F/$f"; done
curl -sS -fL -o Nunito.ttf "$F/nunito/Nunito%5Bwght%5D.ttf"; cd ../..
echo "aset siap"
