// Draggable edges between panels (like Blender): the Overview's side panel and the Script tab's form beside the XML.
// Drag to resize, double-click to go back to the default; the size is remembered in the settings.
'use strict';

const Splitter = {
  make(handle, opts) {
    const root = document.documentElement;
    const apply = (v) => root.style.setProperty(opts.cssVar, opts.unit === '%' ? v + '%' : v + 'px');
    const saved = (S.settings || {})[opts.key];
    if (saved) apply(saved);
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('drag');
      const box = opts.container().getBoundingClientRect();
      let last = saved;
      const move = (ev) => {
        let v = opts.value(ev, box);
        v = Math.max(opts.min(box), Math.min(opts.max(box), v));
        last = Math.round(v * 10) / 10; apply(last);
        window.dispatchEvent(new Event('resize'));        // the editor and the drawing areas follow
      };
      const up = async () => {
        handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up);
        handle.classList.remove('drag');
        if (last) S.settings = await api.setSettings({ [opts.key]: last });
      };
      handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up);
    });
    handle.addEventListener('dblclick', async () => { root.style.removeProperty(opts.cssVar); S.settings = await api.setSettings({ [opts.key]: 0 }); window.dispatchEvent(new Event('resize')); });
  },
  init() {
    const ov = document.getElementById('ws-overview');
    if (ov && !document.getElementById('ovSplit')) {
      const h = document.createElement('div'); h.id = 'ovSplit'; h.className = 'splitter'; h.title = t('split.tip'); ov.appendChild(h);
      // the side panel's width = from the mouse to the right edge
      Splitter.make(h, { cssVar: '--side-w', key: 'ovSideWidth', unit: 'px', container: () => ov, value: (e, b) => b.right - e.clientX, min: () => 320, max: (b) => Math.max(360, b.width - 240) });
    }
    const ed = document.getElementById('editorWrap');
    if (ed && !document.getElementById('formSplit')) {
      const h = document.createElement('div'); h.id = 'formSplit'; h.className = 'splitter'; h.title = t('split.tip'); ed.appendChild(h);
      Splitter.make(h, { cssVar: '--form-left', key: 'formLeft', unit: '%', container: () => ed, value: (e, b) => (e.clientX - b.left) / b.width * 100, min: () => 15, max: () => 85 });
    }
  },
};
// start as soon as the settings are loaded (this file may load after app.js has asked for them)
(async () => { while (!S.settings) await new Promise(r => setTimeout(r, 50)); Splitter.init(); })();
