// ACTIVITIES TOGETHER in the builder (runtime: brain/data/studioevents/Activities.cs).
// "＋ Add" -> Minds and society -> a walk together, a swim, stargazing, a picnic, walking the dog. Each writes the activity
// (StudioActivityDef), its job and the memory both keep. The card "👫 The activity": who, when, how often, saying no, the
// steps in order, and what it gives.
'use strict';

const ActivitiesUI = {
  STEPS: ['WalkTogether', 'Wander', 'Swim', 'SitTogether', 'Talk', 'LookAtSky', 'Wait'],
  PLACES: ['Outdoors', 'Water', 'Building', 'Anywhere', 'Here'],
  WHO: ['Lovers', 'Friends', 'Family', 'AnyColonist', 'OwnAnimal'],
  val(e, n) { return e ? [...e.children].find(c => c.tagName === n)?.textContent.trim() : null; },
  child(e, n) { return e ? [...e.children].find(c => c.tagName === n) : null; },
  set(path, v) { return Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]); },

  xml(o) {
    const steps = o.steps.map(([k, sec, place, b]) => `      <li>\n        <kind>${k}</kind>\n        <ticks>${Math.round(sec * 60)}</ticks>${place ? `\n        <place>${place}</place>` : ''}${b ? `\n        <building>${b}</building>` : ''}\n      </li>`).join('\n');
    const cond = (o.cond || []).map(([k, not]) => `      <li>\n        <kind>${k}</kind>${not ? '\n        <not>true</not>' : ''}\n      </li>`).join('\n');
    return [`  <{NS}.StudioActivityDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <who>${o.who}</who>
    <minOpinion>${o.minOpinion ?? 15}</minOpinion>${cond ? `
    <conditions>
${cond}
    </conditions>` : ''}
    <mtbDays>${o.mtb ?? 4}</mtbDays>
    <acceptChance>${o.accept ?? 0.7}</acceptChance>
    <steps>
${steps}
    </steps>
    <joyPerHour>0.25</joyPerHour>
    <memory>{P}_{N}Memory</memory>
    <romanceChance>${o.romance ?? 0}</romanceChance>
    <fightChance>${o.fight ?? 0}</fightChance>
    <job>{P}_{N}Job</job>
    <reportString>${o.report}</reportString>
    <orderLabel>{0} with {1}</orderLabel>
  </{NS}.StudioActivityDef>`, `  <JobDef>
    <defName>{P}_{N}Job</defName>
    <driverClass>{NS}.JobDriver_StudioActivity</driverClass>
    <reportString>${o.report}</reportString>
    <casualInterruptible>false</casualInterruptible>
    <joyKind>Social</joyKind>
  </JobDef>`, `  <ThoughtDef>
    <defName>{P}_{N}Memory</defName>
    <thoughtClass>Thought_MemorySocial</thoughtClass>
    <durationDays>4</durationDays>
    <stackLimit>3</stackLimit>
    <stackLimitForSameOtherPawn>1</stackLimitForSameOtherPawn>
    <stages>
      <li>
        <label>${o.memory}</label>
        <description>${o.memoryText}</description>
        <baseMoodEffect>4</baseMoodEffect>
        <baseOpinionOffset>${o.opinion ?? 8}</baseOpinionOffset>
      </li>
    </stages>
  </ThoughtDef>`];
  },

  // ---- 👫 the card ----
  card(card, d) {
    const e = BodyNodes.defElement();
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const sel = (opts, cur, key, onCh, pre) => { const s = el('select'); s.dataset.key = key; for (const o of opts) s.appendChild(opt(o, t(pre + o))); s.value = cur; s.onchange = () => onCh(s.value); return s; };
    const num = (f, ph, key, step) => { const i = el('input'); i.type = 'number'; i.step = step || '0.05'; i.style.width = '80px'; i.value = ActivitiesUI.val(e, f) ?? ''; i.placeholder = ph; i.dataset.key = key; i.onchange = () => ActivitiesUI.set(f, i.value); return i; };
    const chk = (f, def, key) => { const c = el('input'); c.type = 'checkbox'; const v = ActivitiesUI.val(e, f); c.checked = v == null ? def : v === 'true'; c.dataset.key = key; c.onchange = () => ActivitiesUI.set(f, c.checked === def ? '' : String(c.checked)); return c; };
    const txt = (f, ph, key) => { const i = el('input'); i.type = 'text'; i.style.width = '260px'; i.value = ActivitiesUI.val(e, f) || ''; i.placeholder = ph; i.dataset.key = key; i.onchange = () => ActivitiesUI.set(f, i.value.trim()); return i; };
    // who and when
    row(t('ac.who'), sel(ActivitiesUI.WHO, ActivitiesUI.val(e, 'who') || 'Friends', 'ac#who', (v) => ActivitiesUI.set('who', v), 'ac.who.'));
    row(t('ac.minOpinion'), num('minOpinion', '15', 'ac#minOpinion', '1'));
    row(t('ac.freeTime'), chk('onlyFreeTime', true, 'ac#freeTime'));
    row(t('ac.mtb'), num('mtbDays', '4', 'ac#mtb', '0.5'));
    row(t('ac.canRefuse'), chk('canRefuse', true, 'ac#canRefuse'));
    row(t('ac.accept'), num('acceptChance', '0.7', 'ac#accept'));
    card.appendChild(el('div', 'stsub', t('ac.when')));
    WhenUI.editor(card, ActivitiesUI.child(e, 'conditions'), 'conditions', 'ac');
    // the steps
    card.appendChild(el('div', 'stsub', t('ac.steps')));
    const items = [...(ActivitiesUI.child(e, 'steps')?.children || [])];
    items.forEach((li, i) => {
      const P = `steps/li[${i}]/`;
      const kind = ActivitiesUI.val(li, 'kind') || 'WalkTogether';
      const r = el('div', 'whrow');
      r.appendChild(el('span', 'small dim', (i + 1) + '.'));
      r.appendChild(sel(ActivitiesUI.STEPS, kind, `ac#step#${i}`, (v) => ActivitiesUI.set(P + 'kind', v), 'ac.step.'));
      if (kind === 'WalkTogether') {
        const place = ActivitiesUI.val(li, 'place') || 'Outdoors';
        r.appendChild(sel(ActivitiesUI.PLACES, place, `ac#place#${i}`, (v) => ActivitiesUI.set(P + 'place', v), 'ac.place.'));
        if (place === 'Building') { const b = StudioEventsUI.defInput('ThingDef', ActivitiesUI.val(li, 'building') || '', (v) => ActivitiesUI.set(P + 'building', v)); b.dataset.key = `ac#building#${i}`; r.appendChild(b); }
      } else {
        const s = el('input'); s.type = 'number'; s.step = '5'; s.style.width = '70px'; s.dataset.key = `ac#secs#${i}`;
        s.value = Math.round((parseInt(ActivitiesUI.val(li, 'ticks') || '900')) / 60);
        s.onchange = () => ActivitiesUI.set(P + 'ticks', String(Math.round(parseFloat(s.value || '15') * 60)));
        r.append(s, el('span', 'small dim', t('ac.seconds')));
      }
      const up = el('button', 'mini', '↑'); up.disabled = i === 0; up.onclick = () => ActivitiesUI.move(i, -1);
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `ac#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `steps/li[${i}]` }]);
      r.append(up, del);
      card.appendChild(r);
    });
    const add = el('select'); add.dataset.key = 'ac#addStep';
    add.appendChild(opt('', '＋ ' + t('ac.addStep')));
    for (const k of ActivitiesUI.STEPS) add.appendChild(opt(k, t('ac.step.' + k)));
    add.onchange = () => add.value && Builder.edit([{ op: 'addItem', path: 'steps', value: '' }, { op: 'set', path: 'steps/li[last]/kind', value: add.value }, { op: 'set', path: 'steps/li[last]/ticks', value: '900' }]);
    card.appendChild(add);
    // what it gives
    card.appendChild(el('div', 'stsub', t('ac.gives')));
    row(t('ac.joy'), num('joyPerHour', '0.25', 'ac#joy'));
    const mem = StudioEventsUI.defInput('ThoughtDef', ActivitiesUI.val(e, 'memory') || '', (v) => ActivitiesUI.set('memory', v)); mem.dataset.key = 'ac#memory'; row(t('ac.memory'), mem);
    const hd = StudioEventsUI.defInput('HediffDef', ActivitiesUI.val(e, 'hediff') || '', (v) => ActivitiesUI.set('hediff', v)); hd.dataset.key = 'ac#hediff'; row(t('ac.hediff'), hd);
    row(t('ac.romance'), num('romanceChance', '0', 'ac#romance'));
    row(t('ac.fight'), num('fightChance', '0', 'ac#fight'));
    row(t('ac.report'), txt('reportString', 'going for a walk with {0}.', 'ac#report'));
    row(t('ac.order'), txt('orderLabel', '{0} with {1}', 'ac#order'));
    card.appendChild(el('div', 'small dim', t('ac.help')));
  },
  // a step up: its XML block is swapped with the one before it
  async move(i, dir) {
    const n = Builder.node;
    const text = await api.read(n.file);
    const at = text.indexOf('<defName>' + n.defName + '</defName>');
    const s0 = text.indexOf('<steps>', at), s1 = text.indexOf('</steps>', s0);
    if (s0 < 0 || s1 < 0) return null;
    const inner = text.slice(s0 + 7, s1);
    const lis = inner.match(/\s*<li>[\s\S]*?<\/li>/g) || [];
    const j = i + dir;
    if (j < 0 || j >= lis.length) return null;
    [lis[i], lis[j]] = [lis[j], lis[i]];
    await Builder.writeText(text.slice(0, s0 + 7) + lis.join('') + inner.slice(inner.lastIndexOf('</li>') + 5) + text.slice(s1));
    return Builder.reload();
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.activityCard = { has: () => true, render: (card, d) => ActivitiesUI.card(card, d) };
window.BUILD_CAPS.push({ id: 'activitySetup', g: 'basic', special: 'activityCard', core: ['activity'], t: ['👫 The activity: who, when, the steps, what it gives', '👫 La actividad: quién, cuándo, los pasos, lo que da'], kinds: ['activity'] });

{
  const T = (id, icon, en, es, den, des, label, o) => ({ id, cat: 'people', icon, t: [en, es], d: [den, des], label, file: 'Activities', xml: ActivitiesUI.xml(o) });
  window.BUILD_TEMPLATES.push(
    T('activityWalk', '🚶', 'Activity together: a walk', 'Actividad juntos: un paseo',
      'Two friends (or lovers) go for a walk together outdoors, wander and chat; both remember it fondly. A start for any activity of two.',
      'Dos amigos (o pareja) salen a pasear juntos, deambulan y charlan; los dos lo recuerdan con cariño. Un inicio para cualquier actividad de dos.',
      ['walk together', 'paseo juntos'], { who: 'Friends', steps: [['WalkTogether', 0, 'Outdoors'], ['Wander', 20], ['Talk', 15]], cond: [['Raining', true]], report: 'going for a walk with {0}.', memory: 'walked together', memoryText: 'We went for a walk together. It was nice.', mtb: 3 }),
    T('activitySwim', '🏊', 'Activity together: a swim', 'Actividad juntos: un baño',
      'Two friends go to the water and swim together (shallow water); only when it is warm.',
      'Dos amigos van al agua y se bañan juntos (agua poco profunda); solo cuando hace calor.',
      ['swim together', 'baño juntos'], { who: 'Friends', steps: [['WalkTogether', 0, 'Water'], ['Swim', 30], ['Talk', 10]], cond: [['ColderThan', true]], report: 'swimming with {0}.', memory: 'swam together', memoryText: 'We went swimming together.', mtb: 5 }),
    T('activityStars', '✨', 'Activity together: stargazing (lovers)', 'Actividad juntos: mirar las estrellas (pareja)',
      'Lovers go outside at night, sit and look at the sky together; a small chance of a romantic moment.',
      'La pareja sale de noche, se sienta y mira el cielo juntos; una pequeña probabilidad de un momento romántico.',
      ['stargazing', 'mirar las estrellas'], { who: 'Lovers', minOpinion: 0, accept: 0.9, steps: [['WalkTogether', 0, 'Outdoors'], ['LookAtSky', 30], ['Talk', 10]], cond: [['Night']], report: 'looking at the stars with {0}.', memory: 'looked at the stars together', memoryText: 'We looked at the stars together.', opinion: 12, romance: 0.1, mtb: 3 }),
    T('activityPicnic', '🧺', 'Activity together: a picnic', 'Actividad juntos: un pícnic',
      'Two friends walk out by day, sit together and talk for a while.',
      'Dos amigos salen de día, se sientan juntos y charlan un rato.',
      ['picnic', 'pícnic'], { who: 'Friends', steps: [['WalkTogether', 0, 'Outdoors'], ['SitTogether', 30], ['Talk', 20]], cond: [['Day'], ['Raining', true]], report: 'having a picnic with {0}.', memory: 'had a picnic together', memoryText: 'We had a picnic together.', mtb: 6 }),
    T('activityDogWalk', '🐕', 'Activity together: walking an animal', 'Actividad juntos: pasear un animal',
      'A colonist takes their animal (bonded, or one they master) for a walk outdoors.',
      'Un colono saca a pasear a su animal (vinculado, o del que es amo).',
      ['walk the dog', 'pasear al perro'], { who: 'OwnAnimal', minOpinion: 0, steps: [['WalkTogether', 0, 'Outdoors'], ['Wander', 30]], report: 'walking {0}.', memory: 'walked my animal', memoryText: 'A nice walk with my animal.', opinion: 0, mtb: 2 }),
  );
}
