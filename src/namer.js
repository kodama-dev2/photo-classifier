const fs = require('fs');
const path = require('path');
const { listCultures, getCulture } = require('./name-banks');

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function normalizeCultureIds(raw) {
  const ids = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const valid = [...new Set(ids.map(String).filter((id) => getCulture(id)))];
  return valid.length ? valid : ['indonesia'];
}

function generatePersonName(cultureIds, mixMode = false) {
  const ids = normalizeCultureIds(cultureIds);
  if (mixMode && ids.length > 1) {
    const firstId = pick(ids);
    const otherIds = ids.filter((id) => id !== firstId);
    const lastId = pick(otherIds.length ? otherIds : ids);
    return `${pick(getCulture(firstId).first)} ${pick(getCulture(lastId).last)}`;
  }
  const culture = getCulture(pick(ids));
  return `${pick(culture.first)} ${pick(culture.last)}`;
}

function generateUniqueNames(cultureIds, count, mixMode = false) {
  const used = new Set();
  const names = [];
  let attempts = 0;
  const maxAttempts = Math.max(count * 60, 300);
  while (names.length < count && attempts < maxAttempts) {
    attempts += 1;
    const name = generatePersonName(cultureIds, mixMode);
    const key = name.toLowerCase();
    if (used.has(key)) continue;
    used.add(key);
    names.push(name);
  }
  while (names.length < count) {
    names.push(`${generatePersonName(cultureIds, mixMode)} ${names.length + 1}`);
  }
  return names;
}

function padNumber(n, width) {
  return String(n).padStart(Math.max(1, width || 3), '0');
}

function formatFolderName({ name, index, startNumber, useNumber, useLetterPrefix, letterPrefix }) {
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

async function listChildFolders(dir) {
  const root = path.resolve(dir);
  let entries;
  try {
    entries = await fs.promises.readdir(root, { withFileTypes: true });
  } catch (err) {
    throw new Error(err.message || 'Gagal membaca folder');
  }
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(root, entry.name))
    .sort((a, b) => a.localeCompare(b));
}

async function buildRenamePlan(options) {
  const dir = options.dir;
  if (!dir) return { ok: false, error: 'Folder belum dipilih' };

  const cultureIds = normalizeCultureIds(options.cultureIds || options.cultureId);
  const mixMode = Boolean(options.mixMode) && cultureIds.length > 1;
  const folders = await listChildFolders(dir);
  if (!folders.length) return { ok: false, error: 'Tidak ada subfolder di dalam folder itu' };

  const names = generateUniqueNames(cultureIds, folders.length, mixMode);
  const useNumber = Boolean(options.useNumber);
  const useLetterPrefix = Boolean(options.useLetterPrefix);
  const letterPrefix = options.letterPrefix || 'X';
  const startNumber = Number.isFinite(Number(options.startNumber))
    ? Math.max(0, Math.floor(Number(options.startNumber)))
    : 1;

  const items = folders.map((src, index) => {
    const base = formatFolderName({
      name: names[index],
      index,
      startNumber,
      useNumber,
      useLetterPrefix,
      letterPrefix
    });
    const dest = path.join(path.dirname(src), base);
    return {
      src,
      dest,
      fromName: path.basename(src),
      toName: base,
      displayName: base
    };
  });

  return {
    ok: true,
    dir,
    cultureIds,
    mixMode,
    count: items.length,
    items
  };
}

async function applyRenamePlan(plan) {
  if (!plan?.items?.length) return { ok: false, error: 'Tidak ada rencana rename' };
  const operations = [];
  const errors = [];

  const temps = [];
  for (let i = 0; i < plan.items.length; i += 1) {
    const item = plan.items[i];
    try {
      const tmp = `${item.src}.__ren${i}__`;
      await fs.promises.rename(item.src, tmp);
      temps.push({ tmp, dest: item.dest, src: item.src, fromName: item.fromName });
    } catch (err) {
      errors.push({ src: item.src, error: err.message });
    }
  }

  for (const step of temps) {
    try {
      let dest = step.dest;
      if (fs.existsSync(dest)) {
        let n = 2;
        while (fs.existsSync(`${step.dest} (${n})`)) n += 1;
        dest = `${step.dest} (${n})`;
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

  return {
    ok: true,
    log: {
      at: new Date().toISOString(),
      dir: plan.dir,
      operations,
      errors
    },
    renamed: operations.length,
    failed: errors.length
  };
}

async function undoRename(log) {
  if (!log?.operations?.length) return { ok: false, error: 'Tidak ada rename yang bisa diurungkan' };
  let undone = 0;
  const failed = [];
  for (const op of [...log.operations].reverse()) {
    try {
      if (!fs.existsSync(op.dest)) {
        failed.push({ dest: op.dest, error: 'Folder tujuan tidak ada' });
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

function sampleNames(cultureIds, count = 12, mixMode = false) {
  return generateUniqueNames(cultureIds, count, mixMode);
}

module.exports = {
  listCultures,
  generatePersonName,
  generateUniqueNames,
  formatFolderName,
  formatFileBase: formatFolderName,
  buildRenamePlan,
  applyRenamePlan,
  undoRename,
  sampleNames,
  listChildFolders
};
