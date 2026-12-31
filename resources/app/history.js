// UNDO, BACKUPS AND SEARCH for the open project (main process).
//
//  - The journal: every file the window writes or deletes inside the project passes through record(). It keeps what the
//    file was before and what it became, in groups (one group = one thing the person did). Undo puts the "before" back.
//  - Backups: a full copy of the project in Documents\RW-mod studio\Backups\<name>, the last 20. Files that did
//    not change are hard links to the copy before (they take no extra space), so every backup is a normal folder.
//  - Search: find (and replace) in all the text files of the project.
'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const KEEP = 20;                              // backups kept for each project
const MAX_GROUPS = 300, MAX_BYTES = 200e6;    // how much the undo list may remember
const SKIP = new Set(['.git', 'bin', 'obj', 'node_modules', '.vs', '.idea']);
const TEXT = /\.(xml|txt|json|cs|md|csproj)$/i;

const readOrNull = (f) => { try { return fs.readFileSync(f); } catch (e) { return null; } };
const same = (a, b) => (a === null || b === null) ? a === b : a.equals(b);
const inside = (root, f) => { const r = path.relative(root, f); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };

function create({ backupsDir, changed }) {
  // ---------------------------------------------------------------- the journal
  let root = null, groups = [], pos = 0;      // groups[0..pos) can be undone, groups[pos..] can be redone
  let depth = 0, pendingLabel = null, pendingAction = 0;

  function open(folder) {
    const full = path.resolve(folder);
    if (root && root.toLowerCase() === full.toLowerCase()) return;
    root = full; groups = []; pos = 0; depth = 0; pendingLabel = null;
    tell();
  }
  const state = () => ({ undo: pos ? groups[pos - 1].label : null, redo: pos < groups.length ? groups[pos].label : null, undoCount: pos, redoCount: groups.length - pos });
  const tell = () => changed(state());

  // begin/end: everything written in between is one step ("Make: iron sword")
  function begin(label, action) { if (depth++ === 0) { pendingLabel = String(label || ''); pendingAction = action || 0; } }
  function end() { if (depth > 0 && --depth === 0) { pendingLabel = null; for (const g of groups) g.open = false; } }

  // The group a write belongs to: the open begin/end one, or the last one when the same click made it.
  function groupFor(file, action) {
    const now = Date.now(), last = pos === groups.length ? groups[pos - 1] : null;
    if (depth > 0) {
      if (last && (last.open || (last.action === pendingAction && now - last.time < 5000))) {
        if (last.auto && pendingLabel) { last.label = pendingLabel; last.auto = false; }
        last.open = true; last.time = now; return last;
      }
      const g = make(pendingLabel || path.basename(file), pendingAction);
      g.open = true;
      return g;
    }
    if (last && action && last.action === action && now - last.time < 5000) { last.time = now; return last; }
    const g = make(path.basename(file), action);
    g.auto = true;                             // only a file name: a real title replaces it when one comes
    return g;
  }
  function make(label, action) {
    groups.length = pos;                       // a new change: what was undone can no longer be redone
    const g = { label, action, time: Date.now(), files: new Map(), bytes: 0 };
    groups.push(g); pos = groups.length;
    return g;
  }

  /** Runs `write` (a function that changes `file`) and remembers what it changed. */
  function record(file, action, write) {
    const full = path.resolve(file);
    // drawings in progress (.rmsart) have their own undo in Art; an undo here must never take a saved drawing away
    if (!root || !inside(root, full) || /\.rmsart$/i.test(full)) return write();
    const before = readOrNull(full);
    const r = write();
    note(full, before, readOrNull(full), action);
    return r;
  }
  function note(full, before, after, action) {
    if (same(before, after)) return;
    const g = groupFor(full, action), key = full.toLowerCase(), old = g.files.get(key);
    if (old) old.after = after; else g.files.set(key, { file: full, before, after });
    g.bytes = [...g.files.values()].reduce((s, f) => s + (f.before?.length || 0) + (f.after?.length || 0), 0);
    let total = groups.reduce((s, x) => s + x.bytes, 0);
    while (groups.length > 1 && (groups.length > MAX_GROUPS || total > MAX_BYTES) && pos > 1) { total -= groups[0].bytes; groups.shift(); pos--; }
    tell();
  }

  /** dir = 'undo' | 'redo'. When a file was changed by another program since, nothing happens unless `force`. */
  function step(dir, force) {
    const undo = dir === 'undo';
    const g = undo ? groups[pos - 1] : groups[pos];
    if (!g) return { none: true };
    const files = [...g.files.values()];
    // a DLL that the Studio builds (it has its .stamp beside it) changes by itself: that is not another program's work
    const built = (f) => /[\\/]Assemblies[\\/][^\\/]+\.(dll|pdb|stamp)$/i.test(f) && fs.existsSync(f.replace(/\.stamp$/i, '') + '.stamp');
    const other = files.filter(f => !built(f.file) && !same(readOrNull(f.file), undo ? f.after : f.before)).map(f => f.file);
    if (other.length && !force) return { conflicts: other, label: g.label };
    for (const f of files) put(f.file, undo ? f.before : f.after);
    g.open = false;
    pos += undo ? -1 : 1;
    tell();
    return { label: g.label, files: files.map(f => f.file) };
  }
  function put(file, data) {
    if (data === null) { try { fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; } return; }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
  }

  // ---------------------------------------------------------------- backups
  const homeOf = (project) => {
    const full = path.resolve(project);
    return path.join(backupsDir(), path.basename(full) + '-' + crypto.createHash('sha1').update(full.toLowerCase()).digest('hex').slice(0, 6));
  };
  const NAME = /^\d{4}-\d\d-\d\d \d\d-\d\d-\d\d( \d+)?$/;
  async function scan(dir) {
    const out = [];
    const walk = async (d, rel) => {
      for (const e of await fsp.readdir(d, { withFileTypes: true })) {
        if (SKIP.has(e.name)) continue;
        const p = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) await walk(p, r);
        else if (e.isFile()) { const st = await fsp.stat(p); out.push([r, st.size, Math.round(st.mtimeMs)]); }
      }
    };
    await walk(dir, '');
    return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  }
  function list(project) {
    const home = homeOf(project);
    let names = []; try { names = fs.readdirSync(home).filter(n => NAME.test(n)); } catch (e) { }
    const out = [];
    for (const n of names.sort().reverse()) {
      try { const m = JSON.parse(fs.readFileSync(path.join(home, n, 'backup.json'), 'utf8')); out.push({ id: n, folder: path.join(home, n), date: m.date, reason: m.reason, files: m.files.length, bytes: m.files.reduce((s, f) => s + f[1], 0) }); } catch (e) { }
    }
    return out;
  }
  const manifest = (project, id) => JSON.parse(fs.readFileSync(path.join(homeOf(project), id, 'backup.json'), 'utf8'));

  // one backup at a time
  let queue = Promise.resolve();
  function backup(project, reason, keep) { const p = queue.then(() => doBackup(project, reason, keep)); queue = p.catch(() => { }); return p; }
  async function doBackup(project, reason, keep) {
    const home = homeOf(project), files = await scan(project);
    if (!files.length) return { skipped: true };
    const prev = list(project)[0], old = new Map(prev ? manifest(project, prev.id).files.map(f => [f[0], f]) : []);
    const unchanged = (f) => { const o = old.get(f[0]); return !!o && o[1] === f[1] && o[2] === f[2]; };
    if (prev && old.size === files.length && files.every(unchanged)) return { skipped: true, id: prev.id };
    const now = new Date(), p2 = (n) => String(n).padStart(2, '0');
    let id = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())} ${p2(now.getHours())}-${p2(now.getMinutes())}-${p2(now.getSeconds())}`;
    for (let k = 2; fs.existsSync(path.join(home, id)); k++) id = id.slice(0, 19) + ' ' + k;
    const tmp = path.join(home, '.making');
    await fsp.rm(tmp, { recursive: true, force: true });
    const dirs = new Set();
    for (const f of files) {
      const to = path.join(tmp, 'files', f[0]), from = path.join(project, f[0]), dir = path.dirname(to);
      if (!dirs.has(dir)) { await fsp.mkdir(dir, { recursive: true }); dirs.add(dir); }
      let done = false;
      if (unchanged(f)) try { await fsp.link(path.join(home, prev.id, 'files', f[0]), to); done = true; } catch (e) { }   // no links on this disk: a copy
      if (!done) { await fsp.copyFile(from, to); await fsp.utimes(to, new Date(f[2]), new Date(f[2])); }
    }
    await fsp.writeFile(path.join(tmp, 'backup.json'), JSON.stringify({ project: path.resolve(project), date: now.toISOString(), reason, files }));
    await fsp.rename(tmp, path.join(home, id));
    // the oldest ones go (only folders this program named, never the one being restored)
    for (const b of list(project).slice(KEEP)) if (b.id !== keep) await fsp.rm(b.folder, { recursive: true, force: true });
    return { id, files: files.length };
  }

  /** Makes the project like a backup again. What it is now is backed up first, and the change can also be undone. */
  async function restore(project, id, label, reason, action) {
    const m = manifest(project, id), src = path.join(homeOf(project), id, 'files');
    await backup(project, reason, id);
    const want = new Map(m.files.map(f => [f[0].toLowerCase(), f]));
    const changedFiles = [];
    begin(label, action);
    try {
      for (const f of await scan(project)) if (!want.has(f[0].toLowerCase())) {
        const to = path.join(project, f[0]), before = readOrNull(to);
        fs.unlinkSync(to); changedFiles.push(to); note(path.resolve(to), before, null, action);
      }
      for (const f of m.files) {
        const to = path.join(project, f[0]), data = fs.readFileSync(path.join(src, f[0])), before = readOrNull(to);
        if (same(before, data)) continue;
        put(to, data); fs.utimesSync(to, new Date(f[2]), new Date(f[2]));
        changedFiles.push(to); note(path.resolve(to), before, data, action);
      }
    } finally { end(); }
    return { files: changedFiles };
  }

  // ---------------------------------------------------------------- search in all files
  function textFiles(dir) {
    const out = [];
    const walk = (d) => {
      let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
      for (const e of ents) {
        if (SKIP.has(e.name) || (e.isDirectory() && (e.name === 'Assemblies' || (e.name === 'Art' && d === dir)))) continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p); else if (TEXT.test(e.name)) out.push(p);
      }
    };
    walk(dir);
    return out;
  }
  function pattern(q, o) {
    let src = o.regex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (o.word) src = '(?<![\\w])(?:' + src + ')(?![\\w])';
    return new RegExp(src, 'g' + (o.cs ? '' : 'i') + (o.regex ? 'm' : ''));
  }
  /** { hits: [{ file, line, col, len, text }], more } - or { error } for a search pattern that is not valid. */
  function search(dir, q, o) {
    o = o || {};
    if (!q) return { hits: [] };
    let re; try { re = pattern(q, o); } catch (e) { return { error: e.message }; }
    const hits = [], max = o.max || 2000;
    for (const f of textFiles(dir)) {
      const text = fs.readFileSync(f, 'utf8');
      let line = 1, from = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        for (let i = text.indexOf('\n', from); i >= 0 && i < m.index; i = text.indexOf('\n', from)) { line++; from = i + 1; }
        const stop = text.indexOf('\n', m.index);
        hits.push({ file: f, line, col: m.index - from + 1, len: m[0].length, text: text.slice(from, stop < 0 ? undefined : stop).replace(/\r$/, '') });
        if (hits.length >= max) return { hits, more: true };
      }
    }
    return { hits };
  }
  /** Replaces in the files given (all inside the project); remembered as one undo step. */
  function replace(dir, q, to, o, files, label, action) {
    let re; try { re = pattern(q, o || {}); } catch (e) { return { error: e.message }; }
    const changedFiles = []; let count = 0;
    begin(label, action);
    try {
      for (const f of files) {
        if (!inside(path.resolve(dir), path.resolve(f)) || !TEXT.test(f)) continue;
        const text = fs.readFileSync(f, 'utf8');
        const next = text.replace(re, (...a) => { if (!a[0].length) return a[0]; count++; return o && o.regex ? expand(to, a) : to; });
        if (next === text) continue;
        record(f, action, () => fs.writeFileSync(f, next, 'utf8'));
        changedFiles.push(f);
      }
    } finally { end(); }
    return { files: changedFiles, count };
  }
  // $1..$9 and $& in the "replace with" text of a pattern search
  const expand = (to, a) => to.replace(/\$(\d|&|\$)/g, (m, k) => k === '&' ? a[0] : k === '$' ? '$' : typeof a[+k] === 'string' ? a[+k] : '');

  return { open, state, begin, end, record, note, step, backup, list, restore, search, replace, homeOf, get root() { return root; } };
}
module.exports = { create };
