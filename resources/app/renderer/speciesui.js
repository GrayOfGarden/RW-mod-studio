// SPECIES: androids, robots, golems, slimes, plant people, ghosts, insect people, reptiles, crabs, celestial beings.
// Each start is a humanlike race that inherits from Human (no extra mod) with a "nature" hediff (body switches), its own
// blood, a species extension (repair, materials, sunlight, cold blood, no aging, skin colours: runtime Species.cs), its
// kind of people and what it needs (a charge need + charging station, a repair station, repair jobs, a maker bench).
// With HAR on, a patch turns the race into a HAR race (the same way HAR turns Human into one) and adds its look:
// body / head textures, draw sizes, colour channels, body addons with offsets per facing - edited in the 🎨 look card.
'use strict';

window.BUILD_CATS.push({ id: 'species', icon: '🧬', t: ['Species (robots, golems, odd people…)', 'Especies (robots, gólems, gente rara…)'] });

const SpeciesUI = {
  // nature stage pieces
  // an invisible marker apparel (own layer, renderSkipFlags) that hides parts of the pawn while a hediff lasts
  hideMarker(hediff, flags) {
    return `  <ApparelLayerDef>
    <defName>${hediff}HideLayer</defName>
    <label>hidden</label>
    <drawOrder>5</drawOrder>
  </ApparelLayerDef>
  <ThingDef ParentName="ApparelBase">
    <defName>${hediff}Marker</defName>
    <label>hidden look marker</label>
    <description>Not real clothing: it hides parts of the pawn while the hediff lasts.</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/ShirtBasic/ShirtBasic</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <tradeability>None</tradeability>
    <smeltable>false</smeltable>
    <useHitPoints>false</useHitPoints>
    <statBases>
      <MarketValue>0</MarketValue>
      <Mass>0</Mass>
      <DeteriorationRate>0</DeteriorationRate>
      <Flammability>0</Flammability>
    </statBases>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
      </bodyPartGroups>
      <layers>
        <li>${hediff}HideLayer</li>
      </layers>
      <renderSkipFlags>
${flags.map(f => `        <li>${f}</li>`).join('\n')}
      </renderSkipFlags>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <developmentalStageFilter>Baby, Child, Adult</developmentalStageFilter>
      <careIfDamaged>false</careIfDamaged>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
    </apparel>
  </ThingDef>`;
  },
  stage(o) {
    const L = [];
    if (o.noBleed) L.push('<totalBleedFactor>0</totalBleedFactor>');
    if (o.noPain) L.push('<painFactor>0</painFactor>');
    if (o.hunger != null) L.push(`<hungerRateFactor>${o.hunger}</hungerRateFactor>`);
    if (o.gives?.length) L.push('<enablesNeeds>\n' + o.gives.map(n => `            <li>${n}</li>`).join('\n') + '\n          </enablesNeeds>');
    if (o.heal != null) L.push(`<naturalHealingFactor>${o.heal}</naturalHealingFactor>`);
    if (o.regen) L.push(`<regeneration>${o.regen}</regeneration>`);
    if (o.noSleep) L.push('<blocksSleeping>true</blocksSleeping>');
    if (o.noBreaks) L.push('<blocksMentalBreaks>true</blocksMentalBreaks>');
    if (o.noInspire) L.push('<blocksInspirations>true</blocksInspirations>');
    if (o.noPoison) L.push('<foodPoisoningChanceFactor>0</foodPoisoningChanceFactor>');
    if (o.needs?.length) L.push('<disablesNeeds>\n' + o.needs.map(n => `            <li>${n}</li>`).join('\n') + '\n          </disablesNeeds>');
    if (o.immune) L.push('<makeImmuneTo>\n' + 'Flu,Plague,Malaria,SleepingSickness,GutWorms,MuscleParasites,WoundInfection,FoodPoisoning'.split(',').map(n => `            <li>${n}</li>`).join('\n') + '\n          </makeImmuneTo>');
    if (o.damage) L.push('<damageFactors>\n' + Object.entries(o.damage).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n') + '\n          </damageFactors>');
    if (o.statFactors) L.push('<statFactors>\n' + Object.entries(o.statFactors).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n') + '\n          </statFactors>');
    if (o.statOffsets) L.push('<statOffsets>\n' + Object.entries(o.statOffsets).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n') + '\n          </statOffsets>');
    return L.map(x => '          ' + x).join('\n');
  },
  // a darker or lighter tone of a game colour "(r,g,b)"
  tone(c, f) { const v = (c.match(/[\d.]+/g) || []).map(Number).slice(0, 3); return '(' + v.map(x => Math.max(0, Math.min(255, Math.round(x * f)))).join(',') + ')'; },
  // the whole set of defs of one species start
  defs(s) {
    const X = [];
    const list = (tag, items, ind) => `${ind}<${tag}>\n${items.map(i => `${ind}  <li>${i}</li>`).join('\n')}\n${ind}</${tag}>`;
    const ext = [list('hediffs', ['{P}_{N}Nature'], '        ')];
    if (s.noAging) ext.push('        <noAging>true</noAging>');
    if (s.sun) ext.push(`        <sunFeedPerHour>${s.sun}</sunFeedPerHour>`);
    if (s.cold) ext.push(`        <coldBlooded>true</coldBlooded>\n        <warmFrom>${s.cold}</warmFrom>`);
    if (s.selfRepair) ext.push(`        <selfRepairPerDay>${s.selfRepair}</selfRepairPerDay>`);
    if (s.regrow) ext.push(`        <regrowDays>${s.regrow}</regrowDays>`);
    if (s.station) ext.push(list('repairStations', ['{P}_{N}RepairStation'], '        ') + '\n        <repairJob>{P}_{N}Repair</repairJob>');
    if (s.repairWith) ext.push(list('repairWith', s.repairWith, '        ') + `\n        <repairPerItem>${s.repairPer || 15}</repairPerItem>\n        <repairOtherJob>{P}_{N}RepairOther</repairOtherJob>`);
    if (s.materials) ext.push(list('materials', s.materials, '        '));
    if (s.sunHediff) ext.push(`        <sunHediff>{P}_{N}Sun</sunHediff>\n        <sunHediffPerHour>${s.sunHediff}</sunHediffPerHour>`);
    if (s.night) ext.push('        <nightHediff>{P}_{N}NightForm</nightHediff>');
    if (s.swaps) ext.push('        <thoughtSwaps>\n' + s.swaps.map(([a, b]) => `          <li>\n            <from>${a}</from>${b ? `\n            <to>${b}</to>` : ''}\n          </li>`).join('\n') + '\n        </thoughtSwaps>');
    if (s.colors) ext.push('        <skinRanges>\n' + s.colors.map(c => `          <li>\n            <from>${SpeciesUI.tone(c, 0.8)}</from>\n            <to>${SpeciesUI.tone(c, 1.15)}</to>\n          </li>`).join('\n') + '\n        </skinRanges>');
    const blood = s.blood === null ? '      <bloodDef IsNull="True" />\n      <bloodSmearDef IsNull="True" />' : s.blood ? `      <bloodDef>${s.blood}</bloodDef>` : '';
    const raceBits = [blood, s.flesh ? `      <fleshType>${s.flesh}</fleshType>` : '', s.life ? `      <lifeExpectancy>${s.life}</lifeExpectancy>` : ''].filter(Boolean).join('\n');
    const stats = s.stats ? `    <statBases>\n${Object.entries(s.stats).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}\n    </statBases>\n` : '';
    X.push(`  <ThingDef ParentName="Human">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
${stats}    <race>
${raceBits || '      <lifeExpectancy>80</lifeExpectancy>'}
    </race>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioSpecies">
${ext.join('\n')}
      </li>${s.phasing ? '\n      <li Class="{NS}.ModExtension_StudioPhasing" />' : ''}
    </modExtensions>
  </ThingDef>`);
    X.push(`  <HediffDef>
    <defName>{P}_{N}Nature</defName>
    <label>{L} nature</label>
    <description>What a {L} is like: ${s.natureText}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.6, 0.8, 1)</defaultLabelColor>
    <isBad>false</isBad>
    <everCurableByItem>false</everCurableByItem>
    <scenarioCanAdd>false</scenarioCanAdd>
    <stages>
      <li>
${SpeciesUI.stage(Object.assign({}, s.nature, s.charge ? { gives: ['{P}_{N}Charge'] } : s.thirst ? { gives: ['{P}_{N}Thirst'] } : {}))}
      </li>
    </stages>
  </HediffDef>`);
    X.push(`  <PawnKindDef ParentName="BasePlayerPawnKind">
    <defName>{P}_{N}Colonist</defName>
    <label>{L}</label>
    <race>{P}_{N}</race>
    <defaultFactionDef>PlayerColony</defaultFactionDef>
    <apparelTags>
      <li>IndustrialBasic</li>
    </apparelTags>
    <apparelMoney>200~500</apparelMoney>
    <initialResistanceRange>13~21</initialResistanceRange>
  </PawnKindDef>`);
    if (s.bloodColor) X.push(`  <ThingDef ParentName="BaseFilth">
    <defName>{P}_{N}Blood</defName>
    <label>${s.bloodName}</label>
    <statBases>
      <Beauty>-30</Beauty>
      <Cleanliness>-10</Cleanliness>
    </statBases>
    <graphicData>
      <texPath>Things/Filth/Spatter</texPath>
      <color>${s.bloodColor}</color>
    </graphicData>
    <filth>
      <disappearsInDays>35~40</disappearsInDays>
      <rainWashes>true</rainWashes>
      <cleaningWorkToReduceThickness>80</cleaningWorkToReduceThickness>
      <canFilthAttach>true</canFilthAttach>
    </filth>
  </ThingDef>`);
    if (s.charge) X.push(`  <NeedDef>
    <defName>{P}_{N}Charge</defName>
    <needClass>{NS}.Need_Studio</needClass>
    <label>charge</label>
    <description>Its power. It goes to a charging station when low; empty, it slows down and shuts off.</description>
    <minIntelligence>Humanlike</minIntelligence>
    <onlyIfCausedByHediff>true</onlyIfCausedByHediff>
    <baseLevel>0.8</baseLevel>
    <fallPerDay>0.5</fallPerDay>
    <listPriority>800</listPriority>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioNeed">
        <seekBelow>0.3</seekBelow>
        <lowAt>0.15</lowAt>
        <fillJob>{P}_{N}ChargeFill</fillJob>
        <buildings>
          <li>{P}_{N}Charger</li>
        </buildings>
        <useTicks>1500</useTicks>
        <buildingFill>0.9</buildingFill>
        <emptyHediff>{P}_{N}Drained</emptyHediff>
        <emptyHediffPerDay>2</emptyHediffPerDay>
      </li>
    </modExtensions>
  </NeedDef>`, `  <JobDef>
    <defName>{P}_{N}ChargeFill</defName>
    <driverClass>{NS}.JobDriver_StudioGo</driverClass>
    <reportString>charging.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}ChargeMind</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>100</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioNeed">
      <need>{P}_{N}Charge</need>
    </thinkRoot>
  </ThinkTreeDef>`, `  <HediffDef>
    <defName>{P}_{N}Drained</defName>
    <label>drained</label>
    <description>Out of charge: slower and slower, then shut off until charged.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <maxSeverity>1</maxSeverity>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>-1</severityPerDay>
      </li>
    </comps>
    <stages>
      <li>
        <label>low</label>
        <capMods>
          <li>
            <capacity>Moving</capacity>
            <offset>-0.2</offset>
          </li>
        </capMods>
      </li>
      <li>
        <minSeverity>0.5</minSeverity>
        <label>failing</label>
        <capMods>
          <li>
            <capacity>Moving</capacity>
            <offset>-0.5</offset>
          </li>
          <li>
            <capacity>Consciousness</capacity>
            <offset>-0.3</offset>
          </li>
        </capMods>
      </li>
      <li>
        <minSeverity>0.9</minSeverity>
        <label>shut off</label>
        <capMods>
          <li>
            <capacity>Consciousness</capacity>
            <setMax>0.1</setMax>
          </li>
        </capMods>
      </li>
    </stages>
  </HediffDef>`, `  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}Charger</defName>
    <label>{L} charging station</label>
    <description>A {L} stands here to fill its charge. Needs power.</description>
    <thingClass>Building</thingClass>
    <graphicData>
      <texPath>Things/Building/Power/Battery</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(2,3)</drawSize>
    </graphicData>
    <size>(1,2)</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>42</pathCost>
    <fillPercent>0.4</fillPercent>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <statBases>
      <MaxHitPoints>100</MaxHitPoints>
      <WorkToBuild>1200</WorkToBuild>
      <Flammability>0.5</Flammability>
    </statBases>
    <costList>
      <Steel>60</Steel>
      <ComponentIndustrial>2</ComponentIndustrial>
    </costList>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>200</basePowerConsumption>
      </li>
      <li Class="CompProperties_Flickable" />
    </comps>
    <designationCategory>Misc</designationCategory>
    <rotatable>true</rotatable>
  </ThingDef>`);
    if (s.station) X.push(`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}RepairStation</defName>
    <label>{L} repair station</label>
    <description>A hurt {L} comes here by itself and is repaired. Needs power and ${s.stationFuel === 'WoodLog' ? 'wood' : 'steel'} to work.</description>
    <thingClass>Building</thingClass>
    <tickerType>Normal</tickerType>
    <graphicData>
      <texPath>Things/Building/Misc/ToolCabinet</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(2,1)</drawSize>
    </graphicData>
    <size>(2,1)</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>42</pathCost>
    <fillPercent>0.4</fillPercent>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <statBases>
      <MaxHitPoints>150</MaxHitPoints>
      <WorkToBuild>2000</WorkToBuild>
      <Flammability>0.5</Flammability>
    </statBases>
    <costList>
      <Steel>100</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
    </costList>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>250</basePowerConsumption>
      </li>
      <li Class="CompProperties_Flickable" />
      <li Class="CompProperties_Refuelable">
        <fuelConsumptionRate>0</fuelConsumptionRate>
        <fuelCapacity>50</fuelCapacity>
        <fuelFilter>
          <thingDefs>
            <li>${s.stationFuel || 'Steel'}</li>
          </thingDefs>
        </fuelFilter>
        <fuelLabel>repair stock</fuelLabel>
        <showAllowAutoRefuelToggle>true</showAllowAutoRefuelToggle>
      </li>
    </comps>
    <designationCategory>Misc</designationCategory>
    <rotatable>true</rotatable>
  </ThingDef>`, `  <JobDef>
    <defName>{P}_{N}Repair</defName>
    <driverClass>{NS}.JobDriver_StudioRepairStation</driverClass>
    <reportString>being repaired.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}RepairMind</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>95</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioRepairStation" />
  </ThinkTreeDef>`);
    if (s.repairWith) X.push(`  <JobDef>
    <defName>{P}_{N}RepairOther</defName>
    <driverClass>{NS}.JobDriver_StudioRepairOther</driverClass>
    <reportString>repairing TargetA.</reportString>
  </JobDef>`, `  <WorkGiverDef>
    <defName>{P}_{N}RepairWork</defName>
    <label>repair {L}</label>
    <giverClass>{NS}.WorkGiver_StudioRepairOther</giverClass>
    <workType>Doctor</workType>
    <verb>repair</verb>
    <gerund>repairing</gerund>
    <priorityInType>60</priorityInType>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
  </WorkGiverDef>`);
    if (s.maker) X.push(`  <ThingDef ParentName="BenchBase">
    <defName>{P}_{N}Maker</defName>
    <label>${s.maker.bench}</label>
    <description>Where new ${s.maker.plural || '{L}'} are made.${s.materials ? ' The material you pick decides what the new one is made of.' : ''}</description>
    <thingClass>Building_WorkTable</thingClass>
    <graphicData>
      <texPath>Things/Building/Production/TableMachining</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(3.5,1.5)</drawSize>
    </graphicData>
    <costList>
      <Steel>150</Steel>
      <ComponentIndustrial>5</ComponentIndustrial>
    </costList>
    <altitudeLayer>Building</altitudeLayer>
    <fillPercent>0.5</fillPercent>
    <useHitPoints>true</useHitPoints>
    <statBases>
      <WorkToBuild>3000</WorkToBuild>
      <MaxHitPoints>180</MaxHitPoints>
      <Flammability>1.0</Flammability>
    </statBases>
    <size>(3,1)</size>
    <designationCategory>Production</designationCategory>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <surfaceType>Item</surfaceType>
  </ThingDef>`, `  <ThingDef>
    <defName>{P}_{N}Core</defName>
    <label>${s.maker.core}</label>
    <description>When it is finished it wakes up as a new {L} of your colony.</description>
    <thingClass>ThingWithComps</thingClass>
    <category>Item</category>
    <tickerType>Normal</tickerType>
    <altitudeLayer>Item</altitudeLayer>
    <selectable>true</selectable>
    <alwaysHaulable>true</alwaysHaulable>
    <drawGUIOverlay>true</drawGUIOverlay>
    <useHitPoints>false</useHitPoints>
    <graphicData>
      <texPath>Things/Item/Resource/Steel</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
    </graphicData>${s.materials ? `
    <stuffCategories>
      <li>Stony</li>
      <li>Metallic</li>
      <li>Woody</li>
    </stuffCategories>
    <costStuffCount>${s.maker.stuff || 100}</costStuffCount>` : ''}
    <statBases>
      <MarketValue>500</MarketValue>
      <Mass>20</Mass>
    </statBases>
    <comps>
      <li Class="{NS}.CompProperties_StudioPawnMaker">
        <kind>{P}_{N}Colonist</kind>
      </li>
    </comps>
  </ThingDef>`, `  <RecipeDef>
    <defName>{P}_{N}Make</defName>
    <label>make a {L}</label>
    <description>Makes a new {L}.</description>
    <jobString>Making a {L}.</jobString>
    <workAmount>${s.maker.work || 12000}</workAmount>
    <workSpeedStat>GeneralLaborSpeed</workSpeedStat>
    <effectWorking>Smith</effectWorking>
    <soundWorking>Recipe_Smith</soundWorking>
    <workSkill>Crafting</workSkill>
    <ingredients>
${s.materials ? `      <li>
        <filter>
          <categories>
            <li>StoneBlocks</li>
          </categories>
          <thingDefs>
${s.materials.filter(m => !/^Blocks/.test(m)).map(m => `            <li>${m}</li>`).join('\n')}
          </thingDefs>
        </filter>
        <count>${s.maker.stuff || 100}</count>
      </li>
` : ''}${Object.entries(s.maker.cost).map(([k, v]) => `      <li>
        <filter>
          <thingDefs>
            <li>${k}</li>
          </thingDefs>
        </filter>
        <count>${v}</count>
      </li>`).join('\n')}
    </ingredients>
    <fixedIngredientFilter>
${s.materials ? `      <categories>
        <li>StoneBlocks</li>
      </categories>
` : ''}      <thingDefs>
${[...(s.materials || []).filter(m => !/^Blocks/.test(m)), ...Object.keys(s.maker.cost)].map(m => `        <li>${m}</li>`).join('\n')}
      </thingDefs>
    </fixedIngredientFilter>${s.materials ? '\n    <productHasIngredientStuff>true</productHasIngredientStuff>' : ''}
    <products>
      <{P}_{N}Core>1</{P}_{N}Core>
    </products>
    <skillRequirements>
      <Crafting>${s.maker.skill || 6}</Crafting>
    </skillRequirements>
    <recipeUsers>
      <li>{P}_{N}Maker</li>
    </recipeUsers>
  </RecipeDef>`);
    X.push(...SpeciesUI.extraDefs(s));
    return X;
  },
  // sunlight sickness (vampires), a night form (werewolves), a thirst for blood fed from other pawns, a feeling of its own
  extraDefs(s) {
    const X = [];
    const cap = (c, k, v) => `          <li>\n            <capacity>${c}</capacity>\n            <${k}>${v}</${k}>\n          </li>`;
    if (s.sunHediff) X.push(`  <HediffDef>
    <defName>{P}_{N}Sun</defName>
    <label>sunlight sickness</label>
    <description>Sunlight burns a {L}: it grows under the open sky by day and fades in the shade.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(1, 0.6, 0.3)</defaultLabelColor>
    <initialSeverity>0.01</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <isBad>true</isBad>
    <stages>
      <li>
        <label>sun-touched</label>
        <capMods>
${cap('Consciousness', 'offset', -0.1)}
        </capMods>
      </li>
      <li>
        <minSeverity>0.4</minSeverity>
        <label>scorched</label>
        <painOffset>0.2</painOffset>
        <capMods>
${cap('Consciousness', 'offset', -0.25)}
${cap('Moving', 'offset', -0.2)}
        </capMods>
      </li>
      <li>
        <minSeverity>0.8</minSeverity>
        <label>burning</label>
        <painOffset>0.5</painOffset>
        <capMods>
${cap('Consciousness', 'setMax', 0.3)}
        </capMods>
      </li>
    </stages>
  </HediffDef>`);
    if (s.night) X.push(`  <HediffDef>
    <defName>{P}_{N}NightForm</defName>
    <label>${s.night.label}</label>
    <description>At night a {L} changes: faster, stronger, wilder. It goes back at dawn.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.7, 0.6, 1)</defaultLabelColor>
    <isBad>false</isBad>
    <stages>
      <li>
${SpeciesUI.stage({ statFactors: s.night.stats, noPain: s.night.noPain })}
      </li>
    </stages>${s.night.look ? `
    <renderNodeProperties>
      <li>
        <debugLabel>night look</debugLabel>
        <texPath>${s.night.look}</texPath>
        <parentTagDef>Body</parentTagDef>
        <baseLayer>80</baseLayer>
        <drawSize>${s.night.lookSize || 1.5}</drawSize>
        <rotDrawMode>Fresh, Rotting</rotDrawMode>
      </li>
    </renderNodeProperties>` : ''}${s.night.hide ? `
    <comps>
      <li Class="{NS}.HediffCompProperties_StudioHide">
        <marker>{P}_{N}NightFormMarker</marker>
      </li>
    </comps>` : ''}
  </HediffDef>`);
    // the night look hides the person's own head / body: an invisible marker worn while the night form lasts
    if (s.night && s.night.hide) X.push(SpeciesUI.hideMarker('{P}_{N}NightForm', s.night.hide));
    // vampires: a behaviour that takes them indoors when the sun starts to burn them
    if (s.sunHediff) X.push(`  <ThinkTreeDef>
    <defName>{P}_{N}SunShelter</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>110</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioBehavior">
      <when>Conditions</when>
      <conditions>
        <li>
          <kind>HasHediff</kind>
          <hediff>{P}_{N}Sun</hediff>
          <value>0.05</value>
        </li>
        <li>
          <kind>InSunlight</kind>
        </li>
        <li>
          <kind>Drafted</kind>
          <not>true</not>
        </li>
      </conditions>
      <what>GoIndoors</what>
      <goJob>{P}_{N}SunShelterGo</goJob>
      <stayTicks>2500</stayTicks>
      <interrupt>true</interrupt>
    </thinkRoot>
  </ThinkTreeDef>`, `  <JobDef>
    <defName>{P}_{N}SunShelterGo</defName>
    <driverClass>{NS}.JobDriver_StudioGo</driverClass>
    <reportString>hiding from the sun.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>`);
    if (s.thirst) X.push(`  <NeedDef>
    <defName>{P}_{N}Thirst</defName>
    <needClass>{NS}.Need_Studio</needClass>
    <label>${s.thirst.label}</label>
    <description>${s.thirst.text}</description>
    <minIntelligence>Humanlike</minIntelligence>
    <onlyIfCausedByHediff>true</onlyIfCausedByHediff>
    <baseLevel>0.7</baseLevel>
    <fallPerDay>0.35</fallPerDay>
    <listPriority>800</listPriority>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioNeed">
        <seekBelow>0.3</seekBelow>
        <lowAt>0.15</lowAt>
        <fillJob>{P}_{N}ThirstFill</fillJob>
        <fromPawns>true</fromPawns>
        <pawnFill>0.5</pawnFill>
        <victimHediff>BloodLoss</victimHediff>
        <victimSeverity>0.2</victimSeverity>
        <emptyHediff>{P}_{N}Withering</emptyHediff>
        <emptyHediffPerDay>0.5</emptyHediffPerDay>
      </li>
    </modExtensions>
  </NeedDef>`, `  <JobDef>
    <defName>{P}_{N}ThirstFill</defName>
    <driverClass>{NS}.JobDriver_StudioGo</driverClass>
    <reportString>feeding on TargetA.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}ThirstMind</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>100</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioNeed">
      <need>{P}_{N}Thirst</need>
    </thinkRoot>
  </ThinkTreeDef>`, `  <HediffDef>
    <defName>{P}_{N}Withering</defName>
    <label>withering</label>
    <description>Without ${s.thirst.food || 'it'} a {L} withers: weaker and weaker.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <maxSeverity>1</maxSeverity>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>-1</severityPerDay>
      </li>
    </comps>
    <stages>
      <li>
        <label>weak</label>
        <capMods>
${cap('Moving', 'offset', -0.2)}
        </capMods>
      </li>
      <li>
        <minSeverity>0.6</minSeverity>
        <label>withered</label>
        <capMods>
${cap('Consciousness', 'offset', -0.4)}
${cap('Moving', 'offset', -0.4)}
        </capMods>
      </li>
    </stages>
  </HediffDef>`);
    if (s.mood) X.push(SpeciesUI.moodXml('{P}_{N}', s.mood.label, s.mood.text, s.mood.value));
    return X;
  },
  // a feeling only this species has, always on (a thought tied to its nature hediff)
  moodXml(race, label, text, value) {
    return `  <ThoughtDef>
    <defName>${race}Feeling</defName>
    <workerClass>ThoughtWorker_Hediff</workerClass>
    <hediff>${race}Nature</hediff>
    <validWhileDespawned>true</validWhileDespawned>
    <stages>
      <li>
        <label>${label}</label>
        <description>${text}</description>
        <baseMoodEffect>${value}</baseMoodEffect>
      </li>
    </stages>
  </ThoughtDef>`;
  },
  // "never gets these thoughts": Patches\Thoughts_<race>.xml adds the nature hediff to each thought's nullifyingHediffs
  thoughtsPath(race) { return `${S.project}\\Patches\\Thoughts_${race}.xml`; },
  async readNever(race) { try { const x = await api.read(SpeciesUI.thoughtsPath(race)); return (x.match(/<!-- RMS:never (\S+) -->/g) || []).map(m => /<!-- RMS:never (\S+) -->/.exec(m)[1]); } catch (e) { return []; } },
  async writeNever(race, list) {
    const file = SpeciesUI.thoughtsPath(race);
    if (!list.length) { try { await api.deleteFile(file); } catch (e) { } return file; }
    const one = (th) => { const x = `Defs/ThoughtDef[defName="${th}"]`; return `  <!-- RMS:never ${th} -->
  <Operation Class="PatchOperationConditional">
    <xpath>${x}/nullifyingHediffs</xpath>
    <match Class="PatchOperationAdd">
      <xpath>${x}/nullifyingHediffs</xpath>
      <value><li>${race}Nature</li></value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>${x}</xpath>
      <value><nullifyingHediffs><li>${race}Nature</li></nullifyingHediffs></value>
    </nomatch>
  </Operation>`; };
    await api.write(file, `<?xml version="1.0" encoding="utf-8"?>
<!-- Thoughts a ${race} never has (its nature hediff cancels them). Written by the Studio's species card. -->
<Patch>
${list.map(one).join('\n')}
</Patch>
`);
    return file;
  },
  // ---- the HAR patch: the race becomes a HAR race when HAR is on (like HAR does with Human) and gets its look ----
  patchPath(def) { return `${S.project}\\Patches\\Look_${def}.xml`; },
  colorXml(c) { const h = c.replace('#', ''); return `RGBA(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},255)`; },
  toGame(c) { const h = c.replace('#', ''); return `(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)})`; },
  fromGame(s) { const m = /\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s || ''); if (!m) return '#888888'; let v = [+m[1], +m[2], +m[3]]; if (v.every(x => x <= 1)) v = v.map(x => x * 255); return '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join(''); },
  BODY_TYPES: ['Male', 'Female', 'Thin', 'Fat', 'Hulk'],
  blankLook() { return { skin: [], hair: [], body: '', head: '', headTypes: [], drawSize: 1, headDrawSize: 1, headOffset: [0, 0], addons: [] }; },
  lookXml(def, m) {
    const ch = (name, list) => !list.length ? '' : `                <li>
                  <name>${name}</name>
                  <first Class="ColorGenerator_Options">
                    <options>
${list.map(c => `                      <li>
                        <weight>${c.w || 10}</weight>
${c.c2 ? `                        <min>${SpeciesUI.colorXml(c.c)}</min>\n                        <max>${SpeciesUI.colorXml(c.c2)}</max>` : `                        <only>${SpeciesUI.colorXml(c.c)}</only>`}
                      </li>`).join('\n')}
                    </options>
                  </first>
                </li>`;
    const v2 = (p) => `(${(+p[0] || 0).toFixed(3)},${(+p[1] || 0).toFixed(3)})`;
    const addon = (a) => `                <li>
                  <path>${a.path}</path>
                  <colorChannel>${a.channel || 'skin'}</colorChannel>
                  <inFrontOfBody>${a.front ? 'true' : 'false'}</inFrontOfBody>
                  <scaleWithPawnDrawsize>true</scaleWithPawnDrawsize>
                  <conditions>
                    <Posture>
                      <drawnInBed>${a.inBed ? 'true' : 'false'}</drawnInBed>
                      <drawnStanding>true</drawnStanding>
                      <drawnLaying>true</drawnLaying>
                    </Posture>
                  </conditions>
                  <offsets>
${['south', 'north', 'east'].map(f => { const o = a.offsets?.[f] || [0, 0, 0]; return `                    <${f}>
                      <layerOffset>${(+o[2] || 0).toFixed(3)}</layerOffset>
                      <bodyTypes>
${SpeciesUI.BODY_TYPES.map(b => { const ob = a.perBody?.[f]?.[b] || o; return `                        <${b}>${v2(ob)}</${b}>`; }).join('\n')}
                      </bodyTypes>
                    </${f}>`; }).join('\n')}
                  </offsets>
                </li>`;
    const channels = [ch('skin', m.skin), ch('hair', m.hair)].filter(Boolean).join('\n');
    const graphic = [m.body ? `            <body>${m.body}</body>` : '', m.head ? `            <head>${m.head}</head>` : ''].filter(Boolean).join('\n');
    return `<?xml version="1.0" encoding="utf-8"?>
<!-- RMS:look ${JSON.stringify(m).replace(/--/g, '- -')} -->
<!-- The look of ${def} with Humanoid Alien Races: when HAR is on it becomes a HAR race (the way HAR turns Human into one). Without HAR, nothing here runs. -->
<Patch>
  <Operation Class="PatchOperationFindMod">
    <mods>
      <li>Humanoid Alien Races</li>
    </mods>
    <match Class="PatchOperationSequence">
      <operations>
        <li Class="PatchOperationAttributeSet">
          <xpath>Defs/ThingDef[defName="${def}"]</xpath>
          <attribute>Class</attribute>
          <value>AlienRace.ThingDef_AlienRace</value>
        </li>
        <li Class="PatchOperationAdd">
          <xpath>Defs/ThingDef[defName="${def}"]</xpath>
          <value>
            <alienRace>
              <generalSettings>
                <alienPartGenerator>
                  <customDrawSize>(${m.drawSize || 1}, ${m.drawSize || 1})</customDrawSize>
                  <customHeadDrawSize>(${m.headDrawSize || 1}, ${m.headDrawSize || 1})</customHeadDrawSize>
                  <headOffset>${v2(m.headOffset || [0, 0])}</headOffset>
${(m.headTypes || []).length ? `                  <headTypes>\n${m.headTypes.map(h => `                    <li>${h}</li>`).join('\n')}\n                  </headTypes>\n` : ''}                  <colorChannels>
${channels}
                  </colorChannels>
                  <bodyAddons>
${(m.addons || []).filter(a => a.path).map(addon).join('\n')}
                  </bodyAddons>
                </alienPartGenerator>
              </generalSettings>
              <graphicPaths>
${graphic}
              </graphicPaths>
${SpeciesUI.restrictXml(m.restrict)}            </alienRace>
          </value>
        </li>
      </operations>
    </match>
  </Operation>
</Patch>
`;
  },
  async readLook(def) {
    try { const x = await api.read(SpeciesUI.patchPath(def)); const m = /<!-- RMS:look (.*?) -->/.exec(x); if (m) return Object.assign(SpeciesUI.blankLook(), JSON.parse(m[1].replace(/- -/g, '--'))); } catch (e) { }
    return null;
  },
  async writeLook(def, m) { await api.write(SpeciesUI.patchPath(def), SpeciesUI.lookXml(def, m)); },
  // the race's species extension (index in modExtensions) and its fields
  ext() {
    const e = BodyNodes.defElement();
    const lis = [...([...(e?.children || [])].find(c => c.tagName === 'modExtensions')?.children || [])];
    const i = lis.findIndex(li => (li.getAttribute('Class') || '').endsWith('ModExtension_StudioSpecies'));
    return i < 0 ? null : { i, el: lis[i], get: (f) => [...lis[i].children].find(c => c.tagName === f), path: (f) => `modExtensions/li[${i}]/${f}` };
  },
};

// the starts (15) - an empty one comes after
SpeciesUI.LIST = [
  { id: 'android', icon: '🤖', t: ['Android (human look, metal skin, charge, repair)', 'Androide (aspecto humano, piel metálica, carga, reparación)'], label: ['amber android', 'androide ámbar'],
    d: ['A machine person: no hunger, a charge need filled at a charging station, no blood (machine bits), never ill, doesn\'t heal by itself - it is repaired (station, components) - and never ages. Made at an assembly bench.', 'Una persona máquina: sin hambre, una necesidad de carga que se llena en una estación de carga, sin sangre (piezas de máquina), nunca enferma, no se cura sola - se repara (estación, componentes) - y nunca envejece. Se hace en un banco de montaje.'],
    natureText: 'a machine: no food, charge instead; no illness; repaired, not healed.', blood: 'Filth_MachineBits', charge: true, noAging: true, selfRepair: 2, station: true, repairWith: ['ComponentIndustrial', 'Steel'], repairPer: 15,
    colors: ['(170,175,182)', '(120,126,134)', '(214,216,220)', '(205,180,150)'], nature: { needs: ['Food'], heal: 0, immune: true, noPoison: true },
    maker: { bench: 'android assembly bench', core: 'android chassis', plural: 'androids', cost: { Steel: 150, ComponentIndustrial: 6, Plasteel: 20 }, work: 20000, skill: 8 } },
  { id: 'robot', icon: '🦾', t: ['Robot (machine look with HAR, no feelings, charge, repair)', 'Robot (aspecto de máquina con HAR, sin sentimientos, carga, reparación)'], label: ['amber robot', 'robot ámbar'],
    d: ['A full machine: no hunger, sleep, joy, comfort or beauty; no mental breaks; charge need; no blood; repaired, not healed. With HAR on, draw its machine body in the 🎨 look card.', 'Una máquina completa: sin hambre, sueño, diversión, comodidad ni belleza; sin crisis mentales; necesidad de carga; sin sangre; se repara, no se cura. Con HAR activo, dibuja su cuerpo de máquina en la tarjeta 🎨 aspecto.'],
    natureText: 'a machine: no food, sleep or feelings; charge instead; repaired, not healed.', blood: 'Filth_MachineBits', charge: true, noAging: true, station: true, repairWith: ['ComponentIndustrial', 'Steel'], repairPer: 20,
    colors: ['(150,150,155)', '(95,100,110)', '(200,160,60)'], nature: { needs: ['Food', 'Rest', 'Joy', 'Comfort', 'Beauty', 'Outdoors'], noSleep: true, noBreaks: true, noInspire: true, noPain: true, heal: 0, immune: true, noPoison: true },
    maker: { bench: 'robot assembly bench', core: 'robot frame', plural: 'robots', cost: { Steel: 200, ComponentIndustrial: 8 }, work: 18000, skill: 6 } },
  { id: 'golem', icon: '🗿', t: ['Golem (made of stone / steel / wood: slow, strong, no pain)', 'Gólem (de piedra / acero / madera: lento, fuerte, sin dolor)'], label: ['amber golem', 'gólem ámbar'],
    d: ['A body of a material: granite, marble, steel, wood… it takes its colour and toughness (armor) from it. Slow, strong, no pain, no blood, no hunger or sleep; repaired with its material. Made at a golem forge from the material you pick.', 'Un cuerpo de un material: granito, mármol, acero, madera… toma de él su color y dureza (armadura). Lento, fuerte, sin dolor, sin sangre, sin hambre ni sueño; se repara con su material. Se hace en una forja de gólems con el material que elijas.'],
    natureText: 'a body of stone, metal or wood: no pain, no food, no sleep; slow and strong.', blood: null, noAging: true,
    repairWith: ['BlocksGranite', 'BlocksMarble', 'BlocksLimestone', 'BlocksSandstone', 'BlocksSlate', 'Steel', 'WoodLog'], repairPer: 12,
    materials: ['BlocksGranite', 'BlocksMarble', 'BlocksLimestone', 'BlocksSandstone', 'BlocksSlate', 'Steel', 'WoodLog'],
    nature: { needs: ['Food', 'Rest', 'Comfort'], noSleep: true, noPain: true, noBleed: true, heal: 0, immune: true, noPoison: true, statFactors: { MoveSpeed: 0.7, MeleeDamageFactor: 1.6 } },
    maker: { bench: 'golem forge', core: 'golem heart', plural: 'golems', cost: { ComponentIndustrial: 2 }, stuff: 150, work: 15000, skill: 5 } },
  { id: 'slime', icon: '🟢', t: ['Slime / ooze (soft body, regrows, slime blood)', 'Limo / cieno (cuerpo blando, se regenera, sangre de limo)'], label: ['amber ooze', 'cieno ámbar'],
    d: ['A soft body: blunt hits barely hurt it, it heals fast, lost parts grow back in 3 days, it bleeds slime. Green-ish skin without HAR.', 'Un cuerpo blando: los golpes contundentes casi no le hacen daño, se cura rápido, las partes perdidas vuelven a crecer en 3 días, sangra limo. Piel verdosa sin HAR.'],
    natureText: 'a soft body that heals fast and grows back.', blood: 'Filth_Slime', regrow: 3, colors: ['(120,200,120)', '(90,170,190)', '(180,120,200)'],
    nature: { heal: 3, noPain: false, damage: { Blunt: 0.3 }, statFactors: { MoveSpeed: 0.85 } } },
  { id: 'plant', icon: '🌿', t: ['Plant people (sunlight feeds them, grow back)', 'Gente planta (la luz del sol los alimenta, se regeneran)'], label: ['amber sprout', 'brote ámbar'],
    d: ['Fed by sunlight: standing under the open sky by day fills their food. Lost parts grow back in 5 days; sap instead of blood; fire hurts them more.', 'Se alimentan de luz: estar bajo el cielo abierto de día llena su comida. Las partes perdidas vuelven a crecer en 5 días; savia en vez de sangre; el fuego les hace más daño.'],
    natureText: 'sunlight feeds it; lost parts grow back; fire is dangerous.', bloodColor: '(90,150,60,180)', bloodName: 'sap', sun: 0.08, regrow: 5, colors: ['(110,160,80)', '(80,130,70)', '(150,170,90)'],
    nature: { heal: 1.5, damage: { Flame: 2 } } },
  { id: 'ghost', icon: '👻', t: ['Ghost / spirit (no body needs, hard to hurt, never ages)', 'Fantasma / espíritu (sin necesidades del cuerpo, difícil de herir, no envejece)'], label: ['amber shade', 'sombra ámbar'],
    d: ['No hunger, sleep or comfort; no blood or pain; cuts, stabs and bullets do half damage; never ill and never ages. Pale blue without HAR. Walks straight through walls when told ("Phase here"); with "Use Harmony", by itself.', 'Sin hambre, sueño ni comodidad; sin sangre ni dolor; cortes, puñaladas y balas hacen la mitad de daño; nunca enferma y no envejece. Azul pálido sin HAR. Atraviesa paredes en línea recta cuando se le ordena ("Atravesar aquí"); con "Usar Harmony", por sí solo.'],
    natureText: 'a spirit: no body needs, half damage, no blood or pain.', blood: null, noAging: true, phasing: true, colors: ['(200,220,240)', '(220,230,235)', '(180,200,230)'],
    nature: { needs: ['Food', 'Rest', 'Comfort'], noSleep: true, noBleed: true, noPain: true, immune: true, noPoison: true, damage: { Cut: 0.5, Stab: 0.5, Bullet: 0.5, Scratch: 0.5, Bite: 0.5 }, statFactors: { MoveSpeed: 1.15 } } },
  { id: 'insect', icon: '🐞', t: ['Insect people (chitin, bug blood)', 'Gente insecto (quitina, sangre de bicho)'], label: ['amber hivekin', 'colmenar ámbar'],
    d: ['Hard chitin (armor against cuts and blows), insect flesh and bug blood; eat less.', 'Quitina dura (armadura contra cortes y golpes), carne de insecto y sangre de bicho; comen menos.'],
    natureText: 'a chitin shell and insect blood.', blood: 'Filth_BloodInsect', flesh: 'Insectoid', stats: { ArmorRating_Sharp: 0.3, ArmorRating_Blunt: 0.15 }, colors: ['(110,90,60)', '(70,80,50)', '(130,60,40)'],
    nature: { hunger: 0.8 } },
  { id: 'reptile', icon: '🦎', t: ['Reptile people (cold-blooded, scales)', 'Gente reptil (sangre fría, escamas)'], label: ['amber scaleborn', 'escamado ámbar'],
    d: ['Scales (some armor against cuts); cold-blooded: below 18 °C they move and work slower and slower. Like warmth.', 'Escamas (algo de armadura contra cortes); sangre fría: por debajo de 18 °C se mueven y trabajan cada vez más lento. Les gusta el calor.'],
    natureText: 'scales and cold blood: slow in the cold.', cold: 18, stats: { ArmorRating_Sharp: 0.15, ComfyTemperatureMin: 12, ComfyTemperatureMax: 45 }, colors: ['(90,140,80)', '(140,150,70)', '(70,110,100)'],
    nature: { hunger: 0.7 } },
  { id: 'crab', icon: '🦀', t: ['Crab people (blue blood, chitin)', 'Gente cangrejo (sangre azul, quitina)'], label: ['amber shellfolk', 'conchado ámbar'],
    d: ['A heavy chitin shell (armor), blue blood, a bit slower; strong pincer-hands.', 'Un caparazón pesado de quitina (armadura), sangre azul, algo más lentos; manos-pinza fuertes.'],
    natureText: 'a chitin shell and blue blood.', bloodColor: '(70,110,200,180)', bloodName: 'blue blood', stats: { ArmorRating_Sharp: 0.35, ArmorRating_Blunt: 0.2 }, colors: ['(190,80,60)', '(210,120,70)', '(120,70,60)'],
    nature: { statFactors: { MoveSpeed: 0.9, MeleeDamageFactor: 1.25 } } },
  { id: 'celestial', icon: '✨', t: ['Celestial being (ichor blood, never ages)', 'Ser celestial (sangre de icor, no envejece)'], label: ['amber seraph', 'serafín ámbar'],
    d: ['Golden ichor instead of blood, never ages, never ill, heals fast and feels less pain. Golden-white skin without HAR.', 'Icor dorado en vez de sangre, no envejece, nunca enferma, se cura rápido y siente menos dolor. Piel blanca dorada sin HAR.'],
    natureText: 'ichor in its veins; ageless and never ill.', bloodColor: '(240,200,80,200)', bloodName: 'ichor', noAging: true, life: 1000, colors: ['(250,235,200)', '(240,220,160)', '(255,250,240)'],
    nature: { heal: 2, immune: true, noPoison: true, statFactors: { PainShockThreshold: 1.5 } } },
  { id: 'vampire', icon: '🧛', t: ['Vampire (drinks blood, sunlight burns, ageless)', 'Vampiro (bebe sangre, el sol lo quema, sin edad)'], label: ['amber vampire', 'vampiro ámbar'],
    d: ['No food: a thirst for blood, fed by biting other people (they lose some blood). Sunlight sickness grows under the open sky by day and fades in the shade. Never ages, never ill, heals fast, strong. Doesn\'t mind darkness or corpses.', 'Sin comida: sed de sangre, que sacia mordiendo a otras personas (pierden algo de sangre). La enfermedad del sol crece bajo el cielo abierto de día y se va en la sombra. No envejece, nunca enferma, se cura rápido, fuerte. No le molestan la oscuridad ni los cadáveres.'],
    natureText: 'blood instead of food; the sun burns; ageless.', noAging: true, life: 1000, sunHediff: 0.3, thirst: { label: 'blood thirst', food: 'blood', text: 'A vampire drinks blood instead of eating. When low it bites someone (they lose some blood).' },
    colors: ['(228,218,220)', '(205,195,200)', '(240,232,235)'], never: ['EnvironmentDark', 'ObservedLayingCorpse', 'ObservedLayingRottingCorpse'],
    nature: { needs: ['Food'], heal: 2.5, immune: true, noPoison: true, statFactors: { MeleeDamageFactor: 1.3, MoveSpeed: 1.1 } } },
  { id: 'werewolf', icon: '🐺', t: ['Werewolf (a wild night form, heals fast)', 'Hombre lobo (una forma salvaje de noche, se cura rápido)'], label: ['amber werewolf', 'hombre lobo ámbar'],
    d: ['By day a person who heals fast; at night the wolf form: much faster and stronger in melee, feels little pain - until dawn. Doesn\'t mind raw food or sleeping outside.', 'De día una persona que se cura rápido; de noche la forma de lobo: mucho más rápida y fuerte cuerpo a cuerpo, siente poco dolor - hasta el amanecer. No le molesta la comida cruda ni dormir fuera.'],
    natureText: 'a wolf at night; heals fast.', regrow: 8, night: { label: 'wolf form', stats: { MoveSpeed: 1.4, MeleeDamageFactor: 2, MeleeHitChance: 1.2 }, noPain: true, look: 'Things/Pawn/Animal/Wolf_Timber/Wolf_Timber', lookSize: 1.8, hide: ['Head', 'Hair', 'Beard', 'Eyes', 'Body'] },
    colors: ['(200,170,140)', '(170,140,110)', '(150,120,100)'], never: ['AteRawFood', 'SleptOutside'],
    nature: { heal: 2 } },
  { id: 'elemental', icon: '🔥', t: ['Fire elemental (fire can\'t hurt it, loves heat)', 'Elemental de fuego (el fuego no le hace daño, ama el calor)'], label: ['amber ember', 'brasa ámbar'],
    d: ['A body of living fire: fire and burns do nothing, comfortable up to 120 °C and cold below 25 °C, no food, no blood, never ill, never ages. Doesn\'t mind sleeping in heat. Make other elements from it (change the damage it ignores and its colours).', 'Un cuerpo de fuego vivo: el fuego y las quemaduras no le hacen nada, cómodo hasta 120 °C y con frío por debajo de 25 °C, sin comida, sin sangre, nunca enferma, no envejece. No le molesta dormir con calor. Haz otros elementos a partir de él (cambia el daño que ignora y sus colores).'],
    natureText: 'living fire: fire cannot hurt it.', blood: null, noAging: true, stats: { ComfyTemperatureMin: 25, ComfyTemperatureMax: 120 },
    colors: ['(240,120,40)', '(250,170,60)', '(220,80,40)'], never: ['SleptInHeat'],
    nature: { needs: ['Food'], noBleed: true, immune: true, noPoison: true, damage: { Flame: 0, Burn: 0 } } },
  { id: 'fungus', icon: '🍄', t: ['Fungus people (love the dark, regrow, spore blood)', 'Gente hongo (aman la oscuridad, se regeneran, sangre de esporas)'], label: ['amber mycel', 'micelio ámbar'],
    d: ['Fungal flesh: eat little, lost parts grow back in 4 days, never ill or poisoned, fire hurts more. Darkness and rot don\'t bother them, and raw food tastes like a fine meal to them.', 'Carne de hongo: comen poco, las partes perdidas vuelven a crecer en 4 días, nunca enferman ni se intoxican, el fuego les hace más daño. La oscuridad y lo podrido no les molestan, y la comida cruda les sabe a comida buena.'],
    natureText: 'fungal flesh that grows back; at home in the dark.', bloodColor: '(150,140,110,170)', bloodName: 'spore sap', regrow: 4,
    colors: ['(190,170,150)', '(150,120,110)', '(200,190,170)'], never: ['EnvironmentDark', 'ObservedLayingRottingCorpse'], swaps: [['AteRawFood', 'AteFineMeal']],
    nature: { hunger: 0.6, heal: 1.5, immune: true, noPoison: true, damage: { Flame: 1.5 } } },
  { id: 'construct', icon: '⚙', t: ['Construct (a bound magical body, made at a binding circle)', 'Constructo (un cuerpo mágico atado, hecho en un círculo de atadura)'], label: ['amber construct', 'constructo ámbar'],
    d: ['A body bound by magic: no food, sleep, joy, comfort or pain, no mental breaks, never ill, never ages; it mends itself slowly and is repaired with gold and jade. Made at a binding circle. It feels a calm purpose (+5 mood).', 'Un cuerpo atado por magia: sin comida, sueño, diversión, comodidad ni dolor, sin crisis mentales, nunca enferma, no envejece; se repara solo despacio y con oro y jade. Se hace en un círculo de atadura. Siente un propósito tranquilo (+5 de ánimo).'],
    natureText: 'a bound body: no needs of flesh.', blood: null, noAging: true, selfRepair: 3, repairWith: ['Gold', 'Jade'], repairPer: 25,
    colors: ['(170,160,190)', '(120,140,170)', '(200,190,150)'], mood: { label: 'bound purpose', text: 'I was made for this. A calm, steady purpose.', value: 5 },
    nature: { needs: ['Food', 'Rest', 'Joy', 'Comfort', 'Beauty'], noSleep: true, noBreaks: true, noPain: true, heal: 0, immune: true, noPoison: true, statOffsets: { PsychicSensitivity: 0.5 } },
    maker: { bench: 'binding circle', core: 'bound core', plural: 'constructs', cost: { Gold: 20, Jade: 40, ComponentIndustrial: 2 }, work: 16000, skill: 7 } },
];

window.BUILD_TEMPLATES.push(...SpeciesUI.LIST.map(s => ({
  id: 'species_' + s.id, cat: 'species', icon: s.icon, t: s.t, d: s.d, label: s.label, file: 'Species',
  xml: SpeciesUI.defs(Object.assign({}, s, s.bloodColor ? { blood: '{P}_{N}Blood' } : {})),
  after: async (main) => { await SpeciesUI.writeLook(main, Object.assign(SpeciesUI.blankLook(), { skin: (s.colors || []).map(c => ({ c: SpeciesUI.fromGame(SpeciesUI.tone(c, 0.8)), c2: SpeciesUI.fromGame(SpeciesUI.tone(c, 1.15)), w: 10 })) })); if (s.never) await SpeciesUI.writeNever(main, s.never); },
})), {
  id: 'species_blank', cat: 'species', icon: '🧬', t: ['Species (empty: a person race with a nature to fill in)', 'Especie (vacía: una raza de personas con una naturaleza para rellenar)'], label: ['amber kin', 'parentela ámbar'],
  d: ['Starts like a human with an empty nature; tick body switches, add repair, materials, sunlight, cold blood… and its look.', 'Empieza como un humano con una naturaleza vacía; marca interruptores del cuerpo, añade reparación, materiales, luz solar, sangre fría… y su aspecto.'],
  file: 'Species', xml: SpeciesUI.defs({ natureText: 'its own.', nature: {} }), after: async (main) => SpeciesUI.writeLook(main, SpeciesUI.blankLook()),
});

// ---------------------------------------------------------------- the species card (nature, repair, materials…)
Object.assign(SpeciesUI, {
  FIELDS: [
    ['noAging', 'bool'], ['coldBlooded', 'bool'], ['warmFrom', 'num', 18], ['sunFeedPerHour', 'num', 0], ['selfRepairPerDay', 'num', 0], ['regrowDays', 'num', 0],
    ['stationRepairPerHour', 'num', 20], ['repairPerItem', 'num', 15], ['repairWith', 'list'], ['materials', 'list'], ['materialColor', 'bool', true], ['repairPermanent', 'bool', true],
    ['sunHediff', 'def', ''], ['sunHediffPerHour', 'num', 0.25], ['nightHediff', 'def', ''], ['nightBelowLight', 'num', 0.3],
  ],
  async card(card) {
    const x = SpeciesUI.ext();
    if (!x) {
      const b = el('button', 'mini primary', t('sp.make')); b.dataset.key = 'sp#make';
      b.onclick = async () => { await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: StudioEventsUI.ns + '.ModExtension_StudioSpecies' }]); await StudioEventsUI.build(); };
      card.append(b, el('div', 'small dim', t('sp.makeHelp')));
      return;
    }
    const grid = el('div', 'spgrid');
    for (const [f, kind, def] of SpeciesUI.FIELDS) {
      const node = x.get(f), lab = el('label', 'small');
      let input;
      if (kind === 'bool') {
        input = el('input'); input.type = 'checkbox';
        input.checked = node ? node.textContent.trim() === 'true' : !!def;
        input.onchange = () => Builder.edit([input.checked === !!def ? { op: 'remove', path: x.path(f) } : { op: 'set', path: x.path(f), value: String(input.checked) }]);
        lab.append(input, ' ' + t('sp.f.' + f));
      } else if (kind === 'num') {
        input = el('input'); input.type = 'number'; input.step = 'any'; input.style.width = '70px';
        input.value = node ? node.textContent.trim() : def;
        input.onchange = () => Builder.edit([+input.value === def ? { op: 'remove', path: x.path(f) } : { op: 'set', path: x.path(f), value: input.value }]);
        lab.append(t('sp.f.' + f) + ' ', input);
      } else if (kind === 'def') {
        input = el('input'); input.type = 'text'; input.style.width = '150px';
        input.value = node ? node.textContent.trim() : '';
        input.onchange = () => Builder.edit([input.value.trim() ? { op: 'set', path: x.path(f), value: input.value.trim() } : { op: 'remove', path: x.path(f) }]);
        lab.append(t('sp.f.' + f) + ' ', input);
      } else {
        input = el('input'); input.type = 'text'; input.style.width = '100%';
        input.value = [...(node?.children || [])].map(c => c.textContent.trim()).join(', ');
        input.placeholder = 'Steel, ComponentIndustrial';
        input.onchange = () => { const items = input.value.split(/[ ,]+/).filter(Boolean); Builder.edit([{ op: 'remove', path: x.path(f) }, ...items.map(v => ({ op: 'addItem', path: x.path(f), value: v }))]); };
        lab.append(t('sp.f.' + f), el('br'), input);
        lab.classList.add('spwide');
      }
      input.dataset.key = 'sp#' + f;
      grid.appendChild(lab);
    }
    card.append(grid, el('div', 'small dim', t('sp.help')));
  },

  // ---------------------------------------------------------------- the look card (colours, heads, HAR body / addons)
  // ---------------------------------------------------------------- its mind: thoughts of its own, and children with others
  NEVER_SUGGEST: ['AteRawFood', 'AteWithoutTable', 'AteCorpse', 'AteHumanlikeMeatDirect', 'SleptOutside', 'SleptInCold', 'SleptInHeat', 'SleptInBarracks', 'EnvironmentDark', 'ObservedLayingCorpse', 'ObservedLayingRottingCorpse', 'KnowColonistDied', 'WitnessedDeathAlly'],
  async mindCard(card) {
    const x = SpeciesUI.ext(), race = Builder.node.defName;
    if (!x) { card.appendChild(el('div', 'small dim', t('sp.mindNeedsSpecies'))); return; }
    const sec = (k) => card.appendChild(el('div', 'stsub', t(k)));
    // never gets these thoughts
    sec('sp.never');
    const never = await SpeciesUI.readNever(race);
    const chips = el('div', 'bchips');
    for (const th of never) { const ch = el('span', 'bchip on', th); const d = el('button', 'mini fdel', '×'); d.dataset.key = 'sp#never#del#' + th; d.onclick = async () => { await SpeciesUI.writeNever(race, never.filter(z => z !== th)); await Builder.afterChange(race); }; ch.appendChild(d); chips.appendChild(ch); }
    const add = el('input'); add.type = 'text'; add.placeholder = t('sp.neverPh'); add.style.width = '200px'; add.dataset.key = 'sp#never#add'; add.setAttribute('list', 'spNeverList');
    const dl = el('datalist'); dl.id = 'spNeverList'; for (const n of SpeciesUI.NEVER_SUGGEST) dl.appendChild(opt(n, n));
    add.onchange = async () => { const v = add.value.trim(); if (!v || never.includes(v)) return; await SpeciesUI.writeNever(race, [...never, v]); await Builder.afterChange(race); };
    card.append(chips, add, dl, el('div', 'small dim', t('sp.neverHelp')));
    // instead of A it gets B
    sec('sp.swaps');
    const sw = [...(x.get('thoughtSwaps')?.children || [])];
    sw.forEach((li, i) => {
      const v = (f) => [...li.children].find(c => c.tagName === f)?.textContent.trim() || '';
      const P = x.path(`thoughtSwaps/li[${i}]/`);
      const inp = (f) => { const e = el('input'); e.type = 'text'; e.value = v(f); e.style.width = '150px'; e.dataset.key = `sp#swap#${i}#${f}`; e.setAttribute('list', 'spNeverList'); e.onchange = () => Builder.edit([e.value.trim() ? { op: 'set', path: P + f, value: e.value.trim() } : { op: 'remove', path: P + f }]); return e; };
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: x.path(`thoughtSwaps/li[${i}]`) }]);
      const r = el('div', 'sefield'); r.append(inp('from'), el('span', 'small', ' → '), inp('to'), del); card.appendChild(r);
    });
    const addS = el('button', 'mini', '＋ ' + t('sp.addSwap')); addS.dataset.key = 'sp#addSwap';
    addS.onclick = () => Builder.edit([{ op: 'addItem', path: x.path('thoughtSwaps') }, { op: 'set', path: x.path(`thoughtSwaps/li[${sw.length}]/from`), value: 'AteRawFood' }, { op: 'set', path: x.path(`thoughtSwaps/li[${sw.length}]/to`), value: 'AteFineMeal' }]);
    card.append(addS, el('div', 'small dim', t('sp.swapsHelp')));
    // a feeling of its own
    sec('sp.feeling');
    const fdef = race + 'Feeling', fnode = (Overview.nodes || []).find(n => n.defName === fdef);
    if (!fnode) {
      const b = el('button', 'mini', '＋ ' + t('sp.addFeeling')); b.dataset.key = 'sp#addFeeling';
      b.onclick = async () => { await Builder.addDefs('Species', [SpeciesUI.moodXml(race, t('sp.feelingLabel'), t('sp.feelingText'), 3)]); await Builder.afterChange(race); };
      card.appendChild(b);
    } else {
      const x0 = await api.read(fnode.file), a = x0.indexOf(`<defName>${fdef}</defName>`), seg = x0.slice(a, x0.indexOf('</ThoughtDef>', a));
      const g = (tag) => (new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(seg) || [])[1] || '';
      const ap = (ops) => FormView.applyToFile(fnode.file, fdef, ops).then(() => Builder.afterChange(race));
      const lab = el('input'); lab.type = 'text'; lab.value = g('label'); lab.style.width = '160px'; lab.dataset.key = 'sp#feeling#label'; lab.onchange = () => ap([{ op: 'set', path: 'stages/li[0]/label', value: lab.value }]);
      const val = el('input'); val.type = 'number'; val.value = g('baseMoodEffect'); val.style.width = '60px'; val.dataset.key = 'sp#feeling#mood'; val.onchange = () => ap([{ op: 'set', path: 'stages/li[0]/baseMoodEffect', value: val.value }]);
      const r = el('div', 'sefield'); r.append(el('span', 'small selab', t('sp.feelingName')), lab, el('span', 'small', t('sp.mood')), val); card.appendChild(r);
    }
    card.appendChild(el('div', 'small dim', t('sp.feelingHelp')));
    // children with other races
    sec('sp.hybrids');
    const pn = x.get('passNature'), pc = el('input'); pc.type = 'checkbox'; pc.checked = pn ? pn.textContent.trim() === 'true' : true; pc.dataset.key = 'sp#passNature';
    pc.onchange = () => Builder.edit([pc.checked ? { op: 'remove', path: x.path('passNature') } : { op: 'set', path: x.path('passNature'), value: 'false' }]);
    const pl = el('label', 'small'); pl.append(pc, ' ' + t('sp.passNature')); card.appendChild(pl);
    const races = ['Human', ...(Overview.nodes || []).filter(n => n.kind === 'ThingDef' && n.defName !== race && n.parent === 'Human').map(n => n.defName)];
    const kinds = (Overview.nodes || []).filter(n => n.kind === 'PawnKindDef').map(n => n.defName);
    const hy = [...(x.get('hybrids')?.children || [])];
    hy.forEach((li, i) => {
      const v = (f) => [...li.children].find(c => c.tagName === f)?.textContent.trim() || '';
      const P = x.path(`hybrids/li[${i}]/`);
      const sel = (f, items) => { const s0 = el('select'); s0.dataset.key = `sp#hy#${i}#${f}`; s0.appendChild(opt('', '…')); for (const it of items) s0.appendChild(opt(it, it)); if (v(f) && !items.includes(v(f))) s0.appendChild(opt(v(f), v(f))); s0.value = v(f); s0.onchange = () => Builder.edit([{ op: 'set', path: P + f, value: s0.value }]); return s0; };
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: x.path(`hybrids/li[${i}]`) }]);
      const r = el('div', 'sefield'); r.append(el('span', 'small', t('sp.withRace')), sel('with', races), el('span', 'small', t('sp.childKind')), sel('child', kinds), del); card.appendChild(r);
    });
    const addH = el('button', 'mini', '＋ ' + t('sp.addHybrid')); addH.dataset.key = 'sp#addHybrid';
    addH.onclick = () => Builder.edit([{ op: 'addItem', path: x.path('hybrids') }, { op: 'set', path: x.path(`hybrids/li[${hy.length}]/with`), value: 'Human' }]);
    card.append(addH, el('div', 'small dim', t('sp.hybridsHelp')));
  },
  // ---------------------------------------------------------------- HAR restrictions: what it can wear, eat, build, research…
  RESTRICT: [
    ['apparel', 'onlyUseRaceRestrictedApparel', 'Apparel'], ['weapon', 'onlyUseRaceRestrictedWeapons', 'Weapon'], ['building', 'onlyBuildRaceRestrictedBuildings', 'Building'],
    ['recipe', 'onlyDoRaceRestrictedRecipes', 'Recipe'], ['plant', 'onlyDoRaceRestrictedPlants', 'Plant'], ['food', 'onlyEatRaceRestrictedFood', 'Food'],
    ['pet', 'onlyTameRaceRestrictedPets', 'Pet'], ['trait', 'onlyGetRaceRestrictedTraits', 'Trait'],
  ],
  restrictXml(r) {
    if (!r) return '';
    const L = [], ind = '              ';
    const list = (tag, items) => items?.length ? `${ind}  <${tag}>\n${items.map(i => `${ind}    <li>${i}</li>`).join('\n')}\n${ind}  </${tag}>` : '';
    for (const [k, only, cap] of SpeciesUI.RESTRICT) {
      const e = r[k]; if (!e) continue;
      if (e.only) L.push(`${ind}  <${only}>true</${only}>`);
      const base = k + 'List';
      L.push(list(base, e.list), list('white' + cap + 'List', e.white), list('black' + cap + 'List', e.black));
    }
    if (r.research?.length) L.push(`${ind}  <researchList>\n${ind}    <li>\n${ind}      <projects>\n${r.research.map(p => `${ind}        <li>${p}</li>`).join('\n')}\n${ind}      </projects>\n${ind}    </li>\n${ind}  </researchList>`);
    const body = L.filter(Boolean).join('\n');
    return body ? `${ind}<raceRestriction>\n${body}\n${ind}</raceRestriction>\n` : '';
  },
  async restrictCard(card) {
    const race = Builder.node.defName;
    const m = await SpeciesUI.readLook(race) || SpeciesUI.blankLook();
    m.restrict = m.restrict || {};
    const save = async () => { await SpeciesUI.writeLook(race, m); await Builder.afterChange(race); };
    const grid = el('div', 'sprestrict');
    const items = (v) => v.split(/[ ,]+/).filter(Boolean);
    for (const [k] of SpeciesUI.RESTRICT) {
      const e = m.restrict[k] = m.restrict[k] || {};
      const box = el('div', 'sprbox'); box.appendChild(el('b', '', t('sp.r.' + k)));
      const oc = el('input'); oc.type = 'checkbox'; oc.checked = !!e.only; oc.dataset.key = `sp#r#${k}#only`; oc.onchange = () => { e.only = oc.checked; save(); };
      const ol = el('label', 'small'); ol.append(oc, ' ' + t('sp.r.only')); box.appendChild(ol);
      for (const f of ['list', 'white', 'black']) {
        const i = el('input'); i.type = 'text'; i.value = (e[f] || []).join(', '); i.placeholder = t('sp.r.ph.' + k); i.dataset.key = `sp#r#${k}#${f}`;
        i.onchange = () => { e[f] = items(i.value); save(); };
        const l = el('label', 'small'); l.append(t('sp.r.' + f), el('br'), i); box.appendChild(l);
      }
      grid.appendChild(box);
    }
    const rb = el('div', 'sprbox'); rb.appendChild(el('b', '', t('sp.r.research')));
    const ri = el('input'); ri.type = 'text'; ri.value = (m.restrict.research || []).join(', '); ri.placeholder = 'Electricity, Machining'; ri.dataset.key = 'sp#r#research';
    ri.onchange = () => { m.restrict.research = items(ri.value); save(); };
    const rl = el('label', 'small'); rl.append(t('sp.r.researchOnly'), el('br'), ri); rb.appendChild(rl); grid.appendChild(rb);
    card.append(grid, el('div', 'small dim', t('sp.r.help')));
  },
  async lookCard(card) {
    const def = Builder.node.defName;
    const box = el('div', 'splook'); card.appendChild(box);
    let m = await SpeciesUI.readLook(def);
    if (!m) {
      const b = el('button', 'mini primary', t('sp.lookMake')); b.dataset.key = 'sp#lookMake';
      b.onclick = async () => { await SpeciesUI.writeLook(def, SpeciesUI.blankLook()); Builder.select(def); };
      box.append(b, el('div', 'small dim', t('sp.lookHelp')));
      return;
    }
    SpeciesUI.drawLook(box, def, m);
  },
  drawLook(box, def, m) {
    box.innerHTML = '';
    const save = async (redraw) => { await SpeciesUI.saveLook(def, m); if (redraw) SpeciesUI.drawLook(box, def, m); else SpeciesUI.previewLook(prev, m); };
    const sec = (title) => box.appendChild(el('div', 'stsub', title));
    const tones = (list, key) => {
      const wrap = el('div', 'sptones');
      list.forEach((c, i) => {
        const r = el('div', 'sptone');
        const a = el('input'); a.type = 'color'; a.value = c.c; a.dataset.key = `sp#${key}#${i}#from`; a.onchange = () => { c.c = a.value; save(); };
        const rng = el('input'); rng.type = 'checkbox'; rng.checked = !!c.c2; rng.title = t('sp.range'); rng.dataset.key = `sp#${key}#${i}#range`;
        const b = el('input'); b.type = 'color'; b.value = c.c2 || c.c; b.disabled = !c.c2; b.dataset.key = `sp#${key}#${i}#to`; b.onchange = () => { c.c2 = b.value; save(); };
        rng.onchange = () => { c.c2 = rng.checked ? b.value : undefined; b.disabled = !rng.checked; save(); };
        const w = el('input'); w.type = 'number'; w.value = c.w || 10; w.style.width = '50px'; w.title = t('nmk.weight'); w.onchange = () => { c.w = +w.value; save(); };
        const del = el('button', 'mini fdel', '×'); del.onclick = () => { list.splice(i, 1); save(true); };
        r.append(a, el('span', 'small', ' ' + t('sp.to') + ' '), rng, b, w, del);
        wrap.appendChild(r);
      });
      const add = el('button', 'mini', '＋ ' + t('sp.addTone')); add.dataset.key = `sp#${key}#add`;
      add.onclick = () => { list.push({ c: '#5070c0', c2: '#90b0f0', w: 10 }); save(true); };
      wrap.appendChild(add);
      return wrap;
    };
    sec(t('sp.skin')); box.appendChild(tones(m.skin, 'skin'));
    sec(t('sp.hair')); box.appendChild(tones(m.hair, 'hair'));
    const prev = el('canvas', 'sppreview'); prev.width = 480; prev.height = 140; box.appendChild(prev);
    const again = el('button', 'mini', '🎲 ' + t('sp.samples')); again.onclick = () => SpeciesUI.previewLook(prev, m); box.appendChild(again);
    // heads: the game's or its own (HeadTypeDefs: work with and without HAR)
    sec(t('sp.heads'));
    const heads = el('div', 'bchips');
    for (const h of m.headTypes) { const ch = el('span', 'bchip on', h); const d = el('button', 'mini fdel', '×'); d.onclick = () => { m.headTypes = m.headTypes.filter(x => x !== h); save(true); }; ch.appendChild(d); heads.appendChild(ch); }
    if (!m.headTypes.length) heads.appendChild(el('span', 'small dim', t('sp.gameHeads')));
    const gsel = el('select'); for (const g of ['Male', 'Female', 'None']) gsel.appendChild(opt(g, t('sp.g.' + g))); gsel.dataset.key = 'sp#headGender';
    const addH = el('button', 'mini', '＋ ' + t('sp.addHead')); addH.dataset.key = 'sp#addHead';
    addH.onclick = async () => { const h = await SpeciesUI.newHead(def, gsel.value); if (h) { m.headTypes.push(h.defName); await save(true); if (!(await api.paths()).test) SpeciesUI.draw('head', h.path); } };
    box.append(heads, el('div', 'bbtns'));
    box.lastChild.append(gsel, addH);
    // HAR only: body pictures, sizes, addons
    sec(t('sp.harOnly'));
    const row = (label, ...w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); box.appendChild(r); return r; };
    const txt = (k, ph) => { const i = el('input'); i.type = 'text'; i.value = m[k] || ''; i.placeholder = ph; i.style.width = '240px'; i.dataset.key = 'sp#' + k; i.onchange = () => { m[k] = i.value.trim(); save(); }; return i; };
    const num = (get, set, k) => { const i = el('input'); i.type = 'number'; i.step = '0.01'; i.value = get(); i.style.width = '64px'; i.dataset.key = 'sp#' + k; i.onchange = () => { set(+i.value); save(); }; return i; };
    const prefix = `${Builder.node.defName.split('_')[0]}/${def}`;
    const drawBody = el('button', 'mini', '🎨 ' + t('sp.draw')); drawBody.onclick = () => { if (!m.body) { m.body = prefix + '/Bodies/'; save(true); } SpeciesUI.draw('bodyPart', m.body + 'Naked_Male'); };
    row(t('sp.body'), txt('body', t('sp.bodyPh')), drawBody);
    row(t('sp.drawSize'), num(() => m.drawSize, v => m.drawSize = v, 'drawSize'), el('span', 'small', t('sp.headSize')), num(() => m.headDrawSize, v => m.headDrawSize = v, 'headDrawSize'),
      el('span', 'small', t('sp.headOffset')), num(() => m.headOffset[0], v => m.headOffset[0] = v, 'headOffsetX'), num(() => m.headOffset[1], v => m.headOffset[1] = v, 'headOffsetY'));
    sec(t('sp.addons'));
    m.addons.forEach((a, i) => {
      const r = el('div', 'spaddon');
      const p = el('input'); p.type = 'text'; p.value = a.path; p.style.width = '220px'; p.dataset.key = `sp#addon#${i}#path`; p.onchange = () => { a.path = p.value.trim(); save(); };
      const chs = el('select'); for (const c of ['skin', 'hair', 'none']) chs.appendChild(opt(c, t('sp.ch.' + c))); chs.value = a.channel || 'skin'; chs.onchange = () => { a.channel = chs.value; save(); };
      const fr = el('label', 'small'); const fc = el('input'); fc.type = 'checkbox'; fc.checked = !!a.front; fc.onchange = () => { a.front = fc.checked; save(); }; fr.append(fc, ' ' + t('sp.front'));
      const bd = el('label', 'small'); const bc = el('input'); bc.type = 'checkbox'; bc.checked = !!a.inBed; bc.onchange = () => { a.inBed = bc.checked; save(); }; bd.append(bc, ' ' + t('sp.inBed'));
      const dr = el('button', 'mini', '🎨'); dr.title = t('sp.draw'); dr.onclick = () => SpeciesUI.draw('bodyPart', a.path);
      const del = el('button', 'mini fdel', '×'); del.onclick = () => { m.addons.splice(i, 1); save(true); };
      r.append(p, chs, fr, bd, dr, del);
      const offs = el('div', 'small spoffs');
      a.offsets = a.offsets || {};
      for (const f of ['south', 'north', 'east']) {
        const o = a.offsets[f] = a.offsets[f] || [0, 0, 0];
        offs.append(el('b', '', t('pv.' + f) + ' '), ...[0, 1, 2].map(k => { const n = el('input'); n.type = 'number'; n.step = '0.01'; n.value = o[k]; n.style.width = '58px'; n.title = ['x', 'y', t('sp.layer')][k]; n.dataset.key = `sp#addon#${i}#${f}#${k}`; n.onchange = () => { o[k] = +n.value; save(); }; return n; }), ' ');
      }
      r.appendChild(offs);
      box.appendChild(r);
    });
    const addA = el('button', 'mini', '＋ ' + t('sp.addAddon')); addA.dataset.key = 'sp#addAddon';
    addA.onclick = async () => { await SpeciesUI.placeholder(`${prefix}/Addons/Part${m.addons.length + 1}`, 'addon'); m.addons.push({ path: `${prefix}/Addons/Part${m.addons.length + 1}`, channel: 'skin', front: true, inBed: false, offsets: { south: [0, 0, 0.01], north: [0, 0, -0.01], east: [0, 0, 0.01] } }); save(true); };
    box.append(addA, el('div', 'small dim', t('sp.harHelp')));
    SpeciesUI.previewLook(prev, m);
  },
  // the look written: the HAR patch and, for the game without HAR, the species extension's colours and heads
  async saveLook(def, m) {
    await SpeciesUI.writeLook(def, m);
    const x = SpeciesUI.ext();
    if (!x) return;
    const ops = [{ op: 'remove', path: x.path('skinColors') }, { op: 'remove', path: x.path('skinRanges') }, { op: 'remove', path: x.path('hairRanges') }, { op: 'remove', path: x.path('headTypes') }];
    const rangeXml = (list) => list.map(c => `<li><from>${SpeciesUI.toGame(c.c)}</from><to>${SpeciesUI.toGame(c.c2 || c.c)}</to><weight>${c.w || 10}</weight></li>`).join('');
    if (m.skin.length) ops.push({ op: 'raw', path: x.path('skinRanges'), value: rangeXml(m.skin) });
    if (m.hair.length) ops.push({ op: 'raw', path: x.path('hairRanges'), value: rangeXml(m.hair) });
    for (const h of m.headTypes) ops.push({ op: 'addItem', path: x.path('headTypes'), value: h });
    await Builder.edit(ops);
  },
  // an own head: a HeadTypeDef (not given to ordinary humans) and where its pictures go
  async newHead(def, gender) {
    const n = (Overview.nodes || []).filter(x => x.defName.startsWith(def + '_Head')).length + 1;
    const defName = `${def}_Head${n}`, path = `${def.split('_')[0]}/${def}/Heads/Head${n}`;
    await Builder.addDefs('Species', [`  <HeadTypeDef>
    <defName>${defName}</defName>
    <graphicPath>${path}</graphicPath>
    <gender>${gender}</gender>
    <randomChosen>false</randomChosen>
  </HeadTypeDef>`]);
    await SpeciesUI.placeholder(path, 'head');
    await Builder.afterChange(Builder.node.defName);
    return { defName, path };
  },
  draw(mode, exportPath) { WS.show('art'); setTimeout(() => Art.newSides({ mode, size: 128, exportPath }), 200); },
  // three samples of the skin / hair tones on the game's body and head (greyscale pictures times the colour)
  async previewLook(c, m) {
    const x = c.getContext('2d'); x.fillStyle = '#20242a'; x.fillRect(0, 0, c.width, c.height);
    const pick = (list, dflt) => { if (!list.length) return dflt; const tot = list.reduce((s, a) => s + (a.w || 10), 0); let r = Math.random() * tot; const e = list.find(a => (r -= (a.w || 10)) <= 0) || list[0]; if (!e.c2) return e.c; const A = PreviewWS.rgb(e.c), B = PreviewWS.rgb(e.c2), f = Math.random(); return '#' + [0, 1, 2].map(k => Math.round(A[k] + (B[k] - A[k]) * f).toString(16).padStart(2, '0')).join(''); };
    const P = PreviewWS, mesh = 96;
    for (let k = 0; k < 5; k++) {
      const body = P.BODIES[k], sex = body === 'Female' ? 'Female' : 'Male';
      const skin = P.rgb(pick(m.skin, '#d9a77c')), hair = P.rgb(pick(m.hair, '#5a3b22'));
      const cx = 48 + k * 96, cy = 84, ho = P.HEAD_OFFSET[body];
      const b = await P.graphic('Things/Pawn/Humanlike/Bodies/Naked_' + body, 'Graphic_Multi', 'south');
      const h = await P.graphic(`Things/Pawn/Humanlike/Heads/${sex}/${sex}_Average_Normal`, 'Graphic_Multi', 'south');
      const hr = await P.graphic('Things/Pawn/Humanlike/Hairs/Mop', 'Graphic_Multi', 'south');
      if (b) P.put(x, b, cx, cy, mesh, mesh, skin, null, false, false);
      if (h) P.put(x, h, cx, cy - ho[1] * 64, mesh, mesh, skin, null, false, false);
      if (hr) P.put(x, hr, cx, cy - ho[1] * 64, mesh, mesh, hair, null, false, false);
    }
  },
});

window.BUILD_CAPS.push(
  { id: 'speciesSetup', g: 'body', special: 'speciesCard', core: ['race'], t: ['Species: no aging, sunlight, cold blood, repair, materials', 'Especie: sin envejecer, luz solar, sangre fría, reparación, materiales'], kinds: ['race'] },
  { id: 'speciesMind', g: 'body', special: 'speciesMind', core: ['race'], t: ['Its mind: thoughts it never has, thoughts of its own, children with other races', 'Su mente: pensamientos que nunca tiene, pensamientos propios, hijos con otras razas'], kinds: ['race'] },
  { id: 'harRestrict', g: 'body', special: 'harRestrict', core: ['race'], t: ['HAR restrictions: what it can wear, use, build, eat, research', 'Restricciones HAR: qué puede llevar, usar, construir, comer, investigar'], kinds: ['race'] },
  { id: 'raceLook', g: 'body', special: 'raceLook', core: ['race'], t: ['🎨 Its look: skin and hair tones, own heads, HAR body and addons', '🎨 Su aspecto: tonos de piel y pelo, cabezas propias, cuerpo HAR y añadidos'], kinds: ['race'] },
);

// a greyscale placeholder picture (south / north / east) so the game finds a texture until you draw your own; the skin
// colour tints it like the game's own heads and bodies
SpeciesUI.placeholder = async (path, shape) => {
  const out = [];
  for (const side of ['south', 'north', 'east']) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#e6e6e6'; x.strokeStyle = '#6e6e6e'; x.lineWidth = 3;
    x.beginPath();
    if (shape === 'head') x.ellipse(side === 'east' ? 70 : 64, 66, side === 'east' ? 20 : 22, 26, 0, 0, Math.PI * 2);
    else x.ellipse(64, 64, 12, 18, 0, 0, Math.PI * 2);
    x.fill(); x.stroke();
    if (shape === 'head' && side !== 'north') { x.fillStyle = '#4a4a4a'; if (side === 'south') { x.fillRect(54, 62, 4, 4); x.fillRect(70, 62, 4, 4); } else x.fillRect(80, 62, 4, 4); }
    const file = `${S.project}\\Textures\\${path.replace(/\//g, '\\')}_${side}.png`;
    await api.writeBase64(file, c.toDataURL('image/png').split(',')[1]);
    out.push(file);
  }
  return out;
};
