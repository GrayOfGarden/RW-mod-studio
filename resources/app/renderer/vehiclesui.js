// VEHICLES AND MACHINES in the builder (runtime: brain/data/studioevents/Vehicles.cs and Machines.cs).
// "＋ Add" -> Vehicles and machines: a car, a motorbike, a bike with a turret, a tank (mortar, 2 crew), a boat, a bicycle,
// a wheelchair, an exoskeleton, extra arms, a jetpack, a machine that makes something with an operator, a stasis capsule
// with a remote robot, a missile console + pad + missile, transport pods, a shuttle (Odyssey).
// Every template draws first pictures (vehicleart.js) and, the first time, the shared defs (layers, a category, jobs,
// work givers: Defs\StudioShared_Vehicles.xml). Their cards: the numbers of the Studio extension, edited in place.
'use strict';

window.BUILD_CATS.push({ id: 'machines', icon: '🚗', t: ['Vehicles and machines', 'Vehículos y máquinas'] });

const VehiclesUI = {
  // the defs every vehicle / helper / machine uses, written once per project
  async ensureShared(P) {
    if (typeof MOUNTS !== 'undefined') await MOUNTS.ensureShared(P);   // the mount jobs and the vehicle areas (also for older projects)
    const f = `${S.project}\\Defs\\StudioShared_Vehicles.xml`;
    if (await api.exists(f)) return f;
    const NS = await StudioEventsUI.namespace();
    const job = (n, cls, rep) => `  <JobDef>\n    <defName>${P}_${n}</defName>\n    <driverClass>${NS}.${cls}</driverClass>\n    <reportString>${rep}</reportString>\n  </JobDef>`;
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>
<!-- Shared by the Studio's vehicles, wearable helpers and machines (written once). -->
<Defs>
  <ApparelLayerDef>
    <defName>${P}_VehicleLayer</defName>
    <label>vehicle</label>
    <drawOrder>2</drawOrder>
  </ApparelLayerDef>
  <ApparelLayerDef>
    <defName>${P}_HelperLayer</defName>
    <label>helper</label>
    <drawOrder>3</drawOrder>
  </ApparelLayerDef>
  <ThingCategoryDef>
    <defName>${P}_Vehicles</defName>
    <label>vehicles and helpers</label>
    <parent>Manufactured</parent>
  </ThingCategoryDef>
${job('VehicleBoard', 'JobDriver_StudioBoard', 'getting in TargetA.')}
${job('VehicleLoad', 'JobDriver_StudioLoadVehicle', 'loading TargetB.')}
${job('DressOther', 'JobDriver_StudioDressOther', 'helping TargetB.')}
${job('OperateMachine', 'JobDriver_StudioOperateMachine', 'operating TargetA.')}
${job('UseConsole', 'JobDriver_StudioUseConsole', 'using TargetA.')}
  <WorkGiverDef>
    <defName>${P}_OperateMachine</defName>
    <label>operate machines</label>
    <giverClass>${NS}.WorkGiver_StudioMachine</giverClass>
    <workType>Mining</workType>
    <verb>operate</verb>
    <gerund>operating</gerund>
    <priorityInType>45</priorityInType>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
  </WorkGiverDef>
  <WorkGiverDef>
    <defName>${P}_RefuelVehicle</defName>
    <label>refuel vehicles</label>
    <giverClass>${NS}.WorkGiver_StudioRefuelVehicle</giverClass>
    <workType>Hauling</workType>
    <verb>refuel</verb>
    <gerund>refueling</gerund>
    <priorityInType>60</priorityInType>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
  </WorkGiverDef>
</Defs>
`);
    return f;
  },

  // ---- a vehicle (worn by its driver) ----
  vehicle(o) {
    const fuel = o.fuel === false ? '' : `
    <comps>
      <li Class="CompProperties_Refuelable">
        <fuelCapacity>${o.fuelCap || 60}</fuelCapacity>
        <fuelFilter>
          <thingDefs />
        </fuelFilter>
        <initialFuelPercent>1</initialFuelPercent>
        <autoRefuelPercent>0.4</autoRefuelPercent>
        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>
        <showFuelGizmo>true</showFuelGizmo>
        <drawOutOfFuelOverlay>false</drawOutOfFuelOverlay>
        <fuelLabel>Fuel</fuelLabel>
        <fuelGizmoLabel>Fuel</fuelGizmoLabel>
      </li>
    </comps>`;
    const ext = Object.entries(o.ext).map(([k, v]) => `        <${k}>${v}</${k}>`).join('\n');
    // S1: what it burns, item by item (Fuel.cs); the game's own fuel filter stays empty
    const src = (o.fuelSources || [{ thing: 'Chemfuel', amount: 1 }]).map(s => `          <li>\n${Object.entries(s).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n')}\n          </li>`).join('\n');
    const fuelExt = o.fuel === false ? '' : `
      <li Class="{NS}.ModExtension_StudioFuel">
        <sources>
${src}
        </sources>
      </li>`;
    return `  <ThingDef ParentName="ApparelNoQualityBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>{NS}.Apparel_StudioVehicle</thingClass>
    <graphicData>
      <texPath>Things/{P}/Vehicles/{N}</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(${o.size}, ${o.size})</drawSize>
      <onGroundRandomRotateAngle>0</onGroundRandomRotateAngle>
    </graphicData>
    <drawerType>RealtimeOnly</drawerType>
    <tickerType>Normal</tickerType>
    <rotatable>true</rotatable>
    <alwaysHaulable>false</alwaysHaulable>
    <designateHaulable>false</designateHaulable>
    <smeltable>false</smeltable>
    <burnableByRecipe>false</burnableByRecipe>
    <techLevel>Industrial</techLevel>
    <thingCategories>
      <li>{P}_Vehicles</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <MarketValue>${o.value}</MarketValue>
      <Mass>${o.mass}</Mass>
      <Flammability>0.4</Flammability>
      <DeteriorationRate>0</DeteriorationRate>
      <Beauty>0</Beauty>
      <EquipDelay>1.5</EquipDelay>
      <WorkToMake>${o.work}</WorkToMake>
    </statBases>
    <costList>
${Object.entries(o.cost).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <apparel>
      <bodyPartGroups>
        <li>Waist</li>
      </bodyPartGroups>
      <layers>
        <li>{P}_VehicleLayer</li>
      </layers>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <careIfDamaged>false</careIfDamaged>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
      <developmentalStageFilter>Adult</developmentalStageFilter>
    </apparel>${fuel}
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioVehicle">
${ext}
      </li>${fuelExt}
    </modExtensions>
  </ThingDef>`;
  },
  // after a vehicle template: the shared defs and its pictures (body + turret)
  afterVehicle(art, color, turret) {
    return async (main, P, N) => {
      await VehiclesUI.ensureShared(P);
      await VehicleArt.make(art, `Things/${P}/Vehicles/${N}`, color, true);
      if (turret) await VehicleArt.make(turret, `Things/${P}/Vehicles/${N}_Turret`, color, false);
    };
  },

  // ---- a wearable helper (wheelchair, exoskeleton, arms) ----
  helper(o) {
    return [`  <ThingDef ParentName="ApparelNoQualityBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>{NS}.Apparel_StudioWearable</thingClass>
    <graphicData>
      <texPath>Things/{P}/Helpers/{N}</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(${o.size}, ${o.size})</drawSize>
      <onGroundRandomRotateAngle>0</onGroundRandomRotateAngle>
    </graphicData>
    <techLevel>Industrial</techLevel>
    <thingCategories>
      <li>{P}_Vehicles</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>150</MaxHitPoints>
      <MarketValue>${o.value}</MarketValue>
      <Mass>${o.mass}</Mass>
      <DeteriorationRate>0.5</DeteriorationRate>
      <EquipDelay>2</EquipDelay>
      <WorkToMake>${o.work}</WorkToMake>
    </statBases>${o.stats ? `
    <equippedStatOffsets>
${Object.entries(o.stats).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </equippedStatOffsets>` : ''}
    <costList>
${Object.entries(o.cost).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <apparel>
      <bodyPartGroups>
        <li>Waist</li>
      </bodyPartGroups>
      <layers>
        <li>{P}_HelperLayer</li>
      </layers>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
    </apparel>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioWearable">
        <hediff>{P}_{N}Boost</hediff>
        <boosts>
${o.boosts.map(([c, add, up]) => `          <li>\n            <capacity>${c}</capacity>\n            <add>${add}</add>\n            <upTo>${up}</upTo>\n          </li>`).join('\n')}
        </boosts>
        <comfort>${o.comfort || 0}</comfort>
        <offToSleep>${!!o.offToSleep}</offToSleep>${o.noChairs ? '\n        <noChairs>true</noChairs>' : ''}${o.standIn ? `
        <standIn>{P}_{N}StandIn</standIn>` : ''}
        <drawTexPath>Things/{P}/Helpers/{N}</drawTexPath>
        <drawSize>${o.size}</drawSize>
        <drawBehind>${o.behind !== false}</drawBehind>
      </li>
    </modExtensions>
  </ThingDef>`, `  <HediffDef>
    <defName>{P}_{N}Boost</defName>
    <label>{L}</label>
    <description>Helped by {L}: ${o.boostText}</description>
    <hediffClass>{NS}.Hediff_StudioBoost</hediffClass>
    <isBad>false</isBad>
    <defaultLabelColor>(0.6, 0.85, 1)</defaultLabelColor>${o.tools ? `
    <comps>
      <li Class="HediffCompProperties_VerbGiver">
        <tools>
${o.tools}
        </tools>
      </li>
    </comps>` : ''}
  </HediffDef>`].concat(o.standIn ? [`  <HediffDef>
    <defName>{P}_{N}StandIn</defName>
    <label>held by {L}</label>
    <labelNoun>a missing limb held by {L}</labelNoun>
    <description>This missing limb is held by {L} while it is worn; without it the limb is missing again.</description>
    <hediffClass>{NS}.Hediff_StudioStandIn</hediffClass>
    <isBad>false</isBad>
    <countsAsAddedPartOrImplant>false</countsAsAddedPartOrImplant>
    <addedPartProps>
      <partEfficiency>0.01</partEfficiency>
      <solid>true</solid>
    </addedPartProps>
  </HediffDef>`] : []);
  },
  afterHelper(art, color) { return async (main, P, N) => { await VehiclesUI.ensureShared(P); await VehicleArt.make(art, `Things/${P}/Helpers/${N}`, color, true); }; },
};

{
  const V = VehiclesUI.vehicle, T = (id, icon, en, es, den, des, label, xml, after) => ({ id, cat: 'machines', icon, t: [en, es], d: [den, des], label, file: 'Vehicles', xml: Array.isArray(xml) ? xml : [xml], after });
  window.BUILD_TEMPLATES.push(
    T('vehicleCar', '🚗', 'Car (drives fast, 1 passenger, chemfuel)', 'Coche (rápido, 1 pasajero, quimiocombustible)',
      'A car the driver wears: fast on roads and fields, a roof that hides the driver, one passenger, takes the hits meant for them, needs fuel (any items, any amount each). Right-click it to drive or get in.',
      'Un coche que el conductor lleva puesto: rápido, un techo que oculta al conductor, un pasajero, recibe los golpes dirigidos a ellos, necesita combustible (cualquier objeto, la cantidad que quieras). Clic derecho para conducirlo o subir.',
      ['amber car', 'coche ámbar'], V({ size: 2.6, hp: 400, value: 1400, mass: 60, work: 20000, cost: { Steel: 150, ComponentIndustrial: 4 }, fuelCap: 60, ext: { speed: 9, seats: 1, rider: 'Hidden', fuelPerCell: 0.04, protect: 0.85, armor: 0.4, enemyChance: 0.15, enemyMinPoints: 300, enemyMaxPerRaid: 2, enemyPassengers: 1, carryMass: 150, ramDamage: 10, lightRadius: 7, hornRadius: 9, canTow: true, towAny: true }, fuelSources: [{ thing: 'Chemfuel', amount: 1 }, { thing: 'WoodLog', amount: 0.3 }] }), VehiclesUI.afterVehicle('car', '#b03a2e')),
    T('vehicleBike', '🏍', 'Motorbike (very fast, the rider shows)', 'Moto (muy rápida, se ve al piloto)',
      'A motorbike: the fastest, the rider sits on it (drawn on top, turned with it), one passenger behind, little protection.',
      'Una moto: la más rápida, el piloto va encima (se dibuja sobre ella, girada con ella), un pasajero detrás, poca protección.',
      ['amber motorbike', 'moto ámbar'], V({ size: 1.6, hp: 180, value: 900, mass: 25, work: 14000, cost: { Steel: 90, ComponentIndustrial: 3 }, fuelCap: 30, ext: { speed: 11, seats: 1, rider: 'OnTop', fuelPerCell: 0.025, protect: 0.25, armor: 0.2, enemyChance: 0.2, enemyMinPoints: 200, enemyMaxPerRaid: 3, carryMass: 30, ramDamage: 5 } }), VehiclesUI.afterVehicle('bike', '#2e5fb0')),
    T('vehicleTurretBike', '🛵', 'Bike with a turret (shoots slowly alone, normally with two)', 'Moto con torreta (dispara lento solo, normal con dos)',
      'A motorbike with a machine gun on the back: the rider alone fires slowly; with a passenger as gunner it fires normally. Both show on it.',
      'Una moto con una ametralladora detrás: el piloto solo dispara despacio; con un pasajero como artillero dispara normal. Ambos se ven encima.',
      ['amber gun bike', 'moto artillada ámbar'], V({ size: 1.8, hp: 220, value: 1600, mass: 35, work: 22000, cost: { Steel: 120, ComponentIndustrial: 5 }, fuelCap: 30, ext: { speed: 9.5, seats: 1, rider: 'OnTop', fuelPerCell: 0.03, protect: 0.3, armor: 0.25, gun: 'Gun_MiniTurret', crewToFire: 2, soloSlower: 2.5, turretTexPath: 'Things/{P}/Vehicles/{N}_Turret', turretSize: 1.1, turretOffset: '(0, 0, -0.35)', enemyChance: 0.1, enemyMinPoints: 600, enemyMaxPerRaid: 1, carryMass: 30, ramDamage: 6 } }), VehiclesUI.afterVehicle('bike', '#4d6b2e', 'turretGun')),
    T('vehicleTank', '🛡', 'Tank (mortar cannon, 2 crew, heavy armour)', 'Tanque (cañón de mortero, 2 tripulantes, blindaje pesado)',
      'A tank: slow and nearly unbreakable. Its cannon fires mortar shells (from its own cargo or the crew\'s pockets) when 2 people are inside; several shell kinds -> pick one when firing; autofire picks at random; the cannon turns like a turret.',
      'Un tanque: lento y casi irrompible. Su cañón dispara proyectiles de mortero (de su carga o de los bolsillos de la tripulación) con 2 personas dentro; varios tipos -> eliges uno al disparar; el disparo automático elige al azar; el cañón gira como una torreta.',
      ['amber tank', 'tanque ámbar'], V({ size: 3.2, hp: 1500, value: 5000, mass: 300, work: 60000, cost: { Steel: 500, Plasteel: 80, ComponentIndustrial: 10 }, fuelCap: 150, ext: { speed: 4, seats: 2, rider: 'Hidden', fuelPerCell: 0.12, protect: 1, armor: 0.75, mortar: true, crewToFire: 2, soloSlower: 0, range: 60, minRange: 8, missRadius: 4, mortarCooldownTicks: 300, turretTexPath: 'Things/{P}/Vehicles/{N}_Turret', turretSize: 2.6, turretTurn: 2, autoUse: false, enemyChance: 0.06, enemyMinPoints: 1500, enemyMaxPerRaid: 1, enemyShells: 12, carryMass: 250, ramDamage: 30 } }), VehiclesUI.afterVehicle('tank', '#5b6b3a', 'turretTank')),
    T('vehicleBoat', '⛵', 'Boat (slow on land, fast on water, sails deep water)', 'Barca (lenta en tierra, rápida en el agua, navega por agua profunda)',
      'A boat: very slow when carried over land, fast on shallow water, and right-click any water ("Sail here") to put it afloat: it sails over water nobody can walk, with its crew inside, and lands at the shore.',
      'Una barca: muy lenta llevada por tierra, rápida en agua poco profunda, y clic derecho en cualquier agua ("Navegar aquí") para echarla al agua: navega por agua que nadie puede cruzar, con su tripulación dentro, y desembarca en la orilla.',
      ['amber boat', 'barca ámbar'], V({ size: 2.4, hp: 300, value: 700, mass: 40, work: 12000, cost: { WoodLog: 120, Steel: 30 }, fuelCap: 40, ext: { boat: true, speed: 1.2, waterSpeed: 10, seats: 3, rider: 'OnTop', fuelPerCell: 0.02, protect: 0.4, armor: 0.2, autoUse: false, carryMass: 150 } }), VehiclesUI.afterVehicle('boat', '#8a5a2b')),
    T('vehicleBicycle', '🚲', 'Bicycle (no fuel, tires the rider)', 'Bicicleta (sin combustible, cansa al ciclista)',
      'A bicycle: 70 % faster than walking, needs no fuel, but the rider gets tired twice as fast while pedalling.',
      'Una bicicleta: un 70 % más rápida que andar, no necesita combustible, pero el ciclista se cansa el doble de rápido al pedalear.',
      ['amber bicycle', 'bicicleta ámbar'], V({ size: 1.4, hp: 80, value: 250, mass: 10, work: 5000, cost: { Steel: 35 }, fuel: false, ext: { speed: 1.7, speedIsFactor: true, seats: 0, rider: 'OnTop', restFactor: 2, protect: 0.1, armor: 0, carryMass: 15 } }), VehiclesUI.afterVehicle('bicycle', '#d0a020')),
    // ---- wearable helpers ----
    T('helperWheelchair', '♿', 'Wheelchair (moving +50 %, up to 80 %)', 'Silla de ruedas (movimiento +50 %, hasta 80 %)',
      'A wheelchair the pawn wears: moving +50 % but never above 80 % (79 % -> 80 %, 5 % -> 55 %); it feels like sitting; at bedtime it stays next to the bed and in the morning they take it again. Right-click a downed patient to put it on them.',
      'Una silla de ruedas que el personaje lleva: movimiento +50 % pero nunca por encima del 80 % (79 % -> 80 %, 5 % -> 55 %); se siente como estar sentado; al dormir se queda junto a la cama y por la mañana la toma otra vez. Clic derecho en un paciente en el suelo para ponérsela.',
      ['amber wheelchair', 'silla de ruedas ámbar'], VehiclesUI.helper({ size: 1.3, value: 300, mass: 12, work: 6000, cost: { Steel: 40, ComponentIndustrial: 1 }, boosts: [['Moving', 0.5, 0.8]], comfort: 0.7, offToSleep: true, noChairs: true, standIn: true, behind: true, boostText: 'moves +50 %, up to 80 %.' }), VehiclesUI.afterHelper('wheelchair', '#3a6ea5')),
    T('helperExo', '🦾', 'Exoskeleton (moving and working +, carries more)', 'Exoesqueleto (más movimiento y trabajo, carga más)',
      'A powered frame worn over the body: moving +30 % up to 130 %, manipulation +20 % up to 120 %, carries 60 kg more, works a little faster.',
      'Un armazón motorizado sobre el cuerpo: movimiento +30 % hasta 130 %, manipulación +20 % hasta 120 %, carga 60 kg más, trabaja algo más rápido.',
      ['amber exoskeleton', 'exoesqueleto ámbar'], VehiclesUI.helper({ size: 1.6, value: 1800, mass: 15, work: 24000, cost: { Plasteel: 60, ComponentIndustrial: 6 }, boosts: [['Moving', 0.3, 1.3], ['Manipulation', 0.2, 1.2]], stats: { CarryingCapacity: 60, WorkSpeedGlobal: 0.1 }, behind: true, boostText: 'stronger and steadier.' }), VehiclesUI.afterHelper('exo', '#a0a8b0')),
    T('helperArms', '🐙', 'Extra arms (four metal arms you put on and take off)', 'Brazos extra (cuatro brazos de metal que te pones y quitas)',
      'Four metal arms on a harness: manipulation +50 % up to 160 % and four heavy melee blows. Drawn behind the pawn.',
      'Cuatro brazos de metal en un arnés: manipulación +50 % hasta 160 % y cuatro golpes cuerpo a cuerpo pesados. Se dibujan detrás del personaje.',
      ['amber arms', 'brazos ámbar'], VehiclesUI.helper({ size: 2.2, value: 2200, mass: 18, work: 28000, cost: { Plasteel: 80, ComponentIndustrial: 8 }, boosts: [['Manipulation', 0.5, 1.6]], behind: true, boostText: 'four more arms.',
        tools: ['arm one', 'arm two', 'arm three', 'arm four'].map(l => `          <li>\n            <label>${l}</label>\n            <capacities>\n              <li>Blunt</li>\n            </capacities>\n            <power>14</power>\n            <cooldownTime>2.2</cooldownTime>\n          </li>`).join('\n') }), VehiclesUI.afterHelper('arms', '#7a7f88')),
  );
}

// ---- jetpack (a jump under the open sky; lands with a stun around) ----
window.BUILD_TEMPLATES.push({ id: 'jetpack', cat: 'machines', icon: '🚀', t: ['Jetpack (jumps where the sky is open)', 'Mochila cohete (salta donde el cielo está abierto)'],
  d: ['A jetpack: jumps up to 20 cells over walls and people, but only under the open sky (no roof at the start, the landing or on the way); landing stuns enemies around. A template for any power that moves you.', 'Una mochila cohete: salta hasta 20 casillas por encima de muros y gente, pero solo bajo el cielo abierto (sin techo al salir, al aterrizar ni en el camino); al aterrizar aturde a los enemigos cercanos. Una plantilla para cualquier poder que te mueva.'],
  label: ['amber jetpack', 'mochila cohete ámbar'], file: 'Vehicles', after: async (main, P, N) => { await VehiclesUI.ensureShared(P); await VehicleArt.make('jetpack', `Things/${P}/Helpers/${N}`, '#b04a2e', false); },
  xml: [`  <ThingDef ParentName="ApparelNoQualityBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <techLevel>Industrial</techLevel>
    <tickerType>Normal</tickerType>
    <graphicData>
      <texPath>Things/{P}/Helpers/{N}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <thingCategories>
      <li>{P}_Vehicles</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>120</MaxHitPoints>
      <MarketValue>900</MarketValue>
      <Mass>3</Mass>
      <EquipDelay>2</EquipDelay>
      <WorkToMake>12000</WorkToMake>
    </statBases>
    <costList>
      <Steel>40</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
      <Chemfuel>50</Chemfuel>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <comps>
      <li Class="CompProperties_ApparelReloadable">
        <maxCharges>5</maxCharges>
        <ammoDef>Chemfuel</ammoDef>
        <ammoCountPerCharge>15</ammoCountPerCharge>
        <baseReloadTicks>60</baseReloadTicks>
        <soundReload>Standard_Reload</soundReload>
        <chargeNoun>jump</chargeNoun>
        <displayGizmoWhileUndrafted>true</displayGizmoWhileUndrafted>
      </li>
    </comps>
    <verbs>
      <li Class="{NS}.VerbProperties_StudioJump">
        <verbClass>{NS}.Verb_StudioJump</verbClass>
        <label>jump</label>
        <violent>false</violent>
        <hasStandardCommand>true</hasStandardCommand>
        <onlyManualCast>true</onlyManualCast>
        <range>20</range>
        <warmupTime>0.5</warmupTime>
        <requireLineOfSight>false</requireLineOfSight>
        <openSky>true</openSky>
        <flyer>{P}_{N}Flyer</flyer>
        <targetParams>
          <canTargetLocations>true</canTargetLocations>
          <canTargetPawns>false</canTargetPawns>
          <canTargetBuildings>false</canTargetBuildings>
        </targetParams>
      </li>
    </verbs>
    <apparel>
      <bodyPartGroups>
        <li>Waist</li>
      </bodyPartGroups>
      <layers>
        <li>Belt</li>
      </layers>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
    </apparel>
  </ThingDef>`, `  <ThingDef ParentName="PawnFlyerBase">
    <defName>{P}_{N}Flyer</defName>
    <label>{L} (flying)</label>
    <thingClass>{NS}.PawnFlyer_StudioJump</thingClass>
    <pawnFlyer>
      <flightDurationMin>0.5</flightDurationMin>
      <flightSpeed>14</flightSpeed>
    </pawnFlyer>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioLanding">
        <radius>2.5</radius>
        <stunTicks>120</stunTicks>
      </li>
    </modExtensions>
  </ThingDef>`] });

// ---- S1: a machine that burns fuel item by item (no power) ----
window.BUILD_TEMPLATES.push({ id: 'machineBurner', cat: 'machines', icon: '🔥', t: ['Machine that burns fuel (any organ by its value, any meat…) + an operator', 'Máquina que quema combustible (cualquier órgano según su valor, cualquier carne…) + un operario'],
  d: ['A furnace machine: no power, it burns fuel while someone works it. 100 % = 340; a full tank lasts 8 hours of work. Fuel: any organ (its value × 0.05: a heart gives more than a kidney), any raw meat (0.5 each), any wood (2 each). Change the lines in its ⛽ card.', 'Una máquina-horno: sin electricidad, quema combustible mientras alguien la trabaja. 100 % = 340; un depósito lleno dura 8 horas de trabajo. Combustible: cualquier órgano (su valor × 0,05: un corazón da más que un riñón), cualquier carne cruda (0,5 cada una), cualquier madera (2 cada una). Cambia las líneas en su tarjeta ⛽.'],
  label: ['amber furnace', 'horno ámbar'], file: 'Machines', after: async (main, P) => VehiclesUI.ensureShared(P),
  xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <graphicClass>Graphic_Multi</graphicClass>
      <texPath>Things/Building/Production/TableSmithingFueled</texPath>
      <drawSize>(3.5,1.5)</drawSize>
    </graphicData>
    <size>(3,1)</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <fillPercent>0.5</fillPercent>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <designationCategory>Production</designationCategory>
    <rotatable>true</rotatable>
    <tickerType>Normal</tickerType>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <minifiedDef>MinifiedThing</minifiedDef>
    <thingCategories>
      <li>BuildingsProduction</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>250</MaxHitPoints>
      <WorkToBuild>4000</WorkToBuild>
      <Mass>40</Mass>
      <Flammability>0.5</Flammability>
    </statBases>
    <costList>
      <Steel>80</Steel>
      <WoodLog>40</WoodLog>
    </costList>
    <comps>
      <li Class="CompProperties_Refuelable">
        <fuelCapacity>340</fuelCapacity>
        <fuelFilter>
          <thingDefs />
        </fuelFilter>
        <initialFuelPercent>0.5</initialFuelPercent>
        <autoRefuelPercent>0.4</autoRefuelPercent>
        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>
        <showFuelGizmo>true</showFuelGizmo>
        <fuelLabel>Fuel</fuelLabel>
        <fuelGizmoLabel>Fuel</fuelGizmoLabel>
      </li>
      <li Class="CompProperties_Flickable" />
      <li Class="{NS}.CompProperties_StudioMachine">
        <product>Steel</product>
        <count>10</count>
        <work>2000</work>
        <skill>Crafting</skill>
        <needsPower>false</needsPower>
      </li>
    </comps>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioFuel">
        <fullHours>8</fullHours>
        <sources>
          <li>
            <category>BodyPartsNatural</category>
            <byValue>true</byValue>
            <multiplier>0.05</multiplier>
          </li>
          <li>
            <category>MeatRaw</category>
            <amount>0.5</amount>
          </li>
          <li>
            <stuff>Woody</stuff>
            <amount>2</amount>
          </li>
        </sources>
      </li>
    </modExtensions>
    <placeWorkers>
      <li>PlaceWorker_PreventInteractionSpotOverlap</li>
    </placeWorkers>
  </ThingDef>`] });

// ---- a machine that makes something with an operator and power ----
window.BUILD_TEMPLATES.push({ id: 'machine', cat: 'machines', icon: '⚙', t: ['Machine that makes something (power + an operator)', 'Máquina que fabrica algo (electricidad + un operario)'],
  d: ['Like the deep drill: while it has power and someone works it, it makes your product (any item, how many, how much work, the skill they learn). Work type: mining.', 'Como el taladro profundo: mientras tiene electricidad y alguien la trabaja, fabrica tu producto (cualquier objeto, cuántos, cuánto trabajo, la habilidad que aprenden). Tipo de trabajo: minería.'],
  label: ['amber extractor', 'extractor ámbar'], file: 'Machines', after: async (main, P) => VehiclesUI.ensureShared(P),
  xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <graphicClass>Graphic_Single</graphicClass>
      <texPath>Things/Building/Production/DeepDrill</texPath>
      <drawSize>(2,2)</drawSize>
      <drawRotated>false</drawRotated>
    </graphicData>
    <size>(1,1)</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <fillPercent>0.5</fillPercent>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <designationCategory>Production</designationCategory>
    <rotatable>true</rotatable>
    <tickerType>Normal</tickerType>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <minifiedDef>MinifiedThing</minifiedDef>
    <thingCategories>
      <li>BuildingsProduction</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>300</MaxHitPoints>
      <WorkToBuild>6000</WorkToBuild>
      <Mass>30</Mass>
      <Flammability>0.5</Flammability>
    </statBases>
    <costList>
      <Steel>100</Steel>
      <ComponentIndustrial>2</ComponentIndustrial>
    </costList>
    <building>
      <uninstallWork>1800</uninstallWork>
      <destroySound>BuildingDestroyed_Metal_Small</destroySound>
    </building>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>300</basePowerConsumption>
      </li>
      <li Class="CompProperties_Flickable" />
      <li Class="{NS}.CompProperties_StudioMachine">
        <product>Steel</product>
        <count>10</count>
        <work>2000</work>
        <skill>Mining</skill>
        <needsPower>true</needsPower>
      </li>
    </comps>
    <placeWorkers>
      <li>PlaceWorker_PreventInteractionSpotOverlap</li>
    </placeWorkers>
  </ThingDef>`] });

// ---- the stasis link: a capsule + a robot body without a mind ----
window.BUILD_TEMPLATES.push({ id: 'linkPod', cat: 'machines', icon: '🛌', t: ['Stasis capsule + remote robot (the pawn moves the robot)', 'Cápsula de estasis + robot remoto (el personaje mueve al robot)'],
  d: ['A capsule: the pawn inside sleeps in stasis and moves a robot that has no mind of its own ("Link a robot"). The robot gets the pawn\'s skills and name; what the robot learns, the pawn learns. Unlinked, the robot lies still. Robot bodies are made at the machining table.', 'Una cápsula: el personaje dentro duerme en estasis y mueve un robot sin mente propia ("Enlazar un robot"). El robot recibe sus habilidades y su nombre; lo que aprende el robot lo aprende el personaje. Sin enlace, el robot se queda quieto. Los cuerpos de robot se hacen en la mesa de maquinaria.'],
  label: ['amber link', 'enlace ámbar'], file: 'Machines', after: async (main, P, N) => { await VehiclesUI.ensureShared(P); await VehicleArt.make('console', `Things/${P}/Machines/${N}RobotBody`, '#3a6ea5', false); },
  xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L} capsule</label>
    <description>{D}</description>
    <thingClass>{NS}.Building_StudioLinkPod</thingClass>
    <containedPawnsSelectable>true</containedPawnsSelectable>
    <drawerType>RealtimeOnly</drawerType>
    <graphicData>
      <texPath>Things/Building/Ship/ShipCryptosleepCasket</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(1, 2)</drawSize>
    </graphicData>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>42</pathCost>
    <fillPercent>0.5</fillPercent>
    <statBases>
      <WorkToBuild>4000</WorkToBuild>
      <MaxHitPoints>250</MaxHitPoints>
      <Flammability>0.5</Flammability>
    </statBases>
    <tickerType>Normal</tickerType>
    <size>(1,2)</size>
    <designationCategory>Misc</designationCategory>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(1,0,0)</interactionCellOffset>
    <defaultPlacingRot>South</defaultPlacingRot>
    <building>
      <ai_chillDestination>false</ai_chillDestination>
      <destroySound>BuildingDestroyed_Metal_Small</destroySound>
    </building>
    <costList>
      <Steel>150</Steel>
      <ComponentIndustrial>6</ComponentIndustrial>
    </costList>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>250</basePowerConsumption>
      </li>
    </comps>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioLinkPod">
        <shock>{P}_{N}Shock</shock>
      </li>
    </modExtensions>
  </ThingDef>`, `  <ThingDef ParentName="Human">
    <defName>{P}_{N}Robot</defName>
    <label>{L} robot</label>
    <description>A body without a mind: it lies still until someone in a {L} capsule moves it.</description>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioRemoteBody">
        <dormant>{P}_{N}Dormant</dormant>
        <linked>{P}_{N}Linked</linked>
      </li>
    </modExtensions>
  </ThingDef>`, `  <PawnKindDef ParentName="BasePlayerPawnKind">
    <defName>{P}_{N}RobotKind</defName>
    <label>{L} robot</label>
    <race>{P}_{N}Robot</race>
    <combatPower>40</combatPower>
    <defaultFactionDef>PlayerColony</defaultFactionDef>
    <initialResistanceRange>13~21</initialResistanceRange>
  </PawnKindDef>`, `  <HediffDef>
    <defName>{P}_{N}Dormant</defName>
    <label>dormant</label>
    <description>Nobody moves this robot: it lies still.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <stages>
      <li>
        <capMods>
          <li>
            <capacity>Consciousness</capacity>
            <setMax>0.1</setMax>
          </li>
        </capMods>
        <hungerRateFactor>0</hungerRateFactor>
        <restFallFactor>0</restFallFactor>
      </li>
    </stages>
  </HediffDef>`, `  <HediffDef>
    <defName>{P}_{N}Linked</defName>
    <label>linked</label>
    <description>Someone in a capsule moves this robot: it shares their mind and feels no hunger or tiredness.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <stages>
      <li>
        <hungerRateFactor>0</hungerRateFactor>
        <restFallFactor>0</restFallFactor>
      </li>
    </stages>
  </HediffDef>`, `  <HediffDef>
    <defName>{P}_{N}Shock</defName>
    <label>link shock</label>
    <description>They felt their robot die.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>true</isBad>
    <stages>
      <li>
        <capMods>
          <li>
            <capacity>Consciousness</capacity>
            <offset>-0.3</offset>
          </li>
        </capMods>
      </li>
    </stages>
    <comps>
      <li Class="HediffCompProperties_Disappears">
        <disappearsAfterTicks>60000</disappearsAfterTicks>
        <showRemainingTime>true</showRemainingTime>
      </li>
    </comps>
  </HediffDef>`, `  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}RobotBody</defName>
    <label>{L} robot body</label>
    <description>A robot body without a mind. Once made it stands up as a robot of the colony, dormant until linked.</description>
    <graphicData>
      <texPath>Things/{P}/Machines/{N}RobotBody</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <tickerType>Rare</tickerType>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>1200</MarketValue>
      <Mass>40</Mass>
      <WorkToMake>20000</WorkToMake>
    </statBases>
    <costList>
      <Steel>150</Steel>
      <ComponentIndustrial>5</ComponentIndustrial>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <thingCategories>
      <li>Manufactured</li>
    </thingCategories>
    <comps>
      <li Class="{NS}.CompProperties_StudioPawnMaker">
        <kind>{P}_{N}RobotKind</kind>
      </li>
    </comps>
  </ThingDef>`] });

// ---- missiles: a console, a pad, the missile, its flight and its impact ----
window.BUILD_TEMPLATES.push({ id: 'missileConsole', cat: 'machines', icon: '🎯', t: ['Ballistic missile (console + launch pad + missile)', 'Misil balístico (consola + plataforma + misil)'],
  d: ['A console and a launch pad: load the pad with a missile (made at the machining table), pick a place on the world map; a colonist works the console and the missile flies there. On a map: a big explosion. On a settlement: it may be destroyed (its faction gets angry).', 'Una consola y una plataforma: carga la plataforma con un misil (se hace en la mesa de maquinaria), elige un lugar en el mapa del mundo; un colono usa la consola y el misil vuela allí. En un mapa: una gran explosión. En un asentamiento: puede quedar destruido (su facción se enfada).'],
  label: ['amber missile', 'misil ámbar'], file: 'Missiles', after: async (main, P, N) => { await VehiclesUI.ensureShared(P); await VehicleArt.make('console', `Things/${P}/Machines/${N}Console`, '#5a5a62', false); await VehicleArt.make('pad', `Things/${P}/Machines/${N}Pad`, '#6a6a6a', false); await VehicleArt.make('missile', `Things/${P}/Machines/${N}Missile`, '#c0392b', false); },
  xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}Console</defName>
    <label>{L} console</label>
    <description>{D}</description>
    <thingClass>{NS}.Building_StudioMissileConsole</thingClass>
    <graphicData>
      <texPath>Things/{P}/Machines/{N}Console</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(2,2)</drawSize>
    </graphicData>
    <size>(2,1)</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <fillPercent>0.4</fillPercent>
    <hasInteractionCell>true</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <designationCategory>Security</designationCategory>
    <tickerType>Normal</tickerType>
    <statBases>
      <MaxHitPoints>250</MaxHitPoints>
      <WorkToBuild>8000</WorkToBuild>
      <Flammability>0.5</Flammability>
    </statBases>
    <costList>
      <Steel>120</Steel>
      <ComponentIndustrial>6</ComponentIndustrial>
    </costList>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>200</basePowerConsumption>
      </li>
    </comps>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioMissile">
        <missile>{P}_{N}Missile</missile>
        <incoming>{P}_{N}Incoming</incoming>
        <flight>{P}_{N}Flight</flight>
        <rangeTiles>60</rangeTiles>
        <destroyChance>0.35</destroyChance>
        <goodwill>-40</goodwill>
      </li>
    </modExtensions>
    <placeWorkers>
      <li>PlaceWorker_PreventInteractionSpotOverlap</li>
    </placeWorkers>
  </ThingDef>`, `  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}Pad</defName>
    <label>{L} launch pad</label>
    <description>A launch pad: haulers load it with one {L}. The console fires it.</description>
    <graphicData>
      <texPath>Things/{P}/Machines/{N}Pad</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(3,3)</drawSize>
    </graphicData>
    <size>(3,3)</size>
    <altitudeLayer>FloorEmplacement</altitudeLayer>
    <passability>Standable</passability>
    <designationCategory>Security</designationCategory>
    <tickerType>Normal</tickerType>
    <statBases>
      <MaxHitPoints>400</MaxHitPoints>
      <WorkToBuild>6000</WorkToBuild>
    </statBases>
    <costList>
      <Steel>150</Steel>
    </costList>
    <comps>
      <li Class="CompProperties_Refuelable">
        <fuelCapacity>1</fuelCapacity>
        <fuelFilter>
          <thingDefs>
            <li>{P}_{N}Missile</li>
          </thingDefs>
        </fuelFilter>
        <initialFuelPercent>0</initialFuelPercent>
        <autoRefuelPercent>0.5</autoRefuelPercent>
        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>
        <showFuelGizmo>true</showFuelGizmo>
        <drawOutOfFuelOverlay>false</drawOutOfFuelOverlay>
        <fuelLabel>Missile</fuelLabel>
        <fuelGizmoLabel>Missile</fuelGizmoLabel>
        <atomicFueling>true</atomicFueling>
      </li>
    </comps>
    <placeWorkers>
      <li>PlaceWorker_NotUnderRoof</li>
    </placeWorkers>
  </ThingDef>`, `  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}Missile</defName>
    <label>{L}</label>
    <description>A ballistic missile. Load it on a {L} launch pad.</description>
    <graphicData>
      <texPath>Things/{P}/Machines/{N}Missile</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>800</MarketValue>
      <Mass>30</Mass>
      <WorkToMake>16000</WorkToMake>
    </statBases>
    <costList>
      <Steel>80</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
      <Chemfuel>60</Chemfuel>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <thingCategories>
      <li>Manufactured</li>
    </thingCategories>
  </ThingDef>`, `  <ThingDef ParentName="MeteoriteIncoming">
    <defName>{P}_{N}Incoming</defName>
    <label>{L} (incoming)</label>
    <size>(1, 1)</size>
    <graphicData>
      <texPath>Things/{P}/Machines/{N}Missile</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <shaderType>Cutout</shaderType>
      <drawSize>(2.5, 2.5)</drawSize>
    </graphicData>
    <skyfaller>
      <explosionRadius>5.9</explosionRadius>
      <explosionDamage>Bomb</explosionDamage>
      <explosionDamageFactor>2</explosionDamageFactor>
      <cameraShake>3</cameraShake>
      <speed>1.6</speed>
    </skyfaller>
  </ThingDef>`, `  <WorldObjectDef>
    <defName>{P}_{N}Flight</defName>
    <label>{L} in flight</label>
    <description>A missile on its way.</description>
    <worldObjectClass>{NS}.WorldObject_StudioMissile</worldObjectClass>
    <texture>World/WorldObjects/TravelingTransportPods</texture>
    <useDynamicDrawer>true</useDynamicDrawer>
    <expandingIcon>true</expandingIcon>
    <expandingIconTexture>World/WorldObjects/Expanding/TravelingTransportPods</expandingIconTexture>
    <expandingIconPriority>70</expandingIconPriority>
    <expandMore>true</expandMore>
    <selectable>false</selectable>
  </WorldObjectDef>`] });

// ---- transport pods and the shuttle: copies of the game's own ----
{
  const C = (id, icon, def, en, es, label, extra) => Object.assign({ id, cat: 'machines', icon, copyOf: 'ThingDef', copyDef: def, t: [en, es], d: [`Starts as a copy of the game's ${def}; change what you like.`, `Empieza como copia de ${def} del juego; cambia lo que quieras.`], label, file: 'Transport', xml: [''] }, extra || {});
  window.BUILD_TEMPLATES.push(
    C('transportPod', '📦', 'TransportPod', 'Transport pod (a copy of the game\'s)', 'Cápsula de transporte (copia de la del juego)', ['amber pod', 'cápsula ámbar']),
    C('podLauncher', '🚀', 'PodLauncher', 'Pod launcher (a copy of the game\'s)', 'Lanzador de cápsulas (copia del juego)', ['amber launcher', 'lanzador ámbar']),
    C('shuttle', '🛸', 'PassengerShuttle', 'Shuttle you fly (needs Odyssey: a copy of its passenger shuttle)', 'Lanzadera que pilotas (necesita Odyssey: copia de su lanzadera de pasajeros)', ['amber shuttle', 'lanzadera ámbar'], {
      // its own ship def, so the shuttle that lands is yours (not the game's)
      after: async (main, P, N) => {
        await Builder.addDefs('Transport', [`  <TransportShipDef MayRequire="Ludeon.RimWorld.Odyssey">
    <defName>${main}_Ship</defName>
    <label>${main}</label>
    <shipThing>${main}</shipThing>
    <arrivingSkyfaller>PassengerShuttleIncoming</arrivingSkyfaller>
    <leavingSkyfaller>PassengerShuttleLeaving</leavingSkyfaller>
    <worldObject>PassengerShuttle</worldObject>
    <playerShuttle>true</playerShuttle>
  </TransportShipDef>`]);
        const n = (Overview.nodes || []).find(x => x.defName === main) || { file: `${S.project}\\Defs\\Transport.xml` };
        try { await FormView.applyToFile(n.file, main, [{ op: 'set', path: 'comps/li[0]/shipDef', value: main + '_Ship' }]); } catch (e) { }
      } }),
  );
}

// ---- the cards: the Studio extension's numbers, edited in place ----
window.BUILD_CAPS.push(
  { id: 'vehMove', g: 'worn', t: ['🚗 The vehicle: speed, seats, rider, protection', '🚗 El vehículo: velocidad, asientos, conductor, protección'], kinds: ['apparel', 'item'], has: 'modExtensions/li[0]/rider',
    f: ['modExtensions/li[0]/speed', 'modExtensions/li[0]/speedIsFactor', 'modExtensions/li[0]/boat', 'modExtensions/li[0]/waterSpeed', 'modExtensions/li[0]/seats', 'modExtensions/li[0]/rider', 'modExtensions/li[0]/showPassengers', 'modExtensions/li[0]/protect', 'modExtensions/li[0]/armor', 'modExtensions/li[0]/restFactor', 'modExtensions/li[0]/outOfFuelSpeed'] },
  { id: 'vehFuel', g: 'worn', special: 'fuelList', t: ['⛽ Its fuel, item by item: any item, "any organ", "any metal"… fixed or by value; use per cell', '⛽ Su combustible, objeto a objeto: cualquiera, "cualquier órgano", "cualquier metal"… fijo o por valor; gasto por casilla'], kinds: ['apparel', 'item'] },
  { id: 'vehTurret', g: 'worn', t: ['🎯 Its turret: gun or mortar, crew, range', '🎯 Su torreta: arma o mortero, tripulación, alcance'], kinds: ['apparel', 'item'], has: 'modExtensions/li[0]/turretTexPath',
    f: ['modExtensions/li[0]/gun', 'modExtensions/li[0]/mortar', 'modExtensions/li[0]/crewToFire', 'modExtensions/li[0]/soloSlower', 'modExtensions/li[0]/range', 'modExtensions/li[0]/minRange', 'modExtensions/li[0]/missRadius', 'modExtensions/li[0]/mortarCooldownTicks', 'modExtensions/li[0]/turretTexPath', 'modExtensions/li[0]/turretSize', 'modExtensions/li[0]/turretTurn', 'modExtensions/li[0]/projectile'] },
  { id: 'helperBoost', g: 'worn', t: ['♿ Helps: capacities raised up to a limit, comfort, off to sleep', '♿ Ayuda: capacidades subidas hasta un límite, comodidad, se quita para dormir'], kinds: ['apparel', 'item'], has: 'modExtensions/li[0]/boosts',
    f: ['modExtensions/li[0]/boosts', 'modExtensions/li[0]/comfort', 'modExtensions/li[0]/offToSleep', 'modExtensions/li[0]/noChairs', 'modExtensions/li[0]/drawTexPath', 'modExtensions/li[0]/drawSize', 'modExtensions/li[0]/drawBehind'] },
  { id: 'jumpPower', g: 'worn', t: ['🚀 The jump: range, open sky, charges', '🚀 El salto: alcance, cielo abierto, cargas'], kinds: ['apparel', 'item'], has: 'verbs/li[0]/openSky',
    f: ['verbs/li[0]/range', 'verbs/li[0]/openSky', 'verbs/li[0]/warmupTime', 'comps/li[0]/maxCharges', 'comps/li[0]/ammoDef', 'comps/li[0]/ammoCountPerCharge'] },
  { id: 'machineMakes', g: 'building', t: ['⚙ It makes: product, how many, work, skill, power', '⚙ Fabrica: producto, cuántos, trabajo, habilidad, electricidad'], kinds: ['building'], has: 'comps/li[2]/product',
    f: ['comps/li[2]/product', 'comps/li[2]/count', 'comps/li[2]/work', 'comps/li[2]/skill', 'comps/li[2]/needsPower', 'comps/li[0]/basePowerConsumption'] },
  { id: 'missileSetup', g: 'building', t: ['🎯 The missile: range, destroy chance, goodwill, how long to launch', '🎯 El misil: alcance, prob. de destruir, buena voluntad, tiempo para lanzar'], kinds: ['building'], has: 'modExtensions/li[0]/rangeTiles',
    f: ['modExtensions/li[0]/rangeTiles', 'modExtensions/li[0]/destroyChance', 'modExtensions/li[0]/goodwill', 'modExtensions/li[0]/useTicks', 'modExtensions/li[0]/missRadius', 'modExtensions/li[0]/missile', 'modExtensions/li[0]/incoming'] },
);
