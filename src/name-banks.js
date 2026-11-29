/**
 * Short syllable banks per culture.
 * first/last are joined (no separator); generator picks 2–5 syllables each.
 */
const CULTURES = {
  indonesia: {
    label: 'Indonesia',
    first: ['a', 'di', 'ra', 'na', 'ti', 'ka', 'ri', 'ma', 'ya', 'nu', 'si', 'la', 'de', 'wi', 'an', 'da', 'ru', 'mi', 'sha', 'lya', 'fi', 'me', 'ci', 'ayu', 'in', 'sa', 'bu', 'nga', 'me', 'la'],
    last: ['pra', 'ta', 'ma', 'wi', 'ja', 'ya', 'nu', 'gra', 'ha', 'sa', 'pu', 'tra', 'san', 'to', 'so', 'u', 'ta', 'ma', 'per', 'ka', 'sa', 'mu', 'lya', 'a', 'di', 'tya', 'war', 'da', 'na', 'ku', 'su', 'ma']
  },
  jawa: {
    label: 'Jawa',
    first: ['su', 'war', 'no', 'tri', 'jo', 'yo', 'sri', 'wa', 'ti', 'ning', 'rum', 'aji', 'ba', 'gus', 'di', 'mas', 'ga', 'lih', 'en', 'dah', 'ret', 'no', 'wu', 'lan', 'la', 'ras', 'ki', 'na', 'sih', 'ra', 'ha', 'yu'],
    last: ['su', 'kar', 'no', 'hat', 'mo', 'jo', 'yo', 'wong', 'so', 'ed', 'ha', 'di', 'pra', 'bo', 'wo', 'wi', 'do', 'do', 'har', 'to', 'no', 'pur', 'no', 'mo', 'se', 'tya', 'wan', 'wi', 'bo', 'wo']
  },
  bali: {
    label: 'Bali',
    first: ['i', 'wa', 'yan', 'ma', 'de', 'nyo', 'man', 'ke', 'tut', 'pu', 'tu', 'ko', 'mang', 'ge', 'de', 'a', 'gung', 'a', 'yu', 'de', 'wi', 'sri', 'ka', 'dek', 'luh', 'ni', 'a', 'ti', 'ka', 'a', 'ri', 'ba', 'yu'],
    last: ['su', 'kar', 'ma', 'wi', 'ja', 'ya', 'a', 'di', 'pu', 'tra', 'de', 'wa', 'ta', 'sur', 'ya', 'can', 'dra', 'ma', 'he', 'sa', 'war', 'da', 'na', 'pra', 'ta', 'ma', 'nu', 'gra', 'ha']
  },
  kalimantan: {
    label: 'Kalimantan',
    first: ['da', 'yan', 'ri', 'na', 'su', 'sang', 'ba', 'yang', 'i', 'na', 'ri', 'na', 'le', 'na', 'ro', 'ni', 'an', 'di', 'ru', 'di', 'nor', 'li', 'a', 'ma', 'ya', 'fit', 'ri', 'ha', 'na', 'ja', 'ya', 'bu', 'di'],
    last: ['da', 'yak', 'ban', 'jar', 'ku', 'tai', 'pa', 'ser', 'me', 'la', 'wi', 'ka', 'pu', 'as', 'ba', 'ri', 'to', 'ma', 'ha', 'kam', 'ta', 'yan', 'sam', 'bas', 'pon', 'ti', 'a', 'nak']
  },
  sulawesi: {
    label: 'Sulawesi',
    first: ['an', 'di', 'nur', 'ha', 'li', 'mah', 'sit', 'ti', 'ba', 'so', 'da', 'eng', 'ik', 'ka', 'ri', 'na', 'fad', 'li', 'as', 'yar', 'wah', 'yu', 'nu', 'rul', 'fit', 'ri', 'a', 'ha', 'san', 'a', 'mir'],
    last: ['bu', 'gis', 'ma', 'kas', 'sar', 'to', 'ra', 'ja', 'man', 'dar', 'go', 'ron', 'ta', 'lo', 'mi', 'na', 'ha', 'sa', 'bo', 'ne', 'wa', 'jo', 'lu', 'wu', 'pa', 'lo', 'po', 'ma', 'na', 'do']
  },
  batak: {
    label: 'Batak',
    first: ['hot', 'ma', 'ri', 'sa', 'na', 'ti', 'ur', 'ro', 'land', 'jo', 'su', 'a', 'da', 'ni', 'el', 'mar', 'tha', 'ruth', 'bo', 'ha', 'tong', 'am', 'pa', 'ru', 'li', 'an', 'mang', 'a', 'ra', 'sa', 'ha', 'la'],
    last: ['si', 'ma', 'njun', 'tak', 'na', 'ba', 'ban', 'si', 're', 'gar', 'pang', 'ga', 'be', 'an', 'ta', 'ri', 'gan', 'gin', 'ting', 'ka', 'ro', 'si', 'na', 'ga', 'hu', 'ta', 'soit', 'mar', 'pa', 'ung', 'si', 'to', 'rus']
  },
  padang: {
    label: 'Padang',
    first: ['si', 'ti', 'nur', 'ha', 'li', 'mah', 'er', 'ni', 'yen', 'ni', 'ra', 'ni', 'fit', 'ri', 'de', 'si', 'an', 'di', 'riz', 'ki', 'fau', 'zi', 'il', 'ham', 'e', 'di', 'bu', 'di', 'pu', 'tri', 'me', 'ga'],
    last: ['su', 'tan', 'da', 'tuk', 'ma', 'rah', 'ba', 'gin', 'do', 'ra', 'jo', 'pang', 'u', 'lu', 'ma', 'lin', 'ku', 'ni', 'ang', 'sya', 'fii', 'na', 'su', 'tion', 'yu', 'suf', 'rah', 'man']
  },
  aceh: {
    label: 'Aceh',
    first: ['cut', 'nyak', 'teu', 'ku', 'mu', 'ham', 'mad', 'fad', 'hil', 'rai', 'han', 'na', 'bi', 'la', 'ai', 'syah', 'zah', 'ra', 'ha', 'fiz', 'a', 'mir', 'sal', 'ma', 'fa', 'rah', 'riz', 'ki'],
    last: ['cut', 'nyak', 'dhi', 'en', 'meu', 'ti', 'a', 'ram', 'li', 'ha', 'san', 'us', 'man', 'yu', 'suf', 'ib', 'ra', 'him', 'ab', 'dul', 'lah', 'syah', 'dha', 'ni', 'mah', 'mud', 'za', 'ka', 'ri', 'a']
  },
  inggris: {
    label: 'Inggris',
    first: ['al', 'ex', 'an', 'dra', 'el', 'la', 'jai', 'den', 'ol', 'i', 'ver', 'so', 'phi', 'a', 'wil', 'li', 'am', 'em', 'i', 'ly', 'har', 'per', 'ma', 'son', 'a', 'va', 'no', 'ah', 'mi', 'a', 'e', 'than'],
    last: ['smith', 'john', 'son', 'wil', 'liams', 'brown', 'jones', 'mil', 'ler', 'da', 'vis', 'wil', 'son', 'moore', 'tay', 'lor', 'an', 'der', 'son', 'tho', 'mas', 'jack', 'son', 'white', 'har', 'ris']
  },
  malaysia: {
    label: 'Malaysia',
    first: ['nur', 'ai', 'na', 'fa', 'rah', 'a', 'mir', 'ha', 'fiz', 'sya', 'fiq', 'pu', 'te', 'ri', 'iz', 'za', 'ti', 'da', 'nish', 'ai', 'shah', 'a', 'dam', 'sa', 'ra', 'ray', 'yan', 'al', 'ya', 'za', 'ra'],
    last: ['bin', 'bin', 'ti', 'ab', 'dul', 'lah', 'rah', 'man', 'is', 'mail', 'has', 'san', 'yu', 'sof', 'ah', 'mad', 'ib', 'ra', 'him', 'oth', 'man', 'ba', 'kar', 'la', 'tif', 'ra', 'zak', 'sa', 'ad']
  },
  jepang: {
    label: 'Jepang',
    first: ['ha', 'ru', 'ki', 'yu', 'ki', 'sa', 'ku', 'ra', 'ao', 'i', 'rei', 'na', 'so', 'ra', 'kai', 'to', 'mi', 'yu', 'na', 'na', 'ri', 'ku', 'hi', 'na', 'ta', 'yu', 'i', 'ren', 'mi', 'o'],
    last: ['ta', 'na', 'ka', 'su', 'zu', 'ki', 'ya', 'ma', 'da', 'sa', 'to', 'u', 'wa', 'ta', 'na', 'be', 'i', 'to', 'na', 'ka', 'mu', 'ra', 'ko', 'ba', 'ya', 'shi', 'ka', 'to', 'yo', 'shi', 'da']
  },
  biblical: {
    label: 'Biblical',
    first: ['da', 'vid', 'mi', 'ri', 'am', 'sa', 'rah', 'e', 'li', 'jah', 'es', 'ther', 'no', 'ah', 'ruth', 'jo', 'seph', 'ma', 'ry', 'da', 'ni', 'el', 'han', 'nah', 'sa', 'mu', 'el', 'le', 'ah', 'ben'],
    last: ['ben', 'ja', 'min', 'i', 'sai', 'ah', 'ez', 'ra', 'na', 'than', 'so', 'lo', 'mon', 'a', 'bra', 'ham', 'i', 'saac', 'ja', 'cob', 'mo', 'ses', 'aa', 'ron', 'ca', 'leb', 'jo', 'shu', 'a']
  },
  arabian: {
    label: 'Arabian',
    first: ['lay', 'la', 'za', 'ra', 'ya', 'min', 'a', 'mir', 'sa', 'mir', 'noor', 'o', 'mar', 'ra', 'na', 'fa', 'rid', 'yas', 'min', 'ka', 'rim', 'na', 'di', 'a', 'ma', 'lik', 'lei', 'la', 'has', 'san'],
    last: ['al', 'ra', 'shid', 'ibn', 'sa', 'eed', 'has', 'san', 'ka', 'rim', 'fa', 'rouk', 'nas', 'ser', 'za', 'hir', 'ma', 'lik', 'ab', 'dul', 'lah', 'rah', 'man', 'ha', 'kim', 'qa', 'dir', 'sul', 'tan']
  },
  yunani: {
    label: 'Yunani',
    first: ['a', 'lex', 'an', 'dra', 'ni', 'kos', 'e', 'le', 'ni', 'di', 'mi', 'tra', 'io', 'an', 'nis', 'so', 'fi', 'a', 'he', 'le', 'na', 'the', 'a', 'a', 'pol', 'lo', 'i', 'ris', 'daph', 'ne'],
    last: ['pa', 'pa', 'do', 'pou', 'los', 'ni', 'ko', 'la', 'ou', 'geor', 'gi', 'ou', 'di', 'mi', 'tri', 'ou', 'pe', 'trou', 'a', 'lex', 'i', 'ou', 'chris', 'tou', 'an', 'dre', 'as', 'stav', 'ros']
  },
  spain: {
    label: 'Spain',
    first: ['so', 'fi', 'a', 'lu', 'cas', 'mar', 'i', 'a', 'die', 'go', 'car', 'men', 'pa', 'blo', 'lu', 'ci', 'a', 'ma', 'te', 'o', 'e', 'le', 'na', 'ja', 'vier', 'i', 'nes', 'ra', 'ul', 'cla', 'ra'],
    last: ['gar', 'ci', 'a', 'ro', 'dri', 'guez', 'mar', 'ti', 'nez', 'lo', 'pez', 'her', 'nan', 'dez', 'gon', 'za', 'lez', 'pe', 'rez', 'san', 'chez', 'ra', 'mi', 'rez', 'tor', 'res', 'flo', 'res']
  },
  romawi: {
    label: 'Romawi novelic',
    first: ['au', 're', 'li', 'a', 'lu', 'ci', 'us', 'oc', 'ta', 'vi', 'a', 'mar', 'cus', 'ju', 'li', 'a', 'se', 've', 'rus', 'clau', 'di', 'a', 'va', 'le', 'ri', 'us', 'fla', 'vi', 'a', 'cas', 'si', 'us'],
    last: ['max', 'i', 'mus', 'au', 're', 'li', 'us', 'cae', 'sar', 'fla', 'vi', 'us', 'va', 'le', 'ri', 'us', 'cor', 'ne', 'li', 'us', 'ju', 'li', 'us', 'clau', 'di', 'us', 'an', 'to', 'ni', 'us', 'sep', 'ti', 'mus']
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
