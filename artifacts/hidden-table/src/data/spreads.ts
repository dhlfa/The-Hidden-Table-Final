import type { Spread } from '../types';

export const spreads: Spread[] = [
  {
    id: 'one-card', name: 'Kartu Tunggal', description: 'Satu kartu untuk wawasan cepat atau bimbingan harian.', cardCount: 1,
    positions: [
      { name: 'Refleksi', meaning: 'Pesan atau energi utama untuk saat ini.' },
    ],
  },
  {
    id: 'three-cards', name: 'Tiga Kartu', description: 'Masa lalu, masa kini, dan kemungkinan arah.', cardCount: 3,
    positions: [
      { name: 'Masa Lalu', meaning: 'Apa yang telah membentuk situasi ini.' },
      { name: 'Masa Kini', meaning: 'Di mana Anda berada sekarang.' },
      { name: 'Kemungkinan Arah', meaning: 'Jalan yang mungkin terbuka dari sini.' },
    ],
  },
  {
    id: 'five-cards', name: 'Lima Kartu', description: 'Pandangan lebih dalam tentang situasi, pengaruh, tantangan, bimbingan, dan arah.', cardCount: 5,
    positions: [
      { name: 'Situasi Saat Ini', meaning: 'Keadaan sekarang.' },
      { name: 'Pengaruh Tersembunyi', meaning: 'Kekuatan tak terlihat yang bekerja.' },
      { name: 'Tantangan', meaning: 'Hambatan yang harus dihadapi.' },
      { name: 'Bimbingan', meaning: 'Apa yang dapat membantu Anda melangkah maju.' },
      { name: 'Kemungkinan Arah', meaning: 'Hasil yang mungkin jika jalan ini diikuti.' },
    ],
  },
  {
    id: 'relationship', name: 'Spread Hubungan', description: 'Dua sudut pandang dan jembatan yang menghubungkan keduanya.', cardCount: 5,
    positions: [
      { name: 'Anda', meaning: 'Energi dan posisi Anda dalam hubungan ini.' },
      { name: 'Orang Tersebut', meaning: 'Energi dan posisi orang lain.' },
      { name: 'Hubungan', meaning: 'Dinamika yang terjalin di antara kalian.' },
      { name: 'Tantangan', meaning: 'Hal yang menghambat hubungan ini.' },
      { name: 'Bimbingan untuk Hubungan', meaning: 'Arah yang dapat memperkuat hubungan ini.' },
    ],
  },
  {
    id: 'career', name: 'Spread Karier', description: 'Posisi Anda sekarang, peluang, hambatan, dan bimbingan untuk maju.', cardCount: 5,
    positions: [
      { name: 'Posisi Saat Ini', meaning: 'Keadaan karier Anda sekarang.' },
      { name: 'Peluang', meaning: 'Arah pertumbuhan yang terbuka.' },
      { name: 'Hambatan', meaning: 'Apa yang menghalangi kemajuan Anda.' },
      { name: 'Kekuatan Tersembunyi', meaning: 'Sumber daya dalam diri yang belum sepenuhnya digunakan.' },
      { name: 'Bimbingan untuk Karier', meaning: 'Langkah yang dapat mendukung perkembangan Anda.' },
    ],
  },
  {
    id: 'decision', name: 'Spread Keputusan', description: 'Menimbang dua pilihan beserta risiko, peluang, dan bimbingannya.', cardCount: 5,
    positions: [
      { name: 'Pilihan A', meaning: 'Jalan pertama yang dipertimbangkan.' },
      { name: 'Pilihan B', meaning: 'Jalan kedua yang dipertimbangkan.' },
      { name: 'Risiko', meaning: 'Apa yang perlu diwaspadai.' },
      { name: 'Peluang', meaning: 'Apa yang dapat diperoleh.' },
      { name: 'Bimbingan untuk Keputusan', meaning: 'Cara mendekati pilihan ini dengan lebih jernih.' },
    ],
  },
  {
    id: 'shadow', name: 'Refleksi Bayangan', description: 'Menjelajahi apa yang tersembunyi, ditakuti, dan menunggu untuk diintegrasikan.', cardCount: 5,
    positions: [
      { name: 'Ketakutan Tersembunyi', meaning: 'Apa yang belum Anda hadapi sepenuhnya.' },
      { name: 'Kekuatan Tersembunyi', meaning: 'Sumber daya yang belum disadari sepenuhnya.' },
      { name: 'Pelajaran', meaning: 'Apa yang sedang diajarkan oleh pengalaman ini.' },
      { name: 'Penyembuhan', meaning: 'Apa yang dibutuhkan untuk pulih dan berdamai.' },
      { name: 'Pertumbuhan', meaning: 'Ke arah mana integrasi ini membawa Anda.' },
    ],
  },
];

export const getSpreadById = (id: string): Spread | undefined => spreads.find((s) => s.id === id);
