import { IsoObject } from './isoicon';

export const SKILL_MARKDOWN = `---
name: isometric-icon-maker
description: Membuat ikon isometrik garis tipis (line art) dalam format SVG, gaya minimalis seperti section "services/skills" di website agensi atau portofolio. Gunakan setiap kali user meminta ikon isometrik, ikon skill/layanan bergaya line 3D, "isometric icon", atau set ikon SVG untuk section keahlian, meskipun kata "skill" tidak disebut.
---

# Isometric Icon Maker

Ubah nama skill/layanan menjadi ikon SVG isometrik. Komunikasi dalam Bahasa Indonesia.

## Gaya
- Proyeksi isometrik 30°, garis 1px abu-abu (#6B6B70) di latar hitam; warna bisa diganti.
- Bidang diisi warna latar agar garis di belakangnya tertutup. Tanpa gradien, bayangan, atau warna aksen.
- Tiap ikon: satu alas/pelat + 2-5 objek + sedikit detail garis, supaya tetap terbaca di 64px.
- Rancang komposisi sendiri. Jangan menjiplak ikon milik brand atau website lain; ambil gayanya saja.

## Alur
1. Tanyakan daftar skill bila belum ada. Untuk tiap skill, pilih satu metafora benda
   (development = tumpukan server, riset = kaca pembesar di atas dokumen).
2. Tulis \`spec.json\`: \`{"nama-ikon": [objek, ...]}\`. Urutkan objek dari BELAKANG ke DEPAN
   (bawah dulu, lalu x+y kecil ke besar), karena objek belakangan menutupi yang sebelumnya.
3. Render: \`python scripts/isoicon.py spec.json -o icons --size 64 --sheet\`
4. Lihat \`_sheet.svg\` (ubah ke PNG bila perlu), perbaiki yang tumpang tindih, lalu kirim SVG-nya.

## Format objek
Sumbu: x ke kanan-bawah, y ke kiri-bawah, z ke atas. Satuan bebas, ukuran diskalakan otomatis.

| type | field |
|---|---|
| box | \`at:[x,y,z]\`, \`size:[w,d,h]\`, \`r\` (radius sudut) |
| cylinder | \`at:[cx,cy,z]\`, \`radius\`, \`height\` |
| rect | \`plane\`, \`depth\`, \`rect:[u,v,w,h]\`, \`r\` |
| circle | \`plane\`, \`depth\`, \`center:[u,v]\`, \`radius\` |
| line / poly | \`plane\`, \`depth\`, \`points:[[u,v],...]\` |

\`plane\` + \`depth\`: \`xy\` (sisi atas, depth = z, u,v = x,y), \`xz\` (sisi depan-kiri, depth = y,
u,v = x,z), \`yz\` (sisi depan-kanan, depth = x, u,v = y,z). Tambahkan \`"fill": true\` bila detail
harus menutupi garis di belakangnya.

## Opsi
\`--stroke\`, \`--bg\`, \`--width\`, \`--size\`, \`--themeable\` (memakai \`currentColor\` dan \`--iso-bg\`
untuk web; jangan dipakai bila SVG akan diimpor ke Figma).`;

export const EXAMPLES_SPEC: Record<string, IsoObject[]> = {
  'ui-design': [
    { type: 'box', at: [0, 0, 0], size: [10, 10, 0.8], r: 1.5 },
    { type: 'box', at: [0, 0, 4], size: [10, 10, 0.8], r: 1.5 },
    { type: 'rect', plane: 'xy', depth: 4.8, rect: [1.5, 1.5, 7, 2], r: 0.5 },
    { type: 'rect', plane: 'xy', depth: 4.8, rect: [1.5, 4.8, 3, 3.7], r: 0.5 },
    { type: 'rect', plane: 'xy', depth: 4.8, rect: [5.5, 4.8, 3, 3.7], r: 0.5 },
    { type: 'box', at: [7, 7, 8], size: [3, 3, 1.5], r: 0.6 },
  ],
  branding: [
    { type: 'box', at: [0, 0, 0], size: [11, 11, 1], r: 2 },
    { type: 'cylinder', at: [3.3, 3.3, 1], radius: 2.2, height: 6 },
    { type: 'cylinder', at: [8, 3.5, 1], radius: 2.2, height: 3.5 },
    { type: 'cylinder', at: [3.8, 8, 1], radius: 2.2, height: 2 },
    { type: 'circle', plane: 'xy', depth: 7, center: [3.3, 3.3], radius: 1 },
  ],
  website: [
    { type: 'box', at: [0, 0, 0], size: [11, 5, 0.8], r: 0.8 },
    { type: 'box', at: [0.5, 1, 0.8], size: [10, 1, 8], r: 0.3 },
    { type: 'line', plane: 'xz', depth: 2, points: [[0.65, 6.8], [10.5, 6.8]] },
    { type: 'circle', plane: 'xz', depth: 2, center: [1.6, 7.8], radius: 0.35 },
    { type: 'circle', plane: 'xz', depth: 2, center: [2.9, 7.8], radius: 0.35 },
    { type: 'rect', plane: 'xz', depth: 2, rect: [1.5, 2, 4, 3.5], r: 0.4 },
    { type: 'line', plane: 'xz', depth: 2, points: [[6.5, 5], [9.5, 5]] },
    { type: 'line', plane: 'xz', depth: 2, points: [[6.5, 3.5], [9.5, 3.5]] },
    { type: 'line', plane: 'xz', depth: 2, points: [[6.5, 2], [8, 2]] },
  ],
  development: [
    { type: 'box', at: [0, 0, 0], size: [9, 9, 2.4], r: 1 },
    { type: 'box', at: [0, 0, 3.4], size: [9, 9, 2.4], r: 1 },
    { type: 'box', at: [0, 0, 6.8], size: [9, 9, 2.4], r: 1 },
    { type: 'line', plane: 'xz', depth: 9, points: [[1.5, 1.2], [4.5, 1.2]] },
    { type: 'circle', plane: 'yz', depth: 9, center: [6.8, 1.2], radius: 0.45 },
    { type: 'line', plane: 'xz', depth: 9, points: [[1.5, 4.6], [4.5, 4.6]] },
    { type: 'circle', plane: 'yz', depth: 9, center: [6.8, 4.6], radius: 0.45 },
    { type: 'line', plane: 'xz', depth: 9, points: [[1.5, 8.0], [4.5, 8.0]] },
    { type: 'circle', plane: 'yz', depth: 9, center: [6.8, 8.0], radius: 0.45 },
  ],
  motion: [
    { type: 'box', at: [0, 0, 0], size: [14, 7, 1], r: 1 },
    { type: 'rect', plane: 'xy', depth: 1, rect: [1, 4.5, 12, 1], r: 0.5 },
    { type: 'box', at: [1.5, 1, 1], size: [3, 2.5, 1.5], r: 0.4 },
    { type: 'box', at: [5.5, 1, 1], size: [3, 2.5, 3.5], r: 0.4 },
    { type: 'box', at: [9.5, 1, 1], size: [3, 2.5, 5.5], r: 0.4 },
    { type: 'cylinder', at: [4, 5, 1], radius: 0.8, height: 0.6 },
  ],
  research: [
    { type: 'box', at: [0, 0, 0], size: [11, 11, 0.8], r: 1.5 },
    { type: 'line', plane: 'xy', depth: 0.8, points: [[2, 2.5], [9, 2.5]] },
    { type: 'line', plane: 'xy', depth: 0.8, points: [[2, 4.5], [7, 4.5]] },
    { type: 'box', at: [7, 7, 2.5], size: [5, 1.4, 1], r: 0.7 },
    { type: 'cylinder', at: [5.5, 6, 2.5], radius: 3.3, height: 1 },
    { type: 'circle', plane: 'xy', depth: 3.5, center: [5.5, 6], radius: 2.3 },
  ],
};
