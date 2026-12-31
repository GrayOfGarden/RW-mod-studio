// A BODY PART FOR EVERYONE in the builder (runtime: brain/data/studioevents/BodyParts.cs).
// The part is added at start-up to the bodies of people, live-birth animals or the races chosen (never mechs, insects or
// other kinds of flesh). Its rules ("when it is added / grows up / gives birth / now and then / collected") give or take
// hediffs on it; an optional product fills while a hediff is there and is collected by the pawn, by others (right click)
// or by handlers from animals. A treatment (a surgery) can give that hediff.
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'bodyPartForAll', cat: 'creatures', icon: '❤️', t: ['A body part for everyone (people, live-birth animals…)', 'Una parte del cuerpo para todos (personas, animales vivíparos…)'],
    d: ['A new part added to the bodies of people and/or live-birth animals (not birds, reptiles, insects or mechs). It can produce something after giving birth or with a treatment, collected by the pawn, by others or by handlers.', 'Una parte nueva añadida a los cuerpos de personas y/o animales vivíparos (no aves, reptiles, insectos ni mecanoides). Puede producir algo tras dar a luz o con un tratamiento, y lo recoge el propio personaje, otros o los cuidadores.'],
    label: ['milk gland', 'glándula de leche'], file: 'BodyForAll', main: 1, xml: [`  <BodyPartDef>
    <defName>{P}_{N}Part</defName>
    <label>{L}</label>
    <hitPoints>10</hitPoints>
    <bleedRate>1</bleedRate>
    <skinCovered>true</skinCovered>
  </BodyPartDef>`, `  <{NS}.StudioBodyPartDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <part>{P}_{N}Part</part>
    <coverage>0.02</coverage>
    <people>true</people>
    <liveBirthAnimals>true</liveBirthAnimals>
    <product>Milk</product>
    <productAmount>8</productAmount>
    <daysToFull>1</daysToFull>
    <needsHediff>{P}_{N}Producing</needsHediff>
    <collectJob>{P}_{N}Collect</collectJob>
    <collectLabel>Collect {ITEM} from {PAWN}</collectLabel>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
        <rules>
          <li>
            <on>GaveBirth</on>
            <gender>Female</gender>
            <actions>
              <li Class="{NS}.Action_GiveHediff">
                <hediff>{P}_{N}Producing</hediff>
                <part>{P}_{N}Part</part>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </modExtensions>
  </{NS}.StudioBodyPartDef>`, `  <HediffDef>
    <defName>{P}_{N}Producing</defName>
    <label>producing</label>
    <description>This part is producing for a while.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <comps>
      <li Class="HediffCompProperties_Disappears">
        <disappearsAfterTicks>900000~1200000</disappearsAfterTicks>
        <showRemainingTime>true</showRemainingTime>
      </li>
    </comps>
  </HediffDef>`, `  <JobDef>
    <defName>{P}_{N}Collect</defName>
    <driverClass>{NS}.JobDriver_StudioCollect</driverClass>
    <reportString>collecting from TargetA.</reportString>
  </JobDef>`, `  <WorkGiverDef>
    <defName>{P}_{N}CollectWork</defName>
    <label>collect from animals ({L})</label>
    <giverClass>{NS}.WorkGiver_StudioCollect</giverClass>
    <workType>Handling</workType>
    <priorityInType>9</priorityInType>
    <verb>collect</verb>
    <gerund>collecting from</gerund>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
  </WorkGiverDef>`] },
  { id: 'partTreatment', hidden: true, cat: 'health', icon: '💉', t: ['', ''], d: ['', ''], label: ['', ''], file: 'BodyForAll', xml: [`  <RecipeDef ParentName="SurgeryFlesh">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>A treatment that starts it.</description>
    <workerClass>Recipe_InstallImplant</workerClass>
    <jobString>Treating TargetA.</jobString>
    <workAmount>1500</workAmount>
    <addsHediff>{HEDIFF}</addsHediff>
    <appliedOnFixedBodyParts>
      <li>{PART}</li>
    </appliedOnFixedBodyParts>
    <ingredients>
      <li>
        <filter>
          <categories>
            <li>Medicine</li>
          </categories>
        </filter>
        <count>1</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <categories>
        <li>Medicine</li>
      </categories>
    </fixedIngredientFilter>
    <recipeUsers>
      <li>Human</li>
    </recipeUsers>
  </RecipeDef>`] },
);

const PartsUI = {
  render(card, d) {
    const e = BodyNodes.defElement();
    const val = (n) => TabsUI.val(e, n);
    const set = (path, v) => Builder.edit([v === '' || v == null || v === false ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const def = (type, f, label) => { const w = StudioEventsUI.defInput(type, val(f), (v) => set(f, v)); w.dataset.key = 'bp#' + f; return row(label, w); };
    const num = (f, label, ph, step) => { const x = el('input'); x.type = 'number'; x.step = step || '0.01'; x.value = val(f); x.placeholder = ph; x.style.width = '72px'; x.dataset.key = 'bp#' + f; x.onchange = () => set(f, x.value); row(label, x); };
    const cb = (f, label, dflt) => { const c = el('input'); c.type = 'checkbox'; c.checked = (val(f) || dflt) === 'true'; c.dataset.key = 'bp#' + f; c.onchange = () => set(f, c.checked === (dflt === 'true') ? '' : String(c.checked)); row(label, c); };
    const chips = (f, label) => {
      const items = TabsUI.list(e, f), box = el('div', 'bchips');
      items.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `${f}/li[${i}]` }]); ch.appendChild(b); box.appendChild(ch); });
      const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: f, value: v }])); add.dataset.key = 'bp#' + f; box.appendChild(add);
      row(label, box);
    };
    card.appendChild(el('div', 'stsub', t('bp.part')));
    def('BodyPartDef', 'part', t('bp.kind'));
    const lab = el('input'); lab.type = 'text'; lab.value = val('customLabel'); lab.placeholder = t('bp.labelPh'); lab.dataset.key = 'bp#customLabel'; lab.onchange = () => set('customLabel', lab.value.trim());
    row(t('bp.label'), lab);
    const cnt = el('select'); cnt.dataset.key = 'bp#count'; cnt.append(opt('1', t('bp.one')), opt('2', t('bp.two'))); cnt.value = val('count') || '1'; cnt.onchange = () => set('count', cnt.value === '1' ? '' : '2');
    row(t('bp.count'), cnt);
    num('coverage', t('bp.coverage'), '0.02');
    card.appendChild(el('div', 'stsub', t('bp.who')));
    cb('people', t('bp.people'), 'true'); cb('liveBirthAnimals', t('bp.liveBirth'), 'false'); cb('allAnimals', t('bp.allAnimals'), 'false');
    chips('races', t('bp.races')); chips('notRaces', t('bp.notRaces'));
    card.appendChild(el('div', 'small dim', t('bp.whoHelp')));
    card.appendChild(el('div', 'stsub', t('bp.product')));
    def('ThingDef', 'product', t('bp.item'));
    num('productAmount', t('bp.amount'), '10', '1');
    num('daysToFull', t('bp.days'), '1', '0.1');
    def('HediffDef', 'needsHediff', t('bp.needsHediff'));
    cb('collectSelf', t('bp.collectSelf'), 'true'); cb('collectOthers', t('bp.collectOthers'), 'true'); cb('handlersCollectAnimals', t('bp.handlers'), 'true');
    const cl = el('input'); cl.type = 'text'; cl.value = val('collectLabel'); cl.placeholder = 'Collect {ITEM} from {PAWN}'; cl.dataset.key = 'bp#collectLabel'; cl.onchange = () => set('collectLabel', cl.value.trim());
    row(t('bp.collectLabel'), cl);
    const tr = el('button', 'mini', t('bp.treatment')); tr.dataset.key = 'bp#treatment';
    tr.onclick = () => PartsUI.treatment(val('needsHediff'), val('part'), d.label);
    card.append(tr, el('div', 'small dim', t('bp.help')));
  },
  // a surgery that gives the "producing" hediff on the part (Recipe_InstallImplant with addsHediff, no item installed)
  async treatment(hediff, part, label) {
    if (!hediff || !part) { $('stLibrary').textContent = t('bp.needBoth'); return null; }
    const keep = Builder.sel;
    const made = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'partTreatment'), (label || 'part') + ' treatment', '', (x) => x.replace('{HEDIFF}', hediff).replace('{PART}', part));
    await Builder.select(keep);
    $('stLibrary').textContent = t('bp.treatmentDone', { r: made });
    return made;
  },
};
