// The Overview builder's data: what the "Add" menu can make (templates) and the properties a thing can
// have (capabilities). Every template is built from a def of the base game or of the tested sample mod,
// with the fields the game needs already filled in. {P} = the project's defName prefix, {N} = the name
// in CamelCase, {L} = the label, {D} = the description.
'use strict';

window.BUILD_CATS = [
  { id: 'weapons', icon: '⚔', t: ['Weapons', 'Armas'] },
  { id: 'apparel', icon: '👕', t: ['Apparel', 'Ropa'] },
  { id: 'buildings', icon: '🏠', t: ['Buildings', 'Edificios'] },
  { id: 'items', icon: '📦', t: ['Items', 'Objetos'] },
  { id: 'food', icon: '🌾', t: ['Food and plants', 'Comida y plantas'] },
  { id: 'materials', icon: '⛏', t: ['Materials', 'Materiales'] },
  { id: 'health', icon: '❤', t: ['Health and mind', 'Salud y mente'] },
  { id: 'knowledge', icon: '📘', t: ['Knowledge and style', 'Conocimiento y estilo'] },
];

const RECIPE_USERS = (list) => `    <recipeMaker>\n      <recipeUsers>\n${list.map(x => `        <li>${x}</li>`).join('\n')}\n      </recipeUsers>\n    </recipeMaker>`;

window.BUILD_TEMPLATES = [
  // ---- weapons ----
  { id: 'melee', cat: 'weapons', icon: '🗡', t: ['Melee weapon', 'Arma cuerpo a cuerpo'], d: ['A blade made from any metal or wood.', 'Una hoja hecha de cualquier metal o madera.'],
    label: ['sword', 'espada'], file: 'Weapons', xml: [`  <ThingDef ParentName="BaseMeleeWeapon_Sharp_Quality">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponMelee/Gladius</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <techLevel>Medieval</techLevel>
    <costStuffCount>60</costStuffCount>
    <stuffCategories>
      <li>Metallic</li>
      <li>Woody</li>
    </stuffCategories>
    <statBases>
      <WorkToMake>9000</WorkToMake>
      <Mass>1.2</Mass>
    </statBases>
    <tools>
      <li>
        <label>blade</label>
        <capacities>
          <li>Cut</li>
        </capacities>
        <power>17</power>
        <cooldownTime>2.0</cooldownTime>
      </li>
      <li>
        <label>handle</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2.0</cooldownTime>
      </li>
    </tools>
${RECIPE_USERS(['ElectricSmithy', 'FueledSmithy'])}
    <weaponTags>
      <li>MedievalMeleeBasic</li>
    </weaponTags>
  </ThingDef>`] },
  { id: 'ranged', cat: 'weapons', icon: '🔫', t: ['Ranged weapon', 'Arma a distancia'], d: ['A gun and its bullet.', 'Un arma de fuego y su bala.'],
    label: ['rifle', 'rifle'], file: 'Weapons', xml: [`  <ThingDef ParentName="BaseHumanMakeableGun">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponRanged/BoltActionRifle</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <soundInteract>Interact_Rifle</soundInteract>
    <techLevel>Industrial</techLevel>
    <statBases>
      <WorkToMake>15000</WorkToMake>
      <Mass>4</Mass>
      <AccuracyTouch>0.65</AccuracyTouch>
      <AccuracyShort>0.80</AccuracyShort>
      <AccuracyMedium>0.90</AccuracyMedium>
      <AccuracyLong>0.80</AccuracyLong>
      <RangedWeapon_Cooldown>1.7</RangedWeapon_Cooldown>
    </statBases>
    <costList>
      <Steel>60</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
    </costList>
    <recipeMaker>
      <researchPrerequisite>Gunsmithing</researchPrerequisite>
      <skillRequirements>
        <Crafting>4</Crafting>
      </skillRequirements>
    </recipeMaker>
    <weaponTags>
      <li>SimpleGun</li>
    </weaponTags>
    <verbs>
      <li>
        <verbClass>Verb_Shoot</verbClass>
        <hasStandardCommand>true</hasStandardCommand>
        <defaultProjectile>{P}_Bullet_{N}</defaultProjectile>
        <warmupTime>1.5</warmupTime>
        <range>36.9</range>
        <soundCast>Shot_BoltActionRifle</soundCast>
        <soundCastTail>GunTail_Medium</soundCastTail>
        <muzzleFlashScale>9</muzzleFlashScale>
      </li>
    </verbs>
    <tools>
      <li>
        <label>stock</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2</cooldownTime>
      </li>
    </tools>
  </ThingDef>`, `  <ThingDef ParentName="BaseBullet">
    <defName>{P}_Bullet_{N}</defName>
    <label>{L} bullet</label>
    <graphicData>
      <texPath>Things/Projectile/Bullet_Small</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <projectile>
      <damageDef>Bullet</damageDef>
      <damageAmountBase>18</damageAmountBase>
      <stoppingPower>1.5</stoppingPower>
      <speed>70</speed>
    </projectile>
  </ThingDef>`] },
  // ---- apparel ----
  { id: 'clothing', cat: 'apparel', icon: '👕', t: ['Clothing', 'Prenda'], d: ['A shirt made from fabric or leather.', 'Una camisa de tela o cuero.'],
    label: ['tunic', 'túnica'], file: 'Apparel', xml: [`  <ThingDef ParentName="ApparelMakeableBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/ShirtBasic/ShirtBasic</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <costStuffCount>40</costStuffCount>
    <stuffCategories>
      <li>Fabric</li>
      <li>Leathery</li>
    </stuffCategories>
    <statBases>
      <WorkToMake>2700</WorkToMake>
      <Mass>0.3</Mass>
      <StuffEffectMultiplierArmor>0.2</StuffEffectMultiplierArmor>
      <StuffEffectMultiplierInsulation_Cold>0.3</StuffEffectMultiplierInsulation_Cold>
      <StuffEffectMultiplierInsulation_Heat>0.3</StuffEffectMultiplierInsulation_Heat>
      <EquipDelay>1.5</EquipDelay>
    </statBases>
    <thingCategories>
      <li>ApparelMisc</li>
    </thingCategories>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
        <li>Shoulders</li>
        <li>Arms</li>
      </bodyPartGroups>
      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/ShirtBasic/ShirtBasic</wornGraphicPath>
      <layers>
        <li>OnSkin</li>
      </layers>
      <tags>
        <li>IndustrialBasic</li>
      </tags>
    </apparel>
${RECIPE_USERS(['ElectricTailoringBench', 'HandTailoringBench'])}
  </ThingDef>`] },
  { id: 'armor', cat: 'apparel', icon: '🛡', t: ['Armor', 'Armadura'], d: ['A vest of steel plates over cloth.', 'Un chaleco de placas de acero sobre tela.'],
    label: ['plate vest', 'chaleco de placas'], file: 'Apparel', xml: [`  <ThingDef ParentName="ApparelMakeableBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/FlakVest/FlakVest</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <costList>
      <Steel>60</Steel>
      <Cloth>30</Cloth>
    </costList>
    <statBases>
      <WorkToMake>9000</WorkToMake>
      <MaxHitPoints>200</MaxHitPoints>
      <Mass>4</Mass>
      <Flammability>0.4</Flammability>
      <ArmorRating_Sharp>0.6</ArmorRating_Sharp>
      <ArmorRating_Blunt>0.2</ArmorRating_Blunt>
      <ArmorRating_Heat>0.2</ArmorRating_Heat>
      <Insulation_Cold>2</Insulation_Cold>
      <EquipDelay>3</EquipDelay>
    </statBases>
    <thingCategories>
      <li>ApparelArmor</li>
    </thingCategories>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
      </bodyPartGroups>
      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/FlakVest/FlakVest</wornGraphicPath>
      <layers>
        <li>Middle</li>
      </layers>
      <tags>
        <li>IndustrialMilitaryBasic</li>
      </tags>
    </apparel>
${RECIPE_USERS(['ElectricSmithy', 'FueledSmithy'])}
  </ThingDef>`] },
  { id: 'hat', cat: 'apparel', icon: '🎩', t: ['Hat', 'Sombrero'], d: ['Something worn on the head.', 'Algo que se lleva en la cabeza.'],
    label: ['hood', 'capucha'], file: 'Apparel', xml: [`  <ThingDef ParentName="HatMakeableBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/CowboyHat/CowboyHat</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <costStuffCount>25</costStuffCount>
    <stuffCategories>
      <li>Fabric</li>
      <li>Leathery</li>
    </stuffCategories>
    <statBases>
      <WorkToMake>1800</WorkToMake>
      <Mass>0.2</Mass>
      <StuffEffectMultiplierArmor>0.2</StuffEffectMultiplierArmor>
      <StuffEffectMultiplierInsulation_Cold>0.1</StuffEffectMultiplierInsulation_Cold>
      <StuffEffectMultiplierInsulation_Heat>0.5</StuffEffectMultiplierInsulation_Heat>
      <EquipDelay>0.8</EquipDelay>
    </statBases>
    <apparel>
      <bodyPartGroups>
        <li>UpperHead</li>
      </bodyPartGroups>
      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/CowboyHat/CowboyHat</wornGraphicPath>
      <layers>
        <li>Overhead</li>
      </layers>
      <tags>
        <li>IndustrialBasic</li>
      </tags>
    </apparel>
${RECIPE_USERS(['ElectricTailoringBench', 'HandTailoringBench'])}
  </ThingDef>`] },
  // ---- buildings ----
  { id: 'furniture', cat: 'buildings', icon: '🪑', t: ['Furniture (seat)', 'Mueble (asiento)'], d: ['Something to sit on.', 'Algo donde sentarse.'],
    label: ['bench', 'banco'], file: 'Buildings', xml: [`  <ThingDef ParentName="FurnitureWithQualityBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Building/Furniture/Stool</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(1,1)</drawSize>
    </graphicData>
    <altitudeLayer>Building</altitudeLayer>
    <costStuffCount>25</costStuffCount>
    <stuffCategories>
      <li>Metallic</li>
      <li>Woody</li>
      <li>Stony</li>
    </stuffCategories>
    <statBases>
      <MaxHitPoints>60</MaxHitPoints>
      <WorkToBuild>700</WorkToBuild>
      <Mass>3</Mass>
      <Flammability>1.0</Flammability>
      <Beauty>0</Beauty>
      <Comfort>0.4</Comfort>
    </statBases>
    <building>
      <isSittable>true</isSittable>
    </building>
    <size>(1,1)</size>
    <passability>PassThroughOnly</passability>
    <pathCost>30</pathCost>
    <designationCategory>Furniture</designationCategory>
    <rotatable>true</rotatable>
    <canOverlapZones>false</canOverlapZones>
  </ThingDef>`] },
  { id: 'workshop', cat: 'buildings', icon: '🔨', t: ['Workshop (workbench)', 'Taller (mesa de trabajo)'], d: ['A bench where things are made with bills.', 'Una mesa donde se fabrican cosas con encargos.'],
    label: ['carving bench', 'mesa de tallado'], file: 'Buildings', xml: [`  <ThingDef ParentName="BenchBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>Building_WorkTable</thingClass>
    <graphicData>
      <texPath>Things/Building/Production/TableSculpting</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <shaderType>CutoutComplex</shaderType>
      <drawSize>(3.5,1.5)</drawSize>
    </graphicData>
    <costList>
      <Steel>50</Steel>
    </costList>
    <stuffCategories>
      <li>Metallic</li>
      <li>Woody</li>
    </stuffCategories>
    <costStuffCount>75</costStuffCount>
    <altitudeLayer>Building</altitudeLayer>
    <fillPercent>0.5</fillPercent>
    <useHitPoints>True</useHitPoints>
    <statBases>
      <WorkToBuild>2500</WorkToBuild>
      <MaxHitPoints>180</MaxHitPoints>
      <Flammability>1.0</Flammability>
      <Cleanliness>-5</Cleanliness>
    </statBases>
    <size>(3,1)</size>
    <designationCategory>Production</designationCategory>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <hasInteractionCell>True</hasInteractionCell>
    <interactionCellOffset>(0,0,-1)</interactionCellOffset>
    <surfaceType>Item</surfaceType>
    <inspectorTabs>
      <li>ITab_Bills</li>
    </inspectorTabs>
    <building>
      <spawnedConceptLearnOpportunity>BillsTab</spawnedConceptLearnOpportunity>
      <workTableRoomRole>Workshop</workTableRoomRole>
      <workTableNotInRoomRoleFactor>0.8</workTableNotInRoomRoleFactor>
    </building>
    <placeWorkers>
      <li>PlaceWorker_PreventInteractionSpotOverlap</li>
    </placeWorkers>
  </ThingDef>`] },
  { id: 'lamp', cat: 'buildings', icon: '💡', t: ['Lamp', 'Lámpara'], d: ['A light that needs power.', 'Una luz que necesita electricidad.'],
    label: ['wall lamp', 'lámpara de pared'], file: 'Buildings', xml: [`  <ThingDef ParentName="LampBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Building/Furniture/LampStanding</texPath>
    </graphicData>
    <costList>
      <Steel>20</Steel>
    </costList>
    <statBases>
      <Mass>4</Mass>
    </statBases>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>30</basePowerConsumption>
      </li>
      <li Class="CompProperties_Glower">
        <glowRadius>12</glowRadius>
        <glowColor>(214,148,94,0)</glowColor>
      </li>
    </comps>
  </ThingDef>`] },
  // ---- items ----
  { id: 'resource', cat: 'items', icon: '📦', t: ['Resource item', 'Recurso'], d: ['A plain item that piles up, for trading or making things.', 'Un objeto que se apila, para comerciar o fabricar.'],
    label: ['copper wire', 'cable de cobre'], file: 'Items', xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/Steel</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <color>(184,115,51)</color>
    </graphicData>
    <statBases>
      <MarketValue>3</MarketValue>
      <Mass>0.2</Mass>
    </statBases>
    <thingCategories>
      <li>Manufactured</li>
    </thingCategories>
  </ThingDef>`] },
  { id: 'medicine', cat: 'items', icon: '✚', t: ['Medicine', 'Medicina'], d: ['Used by doctors to tend wounds and illness.', 'La usan los médicos para tratar heridas y enfermedades.'],
    label: ['herb pack', 'paquete de hierbas'], file: 'Items', xml: [`  <ThingDef ParentName="MedicineBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/Medicine/MedicineHerbal</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
    </graphicData>
    <statBases>
      <MarketValue>14</MarketValue>
      <Mass>0.5</Mass>
      <MedicalPotency>0.8</MedicalPotency>
      <MedicalQualityMax>0.9</MedicalQualityMax>
      <WorkToMake>500</WorkToMake>
    </statBases>
    <costList>
      <MedicineHerbal>1</MedicineHerbal>
      <Cloth>3</Cloth>
    </costList>
${RECIPE_USERS(['DrugLab'])}
  </ThingDef>`] },
  { id: 'drug', cat: 'items', icon: '🧪', t: ['Drug', 'Droga'], d: ['A drug and the effect it gives (a hediff).', 'Una droga y el efecto que da (un hediff).'],
    label: ['bitter tonic', 'tónico amargo'], file: 'Items', xml: [`  <ThingDef ParentName="MakeableDrugBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Drug/Beer</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
    </graphicData>
    <statBases>
      <MarketValue>9</MarketValue>
      <Mass>0.1</Mass>
      <WorkToMake>400</WorkToMake>
    </statBases>
    <costList>
      <PsychoidLeaves>2</PsychoidLeaves>
    </costList>
    <ingestible>
      <foodType>Fluid, Processed</foodType>
      <drugCategory>Social</drugCategory>
      <joyKind>Chemical</joyKind>
      <joy>0.2</joy>
      <outcomeDoers>
        <li Class="IngestionOutcomeDoer_GiveHediff">
          <hediffDef>{P}_{N}High</hediffDef>
          <severity>0.5</severity>
        </li>
      </outcomeDoers>
    </ingestible>
    <comps>
      <li Class="CompProperties_Drug">
        <listOrder>1000</listOrder>
      </li>
    </comps>
${RECIPE_USERS(['DrugLab', 'CraftingSpot'])}
  </ThingDef>`, `  <HediffDef>
    <defName>{P}_{N}High</defName>
    <label>{L} effect</label>
    <description>Feeling the {L}.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.6, 0.9, 0.7)</defaultLabelColor>
    <scenarioCanAdd>true</scenarioCanAdd>
    <maxSeverity>1.0</maxSeverity>
    <isBad>false</isBad>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>-3</severityPerDay>
      </li>
    </comps>
    <stages>
      <li>
        <statOffsets>
          <MentalBreakThreshold>-0.04</MentalBreakThreshold>
        </statOffsets>
      </li>
    </stages>
  </HediffDef>`] },
  // ---- food and plants ----
  { id: 'rawfood', cat: 'food', icon: '🥕', t: ['Raw food (ingredient)', 'Comida cruda (ingrediente)'], d: ['Edible raw, better cooked. It rots.', 'Se come cruda, mejor cocinada. Se pudre.'],
    label: ['beets', 'remolachas'], file: 'Food', xml: [`  <ThingDef ParentName="PlantFoodRawBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/PlantFoodRaw/Potatoes</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <statBases>
      <MarketValue>1.1</MarketValue>
      <Nutrition>0.05</Nutrition>
    </statBases>
    <comps>
      <li Class="CompProperties_Rottable">
        <daysToRotStart>30</daysToRotStart>
        <rotDestroys>true</rotDestroys>
      </li>
    </comps>
    <ingestible>
      <foodType>VegetableOrFruit</foodType>
    </ingestible>
  </ThingDef>`] },
  { id: 'meal', cat: 'food', icon: '🍲', t: ['Cooked meal (and its recipe)', 'Comida cocinada (y su receta)'], d: ['A meal cooked at a stove from raw food.', 'Una comida cocinada en un fogón con comida cruda.'],
    label: ['stew', 'guiso'], file: 'Food', xml: [`  <ThingDef ParentName="MealCooked">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Meal/Simple</texPath>
      <graphicClass>Graphic_MealVariants</graphicClass>
    </graphicData>
    <statBases>
      <MarketValue>16</MarketValue>
      <Nutrition>0.9</Nutrition>
    </statBases>
    <ingestible>
      <preferability>MealSimple</preferability>
    </ingestible>
  </ThingDef>`, `  <RecipeDef ParentName="CookMealBase">
    <defName>{P}_Cook{N}</defName>
    <label>cook {L}</label>
    <description>Cook {L}.</description>
    <jobString>Cooking {L}.</jobString>
    <workAmount>300</workAmount>
    <ingredients>
      <li>
        <filter>
          <categories>
            <li>FoodRaw</li>
          </categories>
        </filter>
        <count>0.5</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <categories>
        <li>FoodRaw</li>
      </categories>
    </fixedIngredientFilter>
    <products>
      <{P}_{N}>1</{P}_{N}>
    </products>
    <recipeUsers>
      <li>ElectricStove</li>
      <li>FueledStove</li>
      <li>Campfire</li>
    </recipeUsers>
  </RecipeDef>`] },
  { id: 'crop', cat: 'food', icon: '🌱', t: ['Crop (and what it gives)', 'Cultivo (y lo que da)'], d: ['A plant you sow, and the raw food it gives.', 'Una planta que se siembra, y la comida cruda que da.'],
    label: ['beet', 'remolacha'], file: 'Plants', xml: [`  <ThingDef ParentName="PlantBase">
    <defName>{P}_Plant_{N}</defName>
    <label>{L} plant</label>
    <description>{D}</description>
    <statBases>
      <MaxHitPoints>85</MaxHitPoints>
      <Nutrition>0.18</Nutrition>
    </statBases>
    <graphicData>
      <texPath>Things/Plant/PotatoPlant</texPath>
      <graphicClass>Graphic_Random</graphicClass>
    </graphicData>
    <selectable>true</selectable>
    <pathCost>14</pathCost>
    <plant>
      <dieIfLeafless>true</dieIfLeafless>
      <harvestTag>Standard</harvestTag>
      <harvestedThingDef>{P}_{N}</harvestedThingDef>
      <harvestYield>10</harvestYield>
      <sowTags>
        <li>Ground</li>
        <li>Hydroponic</li>
      </sowTags>
      <topWindExposure>0.1</topWindExposure>
      <growDays>5</growDays>
      <fertilityMin>0.3</fertilityMin>
      <fertilitySensitivity>0.5</fertilitySensitivity>
      <immatureGraphicPath>Things/Plant/PotatoPlant_Immature</immatureGraphicPath>
      <purpose>Food</purpose>
    </plant>
  </ThingDef>`, `  <ThingDef ParentName="PlantFoodRawBase">
    <defName>{P}_{N}</defName>
    <label>{L}s</label>
    <description>Harvested {L}s.</description>
    <graphicData>
      <texPath>Things/Item/Resource/PlantFoodRaw/Potatoes</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <statBases>
      <MarketValue>1.1</MarketValue>
      <Nutrition>0.05</Nutrition>
    </statBases>
    <comps>
      <li Class="CompProperties_Rottable">
        <daysToRotStart>30</daysToRotStart>
        <rotDestroys>true</rotDestroys>
      </li>
    </comps>
    <ingestible>
      <foodType>VegetableOrFruit</foodType>
    </ingestible>
  </ThingDef>`] },
  // ---- materials ----
  { id: 'metal', cat: 'materials', icon: '⛏', t: ['Metal (mined)', 'Metal (de mina)'], d: ['A metal to build and make things from, and the rock it is mined from.', 'Un metal para construir y fabricar, y la roca de la que se saca.'],
    label: ['bronze', 'bronce'], file: 'Materials', xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/Steel</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <color>(176,141,87)</color>
    </graphicData>
    <soundInteract>Metal_Drop</soundInteract>
    <soundDrop>Metal_Drop</soundDrop>
    <statBases>
      <MarketValue>2.5</MarketValue>
      <Mass>0.5</Mass>
      <StuffPower_Armor_Sharp>0.8</StuffPower_Armor_Sharp>
      <StuffPower_Armor_Blunt>0.4</StuffPower_Armor_Blunt>
      <StuffPower_Armor_Heat>0.5</StuffPower_Armor_Heat>
      <StuffPower_Insulation_Cold>3</StuffPower_Insulation_Cold>
      <StuffPower_Insulation_Heat>0</StuffPower_Insulation_Heat>
      <SharpDamageMultiplier>0.9</SharpDamageMultiplier>
      <BluntDamageMultiplier>1</BluntDamageMultiplier>
    </statBases>
    <useHitPoints>false</useHitPoints>
    <healthAffectsPrice>false</healthAffectsPrice>
    <thingCategories>
      <li>ResourcesRaw</li>
    </thingCategories>
    <burnableByRecipe>false</burnableByRecipe>
    <smeltable>true</smeltable>
    <stuffProps>
      <categories>
        <li>Metallic</li>
      </categories>
      <appearance>Metal</appearance>
      <commonality>0.5</commonality>
      <constructEffect>ConstructMetal</constructEffect>
      <color>(176,141,87)</color>
      <soundImpactBullet>BulletImpact_Metal</soundImpactBullet>
      <soundMeleeHitSharp>MeleeHit_Metal_Sharp</soundMeleeHitSharp>
      <soundMeleeHitBlunt>MeleeHit_Metal_Blunt</soundMeleeHitBlunt>
      <statFactors>
        <MaxHitPoints>1</MaxHitPoints>
        <Beauty>1.2</Beauty>
        <Flammability>0.4</Flammability>
      </statFactors>
      <canSuggestUseDefaultStuff>true</canSuggestUseDefaultStuff>
    </stuffProps>
  </ThingDef>`, `  <ThingDef ParentName="RockBase">
    <defName>{P}_Mineable{N}</defName>
    <label>{L} ore</label>
    <description>Rock with veins of {L}.</description>
    <graphicData>
      <texPath>Things/Building/Linked/RockFlecked_Atlas</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <shaderType>CutoutComplex</shaderType>
      <color>(114,92,83)</color>
      <colorTwo>(176,141,87)</colorTwo>
    </graphicData>
    <statBases>
      <MaxHitPoints>1500</MaxHitPoints>
    </statBases>
    <building>
      <isResourceRock>true</isResourceRock>
      <mineableThing>{P}_{N}</mineableThing>
      <mineableYield>35</mineableYield>
      <mineableScatterCommonality>0.6</mineableScatterCommonality>
      <mineableScatterLumpSizeRange>15~30</mineableScatterLumpSizeRange>
      <veinMineable>true</veinMineable>
    </building>
  </ThingDef>`] },
  { id: 'fabric', cat: 'materials', icon: '🧵', t: ['Fabric', 'Tela'], d: ['A cloth for clothes and furniture.', 'Una tela para ropa y muebles.'],
    label: ['linen', 'lino'], file: 'Materials', xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/Cloth</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <color>(214,200,170)</color>
    </graphicData>
    <statBases>
      <StuffPower_Armor_Sharp>0.3</StuffPower_Armor_Sharp>
      <StuffPower_Armor_Blunt>0</StuffPower_Armor_Blunt>
      <StuffPower_Armor_Heat>0.15</StuffPower_Armor_Heat>
      <StuffPower_Insulation_Cold>14</StuffPower_Insulation_Cold>
      <StuffPower_Insulation_Heat>20</StuffPower_Insulation_Heat>
      <MaxHitPoints>80</MaxHitPoints>
      <MarketValue>1.8</MarketValue>
      <Mass>0.025</Mass>
      <Flammability>1.2</Flammability>
      <DeteriorationRate>4</DeteriorationRate>
    </statBases>
    <burnableByRecipe>true</burnableByRecipe>
    <healthAffectsPrice>false</healthAffectsPrice>
    <stuffProps>
      <statFactors>
        <Flammability>1.2</Flammability>
        <Beauty>1</Beauty>
      </statFactors>
      <categories>
        <li>Fabric</li>
      </categories>
      <color>(214,200,170)</color>
      <commonality>0.5</commonality>
      <canSuggestUseDefaultStuff>true</canSuggestUseDefaultStuff>
    </stuffProps>
    <thingCategories>
      <li>Textiles</li>
    </thingCategories>
  </ThingDef>`] },
  { id: 'leather', cat: 'materials', icon: '🐄', t: ['Leather', 'Cuero'], d: ['A leather (add where it comes from: butchering).', 'Un cuero (añade de dónde sale: carnicería).'],
    label: ['scaled leather', 'cuero escamado'], file: 'Materials', xml: [`  <ThingDef ParentName="LeatherBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <color>(96,120,88)</color>
    </graphicData>
    <statBases>
      <MarketValue>2.6</MarketValue>
      <StuffPower_Armor_Sharp>0.95</StuffPower_Armor_Sharp>
      <StuffPower_Insulation_Cold>12</StuffPower_Insulation_Cold>
    </statBases>
    <stuffProps>
      <color>(96,120,88)</color>
      <commonality>0.05</commonality>
    </stuffProps>
  </ThingDef>`] },
  { id: 'wood', cat: 'materials', icon: '🌲', t: ['Wood', 'Madera'], d: ['A wood for building and furniture.', 'Una madera para construir y hacer muebles.'],
    label: ['ironwood', 'madera de hierro'], file: 'Materials', xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/WoodLog</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <color>(120,90,70)</color>
    </graphicData>
    <soundInteract>Wood_Drop</soundInteract>
    <soundDrop>Wood_Drop</soundDrop>
    <statBases>
      <MarketValue>1.6</MarketValue>
      <MaxHitPoints>170</MaxHitPoints>
      <Mass>0.5</Mass>
      <Flammability>0.8</Flammability>
      <DeteriorationRate>0.5</DeteriorationRate>
      <StuffPower_Armor_Sharp>0.6</StuffPower_Armor_Sharp>
      <StuffPower_Armor_Blunt>0.6</StuffPower_Armor_Blunt>
      <StuffPower_Armor_Heat>0.4</StuffPower_Armor_Heat>
      <StuffPower_Insulation_Cold>8</StuffPower_Insulation_Cold>
      <StuffPower_Insulation_Heat>4</StuffPower_Insulation_Heat>
      <SharpDamageMultiplier>0.45</SharpDamageMultiplier>
      <BluntDamageMultiplier>0.95</BluntDamageMultiplier>
    </statBases>
    <burnableByRecipe>true</burnableByRecipe>
    <healthAffectsPrice>false</healthAffectsPrice>
    <stuffProps>
      <stuffAdjective>{L}</stuffAdjective>
      <categories>
        <li>Woody</li>
      </categories>
      <commonality>0.5</commonality>
      <color>(120,90,70)</color>
      <constructEffect>ConstructWood</constructEffect>
      <appearance>Planks</appearance>
      <soundImpactBullet>BulletImpact_Wood</soundImpactBullet>
      <soundMeleeHitSharp>MeleeHit_Wood</soundMeleeHitSharp>
      <soundMeleeHitBlunt>MeleeHit_Wood</soundMeleeHitBlunt>
      <statFactors>
        <MaxHitPoints>0.75</MaxHitPoints>
        <Beauty>1.1</Beauty>
        <Flammability>0.8</Flammability>
        <WorkToMake>0.8</WorkToMake>
        <WorkToBuild>0.8</WorkToBuild>
      </statFactors>
      <canSuggestUseDefaultStuff>true</canSuggestUseDefaultStuff>
    </stuffProps>
    <thingCategories>
      <li>ResourcesRaw</li>
    </thingCategories>
  </ThingDef>`] },
  { id: 'mineral', cat: 'materials', icon: '💎', t: ['Mineral (mined resource)', 'Mineral (recurso de mina)'], d: ['A resource that is not a building material, and the rock it is mined from.', 'Un recurso que no es material de construcción, y la roca de la que se saca.'],
    label: ['salt crystals', 'cristales de sal'], file: 'Materials', xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Resource/Steel</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <color>(230,230,235)</color>
    </graphicData>
    <statBases>
      <MarketValue>2</MarketValue>
      <Mass>0.4</Mass>
    </statBases>
    <thingCategories>
      <li>ResourcesRaw</li>
    </thingCategories>
  </ThingDef>`, `  <ThingDef ParentName="RockBase">
    <defName>{P}_Mineable{N}</defName>
    <label>{L} deposit</label>
    <description>Rock rich in {L}.</description>
    <graphicData>
      <texPath>Things/Building/Linked/RockFlecked_Atlas</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <shaderType>CutoutComplex</shaderType>
      <color>(114,92,83)</color>
      <colorTwo>(230,230,235)</colorTwo>
    </graphicData>
    <statBases>
      <MaxHitPoints>1500</MaxHitPoints>
    </statBases>
    <building>
      <isResourceRock>true</isResourceRock>
      <mineableThing>{P}_{N}</mineableThing>
      <mineableYield>30</mineableYield>
      <mineableScatterCommonality>0.5</mineableScatterCommonality>
      <mineableScatterLumpSizeRange>10~20</mineableScatterLumpSizeRange>
      <veinMineable>true</veinMineable>
    </building>
  </ThingDef>`] },
  // ---- health and mind ----
  { id: 'hediff', cat: 'health', icon: '❤', t: ['Hediff (health condition)', 'Hediff (estado de salud)'], d: ['A condition on a pawn: an effect, an illness, a buff.', 'Un estado en un personaje: un efecto, una enfermedad, una mejora.'],
    label: ['dizziness', 'mareo'], file: 'Health', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.9, 0.8, 0.5)</defaultLabelColor>
    <initialSeverity>0.5</initialSeverity>
    <maxSeverity>1.0</maxSeverity>
    <isBad>true</isBad>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>-0.5</severityPerDay>
      </li>
    </comps>
    <stages>
      <li>
        <capMods>
          <li>
            <capacity>Moving</capacity>
            <offset>-0.1</offset>
          </li>
        </capMods>
      </li>
    </stages>
  </HediffDef>`] },
  { id: 'thought', cat: 'health', icon: '💭', t: ['Thought (memory)', 'Pensamiento (recuerdo)'], d: ['A mood change that lasts some days.', 'Un cambio de ánimo que dura unos días.'],
    label: ['ate something odd', 'comió algo raro'], file: 'Thoughts', xml: [`  <ThoughtDef>
    <defName>{P}_{N}</defName>
    <durationDays>1</durationDays>
    <stackLimit>1</stackLimit>
    <stages>
      <li>
        <label>{L}</label>
        <description>{D}</description>
        <baseMoodEffect>3</baseMoodEffect>
      </li>
    </stages>
  </ThoughtDef>`] },
  // ---- knowledge and style ----
  { id: 'research', cat: 'knowledge', icon: '📘', t: ['Research project', 'Proyecto de investigación'], d: ['Something to research before it can be made.', 'Algo que investigar antes de poder fabricarlo.'],
    label: ['metallurgy', 'metalurgia'], file: 'Research', xml: [`  <ResearchProjectDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <baseCost>800</baseCost>
    <techLevel>Medieval</techLevel>
    <prerequisites>
      <li>Smithing</li>
    </prerequisites>
    <researchViewX>6</researchViewX>
    <researchViewY>0</researchViewY>
  </ResearchProjectDef>`] },
  { id: 'recipe', cat: 'knowledge', icon: '📜', t: ['Recipe (bill)', 'Receta (encargo)'], d: ['Make one thing from others at a workbench.', 'Hacer una cosa con otras en una mesa de trabajo.'],
    label: ['make components', 'hacer componentes'], file: 'Recipes', xml: [`  <RecipeDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <jobString>Working: {L}.</jobString>
    <workAmount>2000</workAmount>
    <workSpeedStat>GeneralLaborSpeed</workSpeedStat>
    <workSkill>Crafting</workSkill>
    <effectWorking>Smith</effectWorking>
    <soundWorking>Recipe_Smith</soundWorking>
    <ingredients>
      <li>
        <filter>
          <thingDefs>
            <li>Steel</li>
          </thingDefs>
        </filter>
        <count>20</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <thingDefs>
        <li>Steel</li>
      </thingDefs>
    </fixedIngredientFilter>
    <products>
      <ComponentIndustrial>1</ComponentIndustrial>
    </products>
    <recipeUsers>
      <li>FueledSmithy</li>
      <li>ElectricSmithy</li>
    </recipeUsers>
  </RecipeDef>`] },
  { id: 'hair', cat: 'knowledge', icon: '💇', t: ['Hair style', 'Peinado'], d: ['A hair style pawns can have.', 'Un peinado que pueden tener los personajes.'],
    label: ['braid', 'trenza'], file: 'Hair', xml: [`  <HairDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <texPath>Things/Pawn/Humanlike/Hairs/Burgundy</texPath>
    <styleGender>Any</styleGender>
    <styleTags>
      <li>HairShort</li>
    </styleTags>
  </HairDef>`] },
];

// ---- more templates: creatures, factions and people, hidden helpers ----------------------------------
window.BUILD_CATS.splice(6, 0,
  { id: 'creatures', icon: '🐾', t: ['Creatures', 'Criaturas'] },
  { id: 'factions', icon: '🚩', t: ['Factions and people', 'Facciones y gente'] },
  { id: 'events', icon: '📯', t: ['Events', 'Eventos'] });

const LIFE_STAGE = (tex, size) => `      <li>
        <bodyGraphicData>
          <texPath>${tex}</texPath>
          <drawSize>${size}</drawSize>
        </bodyGraphicData>
        <dessicatedBodyGraphicData>
          <texPath>Things/Pawn/Animal/Muffalo/Dessicated_Muffalo</texPath>
          <drawSize>${size}</drawSize>
        </dessicatedBodyGraphicData>
      </li>`;
const ANIMAL_KIND = `  <PawnKindDef ParentName="AnimalKindBase">
    <defName>{P}_{N}Kind</defName>
    <label>{L}</label>
    <race>{R}</race>
    <combatPower>60</combatPower>
    <ecoSystemWeight>0.6</ecoSystemWeight>
    <wildGroupSize>2~5</wildGroupSize>
    <lifeStages>
${LIFE_STAGE('Things/Pawn/Animal/Muffalo/Muffalo', 1.2)}
${LIFE_STAGE('Things/Pawn/Animal/Muffalo/Muffalo', 1.6)}
${LIFE_STAGE('Things/Pawn/Animal/Muffalo/Muffalo', 2)}
    </lifeStages>
  </PawnKindDef>`;
const PERSON = (suffix, label, faction, fighter, leader) => `  <PawnKindDef ParentName="OutlanderBase">
    <defName>{P}_{N}${suffix}</defName>
    <label>${label}</label>
    <defaultFactionDef>${faction}</defaultFactionDef>
    <combatPower>${leader ? 100 : fighter ? 70 : 45}</combatPower>
    <isFighter>${fighter}</isFighter>${leader ? '\n    <factionLeader>true</factionLeader>' : ''}
    <gearHealthRange>${fighter ? '0.6~2' : '0.2~2'}</gearHealthRange>
    <apparelTags>
      <li>${fighter ? 'IndustrialMilitaryBasic' : 'IndustrialBasic'}</li>
    </apparelTags>
    <apparelMoney>${fighter ? '400~700' : '200~400'}</apparelMoney>
    <weaponTags>
      <li>Gun</li>${fighter ? '' : '\n      <li>MedievalMeleeBasic</li>'}
    </weaponTags>
    <weaponMoney>${fighter ? '250~400' : '65~250'}</weaponMoney>
    <initialWillRange>${fighter ? '1~3' : '0~1'}</initialWillRange>
    <initialResistanceRange>${fighter ? '15~24' : '10~17'}</initialResistanceRange>
  </PawnKindDef>`;

window.BUILD_TEMPLATES.push(
  { id: 'animal', cat: 'creatures', icon: '🐄', t: ['Animal', 'Animal'], d: ['A creature with its body, needs, meat and leather, and the kind that makes it appear.', 'Una criatura con su cuerpo, necesidades, carne y cuero, y el tipo que la hace aparecer.'],
    label: ['woolly goat', 'cabra lanuda'], file: 'Animals', xml: [`  <ThingDef ParentName="AnimalThingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <statBases>
      <MoveSpeed>4.5</MoveSpeed>
      <MarketValue>200</MarketValue>
      <ComfyTemperatureMin>-20</ComfyTemperatureMin>
      <ComfyTemperatureMax>40</ComfyTemperatureMax>
      <FilthRate>8</FilthRate>
      <Wildness>0.5</Wildness>
    </statBases>
    <race>
      <herdAnimal>true</herdAnimal>
      <body>QuadrupedAnimalWithHooves</body>
      <baseBodySize>1</baseBodySize>
      <baseHealthScale>1</baseHealthScale>
      <baseHungerRate>0.4</baseHungerRate>
      <foodType>VegetarianRoughAnimal</foodType>
      <leatherDef>Leather_Plain</leatherDef>
      <gestationPeriodDays>5.5</gestationPeriodDays>
      <lifeExpectancy>12</lifeExpectancy>
      <manhunterOnDamageChance>0.05</manhunterOnDamageChance>
      <wildBiomes>
        <TemperateForest>0.1</TemperateForest>
      </wildBiomes>
      <lifeStageAges>
        <li>
          <def>AnimalBaby</def>
          <minAge>0</minAge>
        </li>
        <li>
          <def>AnimalJuvenile</def>
          <minAge>0.25</minAge>
        </li>
        <li>
          <def>AnimalAdult</def>
          <minAge>0.5</minAge>
          <soundWounded>Pawn_Muffalo_Wounded</soundWounded>
          <soundDeath>Pawn_Muffalo_Death</soundDeath>
          <soundCall>Pawn_Muffalo_Call</soundCall>
          <soundAngry>Pawn_Muffalo_Angry</soundAngry>
        </li>
      </lifeStageAges>
      <soundMeleeHitPawn>Pawn_Melee_BigBash_HitPawn</soundMeleeHitPawn>
      <soundMeleeHitBuilding>Pawn_Melee_BigBash_HitBuilding</soundMeleeHitBuilding>
      <soundMeleeMiss>Pawn_Melee_BigBash_Miss</soundMeleeMiss>
      <soundEating>Herbivore_Eat</soundEating>
    </race>
    <tradeTags>
      <li>AnimalFarm</li>
    </tradeTags>
    <tools>
      <li>
        <label>head</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2.2</cooldownTime>
        <linkedBodyPartsGroup>HeadAttackTool</linkedBodyPartsGroup>
        <ensureLinkedBodyPartsGroupAlwaysUsable>true</ensureLinkedBodyPartsGroupAlwaysUsable>
      </li>
      <li>
        <capacities>
          <li>Bite</li>
        </capacities>
        <power>7</power>
        <cooldownTime>2</cooldownTime>
        <linkedBodyPartsGroup>Teeth</linkedBodyPartsGroup>
        <chanceFactor>0.5</chanceFactor>
      </li>
    </tools>
  </ThingDef>`, ANIMAL_KIND.replace('{R}', '{P}_{N}')] },
  { id: 'animalKind', hidden: true, cat: 'creatures', icon: '🐾', t: ['Animal kind', 'Tipo de animal'], d: ['', ''], label: ['', ''], file: 'Animals', xml: [ANIMAL_KIND] },
  { id: 'faction', cat: 'factions', icon: '🚩', t: ['Faction', 'Facción'], d: ['A faction with its villagers and fighters (add weapons, apparel, genes... from its panel).', 'Una facción con sus aldeanos y luchadores (añade armas, ropa, genes... desde su panel).'],
    label: ['river folk', 'gente del río'], file: 'Factions', xml: [`  <FactionDef ParentName="OutlanderFactionBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <pawnSingular>{L} member</pawnSingular>
    <pawnsPlural>{L} members</pawnsPlural>
    <colorSpectrum>
      <li>(0.55, 0.35, 0.20)</li>
      <li>(0.85, 0.60, 0.35)</li>
    </colorSpectrum>
    <maxConfigurableAtWorldCreation>9999</maxConfigurableAtWorldCreation>
    <configurationListOrderPriority>60</configurationListOrderPriority>
    <pawnGroupMakers Inherit="False">
      <li>
        <kindDef>Combat</kindDef>
        <options>
          <{P}_{N}Fighter>10</{P}_{N}Fighter>
          <{P}_{N}Villager>3</{P}_{N}Villager>
          <{P}_{N}Leader>1</{P}_{N}Leader>
        </options>
      </li>
      <li>
        <kindDef>Peaceful</kindDef>
        <options>
          <{P}_{N}Villager>10</{P}_{N}Villager>
          <{P}_{N}Fighter>4</{P}_{N}Fighter>
        </options>
      </li>
      <li>
        <kindDef>Trader</kindDef>
        <traders>
          <Town_Trader>1</Town_Trader>
        </traders>
        <carriers>
          <Muffalo>6</Muffalo>
        </carriers>
        <guards>
          <{P}_{N}Fighter>10</{P}_{N}Fighter>
        </guards>
      </li>
      <li>
        <kindDef>Settlement</kindDef>
        <options>
          <{P}_{N}Villager>10</{P}_{N}Villager>
          <{P}_{N}Fighter>10</{P}_{N}Fighter>
        </options>
      </li>
    </pawnGroupMakers>
  </FactionDef>`, PERSON('Villager', '{L} villager', '{P}_{N}', false), PERSON('Fighter', '{L} fighter', '{P}_{N}', true), PERSON('Leader', '{L} leader', '{P}_{N}', true, true)] },
  { id: 'person', cat: 'factions', icon: '🧑', t: ['Person (pawn kind)', 'Persona (tipo de personaje)'], d: ['A kind of person a faction sends: their gear, skills and look.', 'Un tipo de persona que envía una facción: su equipo, habilidades y aspecto.'],
    label: ['scout', 'explorador'], file: 'People', xml: [PERSON('', '{L}', 'OutlanderCivil', true)] },
  { id: 'xenotype', cat: 'factions', icon: '🧬', t: ['Xenotype (needs Biotech)', 'Xenotipo (necesita Biotech)'], d: ['A people with its own set of genes.', 'Un pueblo con su propio conjunto de genes.'],
    label: ['cavefolk', 'gente de las cuevas'], file: 'Genes', xml: [`  <XenotypeDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <descriptionShort>{D}</descriptionShort>
    <iconPath>UI/Icons/Xenotypes/Dirtmole</iconPath>
    <inheritable>true</inheritable>
    <genes>
      <li>Robust</li>
      <li>DarkVision</li>
    </genes>
  </XenotypeDef>`] },
  { id: 'gene', cat: 'factions', icon: '🧬', t: ['Gene (needs Biotech)', 'Gen (necesita Biotech)'], d: ['A gene: what it changes in its carrier.', 'Un gen: lo que cambia en quien lo lleva.'],
    label: ['swift legs', 'piernas veloces'], file: 'Genes', xml: [`  <GeneDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <iconPath>UI/Icons/Genes/Gene_Tough</iconPath>
    <displayCategory>Miscellaneous</displayCategory>
    <statOffsets>
      <MoveSpeed>0.3</MoveSpeed>
    </statOffsets>
    <biostatCpx>1</biostatCpx>
    <biostatMet>-1</biostatMet>
  </GeneDef>`] },
  { id: 'psycast', cat: 'factions', icon: '✨', t: ['Psycast (needs Royalty)', 'Psicohechizo (necesita Royalty)'], d: ['A psychic power that gives its target a hediff for a time.', 'Un poder psíquico que da a su objetivo un hediff durante un tiempo.'],
    label: ['calm mind', 'mente serena'], file: 'Abilities', xml: [`  <AbilityDef ParentName="PsycastBase" MayRequire="Ludeon.RimWorld.Royalty">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <level>1</level>
    <iconPath>UI/Abilities/Painblock</iconPath>
    <hostile>false</hostile>
    <casterMustBeCapableOfViolence>false</casterMustBeCapableOfViolence>
    <statBases>
      <Ability_EntropyGain>8</Ability_EntropyGain>
      <Ability_PsyfocusCost>0.02</Ability_PsyfocusCost>
      <Ability_Duration>120</Ability_Duration>
    </statBases>
    <verbProperties>
      <warmupTime>0.25</warmupTime>
      <range>24.9</range>
      <targetParams>
        <canTargetSelf>True</canTargetSelf>
        <canTargetAnimals>True</canTargetAnimals>
      </targetParams>
    </verbProperties>
    <comps>
      <li Class="CompProperties_AbilityGiveHediff">
        <compClass>CompAbilityEffect_GiveHediff</compClass>
        <hediffDef>{P}_{N}Effect</hediffDef>
        <durationMultiplier>PsychicSensitivity</durationMultiplier>
        <psychic>True</psychic>
        <applicableToMechs>False</applicableToMechs>
      </li>
      <li Class="CompProperties_AbilityFleckOnTarget">
        <fleckDef>PsycastPsychicEffect</fleckDef>
      </li>
    </comps>
  </AbilityDef>`, `  <HediffDef MayRequire="Ludeon.RimWorld.Royalty">
    <defName>{P}_{N}Effect</defName>
    <label>{L}</label>
    <description>Under the effect of {L}.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <comps>
      <li Class="HediffCompProperties_Disappears">
        <showRemainingTime>true</showRemainingTime>
      </li>
      <li Class="HediffCompProperties_DisappearsOnDeath" />
    </comps>
    <stages>
      <li>
        <painFactor>0.5</painFactor>
      </li>
    </stages>
  </HediffDef>`] },
  { id: 'backstory', cat: 'factions', icon: '📖', t: ['Backstory', 'Trasfondo'], d: ['A life story people can have: skills and work they will not do.', 'Una historia de vida: habilidades y trabajos que no harán.'],
    label: ['river trader', 'comerciante del río'], file: 'Backstories', xml: [`  <BackstoryDef>
    <defName>{P}_{N}</defName>
    <title>{L}</title>
    <titleShort>{L}</titleShort>
    <description>[PAWN_nameDef] {D}</description>
    <slot>Adulthood</slot>
    <spawnCategories>
      <li>{P}</li>
    </spawnCategories>
    <skillGains>
      <Social>3</Social>
    </skillGains>
    <bodyTypeMale>Male</bodyTypeMale>
    <bodyTypeFemale>Female</bodyTypeFemale>
  </BackstoryDef>`] },
  { id: 'joiner', cat: 'events', icon: '🚶', t: ['Someone asks to join', 'Alguien pide unirse'], d: ['An event: a person of your own kind arrives and joins (skills, hediffs, backstory... are set on the kind).', 'Un evento: llega una persona de tu propio tipo y se une (habilidades, hediffs, trasfondo... se ponen en el tipo).'],
    label: ['lost hunter', 'cazador perdido'], file: 'Events', xml: [`  <IncidentDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>IncidentWorker_WandererJoin</workerClass>
    <letterLabel>{L}</letterLabel>
    <letterText>{D}</letterText>
    <baseChance>0.5</baseChance>
    <minRefireDays>30</minRefireDays>
    <pawnKind>{P}_{N}Joiner</pawnKind>
  </IncidentDef>`, `  <PawnKindDef ParentName="OutlanderBase">
    <defName>{P}_{N}Joiner</defName>
    <label>{L}</label>
    <combatPower>50</combatPower>
    <weaponTags>
      <li>Gun</li>
    </weaponTags>
    <weaponMoney>200~350</weaponMoney>
    <apparelMoney>200~400</apparelMoney>
    <initialWillRange>0~1</initialWillRange>
    <initialResistanceRange>10~17</initialResistanceRange>
    <skills>
      <li>
        <skill>Shooting</skill>
        <range>8~12</range>
      </li>
      <li>
        <skill>Melee</skill>
        <range>8~12</range>
      </li>
    </skills>
  </PawnKindDef>`] },
  { id: 'conditionEvent', cat: 'events', icon: '🌒', t: ['World event (a game condition)', 'Evento del mundo (una condición)'], d: ['An event that starts a game condition for some days (eclipse, heat wave, toxic fallout...).', 'Un evento que empieza una condición durante unos días (eclipse, ola de calor, lluvia tóxica...).'],
    label: ['long night', 'noche larga'], file: 'Events', xml: [`  <IncidentDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>IncidentWorker_MakeGameCondition</workerClass>
    <gameCondition>Eclipse</gameCondition>
    <durationDays>0.5~1</durationDays>
    <letterLabel>{L}</letterLabel>
    <letterText>{D}</letterText>
    <baseChance>0.3</baseChance>
    <minRefireDays>20</minRefireDays>
  </IncidentDef>`] },
  { id: 'trait', cat: 'factions', icon: '🎭', t: ['Trait', 'Rasgo'], d: ['A personality trait: stats, needs, mental states, thoughts...', 'Un rasgo de carácter: estadísticas, necesidades, estados mentales, pensamientos...'],
    label: ['restless', 'inquieto'], file: 'Traits', xml: [`  <TraitDef>
    <defName>{P}_{N}</defName>
    <commonality>0.5</commonality>
    <degreeDatas>
      <li>
        <label>{L}</label>
        <description>[PAWN_nameDef] {D}</description>
        <statOffsets>
          <MoveSpeed>0.2</MoveSpeed>
        </statOffsets>
      </li>
    </degreeDatas>
  </TraitDef>`] },
  { id: 'tattoo', cat: 'knowledge', icon: '🖋', t: ['Tattoo (needs Ideology)', 'Tatuaje (necesita Ideology)'], d: ['A face or body tattoo people can have.', 'Un tatuaje de cara o cuerpo.'],
    label: ['river marks', 'marcas del río'], file: 'Hair', xml: [`  <TattooDef MayRequire="Ludeon.RimWorld.Ideology">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <texPath>Things/Pawn/Humanlike/Tattoos/Face_Tiger/Face_Tiger</texPath>
    <tattooType>Face</tattooType>
    <category>Tribal</category>
    <styleTags>
      <li>TattooFaceTribal</li>
    </styleTags>
  </TattooDef>`] },
  { id: 'beard', cat: 'knowledge', icon: '🧔', t: ['Beard', 'Barba'], d: ['A beard style.', 'Un estilo de barba.'],
    label: ['forked beard', 'barba partida'], file: 'Hair', xml: [`  <BeardDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <texPath>Things/Pawn/Humanlike/Beards/BeardBalin</texPath>
    <styleGender>Male</styleGender>
    <category>Punk</category>
    <styleTags>
      <li>BeardShort</li>
    </styleTags>
  </BeardDef>`] },
  { id: 'implant', cat: 'health', icon: '🦾', t: ['Implant / artificial body part', 'Implante / parte artificial'], d: ['The part (item), what it becomes in the body (hediff) and the surgery that installs it.', 'La pieza (objeto), lo que es dentro del cuerpo (hediff) y la cirugía que la instala.'],
    label: ['reinforced arm', 'brazo reforzado'], file: 'Implants', main: 1, xml: [`  <HediffDef ParentName="AddedBodyPartBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <labelNoun>a {L}</labelNoun>
    <description>An installed {L}.</description>
    <spawnThingOnRemoved>{P}_{N}Item</spawnThingOnRemoved>
    <addedPartProps>
      <solid>true</solid>
      <partEfficiency>1.1</partEfficiency>
      <betterThanNatural>true</betterThanNatural>
    </addedPartProps>
  </HediffDef>`, `  <ThingDef ParentName="BodyPartBionicBase">
    <defName>{P}_{N}Item</defName>
    <label>{L}</label>
    <description>{D}</description>
    <costList>
      <Plasteel>15</Plasteel>
      <ComponentSpacer>2</ComponentSpacer>
    </costList>
    <statBases>
      <Mass>4</Mass>
    </statBases>
  </ThingDef>`, `  <RecipeDef ParentName="SurgeryInstallBodyPartArtificialBase">
    <defName>{P}_Install{N}</defName>
    <label>install {L}</label>
    <description>Install a {L}.</description>
    <jobString>Installing {L}.</jobString>
    <ingredients>
      <li>
        <filter>
          <thingDefs>
            <li>{P}_{N}Item</li>
          </thingDefs>
        </filter>
        <count>1</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <thingDefs>
        <li>{P}_{N}Item</li>
      </thingDefs>
    </fixedIngredientFilter>
    <appliedOnFixedBodyParts>
      <li>Shoulder</li>
    </appliedOnFixedBodyParts>
    <addsHediff>{P}_{N}</addsHediff>
  </RecipeDef>`] },
  // hidden helpers, made from inside a panel
  { id: 'hitDamageBullet', hidden: true, cat: 'health', icon: '❤', t: ['', ''], d: ['', ''], label: ['', ''], file: 'Damage', xml: [`  <DamageDef ParentName="{DP}">
    <defName>{P}_{N}Hit</defName>
    <label>{L} hit</label>
    <additionalHediffs>
      <li>
        <hediff>{H}</hediff>
        <severityPerDamageDealt>0.05</severityPerDamageDealt>
      </li>
    </additionalHediffs>
  </DamageDef>`] },
  { id: 'hitDamageMelee', hidden: true, cat: 'health', icon: '❤', t: ['', ''], d: ['', ''], label: ['', ''], file: 'Damage', xml: [`  <DamageDef ParentName="BluntBase">
    <defName>{P}_{N}Hit</defName>
    <label>{L} hit</label>
    <additionalHediffs>
      <li>
        <hediff>{H}</hediff>
        <severityPerDamageDealt>0.05</severityPerDamageDealt>
      </li>
    </additionalHediffs>
  </DamageDef>`] },
  { id: 'giverSet', hidden: true, cat: 'health', icon: '❤', t: ['', ''], d: ['', ''], label: ['', ''], file: 'Health', xml: [`  <HediffGiverSetDef>
    <defName>{P}_{N}Givers</defName>
    <hediffGivers>
      <li Class="HediffGiver_Random">
        <hediff>{H}</hediff>
        <mtbDays>30</mtbDays>
      </li>
    </hediffGivers>
  </HediffGiverSetDef>`] },
  { id: 'moodThought', hidden: true, cat: 'health', icon: '💭', t: ['', ''], d: ['', ''], label: ['', ''], file: 'Thoughts', xml: [`  <ThoughtDef>
    <defName>{P}_{N}Mood</defName>
    <workerClass>ThoughtWorker_Hediff</workerClass>
    <hediff>{H}</hediff>
    <validWhileDespawned>true</validWhileDespawned>
    <stages>
      <li>
        <label>{L}</label>
        <description>I feel the {L}.</description>
        <baseMoodEffect>-4</baseMoodEffect>
      </li>
    </stages>
  </ThoughtDef>`] },
  { id: 'auraHediff', hidden: true, cat: 'health', icon: '❤', t: ['', ''], d: ['', ''], label: ['', ''], file: 'Health', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.7, 0.9, 0.4)</defaultLabelColor>
    <maxSeverity>1.0</maxSeverity>
    <isBad>true</isBad>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>-0.5</severityPerDay>
      </li>
    </comps>
    <stages>
      <li>
        <label>light</label>
        <capMods>
          <li>
            <capacity>Consciousness</capacity>
            <offset>-0.05</offset>
          </li>
        </capMods>
      </li>
      <li>
        <minSeverity>0.5</minSeverity>
        <label>strong</label>
        <vomitMtbDays>1</vomitMtbDays>
        <capMods>
          <li>
            <capacity>Consciousness</capacity>
            <offset>-0.15</offset>
          </li>
        </capMods>
      </li>
    </stages>
  </HediffDef>`] },
);

// ---- properties (capabilities) -----------------------------------------------------------------
// Grouped by WHEN they act (when eaten, used, held, worn, nearby, when destroyed...); each one holds its
// own fields. f: fields shown (paths). comp/compClass: the part inside <comps>. pre: fields shown above
// the part. add: what "+" writes (comp = the part, setc = a field of that part, compOf = another part
// it needs). pick: after adding, choose (or make) the def a field points at. core: always there.
const ITEMS = ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel'];
const THINGS = [...ITEMS, 'building', 'plant', 'projectile', 'animal', 'race'];
const LOOSE = ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'animal', 'race'];
// ---- Studio Events templates (S5): crashes, smoke, drop pods. {NS} = the mod's Studio Events namespace ----
window.BUILD_TEMPLATES.push(
  { id: 'shipPart', cat: 'buildings', icon: '🛸', t: ['Crashed ship part (creatures, smoke, explodes)', 'Pieza de nave estrellada (criaturas, humo, explota)'],
    d: ['A ship part that crashes with creatures inside: it notices people near it, spawns creatures when hit, spreads a growing cloud that gives a hediff, explodes and leaves loot when destroyed. Its crash event comes with it.', 'Una pieza de nave que se estrella con criaturas dentro: nota a la gente cerca, saca criaturas al recibir daño, suelta una nube que crece y da un hediff, explota y deja botín al destruirse. Trae su evento de choque.'],
    label: ['strange ship part', 'pieza de nave extraña'], file: 'Crashes', xml: [`  <ThingDef ParentName="CrashedShipPartBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Building/Exotic/CrashedShipPart</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(6,3)</drawSize>
      <shadowData>
        <volume>(0.9, 1.0, 0.9)</volume>
      </shadowData>
      <damageData>
        <rect>(0.5, 0.1, 5, 2.8)</rect>
      </damageData>
    </graphicData>
    <comps>
      <li Class="{NS}.CompProperties_Events">
        <rules>
          <li>
            <on>PawnNear</on>
            <value>10</value>
            <nearWho>Colonist</nearWho>
            <cooldownTicks>30000</cooldownTicks>
            <actions>
              <li Class="{NS}.Action_Message">
                <text>The {THING} hums as {OTHER} comes near.</text>
              </li>
            </actions>
          </li>
          <li>
            <on>Damaged</on>
            <chance>0.15</chance>
            <cooldownTicks>2500</cooldownTicks>
            <actions>
              <li Class="{NS}.Action_SpawnPawn">
                <kind>Megascarab</kind>
                <count>1~2</count>
                <manhunter>true</manhunter>
              </li>
            </actions>
          </li>
          <li>
            <on>EveryTicks</on>
            <interval>2500</interval>
            <actions>
              <li Class="{NS}.Action_Gas">
                <gas>BlindSmoke</gas>
                <amount>60</amount>
                <radius>3</radius>
                <radiusPerDay>2</radiusPerDay>
                <maxRadius>14</maxRadius>
              </li>
              <li Class="{NS}.Action_GiveHediff">
                <hediff>ToxicBuildup</hediff>
                <severity>0.04</severity>
                <target>NearbyPawns</target>
                <radius>3</radius>
                <radiusPerDay>2</radiusPerDay>
                <maxRadius>14</maxRadius>
              </li>
            </actions>
          </li>
          <li>
            <on>Destroyed</on>
            <actions>
              <li Class="{NS}.Action_Explode">
                <damage>Bomb</damage>
                <explosionRadius>4.9</explosionRadius>
              </li>
              <li Class="{NS}.Action_SpawnThing">
                <thing>ComponentSpacer</thing>
                <count>2~4</count>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </comps>
  </ThingDef>`, `  <IncidentDef>
    <defName>{P}_{N}Crash</defName>
    <label>{L} crash</label>
    <category>ThreatBig</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>{NS}.IncidentWorker_Crash</workerClass>
    <letterLabel>{L}</letterLabel>
    <letterText>Something has crashed nearby, and creatures are crawling out of it. A strange smoke is coming from it.</letterText>
    <letterDef>ThreatBig</letterDef>
    <baseChance>1</baseChance>
    <minRefireDays>20</minRefireDays>
    <pointsScaleable>true</pointsScaleable>
    <minThreatPoints>200</minThreatPoints>
    <modExtensions>
      <li Class="{NS}.ModExtension_Crash">
        <thing>{P}_{N}</thing>
        <kind>Megascarab</kind>
        <countFromPoints>true</countFromPoints>
        <pointsFactor>0.5</pointsFactor>
        <join>Hostile</join>
        <manhunter>true</manhunter>
      </li>
    </modExtensions>
  </IncidentDef>`] },
  { id: 'smokeMaker', cat: 'buildings', icon: '🌫️', t: ['Smoke maker (a cloud that gives a hediff)', 'Fábrica de humo (una nube que da un hediff)'],
    d: ['A device that breathes out a cloud every hour; everyone inside gets the hediff you choose (pick yours in its rule). The cloud grows every day.', 'Un aparato que suelta una nube cada hora; quien esté dentro recibe el hediff que elijas (pon el tuyo en su regla). La nube crece cada día.'],
    label: ['smoke maker', 'fábrica de humo'], file: 'Crashes', xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Building/Misc/TempControl/Vent</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
    </graphicData>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <fillPercent>0.4</fillPercent>
    <rotatable>false</rotatable>
    <tickerType>Rare</tickerType>
    <statBases>
      <MaxHitPoints>200</MaxHitPoints>
      <WorkToBuild>1500</WorkToBuild>
      <Mass>8</Mass>
    </statBases>
    <costList>
      <Steel>40</Steel>
      <ComponentIndustrial>2</ComponentIndustrial>
    </costList>
    <designationCategory>Misc</designationCategory>
    <comps>
      <li Class="{NS}.CompProperties_Events">
        <rules>
          <li>
            <on>EveryTicks</on>
            <interval>2500</interval>
            <actions>
              <li Class="{NS}.Action_Gas">
                <gas>BlindSmoke</gas>
                <amount>50</amount>
                <radius>2</radius>
                <radiusPerDay>1</radiusPerDay>
                <maxRadius>8</maxRadius>
              </li>
              <li Class="{NS}.Action_GiveHediff">
                <hediff>ToxicBuildup</hediff>
                <severity>0.03</severity>
                <target>NearbyPawns</target>
                <radius>2</radius>
                <radiusPerDay>1</radiusPerDay>
                <maxRadius>8</maxRadius>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </comps>
  </ThingDef>`] },
  { id: 'podCrash', cat: 'events', icon: '🪂', t: ['Drop pod crash (items, creatures or people)', 'Choque de cápsulas (objetos, criaturas o gente)'],
    d: ['Drop pods crash nearby with people or creatures of any kind (the game\'s or yours) and items.', 'Unas cápsulas se estrellan cerca con gente o criaturas de cualquier tipo (del juego o tuyas) y objetos.'],
    label: ['pod crash', 'choque de cápsulas'], file: 'Crashes', xml: [`  <IncidentDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>{NS}.IncidentWorker_Crash</workerClass>
    <letterLabel>{L}</letterLabel>
    <letterText>Drop pods have crashed nearby.</letterText>
    <letterDef>NeutralEvent</letterDef>
    <baseChance>1</baseChance>
    <minRefireDays>10</minRefireDays>
    <modExtensions>
      <li Class="{NS}.ModExtension_Crash">
        <kind>SpaceRefugee</kind>
        <count>1~2</count>
        <join>Own</join>
        <manhunter>false</manhunter>
        <item>Silver</item>
        <itemCount>50~150</itemCount>
      </li>
    </modExtensions>
  </IncidentDef>`] },
);

// ---- crafting and tools (2026-12-23): harvest a part from a corpse, a tool that boosts the pawn, a tool-bonus hediff ----
window.BUILD_TEMPLATES.push(
  { id: 'harvestPart', cat: 'knowledge', icon: '❤️', t: ['Harvest a part from a corpse (morgue table)', 'Sacar una parte de un cadáver (mesa de morgue)'],
    d: ['A recipe that takes a body part from a fresh corpse that still has it; the corpse keeps its other parts for later recipes.', 'Una receta que saca una parte del cuerpo de un cadáver fresco que todavía la tiene; el cadáver conserva sus otras partes para otras recetas.'],
    label: ['harvest heart', 'sacar corazón'], file: 'Harvesting', xml: [`  <RecipeDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <jobString>Harvesting a body part.</jobString>
    <workerClass>{NS}.RecipeWorker_HarvestPart</workerClass>
    <workAmount>1500</workAmount>
    <workSkill>Medicine</workSkill>
    <workSpeedStat>ButcheryFleshSpeed</workSpeedStat>
    <effectWorking>ButcherFlesh</effectWorking>
    <soundWorking>Recipe_ButcherCorpseFlesh</soundWorking>
    <recipeUsers>
      <li>TableButcher</li>
    </recipeUsers>
    <skillRequirements>
      <Medicine>6</Medicine>
    </skillRequirements>
    <ingredients>
      <li>
        <filter>
          <categories>
            <li>CorpsesHumanlike</li>
          </categories>
          <specialFiltersToDisallow>
            <li>{P}_{N}Filter</li>
          </specialFiltersToDisallow>
        </filter>
        <count>1</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <categories>
        <li>CorpsesHumanlike</li>
      </categories>
      <specialFiltersToDisallow>
        <li>{P}_{N}Filter</li>
      </specialFiltersToDisallow>
    </fixedIngredientFilter>
    <products>
      <Heart>1</Heart>
    </products>
    <modExtensions>
      <li Class="{NS}.ModExtension_PartFilter">
        <part>Heart</part>
      </li>
    </modExtensions>
  </RecipeDef>`, `  <SpecialThingFilterDef>
    <defName>{P}_{N}Filter</defName>
    <label>without the part ({L})</label>
    <description>Corpses that no longer have the part, or are not fresh.</description>
    <parentCategory>Corpses</parentCategory>
    <configurable>false</configurable>
    <workerClass>{NS}.SpecialThingFilterWorker_CorpseLacksPart</workerClass>
    <modExtensions>
      <li Class="{NS}.ModExtension_PartFilter">
        <part>Heart</part>
        <fresh>true</fresh>
      </li>
    </modExtensions>
  </SpecialThingFilterDef>`] },
  { id: 'toolWeapon', cat: 'weapons', icon: '⛏️', t: ['Tool (a pickaxe: more mining speed and yield)', 'Herramienta (un pico: más velocidad y rendimiento al minar)'],
    d: ['A tool held like a melee weapon that makes its holder better at a job (mining here; change the stats to any job).', 'Una herramienta que se empuña como arma cuerpo a cuerpo y hace a quien la lleva mejor en un trabajo (minar aquí; cambia las estadísticas a cualquier trabajo).'],
    label: ['pickaxe', 'pico'], file: 'Tools', xml: [`  <ThingDef ParentName="BaseMeleeWeapon_Blunt_Quality">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <techLevel>Medieval</techLevel>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponMelee/Mace</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <costStuffCount>60</costStuffCount>
    <stuffCategories>
      <li>Metallic</li>
    </stuffCategories>
    <statBases>
      <WorkToMake>6000</WorkToMake>
      <Mass>2.5</Mass>
    </statBases>
    <equippedStatOffsets>
      <MiningSpeed>0.3</MiningSpeed>
      <MiningYield>0.1</MiningYield>
    </equippedStatOffsets>
    <tools>
      <li>
        <label>head</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>11</power>
        <cooldownTime>2.2</cooldownTime>
      </li>
    </tools>
    <recipeMaker>
      <recipeUsers>
        <li>ElectricSmithy</li>
        <li>FueledSmithy</li>
      </recipeUsers>
      <skillRequirements>
        <Crafting>3</Crafting>
      </skillRequirements>
    </recipeMaker>
  </ThingDef>`] },
  { id: 'toolBonus', cat: 'health', icon: '🛠️', hidden: true, t: ['Tool bonus (a hediff with stat bonuses)', 'Bonus de herramienta (un hediff con bonus)'],
    d: ['The bonuses a carried tool gives (stat offsets).', 'Los bonus que da una herramienta que se lleva encima.'],
    label: ['tool bonus', 'bonus de herramienta'], file: 'Health', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <defaultLabelColor>(0.6, 0.85, 1)</defaultLabelColor>
    <stages>
      <li>
        <statOffsets>
          <MiningSpeed>0.2</MiningSpeed>
          <ConstructionSpeed>0.1</ConstructionSpeed>
        </statOffsets>
      </li>
    </stages>
  </HediffDef>`] },
);

window.BUILD_GROUPS = [
  { id: 'basic', t: ['Basics', 'Básico'] },
  { id: 'needs', t: ['Needs and behaviors', 'Necesidades y comportamientos'] },
  { id: 'ui', t: ['Menus and tabs', 'Menús y pestañas'] },
  { id: 'world', t: ['World and maps', 'Mundo y mapas'] },
  { id: 'media', t: ['Sound and music', 'Sonido y música'] },
  { id: 'comps', t: ['More behaviour (game components)', 'Más comportamiento (componentes del juego)'] },
  { id: 'research', t: ['Research', 'Investigación'] },
  { id: 'studio', t: ['Studio Events: when… do… (any trigger, any action)', 'Studio Events: cuando… hacer… (cualquier disparador, cualquier acción)'] },
  { id: 'eaten', t: ['When eaten', 'Al comerlo'] },
  { id: 'used', t: ['When used', 'Al usarlo'] },
  { id: 'held', t: ['When held (weapon)', 'Al empuñarlo (arma)'] },
  { id: 'worn', t: ['When worn', 'Al llevarlo puesto'] },
  { id: 'near', t: ['Nearby (around it)', 'Cerca (a su alrededor)'] },
  { id: 'damaged', t: ['When hit or destroyed', 'Al dañarlo o destruirlo'] },
  { id: 'hits', t: ['When it hits (bullet)', 'Al impactar (bala)'] },
  { id: 'meleeHit', t: ['When a melee hit lands', 'Al acertar un golpe cuerpo a cuerpo'] },
  { id: 'often', t: ['Now and then (every few days)', 'De vez en cuando (cada pocos días)'] },
  { id: 'dies', t: ['When it dies', 'Al morir'] },
  { id: 'source', t: ['Where it comes from', 'De dónde sale'] },
  { id: 'material', t: ['As a material', 'Como material'] },
  { id: 'building', t: ['Building', 'Edificio'] },
  { id: 'body', t: ['Body and life', 'Cuerpo y vida'] },
  { id: 'butcher', t: ['When butchered or killed', 'Al despiezarlo o matarlo'] },
  { id: 'behavior', t: ['Behavior', 'Comportamiento'] },
  { id: 'produces', t: ['Produces', 'Produce'] },
  { id: 'animal', t: ['In the game', 'En el juego'] },
  { id: 'people', t: ['People', 'Gente'] },
  { id: 'faction', t: ['Faction', 'Facción'] },
  { id: 'look', t: ['Looks', 'Aspecto'] },
  { id: 'skillsG', t: ['Skills and work', 'Habilidades y trabajo'] },
  { id: 'healthG', t: ['Health', 'Salud'] },
  { id: 'gearG', t: ['Gear and inventory', 'Equipo e inventario'] },
  { id: 'event', t: ['The event', 'El evento'] },
  { id: 'eventWhen', t: ['When it can happen', 'Cuándo puede pasar'] },
  { id: 'eventWhat', t: ['What it brings', 'Qué trae'] },
  { id: 'trait', t: ['The trait', 'El rasgo'] },
  { id: 'gene', t: ['Genes', 'Genes'] },
  { id: 'geneBody', t: ['Body and life', 'Cuerpo y vida'] },
  { id: 'geneHealth', t: ['Health and immunity', 'Salud e inmunidad'] },
  { id: 'geneMind', t: ['Mind and behavior', 'Mente y conducta'] },
  { id: 'geneSkills', t: ['Work and skills', 'Trabajo y habilidades'] },
  { id: 'geneLooks', t: ['Looks', 'Aspecto'] },
  { id: 'has', t: ['While a pawn has it', 'Mientras un personaje lo tiene'] },
  { id: 'mind', t: ['Mood', 'Ánimo'] },
  { id: 'knowledge', t: ['Knowledge', 'Conocimiento'] },
];
window.BUILD_CAPS = [
  // ---- Studio Events: rules "when <trigger> -> do <actions>" run by our own small DLL (events.js) ----
  { id: 'studioEvents', g: 'studio', special: 'studioEvents', t: ['When… do… (rules)', 'Cuando… hacer… (reglas)'], kinds: ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant', 'animal', 'race', 'hediff', 'gene', 'trait', 'ability', 'inspectTab', 'bodyForAll', 'lesson', 'routine', 'keyBinding'] },
  // ---- drawings on the body (render nodes: horns, tails, eyes, markings) - genes, hediffs/implants, traits, apparel ----
  // ---- creatures that fight at range: abilities (moves), weapons like mechanoids, an attack built into the body (creatures.js) ----
  // ---- tools and crafting (2026-12-23) ----
  { id: 'heldShield', g: 'held', nsComp: true, comp: 'CompProperties_HeldShield', t: ['Gives a shield while held (like a shield belt)', 'Da un escudo al empuñarla (como un cinturón escudo)'], kinds: ['meleeWeapon', 'rangedWeapon'], f: ['energyMax', 'rechargePerSecond', 'resetTicks', 'damageFactor', 'blocksMelee'], add: [['comp'], ['setc', 'energyMax', '1.1'], ['setc', 'rechargePerSecond', '0.13']], note: 'tl.shieldNote' },
  { id: 'apparelShield', g: 'worn', comp: 'CompProperties_Shield', t: ['Shield (like the shield belt)', 'Escudo (como el cinturón escudo)'], kinds: ['apparel'], pre: ['statBases/EnergyShieldEnergyMax', 'statBases/EnergyShieldRechargeRate'], f: [], add: [['set', 'statBases/EnergyShieldEnergyMax', '1.1'], ['set', 'statBases/EnergyShieldRechargeRate', '0.13'], ['comp']] },
  { id: 'carriedTool', g: 'held', nsComp: true, comp: 'CompProperties_CarriedTool', t: ['Bonuses while carried (a tool in the inventory)', 'Bonus al llevarla encima (una herramienta en el inventario)'], kinds: ['item', 'meleeWeapon', 'rangedWeapon'], f: ['hediff', 'alsoWhenHeld'], add: [['comp']], pick: { field: 'hediff', what: 'hediff', template: 'toolBonus' }, note: 'tl.carriedNote' },
  // ---- psycasts and abilities: who they target, what they cost (2026-12-23) ----
  // ---- game components most mods use (thingsui.js) ----
  { id: 'cFlick', g: 'comps', comp: 'CompProperties_Flickable', t: ['On / off switch', 'Interruptor de encendido'], kinds: ['building'], f: ['commandLabelKey'], add: [['comp']] },
  { id: 'cRefuel', g: 'comps', comp: 'CompProperties_Refuelable', t: ['Uses fuel (wood, chemfuel…)', 'Usa combustible (madera, quimiocombustible…)'], kinds: ['building', 'meleeWeapon', 'rangedWeapon', 'apparel'], f: ['fuelConsumptionRate', 'fuelCapacity', 'fuelFilter', 'initialFuelPercent', 'consumeFuelOnlyWhenUsed', 'autoRefuelPercent', 'showFuelGizmo', 'fuelLabel'], add: [['comp'], ['setc', 'fuelConsumptionRate', '2'], ['setc', 'fuelCapacity', '50'], ['addc', 'fuelFilter/thingDefs', 'WoodLog']] },
  { id: 'cBreak', g: 'comps', comp: 'CompProperties_Breakdownable', t: ['Breaks down (needs components to repair)', 'Se avería (necesita componentes para repararse)'], kinds: ['building'], f: [], add: [['comp']] },
  { id: 'cHeat', g: 'comps', comp: 'CompProperties_HeatPusher', t: ['Gives off heat', 'Desprende calor'], kinds: ['building', 'item', 'animal'], f: ['heatPerSecond', 'heatPushMaxTemperature', 'heatPushMinTemperature'], add: [['comp'], ['setc', 'heatPerSecond', '10'], ['setc', 'heatPushMaxTemperature', '28']] },
  { id: 'cUsesFacilities', g: 'comps', comp: 'CompProperties_AffectedByFacilities', t: ['Helped by facilities nearby (tool cabinet…)', 'Ayudado por instalaciones cercanas (armario de herramientas…)'], kinds: ['building'], f: ['linkableFacilities'], add: [['comp'], ['addc', 'linkableFacilities', 'ToolCabinet']] },
  { id: 'cFacility', g: 'comps', comp: 'CompProperties_Facility', t: ['Is a facility (helps buildings near it)', 'Es una instalación (ayuda a edificios cercanos)'], kinds: ['building'], f: ['statOffsets', 'maxSimultaneous', 'maxDistance', 'mustBePlacedAdjacent'], add: [['comp'], ['setc', 'maxSimultaneous', '1'], ['setc', 'statOffsets/WorkTableWorkSpeedFactor', '0.06']] },
  { id: 'cArt', g: 'comps', comp: 'CompProperties_Art', t: ['Is art (gets a title and a story, gives beauty)', 'Es arte (recibe título e historia, da belleza)'], kinds: ['building', 'item', 'meleeWeapon', 'rangedWeapon', 'apparel'], f: ['nameMaker', 'descriptionMaker', 'canBeEnjoyedAsArt', 'minQualityForArtistic'], add: [['comp'], ['setc', 'nameMaker', 'NamerArtSculpture'], ['setc', 'descriptionMaker', 'ArtDescription_Sculpture'], ['setc', 'canBeEnjoyedAsArt', 'true']] },
  { id: 'cSelfHeal', g: 'comps', comp: 'CompProperties_SelfhealHitpoints', t: ['Repairs itself over time', 'Se repara solo con el tiempo'], kinds: ['building', 'item', 'meleeWeapon', 'rangedWeapon', 'apparel'], f: ['ticksPerHeal'], add: [['comp'], ['setc', 'ticksPerHeal', '600']] },
  { id: 'cBiocode', g: 'comps', comp: 'CompProperties_Biocodable', t: ['Can be biocoded (only its owner can use it)', 'Se puede biocodificar (solo su dueño puede usarla)'], kinds: ['meleeWeapon', 'rangedWeapon', 'apparel'], f: ['biocodeOnEquip'], add: [['comp']] },
  { id: 'cTempRuin', g: 'comps', comp: 'CompProperties_TemperatureRuinable', t: ['Ruined by heat or cold', 'Se estropea con calor o frío'], kinds: ['item', 'food', 'drug', 'medicine', 'building'], f: ['minSafeTemperature', 'maxSafeTemperature', 'progressPerDegreePerTick'], add: [['comp'], ['setc', 'minSafeTemperature', '0'], ['setc', 'maxSafeTemperature', '40'], ['setc', 'progressPerDegreePerTick', '0.00001']] },
  { id: 'cFoodPoison', g: 'comps', comp: 'CompProperties_FoodPoisonable', t: ['Can carry food poisoning', 'Puede causar intoxicación'], kinds: ['food'], f: [], add: [['comp']] },
  { id: 'cLifespan', g: 'comps', comp: 'CompProperties_Lifespan', t: ['Disappears after a time', 'Desaparece tras un tiempo'], kinds: ['item', 'building', 'food'], f: ['lifespanTicks'], add: [['comp'], ['setc', 'lifespanTicks', '60000']] },
  { id: 'cInterceptor', g: 'comps', comp: 'CompProperties_ProjectileInterceptor', t: ['Shield dome (stops bullets and mortars)', 'Cúpula de escudo (para balas y morteros)'], kinds: ['building', 'apparel'], f: ['radius', 'interceptGroundProjectiles', 'interceptAirProjectiles', 'interceptNonHostileProjectiles', 'hitPoints', 'rechargeHitPointsIntervalTicks', 'color', 'activeDuration', 'chargeDurationTicks'], add: [['comp'], ['setc', 'radius', '6'], ['setc', 'interceptGroundProjectiles', 'true'], ['setc', 'hitPoints', '300'], ['setc', 'rechargeHitPointsIntervalTicks', '60']] },
  { id: 'cSpawner', g: 'comps', comp: 'CompProperties_Spawner', t: ['Makes an item now and then', 'Crea un objeto de vez en cuando'], kinds: ['building', 'item', 'animal'], f: ['thingToSpawn', 'spawnCount', 'spawnIntervalRange', 'spawnMaxAdjacent', 'showMessageIfOwned', 'writeTimeLeftToSpawn'], add: [['comp'], ['setc', 'thingToSpawn', 'Steel'], ['setc', 'spawnCount', '5'], ['setc', 'spawnIntervalRange', '60000~120000'], ['setc', 'writeTimeLeftToSpawn', 'true']] },
  { id: 'cHatcher', g: 'comps', comp: 'CompProperties_Hatcher', t: ['Hatches into an animal', 'Eclosiona en un animal'], kinds: ['item', 'food'], f: ['hatcherDaystoHatch', 'hatcherPawn'], add: [['comp'], ['setc', 'hatcherDaystoHatch', '3.5'], ['setc', 'hatcherPawn', 'Chicken']] },
  { id: 'cForbid', g: 'comps', comp: 'CompProperties_Forbiddable', t: ['Can be forbidden', 'Se puede prohibir'], kinds: ['building', 'item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel'], f: [], add: [['comp']] },
  // ---- stats and categories ----
  { id: 'statBasics', g: 'knowledge', core: ['stat'], t: ['The stat', 'La estadística'], kinds: ['stat'], f: ['category', 'defaultBaseValue', 'minValue', 'maxValue', 'toStringStyle', 'showOnAnimals', 'showOnHumanlikes', 'showOnMechanoids', 'showIfUndefined', 'displayPriorityInCategory', 'formatString'] },
  { id: 'thingCatBasics', g: 'knowledge', core: ['thingCategory'], t: ['The category', 'La categoría'], kinds: ['thingCategory'], f: ['parent', 'iconPath', 'resourceReadoutRoot'] },
  { id: 'namesSetup', g: 'ui', special: 'namesCard', core: ['rulePack'], t: ['The names: patterns, lists, preview, use it for…', 'Los nombres: patrones, listas, vista previa, usarlo para…'], kinds: ['rulePack'] },
  { id: 'sameThingSetup', g: 'ui', special: 'sameCard', core: ['sameThing'], t: ['The things that are one', 'Las cosas que son una'], kinds: ['sameThing'] },
  { id: 'modSettingsSetup', g: 'ui', special: 'settingsCard', core: ['modSettings'], t: ['Its switches and sliders', 'Sus interruptores y deslizadores'], kinds: ['modSettings'] },
  { id: 'keyBasics', g: 'ui', core: ['keyBinding'], t: ['The key', 'La tecla'], kinds: ['keyBinding'], f: ['defaultKeyCodeA', 'defaultKeyCodeB', 'category'] },
  // ---- sound and music (mediaui.js) ----
  { id: 'soundFiles', g: 'media', special: 'soundCard', core: ['sound'], t: ['Its audio files', 'Sus archivos de audio'], kinds: ['sound'] },
  { id: 'soundBasics', g: 'media', core: ['sound'], t: ['How it plays', 'Cómo suena'], kinds: ['sound'], f: ['context', 'sustain', 'maxSimultaneous', 'subSounds'] },
  { id: 'songBasics', g: 'media', core: ['song'], t: ['The song', 'La canción'], kinds: ['song'], f: ['clipPath', 'volume', 'tense', 'playOnMap', 'allowedSeasons', 'allowedTimeOfDay', 'commonality'] },
  // ---- world and maps (worldui.js) ----
  { id: 'biomeSetup', g: 'world', special: 'biomeCard', core: ['biome'], t: ['Where it appears, its animals, plants and weather', 'Dónde aparece, sus animales, plantas y clima'], kinds: ['biome'] },
  { id: 'biomeBasics', g: 'world', core: ['biome'], t: ['The biome', 'El bioma'], kinds: ['biome'], f: ['texture', 'animalDensity', 'plantDensity', 'movementDifficulty', 'forageability', 'foragedFood', 'diseaseMtbDays', 'canBuildBase', 'canAutoChoose', 'allowRoads', 'allowRivers', 'settlementSelectionWeight'] },
  { id: 'terrainBasics', g: 'world', core: ['terrain'], t: ['The floor', 'El suelo'], kinds: ['terrain'], f: ['texturePath', 'color', 'statBases/WorkToBuild', 'statBases/Beauty', 'statBases/Cleanliness', 'costList', 'designationCategory', 'researchPrerequisites', 'pathCost', 'fertility', 'affordances', 'layerable', 'tags'] },
  { id: 'weatherBasics', g: 'world', core: ['weather'], t: ['The weather', 'El clima'], kinds: ['weather'], f: ['temperatureRange', 'windSpeedFactor', 'accuracyMultiplier', 'moveSpeedMultiplier', 'rainRate', 'snowRate', 'favorability', 'perceivePriority', 'isBad', 'durationRange', 'commonalityRainfallFactor', 'ambientSounds'] },
  // ---- menus and tabs (tabsui.js), tech tree (techtree.js) ----
  { id: 'mainTabSetup', g: 'ui', special: 'mainTab', core: ['mainTab'], t: ['The tab: its button, what it lists, columns and buttons', 'La pestaña: su botón, qué lista, columnas y botones'], kinds: ['mainTab'] },
  { id: 'pawnTableSetup', g: 'ui', special: 'pawnTable', core: ['pawnTable'], t: ['Its columns (the game\'s table columns)', 'Sus columnas (columnas de tabla del juego)'], kinds: ['pawnTable'] },
  { id: 'bodyForAllSetup', g: 'ui', special: 'bodyForAll', core: ['bodyForAll'], t: ['The part: who gets it and what it produces', 'La parte: quién la recibe y qué produce'], kinds: ['bodyForAll'] },
  { id: 'conditionSetup', g: 'ui', special: 'studioCondition', core: ['condition'], t: ['The world event: sky, weather, thought outdoors', 'El evento del mundo: cielo, clima, pensamiento al aire libre'], kinds: ['condition'] },
  { id: 'pawnValuesSetup', g: 'ui', special: 'pawnValues', core: ['pawnValues'], t: ['The values: who has them, their range and what they change', 'Los valores: quién los tiene, su rango y qué cambian'], kinds: ['pawnValues'] },
  { id: 'inspectTabSetup', g: 'ui', special: 'inspectTab', core: ['inspectTab'], t: ['The tab: who gets it and what it shows', 'La pestaña: quién la tiene y qué muestra'], kinds: ['inspectTab'] },
  { id: 'designationBasics', g: 'ui', core: ['designation'], t: ['The Architect section', 'La sección del Arquitecto'], kinds: ['designation'], f: ['order', 'specialDesignatorClasses'] },
  { id: 'studioUnit', g: 'ui', nsComp: true, comp: 'CompProperties_StudioUnit', t: ['A unit (not a pawn): modes, buttons, moves', 'Una unidad (no un personaje): modos, botones, se mueve'], kinds: ['building', 'item'], f: ['modes', 'buttons', 'cellsPerSecond', 'onlyPlayer', 'iconPath'], add: [['comp']], note: 'tb.unitNote' },
  { id: 'researchUnlocks', g: 'research', special: 'researchUnlocks', core: ['research'], t: ['What it unlocks (and lock more behind it)', 'Lo que desbloquea (y bloquear más tras ella)'], kinds: ['research'] },
  { id: 'lockedBehind', g: 'research', special: 'lockedBehind', core: ['meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'item', 'food', 'drug', 'medicine', 'plant'], t: ['Locked behind research', 'Bloqueado tras una investigación'], kinds: ['meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'item', 'food', 'drug', 'medicine', 'plant'] },
  // ---- places on a grid (layoutui.js) ----
  { id: 'layoutPaint', g: 'studio', special: 'layoutPaint', core: ['layout'], t: ['Paint the place (letters = what goes there)', 'Pinta el lugar (letras = lo que va ahí)'], kinds: ['layout'] },
  // ---- needs and behaviors (needsui.js) ----
  { id: 'needSetup', g: 'needs', special: 'needSetup', core: ['need'], t: ['The need: who has it, how it falls, how it fills', 'La necesidad: quién la tiene, cómo baja, cómo se llena'], kinds: ['need'] },
  { id: 'behaviorSetup', g: 'needs', special: 'behaviorSetup', core: ['behavior'], t: ['When… they do…', 'Cuando… hacen…'], kinds: ['behavior'] },
  { id: 'givesNeed', g: 'needs', special: 'givesNeed', t: ['Gives a need (thirst, blood...)', 'Da una necesidad (sed, sangre...)'], kinds: ['gene', 'trait', 'hediff'] },
  // ---- bodies (bodyeditor.js) ----
  { id: 'bodyTree', g: 'body', special: 'bodyTree', core: ['body'], t: ['The body: its parts (a tree) and where hits land', 'El cuerpo: sus partes (un árbol) y dónde caen los golpes'], kinds: ['body'] },
  { id: 'bodyPartBasics', g: 'body', core: ['bodyPart'], t: ['This kind of part', 'Este tipo de parte'], kinds: ['bodyPart'], f: ['labelShort', 'hitPoints', 'tags', 'bleedRate', 'skinCovered', 'solid', 'alive', 'delicate', 'frostbiteVulnerability', 'permanentInjuryChanceFactor', 'beautyRelated', 'canScarify'] },
  { id: 'raceBody', g: 'body', special: 'raceBody', core: ['animal', 'race'], t: ['Its body (the parts it has)', 'Su cuerpo (las partes que tiene)'], kinds: ['animal', 'race'] },
  { id: 'abTarget', g: 'knowledge', special: 'abilityTarget', core: ['ability'], t: ['Who it targets (self, others, an area, in or out of view)', 'A quién apunta (a sí mismo, a otros, una zona, a la vista o no)'], kinds: ['ability'] },
  { id: 'abCost', g: 'knowledge', nsComp: true, comp: 'CompProperties_AbilityStudioCost', t: ['What it costs (hunger, blood, rest, a body part, a pawn, items)', 'Qué cuesta (hambre, sangre, descanso, una parte del cuerpo, un personaje, objetos)'], kinds: ['ability'], f: ['hunger', 'rest', 'mood', 'hemogen', 'bloodLoss', 'sacrificePart', 'consumeTarget', 'item', 'itemCount'], add: [['comp'], ['setc', 'hunger', '0.1']], note: 'ab.costNote' },
  { id: 'harvest', g: 'knowledge', special: 'harvestPart', t: ['Harvest from corpses (which part, what it gives)', 'Sacar de cadáveres (qué parte, qué da)'], kinds: ['recipe'] },
  { id: 'rSteps', g: 'knowledge', t: ['Work in steps (an unfinished item)', 'Trabajo por pasos (un objeto sin terminar)'], kinds: ['recipe'], f: ['unfinishedThingDef'], add: [['set', 'unfinishedThingDef', 'UnfinishedComponent']] },
  { id: 'rSpecial', g: 'knowledge', t: ['Special products (butchering, smelting)', 'Productos especiales (despiece, fundición)'], kinds: ['recipe'], f: ['specialProducts'], add: [['addItem', 'specialProducts', 'Butchery']] },
  { id: 'rWho', g: 'knowledge', t: ['Who does it and how fast', 'Quién lo hace y a qué velocidad'], kinds: ['recipe'], f: ['requiredGiverWorkType', 'workSpeedStat', 'efficiencyStat', 'workTableSpeedStat', 'allowMixingIngredients'], add: [['set', 'workSpeedStat', 'GeneralLaborSpeed']] },
  { id: 'rLooks', g: 'knowledge', t: ['Effect and sound while working', 'Efecto y sonido al trabajar'], kinds: ['recipe'], f: ['effectWorking', 'soundWorking'], add: [['set', 'effectWorking', 'Cook']] },
  { id: 'creatureCombat', g: 'behavior', special: 'creatureCombat', t: ['Fights at range: abilities, weapons, built-in attacks', 'Lucha a distancia: habilidades, armas, ataques del cuerpo'], kinds: ['animal'] },
  { id: 'bodyDraw', g: 'look', special: 'bodyNodes', t: ['Draws on the body (horns, tail, eyes, marks)', 'Se dibuja en el cuerpo (cuernos, cola, ojos, marcas)'], kinds: ['gene', 'hediff', 'trait', 'apparel'] },
  // ---- basics ----
  { id: 'value', g: 'basic', t: ['Market value', 'Valor de mercado'], kinds: THINGS.filter(k => k !== 'plant' && k !== 'projectile'), core: ['item', 'food', 'drug', 'medicine', 'animal'], f: ['statBases/MarketValue'], add: [['set', 'statBases/MarketValue', '10']] },
  { id: 'mass', g: 'basic', t: ['Weight (mass)', 'Peso (masa)'], kinds: ITEMS.concat(['building']), core: ITEMS, f: ['statBases/Mass'], add: [['set', 'statBases/Mass', '1']] },
  { id: 'hp', g: 'basic', t: ['Hit points', 'Puntos de vida'], kinds: THINGS.filter(k => k !== 'animal' && k !== 'race'), core: ['building'], f: ['statBases/MaxHitPoints'], add: [['set', 'statBases/MaxHitPoints', '100']] },
  { id: 'flammable', g: 'basic', t: ['Burns (flammability)', 'Arde (inflamabilidad)'], kinds: THINGS, f: ['statBases/Flammability', 'burnableByRecipe'], add: [['set', 'statBases/Flammability', '1']] },
  { id: 'beauty', g: 'basic', t: ['Beauty', 'Belleza'], kinds: THINGS, f: ['statBases/Beauty'], add: [['set', 'statBases/Beauty', '5']] },
  { id: 'decay', g: 'basic', t: ['Decays outside', 'Se deteriora fuera'], kinds: ITEMS, f: ['statBases/DeteriorationRate'], add: [['set', 'statBases/DeteriorationRate', '2']] },
  { id: 'stack', g: 'basic', t: ['Stacks in piles', 'Se apila'], kinds: ['item', 'food', 'drug', 'medicine'], f: ['stackLimit'], add: [['set', 'stackLimit', '75']] },
  { id: 'tech', g: 'basic', t: ['Tech level', 'Nivel tecnológico'], kinds: THINGS.concat(['faction']), f: ['techLevel'], add: [['set', 'techLevel', 'Industrial']] },
  { id: 'categories', g: 'basic', t: ['Storage categories', 'Categorías de almacén'], kinds: ITEMS, f: ['thingCategories'], add: [['addItem', 'thingCategories', 'Manufactured']] },
  { id: 'trade', g: 'basic', t: ['Traders sell it', 'Lo venden comerciantes'], kinds: ITEMS.concat(['animal']), f: ['tradeTags', 'tradeability'], add: [['addItem', 'tradeTags', 'ExoticMisc']] },
  { id: 'smelt', g: 'basic', t: ['Can be smelted', 'Se puede fundir'], kinds: ITEMS, f: ['smeltable'], add: [['set', 'smeltable', 'true']] },
  // ---- when eaten ----
  { id: 'edible', g: 'eaten', t: ['Edible (food)', 'Comestible (comida)'], kinds: ['item', 'food', 'drug', 'medicine'], core: ['food'], has: 'ingestible',
    f: ['ingestible/foodType', 'ingestible/preferability', 'statBases/Nutrition', 'ingestible/maxNumToIngestAtOnce', 'ingestible/ingestSound', 'ingestible/optimalityOffsetHumanlikes'],
    add: [['set', 'ingestible/foodType', 'VegetableOrFruit'], ['set', 'ingestible/preferability', 'RawTasty'], ['set', 'statBases/Nutrition', '0.05']], remove: ['ingestible', 'statBases/Nutrition'] },
  { id: 'givesHediff', g: 'eaten', t: ['Gives a hediff', 'Da un hediff'], kinds: ['item', 'food', 'drug', 'medicine'], special: 'outcome', doer: 'IngestionOutcomeDoer_GiveHediff', fields: ['hediffDef', 'severity', 'chance'], start: [['severity', '0.5']], pick: { field: 'hediffDef', what: 'hediff', template: 'hediff' } },
  { id: 'offsetNeed', g: 'eaten', t: ['Changes a need (rest, joy, comfort...)', 'Cambia una necesidad (descanso, diversión...)'], kinds: ['item', 'food', 'drug', 'medicine'], special: 'outcome', doer: 'IngestionOutcomeDoer_OffsetNeed', fields: ['need', 'offset', 'chance'], start: [['need', 'Rest'], ['offset', '0.2']] },
  { id: 'psyfocus', g: 'eaten', t: ['Gives psyfocus (Royalty)', 'Da psicoenfoque (Royalty)'], kinds: ['item', 'food', 'drug'], special: 'outcome', doer: 'IngestionOutcomeDoer_OffsetPsyfocus', fields: ['offset', 'chance'], start: [['offset', '0.1']] },
  { id: 'hemogen', g: 'eaten', t: ['Gives hemogen (Biotech)', 'Da hemógeno (Biotech)'], kinds: ['item', 'food', 'drug'], special: 'outcome', doer: 'IngestionOutcomeDoer_OffsetHemogen', fields: ['offset'], start: [['offset', '0.2']] },
  { id: 'taste', g: 'eaten', t: ['Thought when eaten', 'Pensamiento al comerlo'], kinds: ['item', 'food', 'drug'], f: ['ingestible/tasteThought'], create: { what: 'thought', path: 'ingestible/tasteThought' } },
  { id: 'joy', g: 'eaten', t: ['Gives joy (recreation)', 'Da diversión'], kinds: ['item', 'food', 'drug'], f: ['ingestible/joy', 'ingestible/joyKind'], add: [['set', 'ingestible/joy', '0.1'], ['set', 'ingestible/joyKind', 'Gluttonous']], remove: ['ingestible/joy', 'ingestible/joyKind'] },
  { id: 'drug', g: 'eaten', t: ['Is a drug (addiction)', 'Es una droga (adicción)'], kinds: ['item', 'food', 'drug'], core: ['drug'], comp: 'CompProperties_Drug',
    pre: ['ingestible/drugCategory'], f: ['chemical', 'addictiveness', 'minToleranceToAddict', 'listOrder', 'needLevelOffset'],
    add: [['set', 'ingestible/drugCategory', 'Social'], ['comp'], ['setc', 'listOrder', '1000']] },
  { id: 'rots', g: 'eaten', t: ['Rots', 'Se pudre'], kinds: ['item', 'food', 'drug'], comp: 'CompProperties_Rottable', f: ['daysToRotStart', 'rotDestroys'], add: [['comp'], ['setc', 'daysToRotStart', '10'], ['setc', 'rotDestroys', 'true']] },
  // ---- when used ----
  { id: 'medical', g: 'used', t: ['Is medicine (doctors tend with it)', 'Es medicina (los médicos curan con ella)'], kinds: ['item', 'medicine'], core: ['medicine'], f: ['statBases/MedicalPotency', 'statBases/MedicalQualityMax'], add: [['set', 'statBases/MedicalPotency', '0.8'], ['set', 'statBases/MedicalQualityMax', '0.9']] },
  { id: 'useHediff', g: 'used', t: ['Used up to give a hediff (like a serum)', 'Se gasta para dar un hediff (como un suero)'], kinds: ['item', 'drug', 'medicine'], comp: 'CompProperties_UseEffectAddHediff', f: ['hediffDef', 'allowRepeatedUse'],
    add: [['compOf', 'CompProperties_Usable', [['useJob', 'UseItem'], ['useLabel', 'Use {0_label}'], ['useDuration', '300'], ['showUseGizmo', 'true']]], ['comp'], ['setc', 'allowRepeatedUse', 'true'], ['compOf', 'CompProperties_UseEffectDestroySelf', []]],
    pick: { field: 'hediffDef', what: 'hediff', template: 'hediff' } },
  // ---- when held ----
  { id: 'heldAbility', g: 'held', t: ['Gives an ability while held', 'Da una habilidad al empuñarla'], kinds: ['meleeWeapon', 'rangedWeapon'], comp: 'CompProperties_EquippableAbility', f: ['abilityDef'], add: [['comp']], pick: { field: 'abilityDef', what: 'ability', template: 'psycast' } },
  { id: 'heldStats', g: 'held', t: ['Changes stats while held', 'Cambia estadísticas al empuñarla'], kinds: ['meleeWeapon', 'rangedWeapon'], f: ['equippedStatOffsets'], add: [['add', 'equippedStatOffsets']] },
  { id: 'meleeAttacks', g: 'held', t: ['Melee attacks', 'Ataques cuerpo a cuerpo'], kinds: ['meleeWeapon', 'rangedWeapon', 'item', 'animal', 'race'], core: ['meleeWeapon', 'animal'], f: ['tools'], add: [['add', 'tools']] },
  { id: 'shooting', g: 'held', t: ['Shoots', 'Dispara'], kinds: ['rangedWeapon', 'meleeWeapon'], core: ['rangedWeapon'], f: ['verbs'],
    add: [['addItem', 'verbs'], ['set', 'verbs/li[last]/verbClass', 'Verb_Shoot'], ['set', 'verbs/li[last]/hasStandardCommand', 'true'], ['set', 'verbs/li[last]/defaultProjectile', 'Bullet_Revolver'], ['set', 'verbs/li[last]/warmupTime', '1'], ['set', 'verbs/li[last]/range', '20'], ['set', 'verbs/li[last]/soundCast', 'Shot_Revolver']] },
  // ---- when it hits (the bullet) and when a melee hit lands ----
  { id: 'bulletLink', g: 'hits', t: ['Its bullet', 'Su bala'], kinds: ['rangedWeapon'], core: ['rangedWeapon'], special: 'bulletLink' },
  { id: 'pCore', g: 'hits', t: ['The bullet', 'La bala'], kinds: ['projectile'], core: ['projectile'], f: ['projectile/damageDef', 'projectile/damageAmountBase', 'projectile/armorPenetrationBase', 'projectile/stoppingPower', 'projectile/speed'] },
  { id: 'pExplodes', g: 'hits', t: ['Explodes on impact', 'Explota al impactar'], kinds: ['projectile'], has: 'projectile/explosionRadius',
    f: ['projectile/explosionRadius', 'projectile/damageDef', 'projectile/explosionChanceToStartFire', 'projectile/explosionDamageFalloff', 'projectile/postExplosionSpawnThingDef', 'projectile/postExplosionSpawnChance', 'projectile/postExplosionSpawnThingCount', 'projectile/postExplosionGasType', 'projectile/preExplosionSpawnThingDef'],
    add: [['set', 'thingClass', 'Projectile_Explosive'], ['set', 'projectile/explosionRadius', '2.9'], ['set', 'projectile/damageDef', 'Bomb']], after: 'forcedMiss', remove: ['thingClass', 'projectile/explosionRadius', 'projectile/postExplosionSpawnThingDef', 'projectile/postExplosionGasType'],
    presetBase: 'projectile', managed: ['damageDef', 'explosionChanceToStartFire', 'postExplosionSpawnThingDef', 'postExplosionSpawnChance', 'postExplosionSpawnThingCount', 'postExplosionGasType', 'damageAmountBase'],
    presets: [
      { t: ['Blast', 'Explosión'], set: { damageDef: 'Bomb', explosionRadius: '2.9' } },
      { t: ['Fire', 'Fuego'], set: { damageDef: 'Flame', explosionRadius: '2.4', explosionChanceToStartFire: '1' } },
      { t: ['Napalm (fire + fuel puddles)', 'Napalm (fuego + charcos de combustible)'], set: { damageDef: 'Flame', explosionRadius: '3.4', explosionChanceToStartFire: '1', postExplosionSpawnThingDef: 'Filth_Fuel', postExplosionSpawnChance: '1' } },
      { t: ['Smoke only (no damage)', 'Solo humo (sin daño)'], set: { damageDef: 'Smoke', explosionRadius: '5.9', postExplosionGasType: 'BlindSmoke' } },
      { t: ['Toxic gas', 'Gas tóxico'], set: { damageDef: 'Smoke', explosionRadius: '4.9', postExplosionGasType: 'ToxGas' } },
      { t: ['Extinguisher foam (no damage)', 'Espuma extintora (sin daño)'], set: { damageDef: 'Extinguish', explosionRadius: '4.9', postExplosionSpawnThingDef: 'Filth_FireFoam', postExplosionSpawnChance: '1' } },
      { t: ['EMP (stuns machines)', 'EMP (aturde máquinas)'], set: { damageDef: 'EMP', explosionRadius: '3.9' } },
    ] },
  { id: 'pHediff', g: 'hits', t: ['Gives hediffs (sleep, sickness, cancer, hunger...)', 'Da hediffs (sueño, enfermedad, cáncer, hambre...)'], kinds: ['projectile'], special: 'hitHediff', mode: 'bullet' },
  { id: 'pExtra', g: 'hits', t: ['Extra damage', 'Daño extra'], kinds: ['projectile'], f: ['projectile/extraDamages'], add: [['add', 'projectile/extraDamages']] },
  { id: 'mHitHediff', g: 'meleeHit', t: ['Gives hediffs (poison, sleep...)', 'Da hediffs (veneno, sueño...)'], kinds: ['meleeWeapon', 'rangedWeapon', 'animal'], special: 'hitHediff', mode: 'melee' },
  // ---- damage kinds (made for hit hediffs) ----
  { id: 'dCore', g: 'hits', t: ['The damage kind', 'El tipo de daño'], kinds: ['damage'], core: ['damage'], f: ['deathMessage', 'armorCategory', 'hediff', 'harmsHealth', 'defaultDamage'] },
  { id: 'dHediffs', g: 'hits', t: ['Hediffs it gives', 'Hediffs que da'], kinds: ['damage'], core: ['damage'], list: 'additionalHediffs', item: ['hediff', 'severityPerDamageDealt', 'severityFixed'] },
  // ---- when worn ----
  { id: 'hidesBody', g: 'worn', t: ['Hides parts of the body when worn (head, hair, eyes…)', 'Oculta partes del cuerpo al llevarla (cabeza, pelo, ojos…)'], kinds: ['apparel'], f: ['apparel/renderSkipFlags'], add: [['addItem', 'apparel/renderSkipFlags', 'Hair']], note: 'cd.hidesNote' },
  { id: 'wearing', g: 'worn', t: ['How it is worn', 'Cómo se lleva'], kinds: ['apparel'], core: ['apparel'], f: ['apparel/layers', 'apparel/bodyPartGroups', 'apparel/tags', 'apparel/wornGraphicPath'] },
  { id: 'wornHediff', g: 'worn', t: ['Gives a hediff while worn', 'Da un hediff mientras se lleva'], kinds: ['apparel'], comp: 'CompProperties_CauseHediff_Apparel', f: ['hediff', 'part'], add: [['comp']], pick: { field: 'hediff', what: 'hediff', template: 'hediff' } },
  { id: 'wornStats', g: 'worn', t: ['Changes stats while worn', 'Cambia estadísticas al llevarla'], kinds: ['apparel'], f: ['equippedStatOffsets'], add: [['add', 'equippedStatOffsets']] },
  { id: 'armor', g: 'worn', t: ['Armor', 'Armadura'], kinds: ['apparel'], f: ['statBases/ArmorRating_Sharp', 'statBases/ArmorRating_Blunt', 'statBases/ArmorRating_Heat', 'statBases/StuffEffectMultiplierArmor'], add: [['set', 'statBases/ArmorRating_Sharp', '0.3']] },
  { id: 'warmth', g: 'worn', t: ['Keeps warm / cool', 'Abriga / protege del calor'], kinds: ['apparel'], f: ['statBases/Insulation_Cold', 'statBases/Insulation_Heat', 'statBases/StuffEffectMultiplierInsulation_Cold', 'statBases/StuffEffectMultiplierInsulation_Heat'], add: [['set', 'statBases/Insulation_Cold', '10']] },
  // ---- nearby ----
  { id: 'irradiates', g: 'near', t: ['Irradiates (a hediff builds up nearby)', 'Irradia (un hediff crece cerca)'], kinds: LOOSE, comp: 'CompProperties_GiveHediffSeverity', pre: ['tickerType'], f: ['hediff', 'range', 'severityPerSecond', 'allowMechs'],
    add: [['set', 'tickerType', 'Normal'], ['comp'], ['setc', 'range', '4.9'], ['setc', 'severityPerSecond', '0.005'], ['setc', 'allowMechs', 'false']], pick: { field: 'hediff', what: 'hediff', template: 'auraHediff' }, note: 'bld.nearNote' },
  { id: 'aura', g: 'near', t: ['Aura (a hediff while near it)', 'Aura (un hediff mientras se está cerca)'], kinds: LOOSE, comp: 'CompProperties_CauseHediff_AoE', pre: ['tickerType'], f: ['hediff', 'range', 'checkInterval', 'ignoreMechs', 'canTargetSelf', 'drawLines'],
    add: [['set', 'tickerType', 'Normal'], ['comp'], ['setc', 'range', '5.9'], ['setc', 'checkInterval', '60'], ['setc', 'canTargetSelf', 'false'], ['setc', 'drawLines', 'false']], pick: { field: 'hediff', what: 'hediff', template: 'auraHediff' }, note: 'bld.auraNote' },
  { id: 'light', g: 'near', t: ['Gives light', 'Da luz'], kinds: ['building', 'item', 'animal'], comp: 'CompProperties_Glower', f: ['glowRadius', 'glowColor'], add: [['comp'], ['setc', 'glowRadius', '6'], ['setc', 'glowColor', '(217,217,208,0)']] },
  // ---- when hit or destroyed ----
  { id: 'explodes', g: 'damaged', t: ['Explodes', 'Explota'], kinds: ['item', 'building', 'drug', 'animal', 'meleeWeapon', 'rangedWeapon', 'apparel'], comp: 'CompProperties_Explosive',
    f: ['explosiveRadius', 'explosiveDamageType', 'damageAmountBase', 'armorPenetrationBase', 'damageFalloff', 'chanceToStartFire', 'postExplosionSpawnThingDef', 'postExplosionSpawnChance', 'postExplosionSpawnThingCount', 'postExplosionGasType', 'explodeOnKilled', 'explodeOnDestroyed', 'startWickHitPointsPercent', 'wickTicks', 'startWickOnDamageTaken'],
    pre: ['tickerType'],
    add: [['set', 'tickerType', 'Normal'], ['comp'], ['setc', 'explosiveRadius', '2.9'], ['setc', 'explosiveDamageType', 'Bomb'], ['setc', 'explodeOnKilled', 'true'], ['setc', 'startWickHitPointsPercent', '0.5'], ['setc', 'wickTicks', '120']],
    // quick choices taken from the game's own explosives (smoke launcher, firefoam popper...)
    managed: ['explosiveDamageType', 'damageAmountBase', 'chanceToStartFire', 'postExplosionSpawnThingDef', 'postExplosionSpawnChance', 'postExplosionSpawnThingCount', 'postExplosionGasType', 'applyDamageToExplosionCellsNeighbors'],
    presets: [
      { t: ['Blast', 'Explosión'], set: { explosiveDamageType: 'Bomb', explosiveRadius: '3.9', chanceToStartFire: '0.2' } },
      { t: ['Fire', 'Fuego'], set: { explosiveDamageType: 'Flame', explosiveRadius: '2.9', chanceToStartFire: '1' } },
      { t: ['Napalm (fire + fuel puddles)', 'Napalm (fuego + charcos de combustible)'], set: { explosiveDamageType: 'Flame', explosiveRadius: '3.9', chanceToStartFire: '1', postExplosionSpawnThingDef: 'Filth_Fuel', postExplosionSpawnChance: '1', postExplosionSpawnThingCount: '1' } },
      { t: ['Smoke only (no damage)', 'Solo humo (sin daño)'], set: { explosiveDamageType: 'Smoke', explosiveRadius: '6.9', postExplosionGasType: 'BlindSmoke' } },
      { t: ['Toxic gas', 'Gas tóxico'], set: { explosiveDamageType: 'Smoke', explosiveRadius: '5.9', postExplosionGasType: 'ToxGas' } },
      { t: ['Extinguisher foam (no damage)', 'Espuma extintora (sin daño)'], set: { explosiveDamageType: 'Extinguish', explosiveRadius: '9.9', postExplosionSpawnThingDef: 'Filth_FireFoam', postExplosionSpawnChance: '1', postExplosionSpawnThingCount: '1', applyDamageToExplosionCellsNeighbors: 'true' } },
      { t: ['EMP (stuns machines)', 'EMP (aturde máquinas)'], set: { explosiveDamageType: 'EMP', explosiveRadius: '5.9' } },
      { t: ['Harmless pop', 'Estallido inofensivo'], set: { explosiveDamageType: 'Bomb', explosiveRadius: '1.9', damageAmountBase: '0' } },
    ] },
  // ---- as a material ----
  { id: 'stuff', g: 'material', t: ['Is a material (things can be made from it)', 'Es un material (se pueden hacer cosas con él)'], kinds: ['item'], has: 'stuffProps',
    f: ['stuffProps/categories', 'stuffProps/color', 'stuffProps/commonality', 'stuffProps/stuffAdjective', 'statBases/StuffPower_Armor_Sharp', 'statBases/StuffPower_Armor_Blunt', 'statBases/StuffPower_Armor_Heat', 'statBases/StuffPower_Insulation_Cold', 'statBases/StuffPower_Insulation_Heat', 'statBases/SharpDamageMultiplier', 'statBases/BluntDamageMultiplier', 'stuffProps/statFactors'],
    add: [['addItem', 'stuffProps/categories', 'Metallic'], ['set', 'stuffProps/color', '(150,150,150)'], ['set', 'stuffProps/commonality', '0.5'], ['set', 'statBases/StuffPower_Armor_Sharp', '0.5'], ['set', 'statBases/StuffPower_Insulation_Cold', '3']], remove: ['stuffProps'] },
  // ---- where it comes from ----
  { id: 'madeAt', g: 'source', t: ['Made at a workbench', 'Se fabrica en una mesa'], kinds: ITEMS, special: 'madeAt' },
  { id: 'mined', g: 'source', t: ['Mined from rock', 'Se saca de la roca'], kinds: ['item'], special: 'mined' },
  { id: 'deep', g: 'source', t: ['Deep drilling', 'Perforación profunda'], kinds: ['item'], f: ['deepCommonality', 'deepCountPerPortion', 'deepLumpSizeRange'], add: [['set', 'deepCommonality', '1'], ['set', 'deepCountPerPortion', '40'], ['set', 'deepLumpSizeRange', '10~20']] },
  { id: 'butchered', g: 'source', t: ['From butchering animals', 'De la carnicería de animales'], kinds: ['item', 'food'], special: 'butchered' },
  { id: 'harvested', g: 'source', t: ['Harvested from a plant', 'Se cosecha de una planta'], kinds: ['item', 'food', 'drug', 'medicine'], special: 'harvested' },
  { id: 'growing', g: 'source', t: ['Growing and harvest', 'Crecimiento y cosecha'], kinds: ['plant'], core: ['plant'], f: ['plant/harvestedThingDef', 'plant/harvestYield', 'plant/growDays', 'plant/sowTags', 'plant/sowMinSkill', 'plant/fertilityMin', 'plant/fertilitySensitivity', 'plant/purpose'] },
  // ---- building ----
  { id: 'built', g: 'building', t: ['Built from the menu', 'Se construye desde el menú'], kinds: ['building'], core: ['building'], f: ['designationCategory', 'statBases/WorkToBuild', 'researchPrerequisites', 'constructionSkillPrerequisite'], add: [['set', 'designationCategory', 'Furniture']] },
  { id: 'size', g: 'building', t: ['Size and walking', 'Tamaño y paso'], kinds: ['building'], f: ['size', 'rotatable', 'passability', 'pathCost', 'fillPercent'], add: [['set', 'size', '(1,1)']] },
  { id: 'sit', g: 'building', t: ['Can be sat on', 'Se puede sentar'], kinds: ['building'], f: ['building/isSittable', 'statBases/Comfort'], add: [['set', 'building/isSittable', 'true'], ['set', 'statBases/Comfort', '0.5']], remove: ['building/isSittable', 'statBases/Comfort'] },
  { id: 'power', g: 'building', t: ['Uses power', 'Usa electricidad'], kinds: ['building'], comp: 'CompProperties_Power', f: ['basePowerConsumption'], add: [['comp'], ['setc', 'compClass', 'CompPowerTrader'], ['setc', 'basePowerConsumption', '50']] },
  { id: 'quality', g: 'building', t: ['Has quality', 'Tiene calidad'], kinds: ['building', 'meleeWeapon', 'rangedWeapon', 'apparel', 'item'], compClass: 'CompQuality', add: [['compc']] },
  { id: 'minify', g: 'building', t: ['Can be moved (uninstalled)', 'Se puede mover (desinstalar)'], kinds: ['building'], f: ['minifiedDef'], add: [['set', 'minifiedDef', 'MinifiedThing']] },
  { id: 'bench', g: 'building', t: ['Is a workbench (bills)', 'Es una mesa de trabajo (encargos)'], kinds: ['building'], has: 'inspectorTabs', f: ['thingClass', 'hasInteractionCell', 'interactionCellOffset', 'inspectorTabs'],
    add: [['set', 'thingClass', 'Building_WorkTable'], ['set', 'hasInteractionCell', 'true'], ['set', 'interactionCellOffset', '(0,0,-1)'], ['addItem', 'inspectorTabs', 'ITab_Bills']] },
  // ---- animals ----
  { id: 'aBody', g: 'body', t: ['Body', 'Cuerpo'], kinds: ['animal', 'race'], core: ['animal', 'race'], f: ['race/body', 'race/baseBodySize', 'race/baseHealthScale', 'statBases/MoveSpeed', 'race/baseHungerRate', 'race/foodType', 'race/hasGenders'] },
  { id: 'aTemp', g: 'body', t: ['Temperatures it can stand', 'Temperaturas que aguanta'], kinds: ['animal', 'race'], core: ['animal', 'race'], f: ['statBases/ComfyTemperatureMin', 'statBases/ComfyTemperatureMax'] },
  { id: 'aLife', g: 'body', t: ['Life and young', 'Vida y crías'], kinds: ['animal', 'race'], core: ['animal'], f: ['race/lifeExpectancy', 'race/gestationPeriodDays', 'race/mateMtbHours', 'race/lifeStageAges'] },
  { id: 'aMeat', g: 'butcher', t: ['Meat', 'Carne'], kinds: ['animal', 'race'], core: ['animal'], f: ['statBases/MeatAmount', 'race/meatLabel', 'race/useMeatFrom', 'race/specificMeatDef', 'race/meatColor', 'race/hasMeat'] },
  { id: 'aLeather', g: 'butcher', t: ['Leather (skin)', 'Cuero (piel)'], kinds: ['animal', 'race'], core: ['animal'], f: ['race/leatherDef', 'statBases/LeatherAmount', 'race/useLeatherFrom'] },
  { id: 'aButcher', g: 'butcher', t: ['Other things it gives when butchered', 'Otras cosas que da al despiezarlo'], kinds: ['animal', 'race', 'building', 'item'], f: ['butcherProducts', 'smeltProducts'], add: [['add', 'butcherProducts']] },
  { id: 'aBlood', g: 'butcher', t: ['Its blood, and how much it bleeds (0 = never)', 'Su sangre, y cuánto sangra (0 = nunca)'], kinds: ['animal', 'race'], f: ['race/bloodDef', 'race/bleedRateFactor', 'race/fleshType'], add: [['set', 'race/bleedRateFactor', '0']], remove: ['race/bleedRateFactor'] },
  { id: 'aKilled', g: 'dies', t: ['Things left when it dies', 'Cosas que deja al morir'], kinds: ['animal', 'race', 'building'], f: ['killedLeavings'], add: [['add', 'killedLeavings']] },
  { id: 'aPrey', g: 'behavior', t: ['Predator or prey', 'Depredador o presa'], kinds: ['animal'], core: ['animal'], f: ['race/predator', 'race/maxPreyBodySize', 'race/canBePredatorPrey'] },
  { id: 'aBehavior', g: 'behavior', t: ['Wildness and temper', 'Salvajismo y carácter'], kinds: ['animal'], f: ['statBases/Wildness', 'race/herdAnimal', 'race/roamMtbDays', 'race/manhunterOnDamageChance', 'race/manhunterOnTameFailChance', 'race/nuzzleMtbHours', 'race/petness', 'race/nameOnTameChance'], add: [['set', 'race/manhunterOnTameFailChance', '0.1']] },
  { id: 'aTraining', g: 'behavior', t: ['Intelligence and training', 'Inteligencia y entrenamiento'], kinds: ['animal'], f: ['race/intelligence', 'race/trainability', 'race/specialTrainables', 'race/packAnimal'], add: [['set', 'race/trainability', 'Intermediate']] },
  { id: 'aWild', g: 'behavior', t: ['Where it lives in the wild', 'Dónde vive en estado salvaje'], kinds: ['animal'], f: ['race/wildBiomes'], add: [['add', 'race/wildBiomes']] },
  { id: 'aMilk', g: 'produces', t: ['Gives milk (or anything) when milked', 'Da leche (o lo que sea) al ordeñarlo'], kinds: ['animal'], comp: 'CompProperties_Milkable', f: ['milkDef', 'milkAmount', 'milkIntervalDays', 'milkFemaleOnly'], add: [['comp'], ['setc', 'milkDef', 'Milk'], ['setc', 'milkAmount', '10'], ['setc', 'milkIntervalDays', '1']] },
  { id: 'aWool', g: 'produces', t: ['Gives wool (or anything) when sheared', 'Da lana (o lo que sea) al esquilarlo'], kinds: ['animal'], comp: 'CompProperties_Shearable', f: ['woolDef', 'woolAmount', 'shearIntervalDays'], add: [['comp'], ['setc', 'woolDef', 'WoolSheep'], ['setc', 'woolAmount', '30'], ['setc', 'shearIntervalDays', '10']] },
  { id: 'aEggs', g: 'produces', t: ['Lays eggs', 'Pone huevos'], kinds: ['animal'], comp: 'CompProperties_EggLayer', f: ['eggUnfertilizedDef', 'eggFertilizedDef', 'eggLayIntervalDays', 'eggCountRange', 'eggFertilizationCountMax', 'eggProgressUnfertilizedMax'],
    add: [['comp'], ['setc', 'eggUnfertilizedDef', 'EggChickenUnfertilized'], ['setc', 'eggFertilizedDef', 'EggChickenFertilized'], ['setc', 'eggLayIntervalDays', '1'], ['setc', 'eggCountRange', '1'], ['setc', 'eggFertilizationCountMax', '1']] },
  // ---- creature events ----
  { id: 'spawnItem', g: 'often', t: ['Leaves an item (spawns something)', 'Deja un objeto (genera algo)'], kinds: ['animal', 'race', 'building', 'item'], comp: 'CompProperties_Spawner', f: ['thingToSpawn', 'spawnCount', 'spawnIntervalRange', 'spawnMaxAdjacent', 'showMessageIfOwned'],
    add: [['comp'], ['setc', 'thingToSpawn', 'InsectJelly'], ['setc', 'spawnCount', '5'], ['setc', 'spawnIntervalRange', '60000~120000'], ['setc', 'spawnMaxAdjacent', '40']] },
  { id: 'spawnFilth', g: 'often', t: ['Leaves filth around (slime, ash, blood...)', 'Deja suciedad (baba, ceniza, sangre...)'], kinds: ['animal', 'race', 'building', 'item'], comp: 'CompProperties_SpawnerFilth', f: ['filthDef', 'spawnMtbHours', 'spawnRadius', 'spawnCountOnSpawn'],
    add: [['comp'], ['setc', 'filthDef', 'Filth_Slime'], ['setc', 'spawnMtbHours', '8'], ['setc', 'spawnRadius', '1'], ['setc', 'spawnCountOnSpawn', '0']] },
  { id: 'randomHediff', g: 'often', t: ['Gets a hediff now and then', 'Recibe un hediff de vez en cuando'], kinds: ['animal', 'race'], special: 'hediffGiver' },
  { id: 'deathAction', g: 'dies', t: ['Explodes or leaves a cloud when it dies', 'Explota o deja una nube al morir'], kinds: ['animal', 'race'], f: ['race/deathAction/workerClass'], add: [['set', 'race/deathAction/workerClass', 'DeathActionWorker_SmallExplosion']], remove: ['race/deathAction'], note: 'bld.deathNote' },
  { id: 'kindLink', g: 'animal', t: ['Kind (makes it appear in the game)', 'Tipo (lo hace aparecer en el juego)'], kinds: ['animal'], core: ['animal'], special: 'kindLink' },
  // ---- people and kinds (PawnKindDef) ----
  { id: 'kCore', g: 'people', t: ['Who they are', 'Quiénes son'], kinds: ['pawnKind'], core: ['pawnKind'], f: ['race', 'defaultFactionDef', 'combatPower', 'isFighter', 'trader', 'xenotypeSet'] },
  { id: 'kSkills', g: 'skillsG', t: ['Skills (e.g. shooting 18-20)', 'Habilidades (p. ej. disparo 18-20)'], kinds: ['pawnKind'], f: ['skills', 'extraSkillLevels', 'minTotalSkillLevels', 'minBestSkillLevel', 'requiredWorkTags', 'disabledWorkTags'], add: [['addItem', 'skills'], ['set', 'skills/li[last]/skill', 'Shooting'], ['set', 'skills/li[last]/range', '18~20']] },
  { id: 'kStory', g: 'people', t: ['Backstories, traits, age and gender', 'Trasfondos, rasgos, edad y género'], kinds: ['pawnKind'], f: ['fixedAdultBackstories', 'fixedChildBackstories', 'backstoryFiltersOverride', 'forcedTraits', 'disallowedTraits', 'chronologicalAgeRange', 'minGenerationAge', 'maxGenerationAge', 'fixedGender'], add: [['add', 'forcedTraits']] },
  { id: 'kHealth', g: 'healthG', t: ['Starts with hediffs (sick, implants, missing parts...)', 'Empieza con hediffs (enfermo, implantes, partes perdidas...)'], kinds: ['pawnKind'], f: ['startingHediffs', 'missingParts', 'existingDamage', 'forcedAddictions', 'chemicalAddictionChance', 'techHediffsRequired', 'techHediffsTags', 'techHediffsChance', 'techHediffsMoney'], add: [['addItem', 'startingHediffs'], ['set', 'startingHediffs/li[last]/def', 'Asthma'], ['set', 'startingHediffs/li[last]/chance', '0.5']], note: 'bld.secretNote' },
  { id: 'kLooks', g: 'look', t: ['Looks: hair, beard, tattoos, colours', 'Aspecto: pelo, barba, tatuajes, colores'], kinds: ['pawnKind'], f: ['styleItemTags', 'forcedHair', 'forcedHairColor', 'skinColorOverride', 'apparelColor', 'favoriteColor', 'labelMale', 'labelFemale', 'labelPlural'], add: [['addItem', 'styleItemTags'], ['set', 'styleItemTags/li[last]/tag', 'TattooFaceTribal'], ['set', 'styleItemTags/li[last]/baseWeight', '1']], note: 'bld.styleNote' },
  { id: 'kGear', g: 'gearG', t: ['Their gear', 'Su equipo'], kinds: ['pawnKind'], f: ['weaponTags', 'weaponMoney', 'apparelTags', 'apparelMoney', 'apparelRequired', 'specificApparelRequirements', 'itemQuality', 'biocodeWeaponChance', 'nakedChance'], add: [['addItem', 'weaponTags', 'Gun']] },
  { id: 'kInventory', g: 'gearG', t: ['What they carry', 'Lo que llevan'], kinds: ['pawnKind'], f: ['fixedInventory', 'inventoryOptions', 'invNutrition', 'invFoodDef', 'combatEnhancingDrugsChance'], add: [['add', 'fixedInventory']] },
  { id: 'kBehaviour', g: 'people', t: ['In fights and as prisoners', 'En combate y como prisioneros'], kinds: ['pawnKind'], f: ['fleeHealthThresholdRange', 'canBeSapper', 'isGoodBreacher', 'factionLeader', 'factionHostileOnKill', 'acceptArrestChanceFactor', 'basePrisonBreakMtbDays', 'initialWillRange', 'initialResistanceRange'], add: [['set', 'acceptArrestChanceFactor', '0.5']] },
  { id: 'kAbilities', g: 'people', t: ['Abilities (and psycasts)', 'Habilidades (y psicohechizos)'], kinds: ['pawnKind'], f: ['abilities'], add: [['add', 'abilities']], note: 'bld.abilityNote' },
  { id: 'kAnimal', g: 'people', t: ['As a wild animal', 'Como animal salvaje'], kinds: ['pawnKind'], f: ['ecoSystemWeight', 'wildGroupSize', 'lifeStages'], add: [['set', 'ecoSystemWeight', '0.5']] },
  // ---- factions ----
  { id: 'fCore', g: 'faction', t: ['The faction', 'La facción'], kinds: ['faction'], core: ['faction'], f: ['pawnSingular', 'pawnsPlural', 'leaderTitle', 'colorSpectrum', 'factionIconPath', 'techLevel'] },
  { id: 'fPeople', g: 'faction', t: ['Its people', 'Su gente'], kinds: ['faction'], core: ['faction'], special: 'factionPeople' },
  { id: 'fGroups', g: 'faction', t: ['Who comes in raids, caravans and towns', 'Quién viene en asaltos, caravanas y pueblos'], kinds: ['faction'], core: ['faction'], list: 'pawnGroupMakers', item: ['kindDef', 'options', 'traders', 'carriers', 'guards'] },
  { id: 'fGear', g: 'faction', t: ['Your weapons and apparel they use', 'Tus armas y ropa que usan'], kinds: ['faction'], core: ['faction'], special: 'factionGear' },
  { id: 'fHostile', g: 'faction', t: ['Friend or enemy', 'Amigo o enemigo'], kinds: ['faction'], f: ['permanentEnemy', 'naturalEnemy', 'canSiege', 'canStageAttacks'], add: [['set', 'naturalEnemy', 'true']] },
  { id: 'fGenes', g: 'faction', t: ['Xenotypes (Biotech)', 'Xenotipos (Biotech)'], kinds: ['faction'], f: ['xenotypeSet'], add: [['add', 'xenotypeSet']] },
  { id: 'fStories', g: 'faction', t: ['Backstories of its people', 'Trasfondos de su gente'], kinds: ['faction'], f: ['backstoryFilters'], add: [['add', 'backstoryFilters']] },
  { id: 'fTrade', g: 'faction', t: ['Traders', 'Comerciantes'], kinds: ['faction'], f: ['caravanTraderKinds', 'visitorTraderKinds', 'baseTraderKinds'] },
  { id: 'fWorld', g: 'faction', t: ['On the world map', 'En el mapa del mundo'], kinds: ['faction'], f: ['settlementGenerationWeight', 'requiredCountAtGameStart', 'maxConfigurableAtWorldCreation', 'settlementTexturePath', 'allowedArrivalTemperatureRange'] },
  { id: 'fCulture', g: 'faction', t: ['Culture and beliefs (Ideology)', 'Cultura y creencias (Ideology)'], kinds: ['faction'], f: ['allowedCultures', 'requiredMemes', 'disallowedMemes', 'classicIdeo'], add: [['add', 'requiredMemes']] },
  // ---- genes, xenotypes, abilities, backstories ----
  { id: 'gCore', g: 'gene', t: ['The gene', 'El gen'], kinds: ['gene'], core: ['gene'], f: ['iconPath', 'displayCategory', 'biostatCpx', 'biostatMet', 'biostatArc', 'exclusionTags', 'prerequisite'], note: 'bld.geneMetNote' },
  { id: 'gNeeds', g: 'geneBody', t: ['Never eats / never sleeps... (needs off or on)', 'Nunca come / nunca duerme... (necesidades sí o no)'], kinds: ['gene'], f: ['disablesNeeds', 'enablesNeeds'], add: [['addItem', 'disablesNeeds', 'Rest']], note: 'bld.geneNeedsNote' },
  { id: 'gAging', g: 'geneBody', t: ['Ages slower / never ages', 'Envejece más lento / nunca envejece'], kinds: ['gene'], f: ['biologicalAgeTickFactorFromAgeCurve'], add: [['add', 'biologicalAgeTickFactorFromAgeCurve'], ['addItem', 'biologicalAgeTickFactorFromAgeCurve/points', '(13, 1)'], ['addItem', 'biologicalAgeTickFactorFromAgeCurve/points', '(18.5, 0.5)']], note: 'bld.geneAgeNote' },
  { id: 'gStats', g: 'geneBody', t: ['Changes stats (speed, lifespan, learning, healing...)', 'Cambia estadísticas (velocidad, vida, aprendizaje, curación...)'], kinds: ['gene'], f: ['statOffsets', 'statFactors'], add: [['add', 'statFactors']], note: 'bld.geneStatsNote' },
  { id: 'gCondStats', g: 'geneBody', t: ['Stats that change only sometimes (in sunlight...)', 'Estadísticas que cambian a veces (al sol...)'], kinds: ['gene'], f: ['conditionalStatAffecters'], add: [['add', 'conditionalStatAffecters']] },
  { id: 'gCaps', g: 'geneBody', t: ['Changes capacities (moving, sight, breathing...)', 'Cambia capacidades (moverse, vista, respirar...)'], kinds: ['gene'], f: ['capMods'], add: [['add', 'capMods']] },
  { id: 'gBody', g: 'geneBody', t: ['Body (type, head, fur, fertility)', 'Cuerpo (tipo, cabeza, pelaje, fertilidad)'], kinds: ['gene'], f: ['bodyType', 'forcedHeadTypes', 'fur', 'sterilize', 'minAgeActive', 'lovinMTBFactor'], add: [['set', 'bodyType', 'Hulk']] },
  { id: 'gPain', g: 'geneHealth', t: ['Pain', 'Dolor'], kinds: ['gene'], f: ['painOffset', 'painFactor'], add: [['set', 'painFactor', '0.5']] },
  { id: 'gImmune', g: 'geneHealth', t: ['Immunities (diseases, cancer, damage kinds...)', 'Inmunidades (enfermedades, cáncer, tipos de daño...)'], kinds: ['gene'], f: ['makeImmuneTo', 'hediffGiversCannotGive', 'damageFactors', 'preventPermanentWounds'], add: [['addItem', 'hediffGiversCannotGive', 'Carcinoma']] },
  { id: 'gEnviron', g: 'geneHealth', t: ['Environment (sunlight, toxic gas, vacuum, raw food)', 'Entorno (sol, gas tóxico, vacío, comida cruda)'], kinds: ['gene'], f: ['dislikesSunlight', 'immuneToToxGasExposure', 'immuneToVacuumBurns', 'foodPoisoningChanceFactor', 'dontMindRawFood'], add: [['set', 'immuneToToxGasExposure', 'true']] },
  { id: 'gDrugs', g: 'geneHealth', t: ['Drugs and addiction', 'Drogas y adicción'], kinds: ['gene'], f: ['chemical', 'addictionChanceFactor', 'overdoseChanceFactor', 'toleranceBuildupFactor'], add: [['set', 'addictionChanceFactor', '0.5']] },
  { id: 'gMind', g: 'geneMind', t: ['Mind and behavior (breaks, fights, romance...)', 'Mente y conducta (crisis, peleas, romance...)'], kinds: ['gene'], f: ['mentalBreakMtbDays', 'mentalBreakDef', 'socialFightChanceFactor', 'aggroMentalBreakSelectionChanceFactor', 'prisonBreakMTBFactor', 'missingGeneRomanceChanceFactor'], add: [['set', 'socialFightChanceFactor', '2']] },
  { id: 'gTraits', g: 'geneMind', t: ['Forces or blocks traits', 'Obliga o bloquea rasgos'], kinds: ['gene'], f: ['forcedTraits', 'suppressedTraits'], add: [['add', 'forcedTraits']] },
  { id: 'gAbilities', g: 'geneMind', t: ['Gives abilities', 'Da habilidades'], kinds: ['gene'], f: ['abilities'], add: [['add', 'abilities']] },
  { id: 'gWork', g: 'geneSkills', t: ['Skills and work (aptitudes, passions, work it refuses)', 'Habilidades y trabajo (aptitudes, pasiones, trabajos que rechaza)'], kinds: ['gene'], f: ['aptitudes', 'passionMod', 'disabledWorkTags'], add: [['add', 'aptitudes']] },
  { id: 'gLooks', g: 'geneLooks', t: ['Looks (skin, hair, beard, tattoos)', 'Aspecto (piel, pelo, barba, tatuajes)'], kinds: ['gene'], f: ['skinColorOverride', 'skinColorBase', 'hairColorOverride', 'forcedHair', 'neverGrayHair', 'womenCanHaveBeards', 'tattoosVisible', 'hairTagFilter', 'beardTagFilter'], add: [['set', 'skinColorOverride', '(0.5, 0.7, 0.9)']] },
  { id: 'gParts', g: 'geneLooks', t: ['Extra body parts drawn (horns, tails, ears...)', 'Partes extra dibujadas (cuernos, colas, orejas...)'], kinds: ['gene'], f: ['renderNodeProperties'], add: [['add', 'renderNodeProperties']] },
  { id: 'gSounds', g: 'geneLooks', t: ['Sounds', 'Sonidos'], kinds: ['gene'], f: ['soundCall', 'soundWounded', 'soundDeath'], add: [['set', 'soundCall', 'Pawn_Muffalo_Call']] },
  { id: 'gAura', g: 'geneMind', t: ['Irradiates or aura (needs code)', 'Irradia o aura (necesita código)'], kinds: ['gene'], special: 'needsCode' },
  { id: 'xCore', g: 'gene', t: ['The xenotype', 'El xenotipo'], kinds: ['xenotype'], core: ['xenotype'], f: ['genes', 'inheritable', 'iconPath', 'descriptionShort', 'combatPowerFactor'] },
  { id: 'abCore', g: 'knowledge', t: ['The ability', 'La habilidad'], kinds: ['ability'], core: ['ability'], f: ['level', 'iconPath', 'statBases', 'verbProperties/range', 'verbProperties/minRange', 'verbProperties/warmupTime', 'hostile'] },
  { id: 'abHediff', g: 'knowledge', t: ['Gives its target a hediff', 'Da a su objetivo un hediff'], kinds: ['ability'], comp: 'CompProperties_AbilityGiveHediff', f: ['hediffDef', 'durationMultiplier', 'psychic'], add: [['comp'], ['setc', 'compClass', 'CompAbilityEffect_GiveHediff']], pick: { field: 'hediffDef', what: 'hediff', template: 'hediff' } },
  { id: 'bCore', g: 'knowledge', t: ['The story', 'La historia'], kinds: ['backstory'], core: ['backstory'], f: ['title', 'titleFemale', 'titleShort', 'titleShortFemale', 'slot', 'spawnCategories', 'shuffleable'] },
  { id: 'bSkills', g: 'skillsG', t: ['Skills and work', 'Habilidades y trabajo'], kinds: ['backstory'], core: ['backstory'], f: ['skillGains', 'workDisables', 'requiredWorkTags'] },
  { id: 'bTraits', g: 'trait', t: ['Traits', 'Rasgos'], kinds: ['backstory'], f: ['forcedTraits', 'disallowedTraits'], add: [['add', 'forcedTraits']] },
  { id: 'bBody', g: 'look', t: ['Body and name', 'Cuerpo y nombre'], kinds: ['backstory'], f: ['bodyTypeGlobal', 'bodyTypeMale', 'bodyTypeFemale', 'nameMaker'], add: [['set', 'bodyTypeGlobal', 'Hulk']] },
  { id: 'bThings', g: 'gearG', t: ['Things they own', 'Cosas que tienen'], kinds: ['backstory'], f: ['possessions'], add: [['add', 'possessions']] },
  // ---- events (IncidentDef) ----
  { id: 'iCore', g: 'event', t: ['The event', 'El evento'], kinds: ['incident'], core: ['incident'], f: ['workerClass', 'category', 'letterLabel', 'letterText', 'letterDef', 'targetTags'], note: 'bld.eventKindNote' },
  { id: 'iWhen', g: 'eventWhen', t: ['When and how often', 'Cuándo y cada cuánto'], kinds: ['incident'], core: ['incident'], f: ['baseChance', 'minRefireDays', 'earliestDay', 'minPopulation', 'minGreatestPopulation', 'minDifficulty', 'populationEffect', 'allowedBiomes', 'disallowedBiomes', 'minThreatPoints', 'maxThreatPoints'] },
  { id: 'iPawn', g: 'eventWhat', t: ['A person or creature', 'Una persona o criatura'], kinds: ['incident'], f: ['pawnKind', 'pawnFixedGender', 'pawnMustBeCapableOfViolence', 'pawnHediff'], add: [['set', 'pawnKind', 'Villager']] },
  { id: 'iCondition', g: 'eventWhat', t: ['A game condition', 'Una condición del mundo'], kinds: ['incident'], f: ['gameCondition', 'durationDays'], add: [['set', 'gameCondition', 'Eclipse'], ['set', 'durationDays', '0.5~1']] },
  { id: 'iDisease', g: 'eventWhat', t: ['A disease', 'Una enfermedad'], kinds: ['incident'], f: ['diseaseIncident', 'diseaseVictimFractionRange', 'diseaseMaxVictims', 'diseasePartsToAffect'], add: [['set', 'diseaseIncident', 'Flu']] },
  { id: 'iQuest', g: 'eventWhat', t: ['A quest', 'Una misión'], kinds: ['incident'], f: ['questScriptDef'], add: [['set', 'questScriptDef', 'OpportunitySite_ItemStash']] },
  { id: 'iTree', g: 'eventWhat', t: ['A tree that sprouts', 'Un árbol que brota'], kinds: ['incident'], f: ['treeDef', 'treeGrowth'], add: [['set', 'treeDef', 'Plant_TreeAnima']] },
  // ---- traits ----
  { id: 'trCore', g: 'trait', t: ['The trait', 'El rasgo'], kinds: ['trait'], core: ['trait'], f: ['commonality', 'commonalityFemale', 'conflictingTraits', 'exclusionTags', 'canBeSuppressed', 'allowOnHostileSpawn'] },
  { id: 'trDegrees', g: 'trait', t: ['Its levels (each with its own effects)', 'Sus niveles (cada uno con sus efectos)'], kinds: ['trait'], core: ['trait'], list: 'degreeDatas',
    item: ['label', 'description', 'degree', 'commonality', 'statOffsets', 'statFactors', 'skillGains', 'hungerRateFactor', 'painOffset', 'painFactor', 'socialFightChanceFactor', 'randomMentalState', 'forcedMentalState', 'forcedMentalStateMtbDays', 'disallowedMentalStates', 'theOnlyAllowedMentalBreaks', 'disallowedThoughts', 'disallowedInspirations', 'abilities', 'enablesNeeds', 'disablesNeeds', 'aptitudes', 'possessions', 'randomDiseaseMtbDays', 'marketValueFactorOffset', 'ingestibleModifiers', 'extraThoughtsFromIngestion', 'disallowedThoughtsFromIngestion', 'allowedMeditationFocusTypes', 'renderNodeProperties'] },
  { id: 'trWork', g: 'trait', t: ['Work and passions', 'Trabajo y pasiones'], kinds: ['trait'], f: ['disabledWorkTags', 'disabledWorkTypes', 'requiredWorkTypes', 'requiredWorkTags', 'forcedPassions', 'conflictingPassions'], add: [['add', 'forcedPassions']] },
  { id: 'trPeace', g: 'trait', t: ['Animals or factions that leave them alone', 'Animales o facciones que no les atacan'], kinds: ['trait'], f: ['disableHostilityFromAnimalType', 'disableHostilityFromFaction'], add: [['set', 'disableHostilityFromAnimalType', 'Canid']] },
  // ---- tattoos and beards ----
  { id: 'styleCore', g: 'knowledge', t: ['Style', 'Estilo'], kinds: ['tattoo', 'beard'], core: ['tattoo', 'beard'], f: ['texPath', 'tattooType', 'styleGender', 'category', 'styleTags', 'requiredGene', 'visibleNorth', 'noGraphic'] },
  // ---- hediffs (while a pawn has it) ----
  { id: 'hBasics', g: 'has', t: ['Basics', 'Básico'], kinds: ['hediff'], core: ['hediff'], f: ['isBad', 'defaultLabelColor', 'initialSeverity', 'maxSeverity', 'hediffClass'] },
  { id: 'hStages', g: 'has', t: ['Stages (what it does)', 'Etapas (qué hace)'], kinds: ['hediff'], core: ['hediff'], list: 'stages', item: ['minSeverity', 'label', 'capMods', 'statOffsets', 'statFactors', 'painOffset', 'hungerRateFactor', 'restFallFactor', 'vomitMtbDays'] },
  { id: 'hSeverityDay', g: 'has', t: ['Changes over time', 'Cambia con el tiempo'], kinds: ['hediff'], comp: 'HediffCompProperties_SeverityPerDay', f: ['severityPerDay', 'showDaysToRecover'], add: [['comp'], ['setc', 'severityPerDay', '-1']] },
  { id: 'hSuperSkill', g: 'has', nsComp: true, comp: 'HediffCompProperties_StudioSkill', t: ['A skill past 20 (shooting 40…)', 'Una habilidad por encima de 20 (disparo 40…)'], kinds: ['hediff'], f: ['skill', 'level'], add: [['comp'], ['setc', 'skill', 'Shooting'], ['setc', 'level', '40']], note: 'cd.skillNote' },
  { id: 'hHeadless', g: 'has', nsComp: true, comp: 'HediffCompProperties_Headless', t: ['Headless: the head is not drawn and can\'t be hit', 'Sin cabeza: la cabeza no se dibuja y no se puede golpear'], kinds: ['hediff'], f: ['hideHead', 'protectHead', 'marker', 'alsoProtect'], add: [['comp']], note: 'cd.headlessNote' },
  { id: 'hBodySwitches', g: 'has', special: 'bodySwitches', t: ['Body switches: no bleeding, no pain, never hungry or tired, immune…', 'Interruptores del cuerpo: sin sangrado, sin dolor, sin hambre ni sueño, inmune…'], kinds: ['hediff'] },
  { id: 'hDisappears', g: 'has', t: ['Goes away after a time', 'Desaparece tras un tiempo'], kinds: ['hediff'], comp: 'HediffCompProperties_Disappears', f: ['disappearsAfterTicks', 'showRemainingTime'], add: [['comp'], ['setc', 'disappearsAfterTicks', '60000~120000'], ['setc', 'showRemainingTime', 'true']] },
  { id: 'hLethal', g: 'has', t: ['Can kill', 'Puede matar'], kinds: ['hediff'], f: ['lethalSeverity'], add: [['set', 'lethalSeverity', '1']] },
  // a disease: severity and immunity race to 100% (the game's flu, plague, malaria are made like this)
  { id: 'hImmunity', g: 'has', t: ['Immunity race (a disease: severity vs immunity)', 'Carrera de inmunidad (una enfermedad: gravedad contra inmunidad)'], kinds: ['hediff'], comp: 'HediffCompProperties_Immunizable', f: ['severityPerDayNotImmune', 'immunityPerDaySick', 'severityPerDayImmune', 'immunityPerDayNotSick'],
    add: [['comp'], ['setc', 'severityPerDayNotImmune', '0.2'], ['setc', 'immunityPerDaySick', '0.25'], ['setc', 'severityPerDayImmune', '-0.4'], ['setc', 'immunityPerDayNotSick', '-0.1']], note: 'se.immunityNote' },
  { id: 'hTend', g: 'has', t: ['Doctors can tend it', 'Los médicos lo tratan'], kinds: ['hediff'], comp: 'HediffCompProperties_TendDuration', pre: ['tendable'], f: ['baseTendDurationHours', 'severityPerDayTended'],
    add: [['set', 'tendable', 'true'], ['comp'], ['setc', 'baseTendDurationHours', '24'], ['setc', 'severityPerDayTended', '-0.3']] },
  { id: 'hSpreads', g: 'has', t: ['Gives a hediff to pawns nearby', 'Da un hediff a personajes cerca'], kinds: ['hediff'], comp: 'HediffCompProperties_GiveHediffsInRange', f: ['hediff', 'range', 'onlyPawnsInSameFaction', 'initialSeverity'],
    add: [['comp'], ['setc', 'range', '5.9'], ['setc', 'onlyPawnsInSameFaction', 'false']], pick: { field: 'hediff', what: 'hediff', template: 'auraHediff' } },
  { id: 'hMental', g: 'has', t: ['Causes a mental break', 'Provoca un ataque mental'], kinds: ['hediff'], comp: 'HediffCompProperties_CauseMentalState', f: ['humanMentalState', 'animalMentalState', 'mtbDaysToCauseMentalState', 'minSeverity'],
    add: [['comp'], ['setc', 'humanMentalState', 'Berserk'], ['setc', 'animalMentalState', 'Manhunter'], ['setc', 'mtbDaysToCauseMentalState', '5']] },
  { id: 'hAbility', g: 'has', t: ['Gives an ability while it lasts', 'Da una habilidad mientras dura'], kinds: ['hediff'], comp: 'HediffCompProperties_GiveAbility', f: ['abilityDef'], add: [['comp']], pick: { field: 'abilityDef', what: 'ability', template: 'psycast' } },
  { id: 'hNeed', g: 'has', t: ['Changes a need over time', 'Cambia una necesidad con el tiempo'], kinds: ['hediff'], comp: 'HediffCompProperties_ChangeNeed', f: ['needDef', 'percentPerDay'], add: [['comp'], ['setc', 'needDef', 'Rest'], ['setc', 'percentPerDay', '-0.5']] },
  { id: 'hAttacks', g: 'has', t: ['Gives attacks (claws, spikes...)', 'Da ataques (garras, púas...)'], kinds: ['hediff'], comp: 'HediffCompProperties_VerbGiver', f: ['tools'], add: [['comp']] },
  { id: 'hEffect', g: 'has', t: ['Shows a visual effect', 'Muestra un efecto visual'], kinds: ['hediff'], comp: 'HediffCompProperties_Effecter', f: ['stateEffecter'], add: [['comp'], ['setc', 'stateEffecter', 'Burning']] },
  { id: 'hKill', g: 'dies', t: ['Kills after some days', 'Mata tras unos días'], kinds: ['hediff'], comp: 'HediffCompProperties_KillAfterDays', f: ['days'], add: [['comp'], ['setc', 'days', '5']] },
  { id: 'hPart', g: 'has', t: ['Artificial body part (strength, better than natural...)', 'Parte artificial (fuerza, mejor que la natural...)'], kinds: ['hediff'], has: 'addedPartProps', f: ['addedPartProps/partEfficiency', 'addedPartProps/solid', 'addedPartProps/betterThanNatural', 'addedPartProps/isGoodWeapon', 'spawnThingOnRemoved', 'countsAsAddedPartOrImplant'],
    add: [['set', 'hediffClass', 'Hediff_AddedPart'], ['set', 'addedPartProps/partEfficiency', '1'], ['set', 'addedPartProps/solid', 'true']], remove: ['addedPartProps'] },
  { id: 'hMood', g: 'mind', t: ['Mood while it lasts', 'Ánimo mientras dura'], kinds: ['hediff'], special: 'hediffMood' },
  // ---- thoughts, research, recipes, hair ----
  { id: 'tMemory', g: 'mind', t: ['The thought (its stages)', 'El pensamiento (sus etapas)'], kinds: ['thought'], core: ['thought'], f: ['durationDays', 'stackLimit', 'stackedEffectMultiplier', 'stackLimitForSameOtherPawn', 'showBubble', 'icon'], list: 'stages', item: ['label', 'description', 'baseMoodEffect', 'baseOpinionOffset', 'labelSocial', 'visible'] },
  { id: 'tKind', g: 'mind', t: ['Memory or situation (how it starts and ends)', 'Recuerdo o situación (cómo empieza y acaba)'], kinds: ['thought'], f: ['thoughtClass', 'workerClass', 'hediff', 'gameCondition', 'mentalState', 'nextThought', 'replaceThoughts', 'invert', 'validWhileDespawned', 'lerpMoodToZero'], add: [['set', 'workerClass', 'ThoughtWorker_Hediff']] },
  { id: 'tNull', g: 'mind', t: ['Who feels it (traits, genes, hediffs, precepts)', 'Quién lo siente (rasgos, genes, hediffs, preceptos)'], kinds: ['thought'], f: ['nullifyingTraits', 'requiredTraits', 'requiredTraitsDegree', 'nullifyingGenes', 'requiredGenes', 'nullifyingHediffs', 'requiredHediffs', 'nullifyingPrecepts', 'developmentalStageFilter', 'gender', 'nullifiedIfNotColonist', 'minExpectation'], add: [['add', 'nullifyingTraits']] },
  { id: 'tScale', g: 'mind', t: ['Stronger or weaker by a stat', 'Más fuerte o débil según una estadística'], kinds: ['thought'], f: ['effectMultiplyingStat', 'effectMultiplyingStatCurve'], add: [['set', 'effectMultiplyingStat', 'PsychicSensitivity']] },
  { id: 'rProject', g: 'knowledge', t: ['Research', 'Investigación'], kinds: ['research'], core: ['research'], f: ['baseCost', 'techLevel', 'prerequisites', 'tab', 'researchViewX', 'researchViewY', 'requiredResearchBuilding'] },
  { id: 'rRecipe', g: 'knowledge', t: ['The bill', 'El encargo'], kinds: ['recipe'], core: ['recipe'], f: ['products', 'ingredients', 'workAmount', 'recipeUsers', 'researchPrerequisite', 'skillRequirements', 'workSkill'] },
  { id: 'rSurgery', g: 'knowledge', t: ['Surgery (body part and result)', 'Cirugía (parte del cuerpo y resultado)'], kinds: ['recipe'], f: ['appliedOnFixedBodyParts', 'appliedOnFixedBodyPartGroups', 'addsHediff', 'removesHediff', 'changesHediffLevel', 'isViolation', 'surgerySuccessChanceFactor', 'deathOnFailedSurgeryChance', 'anesthetize'], add: [['add', 'appliedOnFixedBodyParts']] },
  { id: 'hair', g: 'knowledge', t: ['Style', 'Estilo'], kinds: ['hair'], core: ['hair'], f: ['styleGender', 'styleTags'] },
];
// object fields the builder opens even when not set (so their fields can be shown)
window.BUILD_WANT = Array.from(new Set([...window.FRIENDLY_WANT, 'ingestible', 'stuffProps', 'building', 'apparel', 'plant', 'projectile', 'recipeMaker', 'race', 'race/deathAction', 'verbProperties']));
