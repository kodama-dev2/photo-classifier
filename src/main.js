const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { Worker } = require('worker_threads');
const {
  listPhotos,
  listReferenceSamples,
  resolveReferencePeople,
  classifyPhotos,
  mergeClusters,
  applyMoves,
  undoMoves
} = require('./sorter');
const { checkForUpdate, downloadUpdate } = require('./updater');
const {
  listCultures,
  listChildFolders,
  buildRenamePlan,
  applyRenamePlan,
  undoRename,
  sampleNames
} = require('./namer');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'pcimg',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      stream: true
    }
  }
]);

let win;
let worker;
let modelStatus = { state: 'loading', message: 'Memuat model…' };
let modelsReady;
let modelsReadyResolve;
let modelsReadyReject;
let nextRequestId = 1;
const pending = new Map();

let busy = false;
let cancelRequested = false;
let lastFileResults = [];
let lastReferences = [];
let lastPlan = null;
let lastLog = null;
let lastRenameLog = null;
let lastOutputDir = null;

function modelDir() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'models')
    : path.join(__dirname, '..', 'resources', 'models');
}

function sendStatus(state, message) {
  modelStatus = { state, message };
  if (win && !win.isDestroyed()) {
    win.webContents.send('models-status', modelStatus);
  }
}

function sendProgress(data) {
  if (win && !win.isDestroyed()) {
    win.webContents.send('progress', data);
  }
}

function createWorker() {
  modelsReady = new Promise((resolve, reject) => {
    modelsReadyResolve = resolve;
    modelsReadyReject = reject;
  });

  worker = new Worker(path.join(__dirname, 'worker.js'), {
    workerData: { modelDir: modelDir() }
  });

  worker.on('message', (msg) => {
    if (msg.type === 'ready') {
      const backendLabel =
        msg.backend === 'wasm' ? 'WASM' : msg.backend === 'node' ? 'native' : 'CPU';
      sendStatus('ready', `Model siap (${backendLabel})`);
      modelsReadyResolve();
      return;
    }
    if (msg.type === 'ready-error') {
      sendStatus('failed', msg.error);
      modelsReadyReject(new Error(msg.error));
      return;
    }
    if (msg.type === 'described') {
      const job = pending.get(msg.id);
      if (!job) return;
      pending.delete(msg.id);
      job.resolve({
        filePath: msg.filePath,
        ok: msg.ok,
        faces: msg.faces || [],
        error: msg.error || null
      });
    }
  });

  worker.on('error', (err) => {
    sendStatus('failed', err.message);
    if (modelsReadyReject) modelsReadyReject(err);
    for (const job of pending.values()) job.reject(err);
    pending.clear();
  });
}

function describeFile(filePath) {
  const id = nextRequestId;
  nextRequestId += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ type: 'describe', id, filePath });
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1120,
    height: 860,
    minWidth: 860,
    minHeight: 680,
    backgroundColor: '#e8ecf1',
    title: 'Photo Classifier',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  protocol.handle('pcimg', (request) => {
    try {
      const parsed = new URL(request.url);
      const filePath = decodeURIComponent(parsed.searchParams.get('p') || '');
      if (!filePath || !path.isAbsolute(filePath)) {
        return new Response('Bad path', { status: 400 });
      }
      return net.fetch(pathToFileURL(filePath).href);
    } catch (err) {
      return new Response(err.message, { status: 500 });
    }
  });
  createWorker();
  createWindow();
  modelsReady.catch(() => {});
});

app.on('window-all-closed', () => {
  if (worker) worker.terminate();
  app.quit();
});

ipcMain.handle('models-status', () => modelStatus);

ipcMain.handle('app-info', () => ({
  version: app.getVersion(),
  name: app.getName(),
  packaged: app.isPackaged,
  platform: process.platform,
  arch: process.arch
}));

ipcMain.handle('check-update', async () => {
  try {
    return await checkForUpdate();
  } catch (err) {
    return { ok: false, error: err.message, currentVersion: app.getVersion() };
  }
});

ipcMain.handle('download-update', async (event) => {
  try {
    return await downloadUpdate((progress) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('update-progress', progress);
      }
    });
  } catch (err) {
    return { ok: false, error: err.message, currentVersion: app.getVersion() };
  }
});

ipcMain.handle('pick-dir', async (_event, { title }) => {
  const result = await dialog.showOpenDialog(win, {
    title: title || 'Pilih folder',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});

ipcMain.handle('cancel', () => {
  cancelRequested = true;
  return true;
});

ipcMain.handle('reveal', async (_event, targetPath) => {
  if (!targetPath) return false;
  shell.showItemInFolder(targetPath);
  return true;
});

async function loadReferences(referenceDir) {
  if (!referenceDir) return [];
  const resolved = await resolveReferencePeople(referenceDir);
  const people = [];
  const totalPhotos = resolved.reduce((sum, person) => sum + person.photos.length, 0) || 1;
  let current = 0;

  for (const person of resolved) {
    const descriptors = [];
    for (const filePath of person.photos) {
      if (cancelRequested) break;
      const result = await describeFile(filePath);
      if (result.ok) descriptors.push(...result.faces);
      current += 1;
      sendProgress({
        phase: 'references',
        current,
        total: totalPhotos,
        file: filePath,
        person: person.name
      });
    }
    if (descriptors.length) {
      people.push({ name: person.name, descriptors });
    }
  }
  return people;
}

ipcMain.handle('scan', async (_event, options) => {
  if (busy) return { ok: false, error: 'Pekerjaan lain masih berjalan' };
  busy = true;
  cancelRequested = false;
  lastPlan = null;
  lastFileResults = [];
  lastReferences = [];
  lastOutputDir = options.outputDir || null;

  try {
    await modelsReady;
    if (!options.inputDir) return { ok: false, error: 'Folder sumber belum dipilih' };

    sendProgress({ phase: 'list', current: 0, total: 1, file: options.inputDir });
    const files = await listPhotos(options.inputDir, options.outputDir);
    if (!files.length) {
      lastPlan = classifyPhotos([], options);
      return { ok: true, cancelled: false, plan: lastPlan };
    }

    lastReferences = await loadReferences(options.referenceDir || null);
    if (cancelRequested) return { ok: true, cancelled: true, plan: null };

    const results = [];
    for (let i = 0; i < files.length; i += 1) {
      if (cancelRequested) break;
      const result = await describeFile(files[i]);
      results.push(result);
      sendProgress({
        phase: 'detect',
        current: i + 1,
        total: files.length,
        file: files[i]
      });
    }

    lastFileResults = results;
    lastPlan = classifyPhotos(results, {
      threshold: options.threshold,
      groupMode: options.groupMode,
      references: lastReferences
    });

    return { ok: true, cancelled: cancelRequested, plan: lastPlan };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    busy = false;
  }
});

ipcMain.handle('reclassify', async (_event, options) => {
  if (!lastFileResults.length) return { ok: false, error: 'Belum ada hasil pindai' };
  lastPlan = classifyPhotos(lastFileResults, {
    threshold: options.threshold,
    groupMode: options.groupMode,
    references: lastReferences
  });
  return { ok: true, plan: lastPlan };
});

ipcMain.handle('peek-confidence', async (_event, options) => {
  try {
    if (!lastFileResults.length) {
      return { ok: false, error: 'Belum ada hasil pindai untuk skor' };
    }
    const plan = classifyPhotos(lastFileResults, {
      threshold: options?.threshold ?? lastPlan?.threshold,
      groupMode: options?.groupMode || lastPlan?.groupMode || 'group',
      references: lastReferences
    });
    const bySrc = {};
    for (const file of plan.files || []) {
      const values = Object.values(file.confidenceByCluster || {}).map(Number).filter(Number.isFinite);
      if (values.length) bySrc[file.src] = Math.max(...values);
    }
    for (const cluster of plan.clusters || []) {
      for (const [src, conf] of Object.entries(cluster.confidenceByFile || {})) {
        const n = Number(conf);
        if (!Number.isFinite(n)) continue;
        bySrc[src] = Math.max(bySrc[src] || 0, n);
      }
    }
    return { ok: true, bySrc };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('merge-clusters', async (_event, options) => {
  if (!lastPlan) return { ok: false, error: 'Belum ada hasil pindai' };
  const result = mergeClusters(lastPlan, options.clusterIds || [], options.name || '');
  if (result.ok) lastPlan = result.plan;
  return result;
});

ipcMain.handle('rename-cluster', async (_event, options) => {
  if (!lastPlan) return { ok: false, error: 'Belum ada hasil pindai' };
  const cluster = lastPlan.clusters.find((item) => item.id === options.clusterId);
  if (!cluster) return { ok: false, error: 'Orang tidak ditemukan' };
  cluster.name = String(options.name || '').trim() || cluster.name;
  lastPlan = { ...lastPlan, clusters: lastPlan.clusters.slice() };
  return { ok: true, plan: lastPlan };
});

ipcMain.handle('apply', async (_event, options) => {
  if (busy) return { ok: false, error: 'Pekerjaan lain masih berjalan' };
  if (!lastPlan) return { ok: false, error: 'Belum ada hasil pindai' };
  if (!options.outputDir) return { ok: false, error: 'Folder tujuan belum dipilih' };

  busy = true;
  try {
    const namedClusters = lastPlan.clusters.map((cluster) => ({
      ...cluster,
      name: options.clusterNames?.[cluster.id] || cluster.name
    }));
    const plan = { ...lastPlan, clusters: namedClusters };
    lastOutputDir = options.outputDir;
    lastLog = await applyMoves(plan, {
      outputDir: options.outputDir,
      action: options.action,
      skipClusterIds: options.skipClusterIds || []
    }, sendProgress);
    return { ok: true, log: lastLog };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    busy = false;
  }
});

ipcMain.handle('undo', async () => {
  if (!lastLog) return { ok: false, error: 'Tidak ada pekerjaan yang bisa diurungkan' };
  if (busy) return { ok: false, error: 'Pekerjaan lain masih berjalan' };
  busy = true;
  try {
    const result = await undoMoves(lastLog);
    lastLog = null;
    return { ok: true, ...result };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    busy = false;
  }
});

ipcMain.handle('list-cultures', () => ({ ok: true, cultures: listCultures() }));

ipcMain.handle('list-reference-preview', async (_event, options) => {
  try {
    if (!options?.dir) return { ok: false, error: 'Folder referensi belum dipilih' };
    const samples = await listReferenceSamples(options.dir, options?.limit || 5);
    return { ok: true, samples, count: samples.length };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('list-subfolders', async (_event, options) => {
  try {
    if (!options?.dir) return { ok: false, error: 'Folder belum dipilih' };
    const folders = await listChildFolders(options.dir);
    return {
      ok: true,
      count: folders.length,
      names: folders.map((item) => path.basename(item))
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('sample-names', async (_event, options) => {
  try {
    const cultureIds = options?.cultureIds || options?.cultureId || ['indonesia'];
    const names = sampleNames(
      cultureIds,
      options?.count || 6,
      Boolean(options?.mixMode)
    );
    return { ok: true, names };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('preview-rename', async (_event, options) => {
  try {
    return await buildRenamePlan(options || {});
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('apply-rename', async (_event, plan) => {
  if (busy) return { ok: false, error: 'Pekerjaan lain masih berjalan' };
  busy = true;
  try {
    const result = await applyRenamePlan(plan);
    if (result.ok) lastRenameLog = result.log;
    return result;
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    busy = false;
  }
});

ipcMain.handle('undo-rename', async () => {
  if (!lastRenameLog) return { ok: false, error: 'Tidak ada rename yang bisa diurungkan' };
  if (busy) return { ok: false, error: 'Pekerjaan lain masih berjalan' };
  busy = true;
  try {
    const result = await undoRename(lastRenameLog);
    if (result.ok) lastRenameLog = null;
    return result;
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    busy = false;
  }
});
