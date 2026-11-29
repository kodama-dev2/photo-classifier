const fs = require('fs');
const path = require('path');
const { listPhotos } = require('./sorter');
const { listCultures, getCulture } = require('./name-banks');

function randomInt(min, maxInclusive) {
  return min + Math.floor(Math.random() * (maxInclusive - min + 1));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function capitalizePart(raw) {
  const s = String(raw || '').toLowerCase().replace(/[^a-zA-Z'-]/g, '');
  if (!s) return 'Nama';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function composeFromSyllables(pool, minSyl = 2, maxSyl = 5) {
  const count = randomInt(minSyl, maxSyl);
  const pieces = [];
  let guard = 0;
  while (pieces.length < count && guard < 40) {
    guard += 1;
    const next = pick(pool);
    if (!next) continue;
    // Avoid immediate duplicate syllable when possible
    if (pieces.length && pieces[pieces.length - 1] === next && pool.length > 1) continue;
    pieces.push(next);
  }
  return capitalizePart(pieces.join(''));
}

function generatePersonName(cultureId) {
  const culture = getCulture(cultureId) || getCulture('indonesia');
  const first = composeFromSyllables(culture.first);
  const last = composeFromSyllables(culture.last);
  return `${first} ${last}`;
}

function generateUniqueNames(cultureId, count) {
  const used = new Set();
  const names = [];
  let attempts = 0;
  const maxAttempts = Math.max(count * 40, 200);
  while (names.length < count && attempts < maxAttempts) {
    attempts += 1;
    const name = generatePersonName(cultureId);
    const key = name.toLowerCase();
    if (used.has(key)) continue;
    used.add(key);
    names.push(name);
  }
  // Fallback pad if pool exhausted
  while (names.length < count) {
    names.push(`${generatePersonName(cultureId)} ${names.length + 1}`);
  }
  return names;
}

function padNumber(n, width) {
  return String(n).padStart(Math.max(1, width || 3), '0');
}

function formatFileBase({ name, index, startNumber, useNumber, useLetterPrefix, letterPrefix }) {
  const parts = [];
  const num = Number(startNumber) + index;
  if (useNumber) {
    const digits = padNumber(num, 3);
    if (useLetterPrefix) {
      const letter = String(letterPrefix || 'X').trim().charAt(0).toUpperCase() || 'X';
      parts.push(`${letter}${digits}`);
    } else {
      parts.push(digits);
    }
  } else if (useLetterPrefix) {
    const letter = String(letterPrefix || 'X').trim().charAt(0).toUpperCase() || 'X';
    parts.push(letter);
  }
  parts.push(name);
  return parts.join(' ');
}

async function buildRenamePlan(options) {
  const dir = options.dir;
  if (!dir) return { ok: false, error: 'Folder belum dipilih' };
  const cultureId = options.cultureId || 'indonesia';
  if (!getCulture(cultureId)) return { ok: false, error: 'Budaya tidak dikenal' };

  const files = await listPhotos(dir);
  if (!files.length) return { ok: false, error: 'Tidak ada foto di folder itu' };

  const names = generateUniqueNames(cultureId, files.length);
  const useNumber = Boolean(options.useNumber);
  const useLetterPrefix = Boolean(options.useLetterPrefix);
  const letterPrefix = options.letterPrefix || 'X';
  const startNumber = Number.isFinite(Number(options.startNumber))
    ? Math.max(0, Math.floor(Number(options.startNumber)))
    : 1;

  const items = files.map((src, index) => {
    const ext = path.extname(src);
    const base = formatFileBase({
      name: names[index],
      index,
      startNumber,
      useNumber,
      useLetterPrefix,
      letterPrefix
    });
    const dest = path.join(path.dirname(src), `${base}${ext}`);
    return {
      src,
      dest,
      fromName: path.basename(src),
      toName: path.basename(dest),
      displayName: base
    };
  });

  return {
    ok: true,
    dir,
    cultureId,
    count: items.length,
    items
  };
}

async function applyRenamePlan(plan) {
  if (!plan?.items?.length) return { ok: false, error: 'Tidak ada rencana rename' };
  const operations = [];
  const errors = [];

  // Two-pass rename to avoid collisions (tmp then final)
  const temps = [];
  for (let i = 0; i < plan.items.length; i += 1) {
    const item = plan.items[i];
    try {
      const tmp = `${item.src}.__ren${i}__`;
      await fs.promises.rename(item.src, tmp);
      temps.push({ tmp, dest: item.dest, src: item.src, toName: item.toName, fromName: item.fromName });
    } catch (err) {
      errors.push({ src: item.src, error: err.message });
    }
  }

  for (const step of temps) {
    try {
      let dest = step.dest;
      if (fs.existsSync(dest)) {
        const parsed = path.parse(dest);
        let n = 2;
        while (fs.existsSync(path.join(parsed.dir, `${parsed.name} (${n})${parsed.ext}`))) n += 1;
        dest = path.join(parsed.dir, `${parsed.name} (${n})${parsed.ext}`);
      }
      await fs.promises.rename(step.tmp, dest);
      operations.push({
        op: 'rename',
        src: step.src,
        dest,
        fromName: step.fromName,
        toName: path.basename(dest)
      });
    } catch (err) {
      // try restore
      try {
        if (fs.existsSync(step.tmp) && !fs.existsSync(step.src)) {
          await fs.promises.rename(step.tmp, step.src);
        }
      } catch (_) {
        /* ignore */
      }
      errors.push({ src: step.src, error: err.message });
    }
  }

  const log = {
    at: new Date().toISOString(),
    dir: plan.dir,
    operations,
    errors
  };

  return { ok: true, log, renamed: operations.length, failed: errors.length };
}

async function undoRename(log) {
  if (!log?.operations?.length) return { ok: false, error: 'Tidak ada rename yang bisa diurungkan' };
  let undone = 0;
  const failed = [];
  for (const op of [...log.operations].reverse()) {
    try {
      if (!fs.existsSync(op.dest)) {
        failed.push({ dest: op.dest, error: 'File tujuan tidak ada' });
        continue;
      }
      if (fs.existsSync(op.src)) {
        failed.push({ dest: op.dest, error: 'Nama lama sudah terpakai' });
        continue;
      }
      await fs.promises.rename(op.dest, op.src);
      undone += 1;
    } catch (err) {
      failed.push({ dest: op.dest, error: err.message });
    }
  }
  return { ok: true, undone, failed };
}

function sampleNames(cultureId, count = 24) {
  return generateUniqueNames(cultureId || 'indonesia', count);
}

module.exports = {
  listCultures,
  generatePersonName,
  generateUniqueNames,
  formatFileBase,
  buildRenamePlan,
  applyRenamePlan,
  undoRename,
  sampleNames
};
