const THEME_KEY = 'photo-classifier-theme';
const VIEW_KEY = 'photo-classifier-view';
const GRID_COLS_KEY = 'photo-classifier-grid-cols';

const EXCLUDE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`;

const MODE_KEY = 'photo-classifier-mode';

const state = {
  mode: localStorage.getItem(MODE_KEY) === 'namer' ? 'namer' : 'classify',
  inputDir: null,
  outputDir: null,
  referenceDir: null,
  plan: null,
  lastOutput: null,
  selectedIndex: 0,
  selectedByCluster: {},
  mergeOrder: [],
  excludeIds: new Set(),
  view: localStorage.getItem(VIEW_KEY) || 'preview',
  gridCols: normalizeGridCols(localStorage.getItem(GRID_COLS_KEY)),
  namerDir: null,
  renamePlan: null
};

const els = {
  modelStatus: document.getElementById('model-status'),
  inputPath: document.getElementById('input-path'),
  outputPath: document.getElementById('output-path'),
  referencePath: document.getElementById('reference-path'),
  threshold: document.getElementById('threshold'),
  thresholdValue: document.getElementById('threshold-value'),
  scanBtn: document.getElementById('scan-btn'),
  cancelBtn: document.getElementById('cancel-btn'),
  applyBtn: document.getElementById('apply-btn'),
  undoBtn: document.getElementById('undo-btn'),
  openOutputBtn: document.getElementById('open-output-btn'),
  mergeBtn: document.getElementById('merge-btn'),
  floatingActions: document.getElementById('floating-actions'),
  floatingHint: document.getElementById('floating-hint'),
  workModal: document.getElementById('work-modal'),
  workModalTitle: document.getElementById('work-modal-title'),
  workModalText: document.getElementById('work-modal-text'),
  workModalCount: document.getElementById('work-modal-count'),
  workModalBar: document.getElementById('work-modal-bar'),
  workModalFill: document.getElementById('work-modal-fill'),
  workModalOk: document.getElementById('work-modal-ok'),
  progressWrap: document.getElementById('progress-wrap'),
  progressText: document.getElementById('progress-text'),
  progressCount: document.getElementById('progress-count'),
  progressBar: document.getElementById('progress-bar'),
  progressFill: document.getElementById('progress-fill'),
  message: document.getElementById('message'),
  results: document.getElementById('results'),
  stats: document.getElementById('stats'),
  candidateGrid: document.getElementById('candidate-grid'),
  previewEmpty: document.getElementById('preview-empty'),
  fileRows: document.getElementById('file-rows'),
  panelPreview: document.getElementById('panel-preview'),
  panelList: document.getElementById('panel-list'),
  tabPreview: document.getElementById('tab-preview'),
  tabList: document.getElementById('tab-list'),
  themeBtn: document.getElementById('theme-btn'),
  appVersion: document.getElementById('app-version'),
  updateBtn: document.getElementById('update-btn'),
  appLede: document.getElementById('app-lede'),
  modeClassify: document.getElementById('mode-classify'),
  modeNamer: document.getElementById('mode-namer'),
  modeClassifyPanel: document.getElementById('mode-classify-panel'),
  modeNamerPanel: document.getElementById('mode-namer-panel'),
  pickNamerDir: document.getElementById('pick-namer-dir'),
  namerDirPath: document.getElementById('namer-dir-path'),
  namerCulture: document.getElementById('namer-culture'),
  namerUseNumber: document.getElementById('namer-use-number'),
  namerStart: document.getElementById('namer-start'),
  namerUseLetter: document.getElementById('namer-use-letter'),
  namerLetter: document.getElementById('namer-letter'),
  namerExample: document.getElementById('namer-example'),
  namerSampleBtn: document.getElementById('namer-sample-btn'),
  namerPreviewBtn: document.getElementById('namer-preview-btn'),
  namerApplyBtn: document.getElementById('namer-apply-btn'),
  namerUndoBtn: document.getElementById('namer-undo-btn'),
  namerResults: document.getElementById('namer-results'),
  namerStats: document.getElementById('namer-stats'),
  namerSampleGrid: document.getElementById('namer-sample-grid'),
  namerRows: document.getElementById('namer-rows')
};

function normalizeGridCols(value) {
  const n = Number(value);
  return n === 3 || n === 10 ? n : 5;
}

function selectedValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`).value;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function mediaUrl(filePath) {
  return window.api.mediaUrl(filePath);
}

function showMessage(text, isError) {
  els.message.hidden = !text;
  els.message.textContent = text || '';
  els.message.classList.toggle('error', Boolean(isError));
}

function setBusy(busy) {
  els.scanBtn.disabled = busy || els.modelStatus.dataset.state !== 'ready';
  els.applyBtn.disabled = busy;
  els.cancelBtn.hidden = !busy;
}

function setModelStatus(status) {
  els.modelStatus.dataset.state = status.state;
  els.modelStatus.textContent = status.message;
  els.scanBtn.disabled = status.state !== 'ready';
}

function shortPath(value, fallback) {
  if (!value) return fallback;
  const parts = value.split(/[/\\]/).filter(Boolean);
  return parts.slice(-2).join('/') || value;
}

function options() {
  return {
    inputDir: state.inputDir,
    outputDir: state.outputDir,
    referenceDir: state.referenceDir,
    threshold: Number(els.threshold.value),
    groupMode: selectedValue('group-mode'),
    action: selectedValue('action')
  };
}

function clusterNames() {
  const names = {};
  for (const cluster of state.plan?.clusters || []) {
    names[cluster.id] = cluster.name;
  }
  return names;
}

function findCluster(id) {
  return state.plan?.clusters.find((cluster) => cluster.id === id) || null;
}

function kindLabel(file, clusters) {
  if (file.kind === 'failed') return '_failed';
  if (file.kind === 'no_face') return '_no_face';
  if (file.kind === 'unknown') return '_unknown';
  if (file.kind === 'group') return '_group';
  const names = file.clusterIds
    .map((id) => clusters.find((cluster) => cluster.id === id)?.name || id)
    .filter(Boolean);
  return names.join(', ') || '_unknown';
}

function filesForCluster(cluster) {
  const paths = cluster.filePaths || cluster.sampleFiles || [];
  return paths
    .map((src) => state.plan.files.find((file) => file.src === src))
    .filter(Boolean);
}

function applyTheme(theme) {
  const next = theme === 'dark' || theme === 'light' ? theme : 'system';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
}

function cycleTheme() {
  const current = document.documentElement.dataset.theme || 'system';
  const order = ['system', 'light', 'dark'];
  applyTheme(order[(order.indexOf(current) + 1) % order.length]);
}

function setView(view) {
  state.view = view === 'list' ? 'list' : 'preview';
  localStorage.setItem(VIEW_KEY, state.view);
  const isPreview = state.view === 'preview';
  els.panelPreview.hidden = !isPreview;
  els.panelList.hidden = isPreview;
  els.tabPreview.classList.toggle('active', isPreview);
  els.tabList.classList.toggle('active', !isPreview);
  els.tabPreview.setAttribute('aria-selected', String(isPreview));
  els.tabList.setAttribute('aria-selected', String(!isPreview));
}

function setGridCols(cols) {
  state.gridCols = normalizeGridCols(cols);
  localStorage.setItem(GRID_COLS_KEY, String(state.gridCols));
  els.candidateGrid.classList.remove('cols-3', 'cols-5', 'cols-10');
  els.candidateGrid.classList.add(`cols-${state.gridCols}`);
  const radio = document.querySelector(`input[name="grid-cols"][value="${state.gridCols}"]`);
  if (radio) radio.checked = true;
}

function clearMergeSelection() {
  state.mergeOrder = [];
}

function isPicked(id) {
  return state.mergeOrder.includes(id);
}

function setMergePicked(id, picked) {
  if (picked) {
    if (!state.mergeOrder.includes(id)) state.mergeOrder.push(id);
    return;
  }
  state.mergeOrder = state.mergeOrder.filter((item) => item !== id);
}

function toggleMergeId(id) {
  setMergePicked(id, !isPicked(id));
}

function syncCardPickState(card) {
  if (!card) return;
  const id = card.dataset.clusterId;
  const picked = isPicked(id);
  const excluded = state.excludeIds.has(id);
  const anchor = state.mergeOrder[0] === id;
  card.classList.toggle('picked', picked);
  card.classList.toggle('merge-anchor', picked && anchor);
  card.classList.toggle('excluded', excluded);
  const checkbox = card.querySelector('input[type="checkbox"][data-merge-id]');
  if (checkbox) checkbox.checked = picked;
  const excludeBtn = card.querySelector('.exclude-btn');
  if (excludeBtn) {
    excludeBtn.setAttribute('aria-pressed', String(excluded));
    excludeBtn.title = excluded ? 'Batalkan kecualikan' : 'Kecualikan (tetap folder asli)';
  }
}

function setAppMode(mode) {
  state.mode = mode === 'namer' ? 'namer' : 'classify';
  localStorage.setItem(MODE_KEY, state.mode);
  const isNamer = state.mode === 'namer';
  els.modeClassifyPanel.hidden = isNamer;
  els.modeNamerPanel.hidden = !isNamer;
  els.modeClassify.classList.toggle('active', !isNamer);
  els.modeNamer.classList.toggle('active', isNamer);
  els.modeClassify.setAttribute('aria-pressed', String(!isNamer));
  els.modeNamer.setAttribute('aria-pressed', String(isNamer));
  if (els.appLede) {
    els.appLede.textContent = isNamer
      ? 'Generate nama acak {first} {last} lalu rename foto di folder.'
      : 'Kelompokkan foto ke folder per orang.';
  }
  if (isNamer) {
    els.floatingActions.hidden = true;
    els.modelStatus.hidden = true;
  } else {
    els.modelStatus.hidden = false;
    updateFloatingUi();
  }
}

function namerOptions() {
  return {
    dir: state.namerDir,
    cultureId: els.namerCulture.value || 'indonesia',
    useNumber: els.namerUseNumber.checked,
    useLetterPrefix: els.namerUseLetter.checked,
    letterPrefix: (els.namerLetter.value || 'X').trim().charAt(0) || 'X',
    startNumber: Number(els.namerStart.value || 1)
  };
}

function updateNamerExample() {
  const opts = namerOptions();
  const start = Number.isFinite(opts.startNumber) ? opts.startNumber : 1;
  const digits = String(Math.max(0, start)).padStart(3, '0');
  let prefix = '';
  if (opts.useNumber && opts.useLetterPrefix) prefix = `${opts.letterPrefix.toUpperCase()}${digits} `;
  else if (opts.useNumber) prefix = `${digits} `;
  else if (opts.useLetterPrefix) prefix = `${opts.letterPrefix.toUpperCase()} `;
  els.namerExample.textContent = `Contoh: ${prefix}Aruna Trunojoyo`;
}

function updateFloatingUi() {
  if (state.mode !== 'classify') {
    els.floatingActions.hidden = true;
    return;
  }
  const hasPlan = Boolean(state.plan);
  els.floatingActions.hidden = !hasPlan;
  if (!hasPlan) return;

  const count = state.mergeOrder.length;
  els.mergeBtn.hidden = count < 2;
  els.mergeBtn.textContent = count > 1 ? `Gabungkan (${count})` : 'Gabungkan';

  const anchor = findCluster(state.mergeOrder[0]);
  const excluded = state.excludeIds.size;
  const parts = [];
  if (count === 0) {
    parts.push('Centang 1 kartu, lalu klik kartu lain untuk digabung');
  } else if (count === 1) {
    parts.push(`Anchor: ${anchor?.name || '…'} · klik kartu lain`);
  } else {
    parts.push(`Gabung → ${anchor?.name || '…'} (${count} kartu)`);
  }
  if (excluded) parts.push(`${excluded} dikecualikan (tetap folder asli)`);
  els.floatingHint.textContent = parts.join(' · ');
}

function updateMergeUi() {
  updateFloatingUi();
  for (const card of els.candidateGrid.querySelectorAll('.candidate-card')) {
    syncCardPickState(card);
  }
}

function setCardHero(card, src) {
  const heroImg = card.querySelector('.candidate-hero img');
  const heroFile = card.querySelector('.hero-file');
  const file = state.plan.files.find((item) => item.src === src);
  if (!heroImg || !file) return;
  heroImg.src = mediaUrl(src);
  heroImg.alt = file.name;
  if (heroFile) heroFile.textContent = file.name;
  for (const thumb of card.querySelectorAll('.candidate-thumb')) {
    thumb.classList.toggle('active', thumb.dataset.src === src);
  }
}

function renderCandidates(plan) {
  const clusters = plan.clusters || [];
  els.previewEmpty.hidden = clusters.length > 0;
  els.candidateGrid.hidden = clusters.length === 0;

  els.candidateGrid.innerHTML = clusters.map((cluster) => {
    const files = filesForCluster(cluster);
    const selectedSrc = state.selectedByCluster[cluster.id] || files[0]?.src || '';
    const selectedFile = files.find((file) => file.src === selectedSrc) || files[0];
    const picked = isPicked(cluster.id);
    const excluded = state.excludeIds.has(cluster.id);
    const anchor = picked && state.mergeOrder[0] === cluster.id;
    const classes = [
      'candidate-card',
      picked ? 'picked' : '',
      anchor ? 'merge-anchor' : '',
      excluded ? 'excluded' : ''
    ].filter(Boolean).join(' ');

    return `
      <article class="${classes}" data-cluster-id="${escapeHtml(cluster.id)}">
        <div class="candidate-head">
          <input type="checkbox" data-merge-id="${escapeHtml(cluster.id)}" ${picked ? 'checked' : ''} aria-label="Pilih untuk digabung" />
          <input class="candidate-name" data-cluster-id="${escapeHtml(cluster.id)}" value="${escapeHtml(cluster.name)}" />
          <span class="candidate-count">${cluster.faceCount} wajah · ${files.length} foto</span>
        </div>
        <div class="candidate-hero">
          <button
            type="button"
            class="exclude-btn"
            data-exclude-id="${escapeHtml(cluster.id)}"
            aria-label="${excluded ? 'Batalkan kecualikan' : 'Kecualikan (tetap folder asli)'}"
            title="${excluded ? 'Batalkan kecualikan' : 'Kecualikan (tetap folder asli)'}"
            aria-pressed="${excluded}"
          >${EXCLUDE_ICON}</button>
          ${selectedFile ? `
            <img src="${escapeHtml(mediaUrl(selectedFile.src))}" alt="${escapeHtml(selectedFile.name)}" />
            <span class="hero-file">${escapeHtml(selectedFile.name)}</span>
          ` : '<span class="hero-file">Tidak ada foto</span>'}
        </div>
        <div class="candidate-thumbs" role="listbox" aria-label="Foto ${escapeHtml(cluster.name)}">
          ${files.map((file) => `
            <button
              type="button"
              class="candidate-thumb${file.src === selectedFile?.src ? ' active' : ''}"
              data-src="${escapeHtml(file.src)}"
              title="${escapeHtml(file.name)}"
            >
              <img src="${escapeHtml(mediaUrl(file.src))}" alt="" loading="lazy" />
            </button>
          `).join('')}
        </div>
      </article>
    `;
  }).join('');

  updateFloatingUi();
}

function renderList(plan) {
  const files = plan.files.slice(0, 400);
  const rows = files.map((file, index) => `
    <tr class="file-row${index === state.selectedIndex ? ' active' : ''}" data-index="${index}">
      <td><img class="row-thumb" src="${escapeHtml(mediaUrl(file.src))}" alt="" loading="lazy" /></td>
      <td>${escapeHtml(file.name)}</td>
      <td>${escapeHtml(kindLabel(file, plan.clusters))}</td>
    </tr>
  `);
  if (plan.files.length > 400) {
    rows.push(`<tr><td colspan="3">dan ${plan.files.length - 400} file lainnya</td></tr>`);
  }
  els.fileRows.innerHTML = rows.join('');
}

function renderPlan(plan) {
  state.plan = plan;
  els.results.hidden = !plan;
  if (!plan) {
    els.floatingActions.hidden = true;
    return;
  }

  const validIds = new Set(plan.clusters.map((cluster) => cluster.id));
  state.mergeOrder = state.mergeOrder.filter((id) => validIds.has(id));
  state.excludeIds = new Set([...state.excludeIds].filter((id) => validIds.has(id)));
  const nextSelected = {};
  for (const cluster of plan.clusters) {
    const files = filesForCluster(cluster);
    const prev = state.selectedByCluster[cluster.id];
    nextSelected[cluster.id] = files.some((file) => file.src === prev) ? prev : (files[0]?.src || '');
  }
  state.selectedByCluster = nextSelected;

  if (state.selectedIndex >= plan.files.length) state.selectedIndex = 0;

  const s = plan.stats;
  els.stats.textContent = [
    `${s.total} foto`,
    `${plan.clusters.length} orang`,
    s.group ? `${s.group} grup` : null,
    s.unknown ? `${s.unknown} tidak dikenal` : null,
    s.noFace ? `${s.noFace} tanpa wajah` : null,
    s.failed ? `${s.failed} gagal` : null
  ].filter(Boolean).join(' · ');

  renderCandidates(plan);
  renderList(plan);
  setView(state.view);
  setGridCols(state.gridCols);
  updateFloatingUi();
}

function syncApplyButtonTone() {
  const action = selectedValue('action');
  els.applyBtn.dataset.action = action;
  els.applyBtn.textContent = action === 'copy' ? 'Terapkan salin' : 'Terapkan pindah';
}

function openWorkModal(action) {
  const isCopy = action === 'copy';
  els.workModal.hidden = false;
  els.workModal.setAttribute('aria-hidden', 'false');
  els.workModal.dataset.state = 'loading';
  els.workModal.dataset.action = isCopy ? 'copy' : 'move';
  els.workModalTitle.textContent = isCopy ? 'Menyalin…' : 'Memindahkan…';
  els.workModalText.textContent = 'Menyiapkan file';
  els.workModalCount.textContent = '';
  els.workModalFill.style.width = '0%';
  els.workModalBar.setAttribute('aria-valuenow', '0');
  els.workModalOk.hidden = true;
}

function updateWorkModalProgress(data) {
  if (!data || els.workModal.hidden || els.workModal.dataset.state !== 'loading') return;
  const current = data.current || 0;
  const total = data.total || 1;
  const pct = Math.round((current / total) * 100);
  els.workModalText.textContent = shortPath(data.file, 'Memproses…');
  els.workModalCount.textContent = `${current} / ${total}`;
  els.workModalFill.style.width = `${pct}%`;
  els.workModalBar.setAttribute('aria-valuenow', String(pct));
}

function finishWorkModal({ ok, title, detail }) {
  els.workModal.hidden = false;
  els.workModal.setAttribute('aria-hidden', 'false');
  els.workModal.dataset.state = ok ? 'done' : 'error';
  els.workModalTitle.textContent = title;
  els.workModalText.textContent = detail || '';
  els.workModalCount.textContent = '';
  els.workModalFill.style.width = '100%';
  els.workModalOk.hidden = false;
  els.workModalOk.focus();
}

function closeWorkModal() {
  els.workModal.hidden = true;
  els.workModal.setAttribute('aria-hidden', 'true');
  els.workModal.dataset.state = '';
  els.workModalOk.hidden = true;
}

function setProgress(data) {
  if (!data) {
    els.progressWrap.hidden = true;
    return;
  }
  if (data.phase === 'apply') {
    els.progressWrap.hidden = true;
    updateWorkModalProgress(data);
    return;
  }
  els.progressWrap.hidden = false;
  const labels = {
    list: 'Membaca folder',
    references: 'Membaca referensi',
    detect: 'Mendeteksi wajah',
    apply: 'Memindahkan file'
  };
  const current = data.current || 0;
  const total = data.total || 1;
  const pct = Math.round((current / total) * 100);
  els.progressText.textContent = `${labels[data.phase] || data.phase}: ${shortPath(data.file, '')}`;
  els.progressCount.textContent = `${current} / ${total}`;
  els.progressFill.style.width = `${pct}%`;
  els.progressBar.setAttribute('aria-valuenow', String(pct));
}

async function pick(which, title, fallback) {
  const dir = await window.api.pickDir(title);
  if (!dir) return;
  state[which] = dir;
  const el = which === 'inputDir' ? els.inputPath : which === 'outputDir' ? els.outputPath : els.referencePath;
  el.textContent = shortPath(dir, fallback);
  el.title = dir;
}

applyTheme(localStorage.getItem(THEME_KEY) || 'system');
setView(state.view);
setGridCols(state.gridCols);

els.themeBtn.addEventListener('click', cycleTheme);
els.tabPreview.addEventListener('click', () => setView('preview'));
els.tabList.addEventListener('click', () => setView('list'));

for (const input of document.querySelectorAll('input[name="grid-cols"]')) {
  input.addEventListener('change', () => {
    if (input.checked) setGridCols(input.value);
  });
}

els.candidateGrid.addEventListener('click', (event) => {
  const excludeBtn = event.target.closest('.exclude-btn');
  if (excludeBtn) {
    event.stopPropagation();
    const id = excludeBtn.dataset.excludeId;
    if (state.excludeIds.has(id)) state.excludeIds.delete(id);
    else {
      state.excludeIds.add(id);
      setMergePicked(id, false);
    }
    updateMergeUi();
    return;
  }

  const checkbox = event.target.closest('input[type="checkbox"][data-merge-id]');
  if (checkbox) {
    event.stopPropagation();
    const id = checkbox.dataset.mergeId;
    setMergePicked(id, checkbox.checked);
    updateMergeUi();
    return;
  }

  if (event.target.closest('.candidate-name')) return;

  const thumb = event.target.closest('.candidate-thumb');
  if (thumb) {
    const card = thumb.closest('.candidate-card');
    if (!card) return;
    const clusterId = card.dataset.clusterId;
    state.selectedByCluster[clusterId] = thumb.dataset.src;
    setCardHero(card, thumb.dataset.src);
    return;
  }

  const card = event.target.closest('.candidate-card');
  if (!card) return;

  // After first checkbox/card select, whole-card clicks toggle merge selection.
  if (state.mergeOrder.length === 0) {
    setMergePicked(card.dataset.clusterId, true);
  } else {
    toggleMergeId(card.dataset.clusterId);
  }
  updateMergeUi();
});

let renameTimer;
els.candidateGrid.addEventListener('input', (event) => {
  const input = event.target.closest('.candidate-name');
  if (!input || !state.plan) return;
  const cluster = findCluster(input.dataset.clusterId);
  if (!cluster) return;
  cluster.name = input.value.trim() || cluster.name;
  clearTimeout(renameTimer);
  renameTimer = setTimeout(async () => {
    await window.api.renameCluster({ clusterId: cluster.id, name: cluster.name });
    renderList(state.plan);
    updateFloatingUi();
  }, 220);
});

els.mergeBtn.addEventListener('click', async () => {
  if (state.mergeOrder.length < 2) return;
  const ids = [...state.mergeOrder];
  const first = findCluster(ids[0]);
  const result = await window.api.mergeClusters({
    clusterIds: ids,
    name: first?.name || ''
  });
  if (!result.ok) {
    showMessage(result.error || 'Gagal menggabungkan.', true);
    return;
  }
  clearMergeSelection();
  // Keep exclude on surviving keep-id if it was excluded; drop merged-away ids via renderPlan filter.
  renderPlan(result.plan);
  showMessage(`Digabung menjadi ${first?.name || 'satu orang'}.`);
});

els.fileRows.addEventListener('click', (event) => {
  const row = event.target.closest('.file-row');
  if (!row || !state.plan) return;
  const index = Number(row.dataset.index);
  state.selectedIndex = index;
  const file = state.plan.files[index];
  const clusterId = file?.clusterIds?.[0];
  if (clusterId) {
    state.selectedByCluster[clusterId] = file.src;
    setView('preview');
    renderCandidates(state.plan);
    const card = els.candidateGrid.querySelector(`[data-cluster-id="${clusterId}"]`);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  renderList(state.plan);
});

document.getElementById('pick-input').addEventListener('click', () => {
  pick('inputDir', 'Pilih folder foto', 'Pilih folder foto');
});
document.getElementById('pick-output').addEventListener('click', () => {
  pick('outputDir', 'Pilih folder tujuan', 'Pilih folder hasil');
});
document.getElementById('pick-reference').addEventListener('click', () => {
  pick('referenceDir', 'Pilih folder referensi', 'Subfolder per orang, atau kosongkan');
});

function syncThresholdUi() {
  const min = Number(els.threshold.min);
  const max = Number(els.threshold.max);
  const value = Number(els.threshold.value);
  const pct = ((value - min) / (max - min)) * 100;
  els.thresholdValue.textContent = value.toFixed(2);
  els.threshold.style.setProperty('--threshold-pct', `${pct}%`);
}

els.threshold.addEventListener('input', syncThresholdUi);
syncThresholdUi();

let reclassifyTimer;
function scheduleReclassify() {
  if (!state.plan) return;
  clearTimeout(reclassifyTimer);
  reclassifyTimer = setTimeout(async () => {
    const result = await window.api.reclassify({
      threshold: Number(els.threshold.value),
      groupMode: selectedValue('group-mode')
    });
    if (result.ok) {
      clearMergeSelection();
      state.excludeIds = new Set();
      renderPlan(result.plan);
    }
  }, 280);
}

els.threshold.addEventListener('change', scheduleReclassify);
for (const input of document.querySelectorAll('input[name="group-mode"]')) {
  input.addEventListener('change', scheduleReclassify);
}

els.scanBtn.addEventListener('click', async () => {
  const opts = options();
  if (!opts.inputDir) {
    showMessage('Pilih folder sumber dulu.', true);
    return;
  }
  showMessage('');
  state.selectedIndex = 0;
  state.selectedByCluster = {};
  clearMergeSelection();
  state.excludeIds = new Set();
  els.mergeBtn.hidden = true;
  renderPlan(null);
  setBusy(true);
  setProgress({ phase: 'list', current: 0, total: 1, file: opts.inputDir });
  const result = await window.api.scan(opts);
  setBusy(false);
  if (!result.ok) {
    showMessage(result.error || 'Pindai gagal.', true);
    return;
  }
  if (result.cancelled) {
    showMessage('Pindai dibatalkan.');
    if (result.plan) renderPlan(result.plan);
    return;
  }
  setProgress(null);
  state.selectedIndex = 0;
  state.selectedByCluster = {};
  clearMergeSelection();
  state.excludeIds = new Set();
  setView('preview');
  renderPlan(result.plan);
  showMessage(result.plan.stats.total
    ? 'Pratinjau siap. Centang 1 kartu, lalu klik kartu lain untuk digabung.'
    : 'Tidak ada foto di folder itu.');
});

els.cancelBtn.addEventListener('click', () => {
  window.api.cancel();
});

els.applyBtn.addEventListener('click', async () => {
  const opts = options();
  if (!opts.outputDir) {
    showMessage('Pilih folder tujuan dulu.', true);
    return;
  }
  if (!state.plan) return;
  showMessage('');
  const isCopy = opts.action === 'copy';
  openWorkModal(opts.action);
  setBusy(true);
  const result = await window.api.apply({
    outputDir: opts.outputDir,
    action: opts.action,
    clusterNames: clusterNames(),
    skipClusterIds: [...state.excludeIds]
  });
  setBusy(false);
  setProgress(null);
  if (!result.ok) {
    finishWorkModal({
      ok: false,
      title: isCopy ? 'Penyalinan gagal' : 'Pemindahan gagal',
      detail: result.error || 'Gagal menerapkan.'
    });
    return;
  }
  state.lastOutput = opts.outputDir;
  els.undoBtn.hidden = false;
  els.openOutputBtn.hidden = false;
  const errorCount = result.log.errors.length;
  const skipped = result.log.skipped || 0;
  const bits = [];
  if (errorCount) bits.push(`${errorCount} error`);
  if (skipped) bits.push(`${skipped} dikecualikan`);
  finishWorkModal({
    ok: true,
    title: isCopy ? 'Penyalinan selesai' : 'Pemindahan selesai',
    detail: bits.length
      ? bits.join(' · ') + (errorCount ? ' · cek errors.log' : '')
      : 'File sudah dikelompokkan.'
  });
});

els.workModalOk.addEventListener('click', closeWorkModal);

for (const input of document.querySelectorAll('input[name="action"]')) {
  input.addEventListener('change', syncApplyButtonTone);
}
syncApplyButtonTone();

els.undoBtn.addEventListener('click', async () => {
  setBusy(true);
  const result = await window.api.undo();
  setBusy(false);
  if (!result.ok) {
    showMessage(result.error, true);
    return;
  }
  els.undoBtn.hidden = true;
  showMessage(`Urungkan: ${result.undone} operasi. ${result.failed.length ? `${result.failed.length} tidak bisa dikembalikan.` : ''}`);
});

els.openOutputBtn.addEventListener('click', () => {
  if (state.lastOutput) window.api.reveal(state.lastOutput);
});

let latestUpdate = null;

function setUpdateBusy(busy, label) {
  els.updateBtn.disabled = busy;
  els.updateBtn.dataset.state = busy ? 'busy' : els.updateBtn.dataset.state === 'available' ? 'available' : '';
  if (label) els.updateBtn.textContent = label;
}

async function refreshUpdateState(silent) {
  setUpdateBusy(true, 'Cek update…');
  const info = await window.api.checkUpdate();
  setUpdateBusy(false);

  if (!info.ok) {
    els.updateBtn.textContent = 'Cek update';
    els.updateBtn.dataset.state = '';
    if (!silent) showMessage(info.error || 'Gagal cek update', true);
    return;
  }

  latestUpdate = info;
  if (info.newer && info.asset) {
    els.updateBtn.textContent = `Update ke v${info.latestVersion}`;
    els.updateBtn.dataset.state = 'available';
    if (!silent) {
      showMessage(`Versi baru v${info.latestVersion} tersedia dari GitHub Releases.`);
    }
  } else {
    els.updateBtn.textContent = 'Cek update';
    els.updateBtn.dataset.state = '';
    if (!silent) showMessage(`Sudah versi terbaru (v${info.currentVersion}).`);
  }
}

els.updateBtn.addEventListener('click', async () => {
  if (latestUpdate?.newer && latestUpdate?.asset) {
    setUpdateBusy(true, 'Mengunduh 0%');
    const result = await window.api.downloadUpdate();
    setUpdateBusy(false);
    if (!result.ok) {
      els.updateBtn.textContent = `Update ke v${latestUpdate.latestVersion}`;
      els.updateBtn.dataset.state = 'available';
      showMessage(result.error || 'Gagal unduh update', true);
      return;
    }
    if (result.skipped) {
      els.updateBtn.textContent = 'Cek update';
      els.updateBtn.dataset.state = '';
      showMessage(result.reason || 'Sudah versi terbaru.');
      return;
    }
    els.updateBtn.textContent = 'Cek update';
    els.updateBtn.dataset.state = '';
    latestUpdate = null;
    showMessage(`Update v${result.latestVersion} diunduh. Pasang file yang terbuka, lalu tutup app ini.`);
    return;
  }
  await refreshUpdateState(false);
});

window.api.onUpdateProgress((progress) => {
  if (!els.updateBtn.disabled) return;
  els.updateBtn.textContent = `Mengunduh ${progress.percent || 0}%`;
});

window.api.onModelsStatus(setModelStatus);
window.api.onProgress(setProgress);
window.api.getModelsStatus().then(setModelStatus);

window.api.getAppInfo().then((info) => {
  els.appVersion.textContent = `v${info.version}`;
  document.title = `Photo Classifier v${info.version}`;
});

refreshUpdateState(true);

els.modeClassify.addEventListener('click', () => setAppMode('classify'));
els.modeNamer.addEventListener('click', () => setAppMode('namer'));

async function loadCultures() {
  const result = await window.api.listCultures();
  if (!result.ok) return;
  els.namerCulture.innerHTML = result.cultures.map((c) => (
    `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`
  )).join('');
  els.namerCulture.value = 'indonesia';
}

els.pickNamerDir.addEventListener('click', async () => {
  const dir = await window.api.pickDir('Pilih folder foto untuk rename');
  if (!dir) return;
  state.namerDir = dir;
  els.namerDirPath.textContent = shortPath(dir, 'Pilih folder yang berisi foto');
  els.namerDirPath.title = dir;
  state.renamePlan = null;
  els.namerApplyBtn.disabled = true;
});

for (const el of [els.namerUseNumber, els.namerUseLetter, els.namerStart, els.namerLetter, els.namerCulture]) {
  el.addEventListener('input', updateNamerExample);
  el.addEventListener('change', updateNamerExample);
}

els.namerSampleBtn.addEventListener('click', async () => {
  const result = await window.api.sampleNames({
    cultureId: els.namerCulture.value || 'indonesia',
    count: 24
  });
  if (!result.ok) {
    showMessage(result.error || 'Gagal generate contoh.', true);
    return;
  }
  els.namerResults.hidden = false;
  els.namerSampleGrid.hidden = false;
  els.namerRows.innerHTML = '';
  els.namerStats.textContent = `24 contoh · gaya ${els.namerCulture.selectedOptions[0]?.textContent || ''}`;
  els.namerSampleGrid.innerHTML = result.names.map((name) => `<span>${escapeHtml(name)}</span>`).join('');
  showMessage('Contoh nama digenerate ulang (acak, unik dalam batch).');
});

els.namerPreviewBtn.addEventListener('click', async () => {
  const opts = namerOptions();
  if (!opts.dir) {
    showMessage('Pilih folder foto dulu.', true);
    return;
  }
  const result = await window.api.previewRename(opts);
  if (!result.ok) {
    showMessage(result.error || 'Gagal generate pratinjau.', true);
    return;
  }
  state.renamePlan = result;
  els.namerApplyBtn.disabled = false;
  els.namerResults.hidden = false;
  els.namerSampleGrid.hidden = true;
  els.namerStats.textContent = `${result.count} foto · siap di-rename`;
  els.namerRows.innerHTML = result.items.slice(0, 400).map((item) => `
    <tr>
      <td>${escapeHtml(item.fromName)}</td>
      <td>${escapeHtml(item.toName)}</td>
    </tr>
  `).join('') + (result.items.length > 400
    ? `<tr><td colspan="2">dan ${result.items.length - 400} file lainnya</td></tr>`
    : '');
  showMessage('Pratinjau siap. Cek daftar lalu Terapkan rename.');
});

els.namerApplyBtn.addEventListener('click', async () => {
  if (!state.renamePlan) return;
  openWorkModal('move');
  els.workModalTitle.textContent = 'Rename…';
  els.workModal.dataset.action = 'copy';
  setBusy(true);
  const result = await window.api.applyRename(state.renamePlan);
  setBusy(false);
  if (!result.ok) {
    finishWorkModal({ ok: false, title: 'Rename gagal', detail: result.error || 'Gagal rename.' });
    return;
  }
  els.namerUndoBtn.hidden = false;
  state.renamePlan = null;
  els.namerApplyBtn.disabled = true;
  finishWorkModal({
    ok: true,
    title: 'Rename selesai',
    detail: `${result.renamed} file diganti nama${result.failed ? ` · ${result.failed} gagal` : ''}.`
  });
});

els.namerUndoBtn.addEventListener('click', async () => {
  setBusy(true);
  const result = await window.api.undoRename();
  setBusy(false);
  if (!result.ok) {
    showMessage(result.error, true);
    return;
  }
  els.namerUndoBtn.hidden = true;
  showMessage(`Urungkan rename: ${result.undone} file.${result.failed?.length ? ` ${result.failed.length} gagal.` : ''}`);
});

loadCultures().then(() => {
  updateNamerExample();
  setAppMode(state.mode);
});
