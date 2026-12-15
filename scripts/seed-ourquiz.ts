import "dotenv/config";

import { hashSync } from "bcryptjs";
import { eq } from "drizzle-orm";

import {
  bankQuestions,
  db,
  otpCodes,
  practiceAnswers,
  practiceSessions,
  subjects,
  topics,
  users,
} from "../src/lib/db";
import { hashOtp } from "../src/lib/otp";

type SeedQuestion = {
  topicSlug: string;
  difficulty: "mudah" | "sedang" | "hots";
  isRemedial?: boolean;
  isPremium?: boolean;
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conceptHint: string;
  partnerAuthor: string;
};

type SeedSubject = {
  slug: string;
  name: string;
  category: "UTBK-SNBT" | "Olimpiade" | "Perkuliahan" | "Umum";
  description: string;
  partnerName: string;
  isPremium: boolean;
  topics: { slug: string; name: string; description: string }[];
  questions: SeedQuestion[];
};

const CATALOG: SeedSubject[] = [
  {
    slug: "matematika-utbk",
    name: "Penalaran Kuantitatif & Matematika",
    category: "UTBK-SNBT",
    description:
      "Bank soal adaptif persiapan UTBK-SNBT: Aljabar Dasar, Geometri, dan Logika Kuantitatif terkalibrasi dari tingkat Mudah hingga HOTS.",
    partnerName: "Tim Kurasi Matematika — Tutor UTBK & Dosen UB",
    isPremium: false,
    topics: [
      {
        slug: "aljabar-dasar",
        name: "Aljabar Dasar",
        description: "Persamaan linear, kuadrat, manipulasi bentuk aljabar, dan sistem persamaan.",
      },
      {
        slug: "geometri",
        name: "Geometri",
        description: "Pythagoras, bangun datar, sudut, luas, keliling, dan trigonometri segitiga.",
      },
      {
        slug: "logika-kuantitatif",
        name: "Logika Kuantitatif",
        description: "Barisan, statistika dasar, peluang, permutasi, dan penalaran numerik.",
      },
    ],
    questions: [
      // Aljabar Dasar - Remedial & Mudah
      {
        topicSlug: "aljabar-dasar",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Jika 2x + 4 = 12, berapakah nilai x?",
        optionA: "2",
        optionB: "4",
        optionC: "6",
        optionD: "8",
        correctOption: "B",
        explanation: "Kurangi kedua ruas dengan 4 sehingga 2x = 8, lalu bagi kedua ruas dengan 2 untuk memperoleh x = 4.",
        conceptHint: "Pindahkan konstanta ke ruas kanan terlebih dahulu (tandanya berubah), baru bagi dengan koefisien x.",
        partnerAuthor: "Drs. Hendra Wijaya (Mitra Guru Matematika)",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Hasil penyederhanaan dari 5a - 2a + 7 adalah...",
        optionA: "3a + 7",
        optionB: "7a + 7",
        optionC: "10a",
        optionD: "3a - 7",
        correctOption: "A",
        explanation: "Suku sejenis 5a dan -2a dapat dikurangkan menjadi 3a, sementara konstanta +7 tetap.",
        conceptHint: "Hanya suku dengan variabel yang sama (sejenis) yang dapat dijumlahkan atau dikurangkan.",
        partnerAuthor: "Drs. Hendra Wijaya (Mitra Guru Matematika)",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "mudah",
        text: "Jika 3x - 7 = 11, maka nilai dari x + 2 adalah...",
        optionA: "6",
        optionB: "7",
        optionC: "8",
        optionD: "9",
        correctOption: "C",
        explanation: "3x = 11 + 7 = 18 sehingga x = 6. Maka x + 2 = 6 + 2 = 8.",
        conceptHint: "Cari nilai x dulu, lalu jangan lupa substitusikan ke ekspresi yang ditanyakan (x + 2).",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "mudah",
        text: "Nilai x yang memenuhi persamaan 4(x - 1) = 2x + 6 adalah...",
        optionA: "3",
        optionB: "4",
        optionC: "5",
        optionD: "6",
        correctOption: "C",
        explanation: "4x - 4 = 2x + 6 → 2x = 10 → x = 5.",
        conceptHint: "Gunakan sifat distributif a(b - c) = ab - ac untuk membuka tanda kurung.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "mudah",
        text: "Jika f(x) = 2x + 5, berapakah nilai f(4)?",
        optionA: "11",
        optionB: "13",
        optionC: "15",
        optionD: "17",
        correctOption: "B",
        explanation: "Substitusikan x = 4: f(4) = 2(4) + 5 = 8 + 5 = 13.",
        conceptHint: "Ganti setiap huruf x pada rumus fungsi dengan angka 4.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      // Aljabar Dasar - Sedang
      {
        topicSlug: "aljabar-dasar",
        difficulty: "sedang",
        text: "Jika x + 1/x = 5, maka nilai dari x² + 1/x² adalah...",
        optionA: "21",
        optionB: "23",
        optionC: "25",
        optionD: "27",
        correctOption: "B",
        explanation: "Kuadratkan kedua ruas: (x + 1/x)² = x² + 2 + 1/x² = 25, sehingga x² + 1/x² = 25 - 2 = 23.",
        conceptHint: "Ingat identitas kuadrat sempurna: (a + b)² = a² + 2ab + b².",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "sedang",
        text: "Diketahui sistem persamaan 2x + y = 11 dan x - y = 1. Nilai dari 3x + 2y adalah...",
        optionA: "16",
        optionB: "18",
        optionC: "20",
        optionD: "22",
        correctOption: "B",
        explanation: "Jumlahkan kedua persamaan: 3x = 12 → x = 4, sehingga y = 3. Maka 3(4) + 2(3) = 12 + 6 = 18.",
        conceptHint: "Eliminasi variabel y dengan menjumlahkan kedua persamaan karena koefisiennya +1 dan -1.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "sedang",
        text: "Himpunan penyelesaian pertidaksamaan 2x - 5 < 3x + 1 adalah...",
        optionA: "x > -6",
        optionB: "x < -6",
        optionC: "x > 6",
        optionD: "x < 6",
        correctOption: "A",
        explanation: "-5 - 1 < 3x - 2x → -6 < x, atau x > -6.",
        conceptHint: "Jika membagi/mengali pertidaksamaan dengan bilangan negatif, tanda pertidaksamaan berbalik.",
        partnerAuthor: "Drs. Hendra Wijaya (Mitra Guru Matematika)",
      },
      // Aljabar Dasar - HOTS
      {
        topicSlug: "aljabar-dasar",
        difficulty: "hots",
        text: "Jika α dan β adalah akar-akar persamaan x² - 4x + 2 = 0, maka nilai α³ + β³ adalah...",
        optionA: "32",
        optionB: "40",
        optionC: "48",
        optionD: "56",
        correctOption: "B",
        explanation: "Dari Vieta: α + β = 4 dan αβ = 2. Maka α³ + β³ = (α + β)³ - 3αβ(α + β) = 64 - 3(2)(4) = 40.",
        conceptHint: "Gunakan rumus Vieta (α + β = -b/a, αβ = c/a) dan identitas pangkat tiga.",
        partnerAuthor: "Prof. Dr. Arifin (Mitra Akademik)",
      },
      {
        topicSlug: "aljabar-dasar",
        difficulty: "hots",
        isPremium: true,
        text: "Jika 2^(x+1) + 2^(x-1) = 40, maka nilai dari x² + x adalah...",
        optionA: "12",
        optionB: "20",
        optionC: "30",
        optionD: "42",
        correctOption: "B",
        explanation: "Faktorkan 2^(x-1): 2^(x-1)(4 + 1) = 40 → 2^(x-1) = 8 = 2³ → x - 1 = 3 → x = 4. Jadi x² + x = 16 + 4 = 20.",
        conceptHint: "Faktorkan pangkat terkecil yaitu 2^(x-1) agar persamaan eksponen menjadi sederhana.",
        partnerAuthor: "Prof. Dr. Arifin (Mitra Akademik)",
      },

      // Geometri - Remedial & Mudah
      {
        topicSlug: "geometri",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Segitiga siku-siku memiliki sisi tegak 3 cm dan 4 cm. Panjang sisi miringnya adalah...",
        optionA: "5 cm",
        optionB: "6 cm",
        optionC: "7 cm",
        optionD: "8 cm",
        correctOption: "A",
        explanation: "Teorema Pythagoras: c = √(3² + 4²) = √(9 + 16) = √25 = 5 cm.",
        conceptHint: "Pada segitiga siku-siku, kuadrat sisi miring sama dengan jumlah kuadrat kedua sisi tegaknya (a² + b² = c²).",
        partnerAuthor: "Rina Kusuma, S.Pd. (Mitra Tutor Geometri)",
      },
      {
        topicSlug: "geometri",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Jumlah seluruh sudut dalam pada sebuah segitiga adalah...",
        optionA: "90°",
        optionB: "180°",
        optionC: "270°",
        optionD: "360°",
        correctOption: "B",
        explanation: "Jumlah ketiga sudut dalam setiap segitiga bidang datar selalu tepat 180°.",
        conceptHint: "Segitiga = 180°, segiempat = 360°.",
        partnerAuthor: "Rina Kusuma, S.Pd. (Mitra Tutor Geometri)",
      },
      {
        topicSlug: "geometri",
        difficulty: "mudah",
        text: "Sebuah persegi panjang memiliki panjang 12 cm dan lebar 5 cm. Keliling persegi panjang tersebut adalah...",
        optionA: "17 cm",
        optionB: "34 cm",
        optionC: "60 cm",
        optionD: "30 cm",
        correctOption: "B",
        explanation: "Keliling = 2 × (p + l) = 2 × (12 + 5) = 34 cm.",
        conceptHint: "Keliling adalah jumlah seluruh sisi luar: 2p + 2l.",
        partnerAuthor: "Rina Kusuma, S.Pd. (Mitra Tutor Geometri)",
      },
      // Geometri - Sedang
      {
        topicSlug: "geometri",
        difficulty: "sedang",
        text: "Sebuah persegi memiliki panjang diagonal 10√2 cm. Berapakah luas persegi tersebut?",
        optionA: "50 cm²",
        optionB: "100 cm²",
        optionC: "150 cm²",
        optionD: "200 cm²",
        correctOption: "B",
        explanation: "Diagonal persegi d = s√2 → s = 10 cm. Maka luas persegi L = s² = 10² = 100 cm².",
        conceptHint: "Hubungan diagonal dan sisi persegi adalah d = s√2.",
        partnerAuthor: "Rina Kusuma, S.Pd. (Mitra Tutor Geometri)",
      },
      {
        topicSlug: "geometri",
        difficulty: "sedang",
        text: "Sebuah lingkaran memiliki jari-jari 14 cm. Luas juring dengan sudut pusat 90° adalah... (π = 22/7)",
        optionA: "77 cm²",
        optionB: "154 cm²",
        optionC: "308 cm²",
        optionD: "616 cm²",
        correctOption: "B",
        explanation: "Luas juring = (90°/360°) × πr² = (1/4) × (22/7) × 14 × 14 = 154 cm².",
        conceptHint: "Sudut 90° adalah seperempat dari lingkaran penuh (360°).",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      // Geometri - HOTS
      {
        topicSlug: "geometri",
        difficulty: "hots",
        text: "Pada segitiga ABC, diketahui AB = 6 cm, AC = 8 cm, dan ∠A = 60°. Panjang sisi BC adalah...",
        optionA: "2√13 cm",
        optionB: "2√19 cm",
        optionC: "10 cm",
        optionD: "4√3 cm",
        correctOption: "A",
        explanation: "Aturan kosinus: BC² = 6² + 8² - 2(6)(8)cos 60° = 36 + 64 - 48 = 52 → BC = √52 = 2√13 cm.",
        conceptHint: "Gunakan Aturan Kosinus: a² = b² + c² - 2bc cos A, dengan cos 60° = 1/2.",
        partnerAuthor: "Tim Kurasi Olimpiade OurQuiz",
      },

      // Logika Kuantitatif - Remedial & Mudah
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Suku berikutnya dari barisan aritmetika 3, 7, 11, 15, ... adalah...",
        optionA: "17",
        optionB: "18",
        optionC: "19",
        optionD: "21",
        correctOption: "C",
        explanation: "Beda antar suku konstan (+4), sehingga suku berikutnya adalah 15 + 4 = 19.",
        conceptHint: "Pada barisan aritmetika, selisih antara dua suku berurutan selalu tetap.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Rata-rata dari data 6, 8, 10, dan 12 adalah...",
        optionA: "8",
        optionB: "9",
        optionC: "10",
        optionD: "11",
        correctOption: "B",
        explanation: "Rata-rata = (6 + 8 + 10 + 12) / 4 = 36 / 4 = 9.",
        conceptHint: "Jumlahkan semua nilai data lalu bagi dengan banyaknya data.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "mudah",
        text: "Sebuah dadu bersisi enam dilempar sekali. Peluang muncul mata dadu genap adalah...",
        optionA: "1/6",
        optionB: "1/3",
        optionC: "1/2",
        optionD: "2/3",
        correctOption: "C",
        explanation: "Mata dadu genap ada 3 kemungkinan {2, 4, 6} dari 6 ruang sampel, sehingga peluang = 3/6 = 1/2.",
        conceptHint: "Peluang = banyaknya kejadian yang diinginkan dibagi total semua kemungkinan.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      // Logika Kuantitatif - Sedang
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "sedang",
        text: "Rata-rata nilai 4 siswa adalah 75. Setelah 1 siswa baru bergabung, rata-ratanya menjadi 78. Nilai siswa baru tersebut adalah...",
        optionA: "86",
        optionB: "88",
        optionC: "90",
        optionD: "92",
        correctOption: "C",
        explanation: "Total awal = 4 × 75 = 300. Total baru = 5 × 78 = 390. Maka nilai siswa baru = 390 - 300 = 90.",
        conceptHint: "Hitung total nilai sebelum dan sesudah siswa baru masuk, lalu cari selisihnya.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "sedang",
        text: "Jumlah 5 suku pertama barisan geometri 2, 6, 18, ... adalah...",
        optionA: "162",
        optionB: "242",
        optionC: "244",
        optionD: "486",
        correctOption: "B",
        explanation: "a = 2, r = 3. S5 = a(r⁵ - 1)/(r - 1) = 2(243 - 1)/2 = 242.",
        conceptHint: "Gunakan rumus deret geometri Sn = a(r^n - 1) / (r - 1) untuk r > 1.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
      // Logika Kuantitatif - HOTS
      {
        topicSlug: "logika-kuantitatif",
        difficulty: "hots",
        text: "Dari 6 orang akan dipilih 1 ketua, 1 sekretaris, dan 1 bendahara. Banyaknya susunan pengurus berbeda yang mungkin adalah...",
        optionA: "20",
        optionB: "60",
        optionC: "120",
        optionD: "216",
        correctOption: "C",
        explanation: "Karena jabatan memperhatikan urutan, gunakan permutasi P(6,3) = 6 × 5 × 4 = 120 susunan.",
        conceptHint: "Jika posisi/jabatan berbeda (urutan penting), gunakan Permutasi, bukan Kombinasi.",
        partnerAuthor: "Tim Kurasi UTBK OurQuiz",
      },
    ],
  },
  {
    slug: "algoritma-pemrograman",
    name: "Algoritma & Struktur Data",
    category: "Perkuliahan",
    description:
      "Latihan evaluasi perkuliahan Teknik Informatika & Sistem Informasi: Kompleksitas Big-O, Struktur Data, dan Rekursi.",
    partnerName: "Komunitas Praktisi & Dosen TI Vokasi UB",
    isPremium: false,
    topics: [
      {
        slug: "struktur-data",
        name: "Struktur Data & Big-O",
        description: "Array, Linked List, Stack, Queue, Hash Map, dan analisis kompleksitas waktu.",
      },
      {
        slug: "logika-rekursi",
        name: "Logika & Rekursi",
        description: "Base case, divide and conquer, sorting, dan binary search.",
      },
    ],
    questions: [
      {
        topicSlug: "struktur-data",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Struktur data yang bekerja dengan prinsip LIFO (Last In, First Out) adalah...",
        optionA: "Queue",
        optionB: "Stack",
        optionC: "Linked List",
        optionD: "Binary Tree",
        correctOption: "B",
        explanation: "Stack (tumpukan) mengeluarkan elemen yang paling terakhir masuk terlebih dahulu (LIFO).",
        conceptHint: "Bayangkan tumpukan piring: yang terakhir ditaruh di atas akan diambil pertama kali.",
        partnerAuthor: "Dosen TI Vokasi (Mitra Akademik)",
      },
      {
        topicSlug: "struktur-data",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Kompleksitas waktu untuk mengakses elemen ke-i pada sebuah Array secara langsung adalah...",
        optionA: "O(1)",
        optionB: "O(log n)",
        optionC: "O(n)",
        optionD: "O(n²)",
        correctOption: "A",
        explanation: "Array disimpan secara kontigu di memori sehingga alamat elemen ke-i dihitung langsung dalam waktu konstan O(1).",
        conceptHint: "Akses indeks array langsung tidak memerlukan iterasi/loop.",
        partnerAuthor: "Dosen TI Vokasi (Mitra Akademik)",
      },
      {
        topicSlug: "struktur-data",
        difficulty: "mudah",
        text: "Struktur data yang paling tepat untuk mensimulasikan antrean layanan pelanggan (FIFO) adalah...",
        optionA: "Stack",
        optionB: "Queue",
        optionC: "Graph",
        optionD: "Heap",
        correctOption: "B",
        explanation: "Queue menggunakan prinsip FIFO (First In, First Out) di mana elemen pertama masuk diproses pertama.",
        conceptHint: "FIFO = First In, First Out, sama seperti antrean kasir.",
        partnerAuthor: "Dosen TI Vokasi (Mitra Akademik)",
      },
      {
        topicSlug: "struktur-data",
        difficulty: "sedang",
        text: "Kompleksitas waktu rata-rata untuk pencarian (lookup) pada Hash Table yang baik adalah...",
        optionA: "O(1)",
        optionB: "O(log n)",
        optionC: "O(n)",
        optionD: "O(n log n)",
        correctOption: "A",
        explanation: "Fungsi hash memetakan key langsung ke bucket indeks, menghasilkan rata-rata kompleksitas O(1).",
        conceptHint: "Hash Table menghindari pencarian berurutan dengan memetakan key ke indeks bucket.",
        partnerAuthor: "Praktisi Software Engineer (Mitra)",
      },
      {
        topicSlug: "struktur-data",
        difficulty: "hots",
        text: "Pada Binary Search Tree (BST) yang tidak seimbang (degenerate/skewed) dengan n node, kompleksitas pencarian kasus terburuknya adalah...",
        optionA: "O(1)",
        optionB: "O(log n)",
        optionC: "O(n)",
        optionD: "O(n log n)",
        correctOption: "C",
        explanation: "BST yang miring sepenuhnya menyerupai Linked List dengan tinggi n, sehingga worst-case lookup adalah O(n).",
        conceptHint: "Pikirkan apa yang terjadi jika data dimasukkan secara terurut ke BST biasa tanpa balancing (AVL/Red-Black).",
        partnerAuthor: "Praktisi Software Engineer (Mitra)",
      },
      {
        topicSlug: "logika-rekursi",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Syarat utama agar fungsi rekursif tidak mengalami infinite recursion (stack overflow) adalah memiliki...",
        optionA: "Loop for",
        optionB: "Base case (kondisi berhenti)",
        optionC: "Variabel global",
        optionD: "Array statis",
        correctOption: "B",
        explanation: "Base case menghentikan pemanggilan diri sendiri sehingga rekursi selesai dengan aman.",
        conceptHint: "Setiap fungsi rekursif wajib punya kondisi berhenti yang pasti tercapai.",
        partnerAuthor: "Dosen TI Vokasi (Mitra Akademik)",
      },
      {
        topicSlug: "logika-rekursi",
        difficulty: "sedang",
        text: "Algoritma Binary Search hanya dapat bekerja dengan benar apabila data input dalam kondisi...",
        optionA: "Acak",
        optionB: "Terurut (sorted)",
        optionC: "Berukuran genap",
        optionD: "Berisi bilangan positif saja",
        correctOption: "B",
        explanation: "Binary Search membuang separuh ruang pencarian di tiap langkah berdasarkan perbandingan nilai, yang hanya valid jika data terurut.",
        conceptHint: "Tanpa urutan, kita tidak tahu apakah target ada di sisi kiri atau kanan titik tengah.",
        partnerAuthor: "Praktisi Software Engineer (Mitra)",
      },
      {
        topicSlug: "logika-rekursi",
        difficulty: "hots",
        text: "Relasi rekurensi T(n) = 2T(n/2) + O(n) yang menggambarkan algoritma Merge Sort memiliki kompleksitas waktu...",
        optionA: "O(n)",
        optionB: "O(n log n)",
        optionC: "O(n²)",
        optionD: "O(log n)",
        correctOption: "B",
        explanation: "Berdasarkan Master Theorem kasus 2 (a=2, b=2, f(n)=n), solusi T(n) = Θ(n log n).",
        conceptHint: "Pohon rekursinya memiliki kedalaman log₂(n) dan total kerja di tiap tingkat adalah O(n).",
        partnerAuthor: "Praktisi Software Engineer (Mitra)",
      },
    ],
  },
  {
    slug: "fisika-olimpiade",
    name: "Fisika Mekanika & Olimpiade",
    category: "Olimpiade",
    description:
      "Soal-soal analisis fisika bertingkat untuk persiapan OSN/Olimpiade Sains dan seleksi masuk perguruan tinggi favorit.",
    partnerName: "Tim Pembina Olimpiade Fisika Nasional",
    isPremium: false,
    topics: [
      {
        slug: "kinematika-dinamika",
        name: "Kinematika & Dinamika",
        description: "GLB, GLBB, Hukum Newton, gaya gesek, dan gerak parabola.",
      },
      {
        slug: "usaha-energi",
        name: "Usaha & Energi",
        description: "Energi kinetik, potensial, hukum kekekalan energi mekanik, dan daya.",
      },
    ],
    questions: [
      {
        topicSlug: "kinematika-dinamika",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Sebuah benda bermassa 4 kg diberi gaya total 20 N. Percepatan benda tersebut adalah...",
        optionA: "2 m/s²",
        optionB: "4 m/s²",
        optionC: "5 m/s²",
        optionD: "80 m/s²",
        correctOption: "C",
        explanation: "Hukum II Newton: a = F / m = 20 / 4 = 5 m/s².",
        conceptHint: "Gunakan rumus F = m × a.",
        partnerAuthor: "Pembina OSN Fisika",
      },
      {
        topicSlug: "kinematika-dinamika",
        difficulty: "mudah",
        text: "Mobil bergerak dari keadaan diam dengan percepatan konstan 3 m/s². Kecepatannya setelah 6 detik adalah...",
        optionA: "9 m/s",
        optionB: "12 m/s",
        optionC: "18 m/s",
        optionD: "24 m/s",
        correctOption: "C",
        explanation: "v = v₀ + a·t = 0 + 3 × 6 = 18 m/s.",
        conceptHint: "Keadaan diam berarti kecepatan awal v₀ = 0.",
        partnerAuthor: "Pembina OSN Fisika",
      },
      {
        topicSlug: "kinematika-dinamika",
        difficulty: "sedang",
        text: "Sebuah bola dilempar vertikal ke atas dengan kecepatan awal 20 m/s (g = 10 m/s²). Tinggi maksimum yang dicapai bola adalah...",
        optionA: "10 m",
        optionB: "20 m",
        optionC: "30 m",
        optionD: "40 m",
        correctOption: "B",
        explanation: "Di titik tertinggi v = 0, sehingga h_max = v₀² / (2g) = 400 / 20 = 20 m.",
        conceptHint: "Pada tinggi maksimum, kecepatan vertikal bola sesaat bernilai 0.",
        partnerAuthor: "Pembina OSN Fisika",
      },
      {
        topicSlug: "kinematika-dinamika",
        difficulty: "hots",
        text: "Balok 2 kg dan 3 kg dihubungkan tali ringan di atas lantai licin lalu ditarik gaya horizontal 25 N pada balok 3 kg. Besar tegangan tali penghubungnya adalah...",
        optionA: "5 N",
        optionB: "10 N",
        optionC: "15 N",
        optionD: "20 N",
        correctOption: "B",
        explanation: "Percepatan sistem a = F/(m1+m2) = 25/5 = 5 m/s². Tegangan tali menarik balok 2 kg: T = m1·a = 2 × 5 = 10 N.",
        conceptHint: "Cari percepatan total sistem terlebih dahulu, lalu tinjau gaya pada balok belakang.",
        partnerAuthor: "Pembina OSN Fisika",
      },
      {
        topicSlug: "usaha-energi",
        difficulty: "mudah",
        isRemedial: true,
        text: "[Penguatan Konsep] Energi kinetik benda bermassa 2 kg yang bergerak dengan kecepatan 6 m/s adalah...",
        optionA: "12 J",
        optionB: "24 J",
        optionC: "36 J",
        optionD: "72 J",
        correctOption: "C",
        explanation: "Ek = ½ m v² = ½ × 2 × 6² = 36 Joule.",
        conceptHint: "Jangan lupa mengkuadratkan kecepatan (v²) pada rumus Ek = ½mv².",
        partnerAuthor: "Pembina OSN Fisika",
      },
      {
        topicSlug: "usaha-energi",
        difficulty: "sedang",
        text: "Benda bermassa 2 kg jatuh bebas dari ketinggian 10 m (g = 10 m/s²). Energi kinetiknya saat berada di ketinggian 4 m dari tanah adalah...",
        optionA: "80 J",
        optionB: "100 J",
        optionC: "120 J",
        optionD: "200 J",
        correctOption: "C",
        explanation: "Kekekalan energi: Ek = ΔEp = m·g·(10 - 4) = 2 × 10 × 6 = 120 Joule.",
        conceptHint: "Energi potensial yang berkurang berubah seluruhnya menjadi energi kinetik.",
        partnerAuthor: "Pembina OSN Fisika",
      },
    ],
  },
  {
    slug: "penalaran-analitis-eksklusif",
    name: "Penalaran Analitis & Silogisme (Eksklusif)",
    category: "UTBK-SNBT",
    description:
      "Paket kurasi eksklusif mitra pendidik untuk mengasah ketajaman logika deduktif, silogisme, dan interpretasi data tingkat lanjut.",
    partnerName: "Mitra Eksklusif — Penulis Soal Tes Potensi Skolastik",
    isPremium: true,
    topics: [
      {
        slug: "silogisme-deduksi",
        name: "Silogisme & Deduksi",
        description: "Penarikan kesimpulan valid, ekuivalensi logika, dan kontraposisi.",
      },
      {
        slug: "interpretasi-data",
        name: "Interpretasi Data",
        description: "Analisis tabel, persentase perubahan, dan evaluasi klaim kuantitatif.",
      },
    ],
    questions: [
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "mudah",
        isRemedial: true,
        isPremium: true,
        text: "[Penguatan Konsep] Semua mahasiswa kelas T3A mengikuti kuliah Kewirausahaan. Nadia adalah mahasiswa kelas T3A. Kesimpulan yang tepat adalah...",
        optionA: "Nadia mungkin mengikuti kuliah Kewirausahaan",
        optionB: "Nadia mengikuti kuliah Kewirausahaan",
        optionC: "Sebagian mahasiswa T3A tidak ikut kuliah",
        optionD: "Tidak dapat disimpulkan",
        correctOption: "B",
        explanation: "Modus Ponens: karena semua anggota T3A mengikuti kuliah tersebut dan Nadia anggota T3A, maka Nadia pasti mengikutinya.",
        conceptHint: "Jika 'Semua A adalah B' dan 'X adalah A', maka pasti 'X adalah B'.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "sedang",
        isPremium: true,
        text: "Pernyataan 'Jika hujan turun, maka jalanan basah' secara logika ekuivalen dengan...",
        optionA: "Jika jalanan basah, maka hujan turun",
        optionB: "Jika tidak hujan, maka jalanan tidak basah",
        optionC: "Jika jalanan tidak basah, maka hujan tidak turun",
        optionD: "Hujan turun dan jalanan tidak basah",
        correctOption: "C",
        explanation: "Implikasi p → q selalu ekuivalen dengan kontraposisinya yaitu ~q → ~p.",
        conceptHint: "Ekuivalensi implikasi adalah kontraposisi: balik posisi dan negasikan keduanya.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "hots",
        isPremium: true,
        text: "Sebuah platform EdTech mencatat kenaikan pengguna aktif 25% di bulan kedua, lalu turun 20% di bulan ketiga. Dibandingkan bulan pertama, jumlah pengguna di bulan ketiga adalah...",
        optionA: "Naik 5%",
        optionB: "Turun 5%",
        optionC: "Tetap sama (0%)",
        optionD: "Naik 2%",
        correctOption: "C",
        explanation: "Misal awal = 100. Bulan 2 = 100 × 1,25 = 125. Bulan 3 = 125 × 0,80 = 100. Jadi persentase akhirnya tepat sama (0%).",
        conceptHint: "Gunakan basis angka 100 untuk menghitung persentase bertingkat agar tidak terkecoh penjumlahan langsung.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "mudah",
        isPremium: true,
        text: "Semua peserta final olimpiade menerima sertifikat penghargaan. Sebagian siswa SMA Nusantara adalah peserta final olimpiade. Kesimpulan yang paling tepat adalah...",
        optionA: "Semua siswa SMA Nusantara menerima sertifikat penghargaan",
        optionB: "Sebagian siswa SMA Nusantara menerima sertifikat penghargaan",
        optionC: "Sebagian penerima sertifikat bukan peserta final",
        optionD: "Tidak ada siswa SMA Nusantara yang menerima sertifikat",
        correctOption: "B",
        explanation: "Karena sebagian siswa SMA Nusantara termasuk peserta final, dan semua peserta final menerima sertifikat, maka sebagian siswa SMA Nusantara pasti menerima sertifikat penghargaan.",
        conceptHint: "Gabungan premis universal ('Semua') dan partikular ('Sebagian') menghasilkan kesimpulan partikular ('Sebagian').",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "sedang",
        isPremium: true,
        text: "Jika server utama mengalami gangguan, maka ujian daring ditunda. Hari ini ujian daring tidak ditunda. Kesimpulan yang sah secara logika adalah...",
        optionA: "Server utama mengalami gangguan ringan",
        optionB: "Server utama tidak mengalami gangguan",
        optionC: "Sebagian peserta gagal mengikuti ujian",
        optionD: "Ujian daring dilaksanakan secara luring",
        correctOption: "B",
        explanation: "Modus Tollens: dari premis (p → q) dan (~q), kesimpulan yang sah adalah (~p), yaitu server utama tidak mengalami gangguan.",
        conceptHint: "Modus Tollens: jika akibatnya tidak terjadi (~q), maka sebabnya pasti tidak terjadi (~p).",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "hots",
        isPremium: true,
        text: "Diketahui premis: (1) Jika proyek selesai tepat waktu, tim mendapat bonus atau promosi. (2) Tim tidak mendapat bonus dan tidak mendapat promosi. Kesimpulan yang paling valid adalah...",
        optionA: "Proyek selesai tepat waktu tetapi bonus ditunda",
        optionB: "Proyek tidak selesai tepat waktu",
        optionC: "Sebagian anggota tim mendapat promosi",
        optionD: "Proyek selesai lebih cepat dari jadwal",
        correctOption: "B",
        explanation: "Misal p = proyek selesai tepat waktu, q = bonus, r = promosi. Premis (1): p → (q ∨ r). Premis (2): ~q ∧ ~r ≡ ~(q ∨ r) berdasarkan Hukum De Morgan. Dengan Modus Tollens, diperoleh ~p (proyek tidak selesai tepat waktu).",
        conceptHint: "Terapkan Hukum De Morgan: negasi dari (q ∨ r) adalah (~q ∧ ~r), lalu gunakan Modus Tollens.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "hots",
        isPremium: true,
        text: "Lima mahasiswa (A, B, C, D, E) duduk berderet satu baris. A selalu di sebelah B. C tidak mau duduk di ujung. D duduk tepat di sebelah kanan E. Jika E duduk di kursi paling kiri (posisi 1), dan C di posisi 3, siapakah yang mungkin duduk di kursi paling kanan (posisi 5)?",
        optionA: "A atau B",
        optionB: "Hanya A",
        optionC: "Hanya B",
        optionD: "D",
        correctOption: "A",
        explanation: "Posisi 1 = E, sehingga posisi 2 = D (tepat di kanan E). Posisi 3 = C. Tersisa posisi 4 dan 5 yang berdampingan untuk pasangan A dan B (urutan A-B atau B-A), sehingga kursi paling kanan (posisi 5) dapat ditempati A atau B.",
        conceptHint: "Tetapkan posisi yang pasti terlebih dahulu (E=1, D=2), lalu pastikan pasangan yang harus bersebelahan (A dan B) menempati dua kursi berdampingan.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "hots",
        isPremium: true,
        text: "Semua buku di rak A adalah buku referensi. Tidak ada buku referensi yang boleh dipinjam pulang. Sebagian buku milik perpustakaan berada di rak A. Kesimpulan yang pasti benar adalah...",
        optionA: "Semua buku perpustakaan tidak boleh dipinjam pulang",
        optionB: "Sebagian buku perpustakaan tidak boleh dipinjam pulang",
        optionC: "Semua buku yang tidak boleh dipinjam berada di rak A",
        optionD: "Sebagian buku referensi boleh dipinjam pulang",
        correctOption: "B",
        explanation: "Sebagian buku perpustakaan ada di rak A → buku-buku tersebut adalah buku referensi → tidak boleh dipinjam pulang. Maka sebagian buku perpustakaan tidak boleh dipinjam pulang.",
        conceptHint: "Rangkai silogisme secara berurutan: Sebagian P adalah A, Semua A adalah R, Tidak ada R yang B → Sebagian P bukan B.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "silogisme-deduksi",
        difficulty: "hots",
        isPremium: true,
        text: "Negasi yang setara secara logika dari pernyataan 'Semua siswa yang lulus seleksi mengikuti pelatihan intensif' adalah...",
        optionA: "Semua siswa yang lulus seleksi tidak mengikuti pelatihan intensif",
        optionB: "Tidak ada siswa yang lulus seleksi mengikuti pelatihan intensif",
        optionC: "Ada siswa yang lulus seleksi tetapi tidak mengikuti pelatihan intensif",
        optionD: "Ada siswa yang tidak lulus seleksi tetapi mengikuti pelatihan intensif",
        correctOption: "C",
        explanation: "Negasi dari kuantor universal ∀x (P(x) → Q(x)) adalah ∃x (P(x) ∧ ~Q(x)), yaitu ada siswa yang lulus seleksi tetapi tidak mengikuti pelatihan intensif.",
        conceptHint: "Untuk menyangkal 'Semua A adalah B', cukup tunjukkan minimal satu contoh 'Ada A yang bukan B'.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "mudah",
        isRemedial: true,
        isPremium: true,
        text: "[Penguatan Konsep] Rata-rata nilai 4 siswa adalah 80. Jika masuk 1 siswa baru dengan nilai 90, berapakah rata-rata nilai 5 siswa sekarang?",
        optionA: "81",
        optionB: "82",
        optionC: "84",
        optionD: "85",
        correctOption: "B",
        explanation: "Total awal = 4 × 80 = 320. Setelah ditambah 90, total = 410. Rata-rata baru = 410 / 5 = 82.",
        conceptHint: "Kalikan rata-rata dengan jumlah data untuk memperoleh total nilai sebelum menambahkan data baru.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "sedang",
        isPremium: true,
        text: "Toko buku memberikan diskon 20%, lalu memberikan diskon tambahan 10% dari harga setelah diskon pertama. Total diskon efektif yang diterima pembeli adalah...",
        optionA: "28%",
        optionB: "30%",
        optionC: "32%",
        optionD: "25%",
        correctOption: "A",
        explanation: "Harga akhir = 100% × 0,8 × 0,9 = 72%. Maka total diskon efektif = 100% - 72% = 28%.",
        conceptHint: "Diskon bertingkat tidak dijumlahkan langsung; kalikan faktor pengali harganya: (1 - d1)(1 - d2).",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "sedang",
        isPremium: true,
        text: "Rasio pendaftar jalur SNBP dan SNBT di sebuah sekolah adalah 3 : 5. Jika selisih pendaftar keduanya adalah 24 siswa, berapakah total pendaftar dari kedua jalur tersebut?",
        optionA: "72 siswa",
        optionB: "84 siswa",
        optionC: "96 siswa",
        optionD: "120 siswa",
        correctOption: "C",
        explanation: "Selisih rasio = 5 - 3 = 2 bagian = 24 siswa, sehingga 1 bagian = 12 siswa. Total = (3 + 5) × 12 = 8 × 12 = 96 siswa.",
        conceptHint: "Cari nilai 1 bagian rasio dari selisih yang diketahui, lalu kalikan dengan jumlah rasio total.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "hots",
        isPremium: true,
        text: "Dalam survei 200 pelajar, 120 menyukai Matematika, 110 menyukai Fisika, dan 30 tidak menyukai keduanya. Berapa persen pelajar yang menyukai KEDUANYA?",
        optionA: "25%",
        optionB: "30%",
        optionC: "35%",
        optionD: "40%",
        correctOption: "B",
        explanation: "Yang menyukai minimal satu mapel = 200 - 30 = 170. Irisan (menyukai keduanya) = 120 + 110 - 170 = 60 pelajar. Persentasenya = (60 / 200) × 100% = 30%.",
        conceptHint: "Gunakan prinsip inklusi-eksklusi: |A ∩ B| = |A| + |B| - |A ∪ B|.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "hots",
        isPremium: true,
        text: "Sebuah bimbel mencatat kelulusan kelas A (20 siswa) sebesar 90% dan kelas B (30 siswa) sebesar 70%. Jika seorang siswa dipilih acak dari gabungan kedua kelas dan ternyata lulus, berapa peluang siswa tersebut berasal dari kelas A?",
        optionA: "9/19",
        optionB: "6/13",
        optionC: "7/13",
        optionD: "9/20",
        correctOption: "B",
        explanation: "Lulus kelas A = 90% × 20 = 18 siswa. Lulus kelas B = 70% × 30 = 21 siswa. Total lulus = 18 + 21 = 39 siswa. Peluang dari kelas A = 18/39 = 6/13.",
        conceptHint: "Hitung jumlah absolut yang lulus di masing-masing kelas terlebih dahulu, lalu bagi lulus kelas A dengan total lulus.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
      {
        topicSlug: "interpretasi-data",
        difficulty: "hots",
        isPremium: true,
        text: "Pendapatan aplikasi meningkat dari Rp40 juta di Kuartal I menjadi Rp52 juta di Kuartal II, lalu menjadi Rp65 juta di Kuartal III. Pernyataan manakah yang PALING akurat?",
        optionA: "Laju pertumbuhan persentase Kuartal II lebih besar daripada Kuartal III",
        optionB: "Laju pertumbuhan persentase Kuartal III lebih besar daripada Kuartal II",
        optionC: "Laju pertumbuhan persentase kedua kuartal sama besar",
        optionD: "Kenaikan nominal Kuartal II lebih besar daripada Kuartal III",
        correctOption: "A",
        explanation: "Pertumbuhan Q2 = (52 - 40)/40 = 12/40 = 30%. Pertumbuhan Q3 = (65 - 52)/52 = 13/52 = 25%. Jadi meskipun kenaikan nominal Q3 lebih besar (13 jt vs 12 jt), laju pertumbuhan persentase Q2 (30%) lebih besar dari Q3 (25%).",
        conceptHint: "Selalu bandingkan kenaikan nominal terhadap basis periode sebelumnya untuk memperoleh laju pertumbuhan persentase.",
        partnerAuthor: "Tim Penulis TPS Eksklusif",
      },
    ],
  },
];

async function main() {
  // 1. Seed Users (Demo Student + Admin/Mitra)
  const demoEmail = "nadia@ourquiz.id";
  const adminEmail = "admin@ourquiz.id";

  await db
    .insert(users)
    .values([
      {
        name: "Nadia Pratama",
        email: demoEmail,
        passwordHash: hashSync("ourquiz123", 10),
        role: "student",
        plan: "free",
        targetExam: "UTBK-SNBT 2026",
        streakDays: 5,
      },
      {
        name: "Admin Mitra OurQuiz",
        email: adminEmail,
        passwordHash: hashSync("ourquiz123", 10),
        role: "admin",
        plan: "premium",
        targetExam: "Kurasi Bank Soal",
        streakDays: 12,
      },
    ])
    .onConflictDoNothing();

  const [demoUser] = await db.select().from(users).where(eq(users.email, demoEmail)).limit(1);

  // 2. Seed Subjects, Topics, and Bank Questions
  const topicMap = new Map<string, { id: number; subjectId: number }>();

  for (const subj of CATALOG) {
    let [existingSubj] = await db
      .select()
      .from(subjects)
      .where(eq(subjects.slug, subj.slug))
      .limit(1);

    if (!existingSubj) {
      [existingSubj] = await db
        .insert(subjects)
        .values({
          slug: subj.slug,
          name: subj.name,
          category: subj.category,
          description: subj.description,
          partnerName: subj.partnerName,
          isPremium: subj.isPremium,
        })
        .returning();
    }

    const existingTopics = await db
      .select()
      .from(topics)
      .where(eq(topics.subjectId, existingSubj.id));

    for (const t of subj.topics) {
      let found = existingTopics.find((et) => et.slug === t.slug);
      if (!found) {
        [found] = await db
          .insert(topics)
          .values({
            subjectId: existingSubj.id,
            slug: t.slug,
            name: t.name,
            description: t.description,
          })
          .returning();
      }
      topicMap.set(`${subj.slug}:${t.slug}`, { id: found.id, subjectId: existingSubj.id });
    }

    const existingQs = await db
      .select({ text: bankQuestions.text })
      .from(bankQuestions)
      .where(eq(bankQuestions.subjectId, existingSubj.id));

    const existingTexts = new Set(existingQs.map((q) => q.text));
    for (const q of subj.questions) {
      if (existingTexts.has(q.text)) continue;
      const topicRef = topicMap.get(`${subj.slug}:${q.topicSlug}`);
      if (!topicRef) continue;
      await db.insert(bankQuestions).values({
        subjectId: existingSubj.id,
        topicId: topicRef.id,
        difficulty: q.difficulty,
        isRemedial: Boolean(q.isRemedial),
        isPremium: Boolean(q.isPremium || subj.isPremium),
        text: q.text,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption,
        explanation: q.explanation,
        conceptHint: q.conceptHint,
        partnerAuthor: q.partnerAuthor,
      });
    }
  }

  // 3. Seed realistic practice history for Demo Student so Dashboard & Proactive Report shine immediately
  if (demoUser) {
    const existingSessions = await db
      .select()
      .from(practiceSessions)
      .where(eq(practiceSessions.userId, demoUser.id));

    if (existingSessions.length === 0) {
      const mtkAljabar = topicMap.get("matematika-utbk:aljabar-dasar");
      const mtkGeometri = topicMap.get("matematika-utbk:geometri");
      const mtkLogika = topicMap.get("matematika-utbk:logika-kuantitatif");

      if (mtkAljabar && mtkGeometri && mtkLogika) {
        const aljabarQs = await db
          .select()
          .from(bankQuestions)
          .where(eq(bankQuestions.topicId, mtkAljabar.id));
        const geomQs = await db
          .select()
          .from(bankQuestions)
          .where(eq(bankQuestions.topicId, mtkGeometri.id));
        const logikaQs = await db
          .select()
          .from(bankQuestions)
          .where(eq(bankQuestions.topicId, mtkLogika.id));

        const sessionId = "demo-session-utbk-01";
        await db.insert(practiceSessions).values({
          id: sessionId,
          userId: demoUser.id,
          subjectId: mtkAljabar.subjectId,
          topicId: null,
          mode: "adaptive",
          initialDifficulty: "mudah",
          currentDifficulty: "sedang",
          targetQuestions: 10,
          answeredCount: 10,
          correctCount: 7,
          status: "completed",
          startedAt: "2026-11-24T13:00:00.000Z",
          completedAt: "2026-11-24T13:14:00.000Z",
        });

        // Aljabar: improving accuracy (earlier 50%, recent 100%)
        const demoRows = [
          { q: aljabarQs[0], ok: false, sec: 28, at: "2026-11-24T13:01:00.000Z" },
          { q: aljabarQs[2], ok: true, sec: 24, at: "2026-11-24T13:02:00.000Z" },
          { q: aljabarQs[3], ok: true, sec: 19, at: "2026-11-24T13:03:00.000Z" },
          { q: aljabarQs[5], ok: true, sec: 21, at: "2026-11-24T13:04:00.000Z" },
          // Geometri: slowing down & weaker accuracy (triggers micro-diagnosis!)
          { q: geomQs[0], ok: true, sec: 22, at: "2026-11-24T13:05:00.000Z" },
          { q: geomQs[2], ok: true, sec: 26, at: "2026-11-24T13:06:00.000Z" },
          { q: geomQs[3], ok: false, sec: 48, at: "2026-11-24T13:08:00.000Z" },
          { q: geomQs[4], ok: false, sec: 54, at: "2026-11-24T13:10:00.000Z" },
          // Logika Kuantitatif: strong!
          { q: logikaQs[2], ok: true, sec: 18, at: "2026-11-24T13:11:00.000Z" },
          { q: logikaQs[3], ok: true, sec: 20, at: "2026-11-24T13:13:00.000Z" },
        ];

        for (const item of demoRows) {
          if (!item.q) continue;
          const wrongChoice = item.q.correctOption === "A" ? "B" : "A";
          await db.insert(practiceAnswers).values({
            sessionId,
            userId: demoUser.id,
            questionId: item.q.id,
            subjectId: item.q.subjectId,
            topicId: item.q.topicId,
            difficulty: item.q.difficulty,
            wasRemedial: item.q.isRemedial,
            selectedOption: item.ok ? item.q.correctOption : wrongChoice,
            isCorrect: item.ok,
            timeSpentSec: item.sec,
            transitionType: "none",
            answeredAt: item.at,
          });
        }
      }
    }
  }

  // 4. Seed Demo OTP Code so presentation/demo users can immediately activate Premium
  const demoOtpCode = "OQ-DEMO-PREM1";
  const [adminUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, adminEmail)).limit(1);
  await db
    .insert(otpCodes)
    .values({
      codeHash: hashOtp(demoOtpCode),
      codeHint: demoOtpCode.slice(-4),
      type: "premium_personal",
      institutionId: null,
      durationDays: 30,
      maxUses: 1000,
      expiresAt: null,
      revoked: false,
      createdBy: adminUser?.id ?? null,
    })
    .onConflictDoNothing();

  console.log("Seed OurQuiz Platform Bank Soal Adaptif selesai!");
  console.log("Akun Demo Pelajar : nadia@ourquiz.id / ourquiz123");
  console.log("Akun Mitra/Admin  : admin@ourquiz.id / ourquiz123");
  console.log(`Kode OTP Demo     : ${demoOtpCode} (Premium Personal 30 hari)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
