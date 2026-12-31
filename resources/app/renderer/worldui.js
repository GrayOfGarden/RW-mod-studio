// WORLD AND MAPS in the builder: biomes (runtime BiomeWorker_Studio in brain/data/studioevents/Worlds.cs), floors and
// terrain, weather, map generation, world places, roofs, roads. Every kind also has "a copy of any of the game's or mods'"
// (copyOf: the def's own XML, renamed). STUDIO_COPY(...) is shared by the other "everything" files.
'use strict';

window.BUILD_CATS.push({ id: 'world', icon: '🌍', t: ['World and maps', 'Mundo y mapas'] });

// "a copy of any <kind> of the game or mods": pick one, its XML becomes the template (defName and label renamed)
window.STUDIO_COPY = (id, cat, icon, type, en, es, label, file) => ({
  id, cat, icon, copyOf: type, t: [en + ' (a copy of any of the game or mods)', es + ' (copia de cualquiera del juego o mods)'],
  d: [`Starts from any ${type} you pick; change what you like.`, `Empieza desde cualquier ${type} que elijas; cambia lo que quieras.`],
  label, file, xml: [''],
});

window.BUILD_TEMPLATES.push(
  // ---- biomes ----
  { id: 'biome', cat: 'world', icon: '🏞', t: ['Biome (starts like a temperate forest)', 'Bioma (empieza como un bosque templado)'],
    d: ['A new biome: where it appears (temperature, rain, elevation), its look, animals, plants, ground and diseases. It starts with everything of the temperate forest and you change what you want.', 'Un bioma nuevo: dónde aparece (temperatura, lluvia, altitud), su aspecto, animales, plantas, suelo y enfermedades. Empieza con todo lo del bosque templado y cambias lo que quieras.'],
    label: ['amber steppe', 'estepa ámbar'], file: 'Biomes', xml: [`  <BiomeDef ParentName="TemperateForest">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <workerClass>{NS}.BiomeWorker_Studio</workerClass>
    <animalDensity>2.5</animalDensity>
    <plantDensity>0.4</plantDensity>
    <texture>World/Biomes/AridShrubland</texture>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioBiome">
        <temperature>5~22</temperature>
        <rainfall>300~900</rainfall>
        <score>24</score>
      </li>
    </modExtensions>
  </BiomeDef>`] },
  STUDIO_COPY('biomeCopy', 'world', '🏞', 'BiomeDef', 'Biome', 'Bioma', ['my biome', 'mi bioma'], 'Biomes'),
  // ---- floors and terrain ----
  { id: 'floor', cat: 'world', icon: '🟫', t: ['Floor (built from the Architect)', 'Suelo (se construye desde el Arquitecto)'],
    d: ['A floor colonists build: its look, cost, beauty, cleanliness and speed.', 'Un suelo que construyen los colonos: aspecto, coste, belleza, limpieza y velocidad.'],
    label: ['amber tiles', 'baldosas ámbar'], file: 'Terrain', xml: [`  <TerrainDef ParentName="FloorBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <texturePath>Terrain/Surfaces/TileStone</texturePath>
    <color>(200,160,90)</color>
    <statBases>
      <WorkToBuild>800</WorkToBuild>
      <Beauty>2</Beauty>
      <Cleanliness>0.2</Cleanliness>
    </statBases>
    <costList>
      <WoodLog>4</WoodLog>
    </costList>
    <designationHotKey>Misc8</designationHotKey>
  </TerrainDef>`] },
  STUDIO_COPY('terrainCopy', 'world', '🟫', 'TerrainDef', 'Terrain or floor', 'Terreno o suelo', ['my ground', 'mi suelo'], 'Terrain'),
  // ---- weather ----
  STUDIO_COPY('weatherCopy', 'world', '🌦', 'WeatherDef', 'Weather', 'Clima', ['amber rain', 'lluvia ámbar'], 'Weather'),
  // ---- map generation ----
  { id: 'scatter', cat: 'world', icon: '⛰️', t: ['Things scattered on new maps (ruins, items, plants)', 'Cosas esparcidas en mapas nuevos (ruinas, objetos, plantas)'],
    d: ['When a map is made, some of a thing appear around it (ores, ruins, junk, plants…).', 'Al hacerse un mapa, aparecen algunas cosas por él (minerales, ruinas, chatarra, plantas…).'],
    label: ['amber shards', 'esquirlas ámbar'], file: 'MapGen', after: (def) => WorldUI.addToMaps(def), xml: [`  <GenStepDef>
    <defName>{P}_{N}</defName>
    <order>700</order>
    <genStep Class="GenStep_ScatterThings">
      <thingDef>Steel</thingDef>
      <count>6</count>
      <clusterSize>3</clusterSize>
      <minSpacing>12</minSpacing>
      <validators>
        <li Class="ScattererValidator_Buildable">
          <radius>1</radius>
          <affordance>Light</affordance>
        </li>
      </validators>
    </genStep>
  </GenStepDef>`] },
  STUDIO_COPY('mapGenCopy', 'world', '🗺', 'MapGeneratorDef', 'Map generator', 'Generador de mapas', ['my map', 'mi mapa'], 'MapGen'),
  STUDIO_COPY('genStepCopy', 'world', '🗺', 'GenStepDef', 'Map generation step', 'Paso de generación de mapa', ['my step', 'mi paso'], 'MapGen'),
  // ---- world ----
  STUDIO_COPY('worldObjectCopy', 'world', '📍', 'WorldObjectDef', 'World place kind', 'Tipo de lugar del mundo', ['my place', 'mi lugar'], 'World'),
  STUDIO_COPY('landmarkCopy', 'world', '🗿', 'LandmarkDef', 'Landmark (Odyssey)', 'Hito (Odyssey)', ['my landmark', 'mi hito'], 'World'),
  STUDIO_COPY('tileMutatorCopy', 'world', '🧭', 'TileMutatorDef', 'Tile feature (Odyssey: rivers, caves, ruins…)', 'Rasgo de casilla (Odyssey: ríos, cuevas, ruinas…)', ['my feature', 'mi rasgo'], 'World'),
  STUDIO_COPY('featureCopy', 'world', '⛰', 'FeatureDef', 'World feature (mountains, seas…)', 'Rasgo del mundo (montañas, mares…)', ['my feature', 'mi rasgo'], 'World'),
  STUDIO_COPY('roadCopy', 'world', '🛣', 'RoadDef', 'Road', 'Camino', ['my road', 'mi camino'], 'World'),
  { id: 'roof', cat: 'world', icon: '🏚', t: ['Roof', 'Techo'], d: ['A kind of roof (thin like constructed, or thick like overhead mountain).', 'Un tipo de techo (fino como el construido, o grueso como la montaña).'],
    label: ['amber roof', 'techo ámbar'], file: 'World', xml: [`  <RoofDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <isThickRoof>false</isThickRoof>
    <collapseLeavingThingDef>Filth_RubbleRock</collapseLeavingThingDef>
  </RoofDef>`] },
);

// ---- the biome's own panel: where it appears + its animals and plants ----
const WorldUI = {
  biomeCard(card, d) {
    const e = BodyNodes.defElement();
    const me = e && [...e.children].find(c => c.tagName === 'modExtensions');
    const x = me && [...me.children].find(c => /ModExtension_StudioBiome$/.test(c.getAttribute('Class') || ''));
    const set = (path, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    if (x) {
      card.appendChild(el('div', 'stsub', t('wd.where')));
      const P = `modExtensions/li[${WhenUI.extIndex(e, 'ModExtension_StudioBiome')}]/`;
      const painter = el('div'); card.appendChild(painter);      // the planet and the temperature × rain chart (planet.js)
      Planet.card(painter, x, P).catch(err => painter.appendChild(el('div', 'small bad', String(err.message || err))));
      const txt = (f, label, ph) => { const i = el('input'); i.type = 'text'; i.value = TabsUI.val(x, f); i.placeholder = ph; i.style.width = '110px'; i.dataset.key = 'wd#' + f; i.onchange = () => set(P + f, i.value.trim()); row(label, i); };
      txt('temperature', t('wd.temperature'), '5~22'); txt('rainfall', t('wd.rainfall'), '300~900'); txt('elevation', t('wd.elevation'), '0~2000');
      txt('swampiness', t('wd.swampiness'), '0~1'); txt('score', t('wd.score'), '20'); txt('preferTemperature', t('wd.prefer'), '');
      const w = el('input'); w.type = 'checkbox'; w.checked = TabsUI.val(x, 'water') === 'true'; w.dataset.key = 'wd#water'; w.onchange = () => set(P + 'water', w.checked ? 'true' : ''); row(t('wd.water'), w);
      card.appendChild(el('div', 'small dim', t('wd.whereHelp')));
    } else card.appendChild(el('div', 'small dim', t('wd.gameWorker')));
    // animals, plants, weather: number lists (<Deer>0.5</Deer>); inherited from the parent until you make your own
    for (const [list, type, title] of [['wildAnimals', 'PawnKindDef', 'wd.animals'], ['wildPlants', 'ThingDef', 'wd.plants'], ['baseWeatherCommonalities', 'WeatherDef', 'wd.weathers']]) {
      card.appendChild(el('div', 'stsub', t(title)));
      const le = e && [...e.children].find(c => c.tagName === list);
      if (!le) {
        const own = el('button', 'mini', t('wd.ownList')); own.dataset.key = 'wd#own#' + list;
        own.onclick = () => Builder.edit([{ op: 'set', path: list, value: '' }, { op: 'attr', path: list, name: 'Inherit', value: 'False' }]);
        card.append(el('div', 'small dim', t('wd.inherited')), own);
        // still inherited: what is added below joins the parent's list (the game merges lists without Inherit="False")
      }
      const box = el('div', 'bchips');
      for (const c of le?.children || []) {
        const ch = el('span', 'bchip on', c.tagName + ' ');
        const n = el('input'); n.type = 'number'; n.step = '0.05'; n.value = c.textContent.trim(); n.style.width = '58px'; n.onchange = () => set(`${list}/${c.tagName}`, n.value);
        const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${list}/${c.tagName}` }]);
        ch.append(n, rm); box.appendChild(ch);
      }
      const add = StudioEventsUI.defInput(type, '', (v) => v && set(`${list}/${v}`, '0.5')); add.dataset.key = 'wd#add#' + list;
      box.appendChild(add);
      // or make a new one right here (an animal with its kind, a plant), and it goes into the list
      if (list !== 'baseWeatherCommonalities') {
        const mkNew = el('button', 'mini', t(list === 'wildAnimals' ? 'wd.newAnimal' : 'wd.newPlant')); mkNew.dataset.key = 'wd#new#' + list;
        mkNew.onclick = () => WorldUI.newLife(list);
        box.appendChild(mkNew);
      }
      card.appendChild(box);
    }
    card.appendChild(el('div', 'small dim', t('wd.lifeHelp')));
  },
};

// a map generation step is put into the player's maps (and new colonies) with a patch
WorldUI.addToMaps = async (def, gens) => {
  const path = `${S.project}\\Patches\\MapGen_${def}.xml`;
  const ops = (gens || ['Base_Player']).map(g => `  <Operation Class="PatchOperationAdd">
    <xpath>Defs/MapGeneratorDef[defName="${g}"]/genSteps</xpath>
    <value>
      <li>${def}</li>
    </value>
  </Operation>`).join('\n');
  await api.write(path, `<?xml version="1.0" encoding="utf-8"?>\n<Patch>\n  <!-- ${def} runs when these maps are made -->\n${ops}\n</Patch>\n`);
  return path;
};

// "＋ New animal / plant here": make it with its usual template, then put it into this biome's list
WorldUI.newLife = async (list) => {
  const keep = Builder.sel, biomeLabel = Builder.desc?.label || 'biome';
  const animal = list === 'wildAnimals';
  const tp = window.BUILD_TEMPLATES.find(x => x.id === (animal ? 'animal' : 'crop'));
  const made = await Builder.create(tp, `${biomeLabel} ${animal ? 'beast' : 'shrub'}`, '');
  // the biome lists the animal's kind (…Kind) and the crop's plant (…_Plant_…)
  const entry = animal ? `${made}Kind` : made;   // the crop template already returns its plant
  await Builder.select(keep);
  await Builder.edit([{ op: 'set', path: `${list}/${entry}`, value: '0.5' }]);
  $('stLibrary').textContent = t('wd.lifeMade', { d: entry });
  return entry;
};
