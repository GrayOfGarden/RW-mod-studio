// LOADING BAR in the bottom status line: shows that something is happening (opening a project, reading the game,
// drawing the overview and its pictures). Any code can start a job, move it on and end it; the newest job is shown.
'use strict';
const Busy = {
  jobs: new Map(),   // id -> { label, done, total }
  n: 0,
  // start a job: label = what is happening, total = how many steps (0 = unknown: the bar slides back and forth)
  // back = nobody waits for it (a backup): only shown when nothing else is going on
  start(label, total, back) {
    const id = ++Busy.n;
    Busy.jobs.set(id, { label, done: 0, total: total || 0, back: !!back });
    Busy.draw();
    return id;
  },
  // move a job on: a new label and/or how many steps are done (and the total, when it changes)
  step(id, label, done, total) {
    const j = Busy.jobs.get(id); if (!j) return;
    if (label != null) j.label = label;
    if (done != null) j.done = done;
    if (total != null) j.total = total;
    Busy.draw();
  },
  // the job is over: the bar hides when no job is left
  end(id) { Busy.jobs.delete(id); Busy.draw(); },
  // one job for the whole length of an async function (ends even if it fails)
  async around(label, fn) { const id = Busy.start(label); try { return await fn(id); } finally { Busy.end(id); } },
  draw() {
    const box = document.getElementById('busy'); if (!box) return;
    const jobs = [...Busy.jobs.values()];
    box.classList.toggle('hidden', !jobs.length);
    if (!jobs.length) return;
    const front = jobs.filter(x => !x.back), j = (front.length ? front : jobs).pop();
    const fill = box.querySelector('.fill');
    const known = j.total > 0;
    fill.classList.toggle('sliding', !known);
    fill.style.width = known ? Math.round(100 * Math.min(1, j.done / j.total)) + '%' : '';
    box.querySelector('.txt').textContent = j.label + (known ? ` ${j.done}/${j.total}` : '');
  },
};
