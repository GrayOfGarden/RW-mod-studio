// RW-mod studio - the main process.
// It opens the window, starts the "brain" (a .NET program that knows the game),
// passes messages between them, and does file work for the window.
const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const readline = require('readline');

const NAME = 'RW-mod studio';
// Until 2026-12-25 it had another name. Somebody who has folders with that name (mods, backups, settings) goes on using them where they are.
const OLD_NAME = 'RimWorld ' + 'Mod Studio';
const ours = (dir) => path.join(dir, fs.existsSync(path.join(dir, OLD_NAME)) ? OLD_NAME : NAME);
const docsDir = () => ours(app.getPath('documents'));
// tests have a place of their own for what the window keeps: never the person's
const userData = process.env.MODSTUDIO_TEST ? path.join(app.getPath('temp'), 'rw-mod-studio-tests') : ours(app.getPath('appData'));
fs.mkdirSync(userData, { recursive: true }); app.setPath('userData', userData);

const ROOT = path.resolve(__dirname, '..');          // the "rimworld mod studio" folder
const TEST = process.env.MODSTUDIO_TEST || '';       // a test script to run in the window (tests only)
let win = null;
let closing = false;                                 // the person said yes to closing (or a test ends)

// Tests run in a hidden window; without this switch Windows stops it from drawing.
if (TEST) app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// ---- settings -------------------------------------------------------------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { lang: 'en', gamePath: '', version: '', lastProject: '', userWords: [], recent: [] };
function loadSettings() {
  // tests start from clean settings: never the person's own (their "Save in" folder, recent projects...)
  // the very first start: the language of Windows
  if (!TEST && !fs.existsSync(settingsFile())) settings.lang = /^(es|ca|gl|eu)/i.test(app.getLocale() || '') ? 'es' : 'en';
  if (!TEST) { try { settings = Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); } catch (e) { } }
  if (TEST) settings.simple = false;                 // the other tests look for every card
  if (process.env.MODSTUDIO_LANG) settings.lang = process.env.MODSTUDIO_LANG;
}
function saveSettings() {
  if (TEST) return;                                  // tests never change the person's settings
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch (e) { }
}

// ---- undo, backups, search (history.js) ----------------------------------------
const backupsDir = () => process.env.MODSTUDIO_BACKUPS || (process.env.MODSTUDIO_PROJECTS ? path.join(process.env.MODSTUDIO_PROJECTS, '..', 'backups_test')
  : path.join(docsDir(), 'Backups'));
const hist = require('./history').create({ backupsDir, changed: (st) => { if (win) win.webContents.send('history', st); } });

// ---- the brain --------------------------------------------------------------
let brain = null, nextId = 1;
let restarts = [];                                   // when it was started again (at most 3 times in 2 minutes)
const pending = new Map();
function brainCommand() {
  // Installed copy: resources/brain/brain.exe. Development: our own .NET + the built dll.
  const packed = path.join(process.resourcesPath || '', 'brain', 'brain.exe');
  if (fs.existsSync(packed)) return { cmd: packed, args: ['serve'] };
  const dotnet = path.join(ROOT, '_runtime', 'dotnet', 'dotnet.exe');
  const dll = path.join(ROOT, 'brain', 'bin', 'Release', 'net10.0', 'brain.dll');
  return { cmd: fs.existsSync(dotnet) ? dotnet : 'dotnet', args: [dll, 'serve'] };
}
function startBrain() {
  const { cmd, args } = brainCommand();
  const me = brain = spawn(cmd, args, { cwd: ROOT, windowsHide: true, env: Object.assign({}, process.env, { DOTNET_CLI_TELEMETRY_OPTOUT: '1' }) });
  const rl = readline.createInterface({ input: brain.stdout });
  rl.on('line', line => {
    let msg; try { msg = JSON.parse(line); } catch (e) { return; }
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error)); else p.resolve(msg.result);
    } else if (msg.event && win) win.webContents.send('brain-event', msg);
  });
  brain.stderr.on('data', d => { if (process.env.RWMS_STACK) process.stderr.write(String(d)); if (win) win.webContents.send('brain-event', { event: 'log', text: String(d) }); });
  // The brain stopped: whoever waits for an answer gets an error (not silence), and it is started again.
  let over = false;
  const stopped = (code) => {
    if (over) return; over = true;
    if (brain === me) brain = null;
    for (const p of pending.values()) p.reject(new Error('The brain stopped.'));
    pending.clear();
    if (closing || !win) return;
    restarts = restarts.filter(x => Date.now() - x < 120000);
    const again = restarts.length < 3;
    win.webContents.send('brain-event', { event: 'exit', code, again });
    if (again) { restarts.push(Date.now()); startBrain(); win.webContents.send('brain-event', { event: 'restarted' }); }
  };
  brain.on('exit', stopped);
  brain.on('error', () => stopped(-1));
  brain.stdin.on('error', () => { });               // writing to a brain that just stopped: "exit" tells the window
}
function callBrain(method, params) {
  return new Promise((resolve, reject) => {
    if (!brain) return reject(new Error('The brain is not running.'));
    const id = nextId++;
    pending.set(id, { resolve, reject });
    brain.stdin.write(JSON.stringify({ id, method, params: params || {} }) + '\n');
  });
}

// ---- files ------------------------------------------------------------------
const SKIP = new Set(['.git', 'bin', 'obj', 'node_modules', '.vs', '.idea']);
// left out of a copy of a mod: work folders, but never inside what the game reads (Textures\Things\Building\Art is where the game keeps its sculptures)
const leftOut = (rel, name) => /(^|[\\/])(Textures|Sounds|Defs|Patches|Languages|About)([\\/]|$)/i.test(rel) ? name === '.git' : SKIP.has(name) || (!rel && name === 'Art');
function listTree(dir, depth) {
  const out = [];
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return out; }
  entries.sort((a, b) => (b.isDirectory() - a.isDirectory()) || a.name.localeCompare(b.name));
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push({ name: e.name, path: p, dir: true, children: depth < 12 ? listTree(p, depth + 1) : [] });
    else out.push({ name: e.name, path: p, dir: false });
  }
  return out;
}

ipcMain.handle('brain', (e, method, params) => callBrain(method, params));
ipcMain.handle('settings:get', () => settings);
ipcMain.handle('settings:set', (e, patch) => { Object.assign(settings, patch); saveSettings(); return settings; });
ipcMain.handle('fs:read', (e, p) => fs.readFileSync(p, 'utf8'));
ipcMain.handle('fs:readBase64', (e, p) => fs.readFileSync(p).toString('base64'));
// Every change of a project file goes through hist.record: that is what Undo gives back. "action" = which click it came from.
// an antivirus or a search index can hold a file for a moment: try again for about half a second before giving up
const patient = (fn) => { for (let i = 0; ; i++) try { return fn(); } catch (e) { if (i >= 8 || !['EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e; const end = Date.now() + 60; while (Date.now() < end) { /* wait */ } } };
const put = (p, data, action) => hist.record(p, action, () => { fs.mkdirSync(path.dirname(p), { recursive: true }); patient(() => fs.writeFileSync(p, data)); return true; });
ipcMain.handle('fs:write', (e, p, text, action) => put(p, Buffer.from(String(text), 'utf8'), action));
ipcMain.handle('fs:writeBase64', (e, p, b64, action) => put(p, Buffer.from(b64, 'base64'), action));
ipcMain.handle('history:open', (e, folder) => { hist.open(folder); return hist.state(); });
ipcMain.on('history:begin', (e, label, action) => hist.begin(label, action));
ipcMain.on('history:end', () => hist.end());
ipcMain.handle('history:step', (e, dir, force) => hist.step(dir, force));
ipcMain.handle('backup:make', (e, project, reason) => hist.backup(project, reason));
ipcMain.handle('backup:list', (e, project) => hist.list(project));
ipcMain.handle('backup:restore', (e, project, id, label, reason, action) => hist.restore(project, id, label, reason, action));
ipcMain.handle('backup:folder', (e, project) => hist.homeOf(project));
ipcMain.handle('fs:search', (e, dir, q, opts) => hist.search(dir, q, opts));
ipcMain.handle('fs:replace', (e, dir, q, to, opts, files, label, action) => hist.replace(dir, q, to, opts, files, label, action));
// Deletes one file of a mod (a def or patch, a C# file, a picture or a sound of its folders); never anything else, never outside a mod.
ipcMain.handle('fs:delete', (e, p, action) => {
  const full = path.resolve(p);
  let dir = path.dirname(full), isMod = false;      // pictures can be deep: Textures/Things/Pawn/Humanlike/Heads/Male/…
  for (let i = 0; i < 16 && dir !== path.dirname(dir); i++, dir = path.dirname(dir)) if (fs.existsSync(path.join(dir, 'About', 'About.xml'))) { isMod = true; break; }
  if (!isMod || !(/\.xml$/i.test(full) || (/\.cs$/i.test(full) && /[\\/]Source[\\/]/i.test(full)) || (/\.(png|jpe?g|dds|ogg|wav|mp3)$/i.test(full) && /[\\/](Textures|Sounds)[\\/]/i.test(full)) || (/\.(dll|pdb)$/i.test(full) && /[\\/]Assemblies[\\/]/i.test(full)) || path.basename(full) === 'StudioPerf.txt') || !fs.existsSync(full)) return false;   // also the performance-check marker
  return hist.record(full, action, () => { fs.unlinkSync(full); return true; });
});
ipcMain.handle('fs:mkdir', (e, p) => { fs.mkdirSync(p, { recursive: true }); return true; });
ipcMain.handle('fs:isEmptyDir', (e, p) => { try { return fs.readdirSync(p).length === 0; } catch (err) { return true; } });
// "Edit a mod": copies an installed mod into a new project folder (never over a folder that has files).
ipcMain.handle('fs:copyDir', (e, src, dest, action, merge) => {      // merge = add what is not there yet
  if (!merge && fs.existsSync(dest) && fs.readdirSync(dest).length) return { error: 'exists' };
  let files = 0;
  const copy = (a, b) => {
    fs.mkdirSync(b, { recursive: true });
    for (const x of fs.readdirSync(a, { withFileTypes: true })) {
      if (x.name === '.git' || x.name === 'PublishedFileId.txt') continue;   // the Workshop id belongs to the original
      const pa = path.join(a, x.name), pb = path.join(b, x.name);
      if (x.isDirectory()) copy(pa, pb); else if (!merge || !fs.existsSync(pb)) { hist.record(pb, action, () => fs.copyFileSync(pa, pb)); files++; }
    }
  };
  copy(src, dest);
  return { dest, files };
});
ipcMain.handle('fs:list', (e, dir, ext) => {
  const out = [];
  const walk = (d) => { let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (err) { return; }
    for (const x of ents) { const p = path.join(d, x.name); if (x.isDirectory()) { if (!SKIP.has(x.name)) walk(p); } else if (!ext || p.toLowerCase().endsWith(ext)) out.push(p); } };
  walk(dir); return out;
});
// "Copy to game": put the mod into RimWorld's Mods folder to try it. Work files (Art/, .rmsart) stay behind.
// An existing copy is only replaced when it is the same mod (same packageId), never another mod.
ipcMain.handle('mod:copyToGame', (e, src, gamePath) => {
  const mods = process.env.MODSTUDIO_GAME_MODS || path.join(gamePath, 'Mods');
  const pkg = (dir) => { try { const m = fs.readFileSync(path.join(dir, 'About', 'About.xml'), 'utf8').match(/<packageId>\s*([^<]+?)\s*<\/packageId>/i); return m ? m[1].toLowerCase() : null; } catch (err) { return null; } };
  const mine = pkg(src);
  if (!mine) return { error: 'noAbout' };
  const dest = path.join(mods, path.basename(src));
  if (fs.existsSync(dest)) {
    if (pkg(dest) !== mine) return { error: 'otherMod', dest };
    fs.rmSync(dest, { recursive: true, force: true });
  }
  let files = 0;
  const copy = (a, b) => {
    fs.mkdirSync(b, { recursive: true });
    for (const x of fs.readdirSync(a, { withFileTypes: true })) {
      if (leftOut(path.relative(src, a), x.name) || /\.(rmsart|stamp)$/i.test(x.name)) continue;
      const pa = path.join(a, x.name), pb = path.join(b, x.name);
      if (x.isDirectory()) copy(pa, pb); else { fs.copyFileSync(pa, pb); files++; }
    }
  };
  copy(src, dest);
  return { dest, files };
});
// With the game open: only what changed goes to the copy the game is using. A new DLL, sounds and languages are only read when the game starts.
ipcMain.handle('mod:refreshCopy', (e, src, dest) => {
  const pkg = (dir) => { try { return (fs.readFileSync(path.join(dir, 'About', 'About.xml'), 'utf8').match(/<packageId>\s*([^<]+?)\s*<\/packageId>/i) || [])[1]?.toLowerCase(); } catch (err) { return null; } };
  if (!game || !pkg(src) || pkg(src) !== pkg(dest)) return { error: 'notRunning' };
  const out = { xml: [], pictures: [], removed: [], restart: [] }, live = (r) => /\.xml$/i.test(r) && !/(^|\\)(Languages|About)\\|^LoadFolders\.xml$/i.test(r) ? 'xml' : /(^|\\)Textures\\.*\.(png|jpe?g)$/i.test(r) ? 'pictures' : null;
  const walk = (dir, rel, fn) => { for (const x of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) { if (leftOut(rel, x.name) || /\.(rmsart|stamp)$/i.test(x.name)) continue; const p = path.join(dir, x.name), r = rel ? rel + '\\' + x.name : x.name; x.isDirectory() ? walk(p, r, fn) : fn(p, r); } };
  walk(src, '', (p, r) => {
    const to = path.join(dest, r), a = fs.readFileSync(p); if (fs.existsSync(to) && a.equals(fs.readFileSync(to))) return;
    const k = live(r); if (!k) { if (!/^(StudioSelfTest|StudioPerf)\.txt$|\.pdb$/i.test(r)) out.restart.push(r); return; }
    fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, a); out[k].push(r);
  });
  walk(dest, '', (p, r) => { if (live(r) === 'xml' && !fs.existsSync(path.join(src, r))) { fs.unlinkSync(p); out.removed.push(r); } });
  return out;
});
// The Studio's test helper mod: put next to the player's mods when a test needs it, taken away when the game closes
// (and at the next start, if the Studio was closed first). Only a folder that is really the helper is ever deleted.
let helperAt = null;
const helperDest = (gamePath) => path.join(process.env.MODSTUDIO_GAME_MODS || path.join(gamePath, 'Mods'), 'RW-mod studio test helper');
function helperGone(dest) {
  try {
    if (!dest || !fs.existsSync(dest)) return false;
    if (!/<packageId>\s*rimworldmodstudio\.testhelper\s*</i.test(fs.readFileSync(path.join(dest, 'About', 'About.xml'), 'utf8'))) return false;
    fs.rmSync(dest, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); return true;
  } catch (e) { return false; }
}
ipcMain.handle('helper:put', (e, src, gamePath) => {
  const dest = helperDest(gamePath);
  helperGone(dest);
  if (fs.existsSync(dest)) return { error: 'otherMod', dest };
  fs.cpSync(src, dest, { recursive: true }); helperAt = dest;
  return { dest };
});
ipcMain.handle('helper:clean', (e, gamePath) => !game && helperGone(helperDest(gamePath)));
// ---- test run: start RimWorld, watch it, close it --------------------------------
// Only the game process this program started is ever closed.
let game = null;                                     // { proc, pid, started }
const { execFile } = require('child_process');
ipcMain.handle('game:running', () => new Promise(resolve => {
  if (game) return resolve(true);
  if (process.env.MODSTUDIO_FAKE_GAME || process.platform !== 'win32') return resolve(false);
  // Is a RimWorld the person started themselves already open?
  execFile('tasklist', ['/FI', 'IMAGENAME eq RimWorld.exe', '/NH'], { windowsHide: true }, (err, out) => resolve(!err && /RimWorld\.exe/i.test(out || '')));
}));
ipcMain.handle('game:start', (e, exe, args, cwd) => {
  if (game) return { error: 'running' };
  let cmd = exe, argv = args.slice(), env = Object.assign({}, process.env);
  // Tests: a small script stands in for the game (it writes a log like RimWorld 1.7 does).
  if (process.env.MODSTUDIO_FAKE_GAME) { cmd = process.execPath; argv = [process.env.MODSTUDIO_FAKE_GAME, ...argv]; env.ELECTRON_RUN_AS_NODE = '1'; }
  if (!fs.existsSync(cmd)) return { error: 'noExe', exe: cmd };
  const proc = spawn(cmd, argv, { cwd: cwd || path.dirname(cmd), env, detached: false, windowsHide: false, stdio: 'ignore' });
  game = { proc, pid: proc.pid, started: Date.now() };
  proc.on('exit', code => { const g = game; game = null; if (helperAt) { helperGone(helperAt); helperAt = null; } if (win) win.webContents.send('game-event', { event: 'exit', code, pid: g && g.pid }); });
  proc.on('error', err => { game = null; if (win) win.webContents.send('game-event', { event: 'error', message: String(err.message || err) }); });
  return { pid: proc.pid, started: game.started };
});
ipcMain.handle('game:stop', () => { if (!game) return false; try { game.proc.kill(); } catch (err) { } return true; });
ipcMain.handle('app:testSaveDir', () => process.env.MODSTUDIO_TEST_SAVE || path.join(docsDir(), 'Test run'));
ipcMain.handle('shell:openPath', (e, p) => { fs.mkdirSync(p, { recursive: true }); return shell.openPath(p); });

// what the person keeps for all their mods (their own sprite templates and parts)
ipcMain.handle('app:libraryDir', () => process.env.MODSTUDIO_PROJECTS ? path.join(process.env.MODSTUDIO_PROJECTS, '..', 'library_test_' + path.basename(process.env.MODSTUDIO_PROJECTS)) : path.join(docsDir(), 'Library'));
ipcMain.handle('app:projectsDir', () => process.env.MODSTUDIO_PROJECTS || path.join(docsDir(), 'Projects'));
ipcMain.handle('dialog:saveFile', async (e, opts) => { const r = await dialog.showSaveDialog(win, opts || {}); return r.canceled ? null : r.filePath; });
ipcMain.handle('dialog:openFile', async (e, opts) => { const r = await dialog.showOpenDialog(win, Object.assign({ properties: opts?.multi ? ['openFile', 'multiSelections'] : ['openFile'] }, opts || {})); return r.canceled ? null : opts?.multi ? r.filePaths : r.filePaths[0]; });
ipcMain.handle('fs:tree', (e, dir) => listTree(dir, 0));
ipcMain.handle('fs:exists', (e, p) => fs.existsSync(p));
ipcMain.handle('dialog:openFolder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
// the manual: written next to the person's projects and opened in their browser
ipcMain.handle('app:manual', async (e, lang, html) => {
  const f = path.join(process.env.MODSTUDIO_PROJECTS ? path.join(process.env.MODSTUDIO_PROJECTS, '..') : docsDir(), lang === 'es' ? 'Manual (español).html' : 'Manual (English).html');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, String(html)); if (!TEST) await shell.openPath(f); return f;
});
ipcMain.handle('shell:showItem', (e, p) => shell.showItemInFolder(p));
ipcMain.handle('app:reload', () => { win.reload(); return true; });
ipcMain.handle('app:paths', () => ({ root: ROOT, test: TEST }));
// Tests: save a picture of OUR OWN window (never the desktop) and write results.
ipcMain.handle('test:capture', async (e, file) => {
  if (!TEST) return false;      // these four exist only while a test script is running
  const img = await win.webContents.capturePage();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, img.toPNG());
  return file;
});
ipcMain.handle('test:write', (e, file, text) => { if (!TEST) return false; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); return true; });
ipcMain.handle('test:quit', () => { if (!TEST) return false; closing = true; app.quit(); });
ipcMain.handle('test:do', (e, what) => { if (!TEST) return false; if (what === 'killBrain' && brain) brain.kill(); if (what === 'close') win.close(); if (Array.isArray(what)) win.setSize(what[0], what[1]); return true; });

// ---- closing the window: what is not saved is asked about first -------------------------
// The window answers with what the person chose; a window that does not answer in 4 s is asked about here.
let closeTimer = null;
function askClose(e) {
  if (closing) return;
  e.preventDefault();
  if (closeTimer) return;
  win.webContents.send('close-request');
  closeTimer = setTimeout(() => {
    closeTimer = null;
    const es = settings.lang === 'es';
    const r = dialog.showMessageBoxSync(win, { type: 'warning', buttons: es ? ['Esperar', 'Cerrar igualmente'] : ['Wait', 'Close anyway'], defaultId: 0, cancelId: 0,
      message: es ? 'La ventana no responde. Los cambios sin guardar se perderían.' : 'The window does not answer. Changes that are not saved would be lost.' });
    if (r === 1) { closing = true; win.destroy(); }
  }, 4000);
}
ipcMain.handle('close:heard', () => { clearTimeout(closeTimer); closeTimer = null; return true; });
ipcMain.handle('close:go', () => { clearTimeout(closeTimer); closeTimer = null; closing = true; if (win) win.close(); return true; });

function menu() {
  const es = settings.lang === 'es';
  const send = (cmd) => () => win && win.webContents.send('menu', cmd);
  return Menu.buildFromTemplate([
    { label: es ? 'Archivo' : 'File', submenu: [
      { label: es ? 'Abrir carpeta de mod...' : 'Open mod folder...', accelerator: 'Ctrl+O', click: send('openFolder') },
      { label: es ? 'Guardar' : 'Save', accelerator: 'Ctrl+S', click: send('save') },
      { label: es ? 'Guardar todo' : 'Save all', accelerator: 'Ctrl+Shift+S', click: send('saveAll') },
      { label: es ? 'Copias de seguridad...' : 'Backups...', click: send('backups') },
      { type: 'separator' },
      { label: es ? 'Salir' : 'Quit', role: 'quit' },
    ] },
    { label: es ? 'Editar' : 'Edit', submenu: [
      { role: 'undo', label: es ? 'Deshacer' : 'Undo' }, { role: 'redo', label: es ? 'Rehacer' : 'Redo' }, { type: 'separator' },
      { role: 'cut', label: es ? 'Cortar' : 'Cut' }, { role: 'copy', label: es ? 'Copiar' : 'Copy' }, { role: 'paste', label: es ? 'Pegar' : 'Paste' },
      { type: 'separator' },
      { label: es ? 'Buscar en todos los archivos' : 'Find in all files', accelerator: 'Ctrl+Shift+F', click: send('findAll') },
    ] },
    { label: es ? 'Mod' : 'Mod', submenu: [
      { label: es ? 'Revisar todo el mod' : 'Check the whole mod', accelerator: 'F7', click: send('checkMod') },
    ] },
    { label: es ? 'Ayuda' : 'Help', submenu: [
      { label: es ? 'El manual (todas las guías en una página)' : 'The manual (all the guides on one page)', accelerator: 'F1', click: send('manual') },
      { label: es ? 'La primera página' : 'The first page', click: send('welcome') },
      { label: es ? 'Acerca de, y licencias' : 'About, and licences', click: send('about') },
    ] },
    { label: es ? 'Ver' : 'View', submenu: [
      { label: 'English', type: 'radio', checked: !es, click: send('lang:en') },
      { label: 'Español', type: 'radio', checked: es, click: send('lang:es') },
      { type: 'separator' },
      { role: 'toggleDevTools', label: es ? 'Herramientas de desarrollo' : 'Developer tools' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
    ] },
  ]);
}

app.whenReady().then(() => {
  loadSettings();
  startBrain();
  Menu.setApplicationMenu(menu());
  win = new BrowserWindow({
    width: 1500, height: 920, backgroundColor: '#1e1f22', show: true,
    // Tests: the window is placed far off the screen so it still draws but nobody sees it.
    ...(TEST && !process.env.MODSTUDIO_SHOW ? { x: -30000, y: 0, skipTaskbar: true, focusable: false } : {}),
    title: NAME,
    paintWhenInitiallyHidden: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  if (TEST) win.webContents.setBackgroundThrottling(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  if (TEST) win.webContents.on('did-finish-load', () => {
    const code = fs.readFileSync(TEST, 'utf8');
    win.webContents.executeJavaScript(code).catch(e => { console.error(e); app.exit(3); });
  });
  // tests: page messages go to stdout; errors also say where they come from (file:line)
  win.webContents.on('console-message', (e, level, message, line, sourceId) => { if (TEST) process.stdout.write('[page] ' + message + (level >= 3 && sourceId ? '  (' + String(sourceId).split('/').pop() + ':' + line + ')' : '') + '\n'); });
  win.on('close', askClose);
  win.on('closed', () => { win = null; });
  ipcMain.on('menu:rebuild', () => Menu.setApplicationMenu(menu()));
});
app.on('window-all-closed', () => { if (brain) brain.kill(); app.quit(); });
app.on('will-quit', () => { closing = true; if (brain) brain.kill(); });
