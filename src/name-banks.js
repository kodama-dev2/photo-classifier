/**
 * Female first names + surnames per culture.
 * Generator picks one first + one last.
 */
const CULTURES = {
  indonesia: {
    label: 'Indonesia',
    first: [
      'Alya', 'Citra', 'Dewi', 'Dian', 'Gita', 'Hana', 'Indah', 'Kartika', 'Lestari', 'Maya',
      'Nadia', 'Putri', 'Sari', 'Sinta', 'Tari', 'Wulan', 'Yuni', 'Zahra', 'Aruna', 'Nanda',
      'Melati', 'Rani', 'Ayu', 'Intan', 'Larissa', 'Fira', 'Nisa', 'Salsa', 'Tania', 'Vina'
    ],
    last: [
      'Pratama', 'Wijaya', 'Nugraha', 'Saputri', 'Santoso', 'Utami', 'Kusuma', 'Hidayat',
      'Rahman', 'Safitri', 'Anggraini', 'Mahardika', 'Wardani', 'Permata', 'Lestari', 'Sari'
    ]
  },
  jawa: {
    label: 'Jawa',
    first: [
      'Endah', 'Laras', 'Retno', 'Sri', 'Wulan', 'Hartini', 'Kinasih', 'Rahayu', 'Wahyuni',
      'Sutrisni', 'Tri', 'Ningrum', 'Diah', 'Ratih', 'Sulis', 'Yuli', 'Fitri', 'Anjani'
    ],
    last: [
      'Susilo', 'Widodo', 'Hartati', 'Purnama', 'Wibowo', 'Setyaningsih', 'Prabawati',
      'Santoso', 'Nugroho', 'Handayani', 'Prayogi', 'Wardoyo', 'Sumarni'
    ]
  },
  bali: {
    label: 'Bali',
    first: [
      'Putu', 'Made', 'Nyoman', 'Ketut', 'Kadek', 'Komang', 'Ayu', 'Luh', 'Dewi', 'Nia',
      'Tika', 'Sri', 'Ari', 'Suta', 'Wayan', 'Candra', 'Sari', 'Laksmi'
    ],
    last: [
      'Wijaya', 'Adiputri', 'Suryawati', 'Mahendri', 'Santika', 'Wardani', 'Pratama',
      'Nugraha', 'Dharmawati', 'Suardani', 'Cahyani', 'Utami'
    ]
  },
  kalimantan: {
    label: 'Kalimantan',
    first: [
      'Rina', 'Lena', 'Norlia', 'Maya', 'Fitri', 'Hana', 'Rani', 'Intan', 'Nia', 'Surya',
      'Alya', 'Dewi', 'Sari', 'Lina', 'Yuni', 'Putri'
    ],
    last: [
      'Dayak', 'Banjar', 'Mahakam', 'Kapuas', 'Barito', 'Sanggau', 'Sambas', 'Melawi',
      'Pasir', 'Kutai', 'Pontianak'
    ]
  },
  sulawesi: {
    label: 'Sulawesi',
    first: [
      'Sitti', 'Rina', 'Nurul', 'Mega', 'Ika', 'Andi', 'Halimah', 'Fitria', 'Aisyah',
      'Nabila', 'Sari', 'Putri', 'Dewi', 'Lestari', 'Yulia', 'Amira'
    ],
    last: [
      'Bugis', 'Makassar', 'Toraja', 'Mandar', 'Gorontalo', 'Minahasa', 'Bone', 'Luwu',
      'Manado', 'Kendari', 'Palopo'
    ]
  },
  batak: {
    label: 'Batak',
    first: [
      'Tiur', 'Martha', 'Ruth', 'Irma', 'Roma', 'Tia', 'Hotma', 'Naomi', 'Debora',
      'Maria', 'Lina', 'Siska', 'Rina', 'Yanti', 'Ester', 'Hanna'
    ],
    last: [
      'Simanjuntak', 'Nababan', 'Siregar', 'Panggabean', 'Tarigan', 'Ginting', 'Sinaga',
      'Hutasoit', 'Panjaitan', 'Marpaung', 'Sitorus', 'Situmorang'
    ]
  },
  padang: {
    label: 'Padang',
    first: [
      'Siti', 'Nur', 'Erni', 'Yenni', 'Fitri', 'Desi', 'Putri', 'Mega', 'Linda', 'Weni',
      'Halimah', 'Rani', 'Sari', 'Alya', 'Nisa', 'Yulia'
    ],
    last: [
      'Sutan', 'Datuk', 'Bagindo', 'Nasution', 'Yusuf', 'Rahman', 'Anwar', 'Hasibuan',
      'Lubis', 'Syafii', 'Malin'
    ]
  },
  aceh: {
    label: 'Aceh',
    first: [
      'Cut', 'Nyak', 'Nabila', 'Aisyah', 'Zahra', 'Salma', 'Farah', 'Putri', 'Sari',
      'Meutia', 'Rina', 'Hana', 'Laila', 'Nadia', 'Fira', 'Amira'
    ],
    last: [
      'Meutia', 'Ramli', 'Hasan', 'Usman', 'Yusuf', 'Ibrahim', 'Abdullah', 'Syah',
      'Mahmud', 'Zakaria', 'Latief', 'Dhien'
    ]
  },
  inggris: {
    label: 'Inggris',
    first: [
      'Emma', 'Sophia', 'Emily', 'Harper', 'Ava', 'Mia', 'Lily', 'Grace', 'Olivia',
      'Charlotte', 'Amelia', 'Isabella', 'Ella', 'Chloe', 'Nora', 'Lucy'
    ],
    last: [
      'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson',
      'Taylor', 'Anderson', 'Thomas', 'Moore', 'Martin', 'Clark'
    ]
  },
  malaysia: {
    label: 'Malaysia',
    first: [
      'Aina', 'Farah', 'Puteri', 'Izzati', 'Aishah', 'Sara', 'Alya', 'Zara', 'Nur',
      'Siti', 'Amira', 'Hana', 'Nadia', 'Lina', 'Sofea', 'Iris'
    ],
    last: [
      'Abdullah', 'Rahman', 'Ismail', 'Hassan', 'Yusof', 'Ahmad', 'Ibrahim', 'Othman',
      'Bakar', 'Latif', 'Razak', 'Hashim'
    ]
  },
  jepang: {
    label: 'Jepang',
    first: [
      'Sakura', 'Aoi', 'Reina', 'Miyu', 'Hinata', 'Yui', 'Mio', 'Hana', 'Nana', 'Yuki',
      'Akari', 'Mei', 'Rina', 'Sora', 'Koharu', 'Ayaka'
    ],
    last: [
      'Tanaka', 'Suzuki', 'Yamada', 'Sato', 'Watanabe', 'Ito', 'Nakamura', 'Kobayashi',
      'Kato', 'Yoshida', 'Yamamoto', 'Matsumoto'
    ]
  },
  biblical: {
    label: 'Biblical',
    first: [
      'Miriam', 'Sarah', 'Esther', 'Ruth', 'Mary', 'Hannah', 'Leah', 'Abigail', 'Rachel',
      'Rebecca', 'Deborah', 'Naomi', 'Martha', 'Elizabeth', 'Judith', 'Anna'
    ],
    last: [
      'Isaiah', 'Ezra', 'Nathan', 'Solomon', 'Abraham', 'Jacob', 'Moses', 'Aaron',
      'Caleb', 'Joshua', 'Matthew', 'Luke', 'Peter', 'Paul'
    ]
  },
  arabian: {
    label: 'Arabian',
    first: [
      'Layla', 'Zara', 'Noor', 'Rana', 'Yasmin', 'Nadia', 'Leila', 'Amina', 'Salma',
      'Farah', 'Aisha', 'Maryam', 'Hana', 'Lina', 'Samira', 'Dalia'
    ],
    last: [
      'Alrashid', 'Saeed', 'Hassan', 'Karim', 'Farouk', 'Nasser', 'Zahir', 'Malik',
      'Abdullah', 'Rahman', 'Hakim', 'Qadir', 'Sultan'
    ]
  },
  yunani: {
    label: 'Yunani',
    first: [
      'Alexandra', 'Eleni', 'Dimitra', 'Sofia', 'Helena', 'Thea', 'Iris', 'Daphne',
      'Aria', 'Maria', 'Niki', 'Chloe', 'Athena', 'Calliope', 'Zoe', 'Irene'
    ],
    last: [
      'Papadopoulos', 'Nikolaou', 'Georgiou', 'Dimitriou', 'Petrou', 'Alexiou',
      'Christou', 'Andreou', 'Stavrou', 'Kostas'
    ]
  },
  spain: {
    label: 'Spain',
    first: [
      'Sofia', 'Maria', 'Carmen', 'Lucia', 'Elena', 'Ines', 'Clara', 'Ana', 'Isabel',
      'Valentina', 'Camila', 'Paula', 'Laura', 'Martina', 'Julia', 'Alba'
    ],
    last: [
      'Garcia', 'Rodriguez', 'Martinez', 'Lopez', 'Hernandez', 'Gonzalez', 'Perez',
      'Sanchez', 'Ramirez', 'Torres', 'Flores', 'Diaz'
    ]
  },
  romawi: {
    label: 'Romawi',
    first: [
      'Aurelia', 'Octavia', 'Julia', 'Claudia', 'Flavia', 'Livia', 'Helena', 'Cornelia',
      'Valeria', 'Lucia', 'Drusilla', 'Antonia', 'Faustina', 'Sabina', 'Portia', 'Camilla'
    ],
    last: [
      'Maxima', 'Aurelia', 'Flavia', 'Valeria', 'Cornelia', 'Julia', 'Claudia',
      'Antonia', 'Septima', 'Fabia', 'Scipia', 'Brutus'
    ]
  }
};

function listCultures() {
  return Object.entries(CULTURES).map(([id, value]) => ({ id, label: value.label }));
}

function getCulture(id) {
  return CULTURES[id] || null;
}

module.exports = {
  CULTURES,
  listCultures,
  getCulture
};
