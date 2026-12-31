// Made by tools/make_templates.js from tests/sample-mod (tested: 0 errors). Do not edit by hand.
window.TEMPLATE_ABOUT = "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<ModMetaData>\n  <name>{{NAME}}</name>\n  <author>{{AUTHOR}}</author>\n  <packageId>{{PACKAGEID}}</packageId>\n  <supportedVersions>\n{{VERSIONS}}\n  </supportedVersions>\n  <description>{{DESCRIPTION}}</description>\n</ModMetaData>\n";
window.TEMPLATES = [
 {
  "id": "blank",
  "icon": "□",
  "files": {},
  "en": [
   "Blank mod",
   "Only About.xml and empty folders."
  ],
  "es": [
   "Mod en blanco",
   "Solo About.xml y carpetas vacías."
  ]
 },
 {
  "id": "basics",
  "icon": "★",
  "files": {
   "Defs/Weapons.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <!-- A melee weapon made of any metal or wood. -->\n  <ThingDef ParentName=\"BaseMeleeWeapon_Sharp_Quality\">\n    <defName>{{PREFIX}}_Machete</defName>\n    <label>machete</label>\n    <description>A long, heavy blade for clearing brush. It also works on raiders.</description>\n    <graphicData>\n      <texPath>Things/Item/Equipment/WeaponMelee/Gladius</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <techLevel>Medieval</techLevel>\n    <costStuffCount>60</costStuffCount>\n    <stuffCategories>\n      <li>Metallic</li>\n      <li>Woody</li>\n    </stuffCategories>\n    <statBases>\n      <WorkToMake>9000</WorkToMake>\n      <Mass>1.2</Mass>\n    </statBases>\n    <tools>\n      <li>\n        <label>blade</label>\n        <capacities>\n          <li>Cut</li>\n        </capacities>\n        <power>17</power>\n        <cooldownTime>2.0</cooldownTime>\n      </li>\n      <li>\n        <label>handle</label>\n        <capacities>\n          <li>Blunt</li>\n        </capacities>\n        <power>9</power>\n        <cooldownTime>2.0</cooldownTime>\n      </li>\n    </tools>\n    <recipeMaker>\n      <recipeUsers>\n        <li>ElectricSmithy</li>\n        <li>FueledSmithy</li>\n      </recipeUsers>\n      <researchPrerequisite>Smithing</researchPrerequisite>\n      <skillRequirements>\n        <Crafting>4</Crafting>\n      </skillRequirements>\n    </recipeMaker>\n    <weaponTags>\n      <li>MedievalMeleeBasic</li>\n    </weaponTags>\n  </ThingDef>\n\n  <!-- A simple gun and its bullet. -->\n  <ThingDef ParentName=\"BaseHumanMakeableGun\">\n    <defName>{{PREFIX}}_HuntingPistol</defName>\n    <label>hunting pistol</label>\n    <description>A long-barrelled single-shot pistol. Slow, but it hits hard.</description>\n    <graphicData>\n      <texPath>Things/Item/Equipment/WeaponRanged/Revolver</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <soundInteract>Interact_Revolver</soundInteract>\n    <techLevel>Industrial</techLevel>\n    <statBases>\n      <WorkToMake>12000</WorkToMake>\n      <Mass>1.6</Mass>\n      <AccuracyTouch>0.70</AccuracyTouch>\n      <AccuracyShort>0.80</AccuracyShort>\n      <AccuracyMedium>0.65</AccuracyMedium>\n      <AccuracyLong>0.45</AccuracyLong>\n      <RangedWeapon_Cooldown>1.9</RangedWeapon_Cooldown>\n    </statBases>\n    <costList>\n      <Steel>40</Steel>\n      <ComponentIndustrial>2</ComponentIndustrial>\n    </costList>\n    <recipeMaker>\n      <researchPrerequisite>Gunsmithing</researchPrerequisite>\n      <skillRequirements>\n        <Crafting>3</Crafting>\n      </skillRequirements>\n    </recipeMaker>\n    <weaponTags>\n      <li>SimpleGun</li>\n    </weaponTags>\n    <verbs>\n      <li>\n        <verbClass>Verb_Shoot</verbClass>\n        <hasStandardCommand>true</hasStandardCommand>\n        <defaultProjectile>{{PREFIX}}_Bullet_HuntingPistol</defaultProjectile>\n        <warmupTime>0.6</warmupTime>\n        <range>28.9</range>\n        <soundCast>Shot_Revolver</soundCast>\n        <soundCastTail>GunTail_Light</soundCastTail>\n        <muzzleFlashScale>9</muzzleFlashScale>\n      </li>\n    </verbs>\n    <tools>\n      <li>\n        <label>grip</label>\n        <capacities>\n          <li>Blunt</li>\n        </capacities>\n        <power>9</power>\n        <cooldownTime>2</cooldownTime>\n      </li>\n    </tools>\n  </ThingDef>\n\n  <ThingDef ParentName=\"BaseBullet\">\n    <defName>{{PREFIX}}_Bullet_HuntingPistol</defName>\n    <label>hunting pistol bullet</label>\n    <graphicData>\n      <texPath>Things/Projectile/Bullet_Small</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <projectile>\n      <damageDef>Bullet</damageDef>\n      <damageAmountBase>16</damageAmountBase>\n      <speed>60</speed>\n    </projectile>\n  </ThingDef>\n\n</Defs>\n",
   "Defs/Apparel.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <ThingDef ParentName=\"ApparelMakeableBase\">\n    <defName>{{PREFIX}}_WorkApron</defName>\n    <label>work apron</label>\n    <description>A thick apron worn over other clothes. It keeps sparks and spills off the wearer.</description>\n    <graphicData>\n      <texPath>Things/Pawn/Humanlike/Apparel/Duster/Duster</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <costStuffCount>45</costStuffCount>\n    <stuffCategories>\n      <li>Fabric</li>\n      <li>Leathery</li>\n    </stuffCategories>\n    <statBases>\n      <WorkToMake>4000</WorkToMake>\n      <Mass>0.6</Mass>\n      <StuffEffectMultiplierArmor>0.25</StuffEffectMultiplierArmor>\n      <StuffEffectMultiplierInsulation_Cold>0.15</StuffEffectMultiplierInsulation_Cold>\n      <EquipDelay>2</EquipDelay>\n    </statBases>\n    <thingCategories>\n      <li>ApparelMisc</li>\n    </thingCategories>\n    <apparel>\n      <bodyPartGroups>\n        <li>Torso</li>\n        <li>Legs</li>\n      </bodyPartGroups>\n      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/Duster/Duster</wornGraphicPath>\n      <layers>\n        <li>Shell</li>\n      </layers>\n      <tags>\n        <li>IndustrialBasic</li>\n      </tags>\n    </apparel>\n    <recipeMaker>\n      <recipeUsers>\n        <li>ElectricTailoringBench</li>\n        <li>HandTailoringBench</li>\n      </recipeUsers>\n    </recipeMaker>\n  </ThingDef>\n\n</Defs>\n",
   "Defs/Furniture.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <ThingDef ParentName=\"FurnitureWithQualityBase\">\n    <defName>{{PREFIX}}_Stool</defName>\n    <label>stool</label>\n    <description>A small seat without a back. Cheap and quick to build.</description>\n    <graphicData>\n      <texPath>Things/Building/Furniture/Stool</texPath>\n      <graphicClass>Graphic_Multi</graphicClass>\n      <drawSize>(1,1)</drawSize>\n    </graphicData>\n    <altitudeLayer>Building</altitudeLayer>\n    <costStuffCount>25</costStuffCount>\n    <stuffCategories>\n      <li>Metallic</li>\n      <li>Woody</li>\n      <li>Stony</li>\n    </stuffCategories>\n    <statBases>\n      <MaxHitPoints>60</MaxHitPoints>\n      <WorkToBuild>700</WorkToBuild>\n      <Mass>3</Mass>\n      <Flammability>1.0</Flammability>\n      <Beauty>0</Beauty>\n      <Comfort>0.4</Comfort>\n    </statBases>\n    <building>\n      <isSittable>true</isSittable>\n    </building>\n    <size>(1,1)</size>\n    <passability>PassThroughOnly</passability>\n    <pathCost>30</pathCost>\n    <designationCategory>Furniture</designationCategory>\n    <rotatable>true</rotatable>\n    <canOverlapZones>false</canOverlapZones>\n  </ThingDef>\n\n</Defs>\n",
   "Defs/Hair.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <HairDef>\n    <defName>{{PREFIX}}_ShortCrop</defName>\n    <label>short crop</label>\n    <texPath>Things/Pawn/Humanlike/Hairs/Burgundy</texPath>\n    <styleGender>Any</styleGender>\n    <styleTags>\n      <li>HairShort</li>\n    </styleTags>\n  </HairDef>\n\n</Defs>\n",
   "Defs/Food.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\r\n<Defs>\r\n\r\n  <!-- A raw ingredient. -->\r\n  <ThingDef ParentName=\"PlantFoodRawBase\">\r\n    <defName>{{PREFIX}}_RawTurnips</defName>\r\n    <label>turnips</label>\r\n    <description>Round white roots. Edible raw, better cooked.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Resource/PlantFoodRaw/Potatoes</texPath>\r\n      <graphicClass>Graphic_Single</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>1.1</MarketValue>\r\n      <Nutrition>0.05</Nutrition>\r\n    </statBases>\r\n    <comps>\r\n      <li Class=\"CompProperties_Rottable\">\r\n        <daysToRotStart>30</daysToRotStart>\r\n        <rotDestroys>true</rotDestroys>\r\n      </li>\r\n    </comps>\r\n    <ingestible>\r\n      <foodType>VegetableOrFruit</foodType>\r\n    </ingestible>\r\n  </ThingDef>\r\n\r\n  <!-- The plant that grows it. -->\r\n  <ThingDef ParentName=\"PlantBase\">\r\n    <defName>{{PREFIX}}_Plant_Turnip</defName>\r\n    <label>turnip plant</label>\r\n    <description>A fast, hardy root crop. It grows in poor soil.</description>\r\n    <statBases>\r\n      <MaxHitPoints>85</MaxHitPoints>\r\n      <Nutrition>0.18</Nutrition>\r\n    </statBases>\r\n    <graphicData>\r\n      <texPath>Things/Plant/PotatoPlant</texPath>\r\n      <graphicClass>Graphic_Random</graphicClass>\r\n    </graphicData>\r\n    <selectable>true</selectable>\r\n    <pathCost>14</pathCost>\r\n    <plant>\r\n      <dieIfLeafless>true</dieIfLeafless>\r\n      <harvestTag>Standard</harvestTag>\r\n      <harvestedThingDef>{{PREFIX}}_RawTurnips</harvestedThingDef>\r\n      <harvestYield>10</harvestYield>\r\n      <sowTags>\r\n        <li>Ground</li>\r\n        <li>Hydroponic</li>\r\n      </sowTags>\r\n      <topWindExposure>0.1</topWindExposure>\r\n      <growDays>5</growDays>\r\n      <fertilityMin>0.3</fertilityMin>\r\n      <fertilitySensitivity>0.5</fertilitySensitivity>\r\n      <immatureGraphicPath>Things/Plant/PotatoPlant_Immature</immatureGraphicPath>\r\n      <purpose>Food</purpose>\r\n    </plant>\r\n  </ThingDef>\r\n\r\n  <!-- A cooked meal and its recipe. -->\r\n  <ThingDef ParentName=\"MealCooked\">\r\n    <defName>{{PREFIX}}_TurnipStew</defName>\r\n    <label>turnip stew</label>\r\n    <description>A thick stew of turnips and whatever else was around.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Meal/Simple</texPath>\r\n      <graphicClass>Graphic_MealVariants</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>16</MarketValue>\r\n      <Nutrition>0.9</Nutrition>\r\n    </statBases>\r\n    <ingestible>\r\n      <preferability>MealSimple</preferability>\r\n    </ingestible>\r\n  </ThingDef>\r\n\r\n  <RecipeDef ParentName=\"CookMealBase\">\r\n    <defName>{{PREFIX}}_CookTurnipStew</defName>\r\n    <label>cook turnip stew</label>\r\n    <description>Cook a turnip stew.</description>\r\n    <jobString>Cooking turnip stew.</jobString>\r\n    <workAmount>300</workAmount>\r\n    <ingredients>\r\n      <li>\r\n        <filter>\r\n          <thingDefs>\r\n            <li>{{PREFIX}}_RawTurnips</li>\r\n          </thingDefs>\r\n        </filter>\r\n        <count>0.5</count>\r\n      </li>\r\n    </ingredients>\r\n    <fixedIngredientFilter>\r\n      <thingDefs>\r\n        <li>{{PREFIX}}_RawTurnips</li>\r\n      </thingDefs>\r\n    </fixedIngredientFilter>\r\n    <products>\r\n      <{{PREFIX}}_TurnipStew>1</{{PREFIX}}_TurnipStew>\r\n    </products>\r\n    <recipeUsers>\r\n      <li>ElectricStove</li>\r\n      <li>FueledStove</li>\r\n      <li>Campfire</li>\r\n    </recipeUsers>\r\n  </RecipeDef>\r\n\r\n</Defs>\r\n",
   "Defs/Medicine.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\r\n<Defs>\r\n\r\n  <!-- A medicine between herbal and industrial. -->\r\n  <ThingDef ParentName=\"MedicineBase\">\r\n    <defName>{{PREFIX}}_Poultice</defName>\r\n    <label>poultice</label>\r\n    <description>Crushed herbs and clean cloth. Better than plain herbal medicine, worse than factory medicine.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Resource/Medicine/MedicineHerbal</texPath>\r\n      <graphicClass>Graphic_StackCount</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>14</MarketValue>\r\n      <Mass>0.5</Mass>\r\n      <MedicalPotency>0.8</MedicalPotency>\r\n      <MedicalQualityMax>0.9</MedicalQualityMax>\r\n      <WorkToMake>500</WorkToMake>\r\n    </statBases>\r\n    <costList>\r\n      <MedicineHerbal>1</MedicineHerbal>\r\n      <Cloth>3</Cloth>\r\n    </costList>\r\n    <recipeMaker>\r\n      <recipeUsers>\r\n        <li>DrugLab</li>\r\n      </recipeUsers>\r\n      <workSpeedStat>DrugSynthesisSpeed</workSpeedStat>\r\n      <skillRequirements>\r\n        <Intellectual>2</Intellectual>\r\n      </skillRequirements>\r\n    </recipeMaker>\r\n  </ThingDef>\r\n\r\n  <!-- A mild social drug that gives a short good mood. -->\r\n  <ThingDef ParentName=\"MakeableDrugBase\">\r\n    <defName>{{PREFIX}}_CalmTea</defName>\r\n    <label>calm tea</label>\r\n    <description>A warm herbal tea that relaxes the drinker for a few hours.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Drug/Beer</texPath>\r\n      <graphicClass>Graphic_StackCount</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>9</MarketValue>\r\n      <Mass>0.1</Mass>\r\n      <WorkToMake>400</WorkToMake>\r\n    </statBases>\r\n    <costList>\r\n      <{{PREFIX}}_RawTurnips>2</{{PREFIX}}_RawTurnips>\r\n    </costList>\r\n    <ingestible>\r\n      <foodType>Fluid, Processed</foodType>\r\n      <drugCategory>Social</drugCategory>\r\n      <joyKind>Chemical</joyKind>\r\n      <joy>0.2</joy>\r\n      <outcomeDoers>\r\n        <li Class=\"IngestionOutcomeDoer_GiveHediff\">\r\n          <hediffDef>{{PREFIX}}_CalmTeaHigh</hediffDef>\r\n          <severity>0.5</severity>\r\n        </li>\r\n      </outcomeDoers>\r\n    </ingestible>\r\n    <comps>\r\n      <!-- Every drug needs this part, even one that is not addictive:\r\n           the game sorts the drug policy list by its listOrder. -->\r\n      <li Class=\"CompProperties_Drug\">\r\n        <listOrder>1000</listOrder>\r\n      </li>\r\n    </comps>\r\n    <recipeMaker>\r\n      <recipeUsers>\r\n        <li>DrugLab</li>\r\n        <li>CraftingSpot</li>\r\n      </recipeUsers>\r\n    </recipeMaker>\r\n  </ThingDef>\r\n\r\n  <HediffDef>\r\n    <defName>{{PREFIX}}_CalmTeaHigh</defName>\r\n    <label>calm</label>\r\n    <description>Relaxed after a cup of calm tea.</description>\r\n    <hediffClass>HediffWithComps</hediffClass>\r\n    <defaultLabelColor>(0.6, 0.9, 0.7)</defaultLabelColor>\r\n    <scenarioCanAdd>true</scenarioCanAdd>\r\n    <maxSeverity>1.0</maxSeverity>\r\n    <isBad>false</isBad>\r\n    <comps>\r\n      <li Class=\"HediffCompProperties_SeverityPerDay\">\r\n        <severityPerDay>-3</severityPerDay>\r\n      </li>\r\n    </comps>\r\n    <stages>\r\n      <li>\r\n        <statOffsets>\r\n          <MentalBreakThreshold>-0.04</MentalBreakThreshold>\r\n        </statOffsets>\r\n      </li>\r\n    </stages>\r\n  </HediffDef>\r\n\r\n</Defs>\r\n"
  },
  "en": [
   "All the basics",
   "One of each: melee weapon, gun + bullet, apparel, furniture, hair, ingredient, plant, meal + recipe, medicine, drug + effect."
  ],
  "es": [
   "Todo lo básico",
   "Uno de cada: arma cuerpo a cuerpo, arma de fuego + bala, ropa, mueble, peinado, ingrediente, planta, comida + receta, medicina, droga + efecto."
  ]
 },
 {
  "id": "weapons",
  "icon": "⚔",
  "files": {
   "Defs/Weapons.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <!-- A melee weapon made of any metal or wood. -->\n  <ThingDef ParentName=\"BaseMeleeWeapon_Sharp_Quality\">\n    <defName>{{PREFIX}}_Machete</defName>\n    <label>machete</label>\n    <description>A long, heavy blade for clearing brush. It also works on raiders.</description>\n    <graphicData>\n      <texPath>Things/Item/Equipment/WeaponMelee/Gladius</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <techLevel>Medieval</techLevel>\n    <costStuffCount>60</costStuffCount>\n    <stuffCategories>\n      <li>Metallic</li>\n      <li>Woody</li>\n    </stuffCategories>\n    <statBases>\n      <WorkToMake>9000</WorkToMake>\n      <Mass>1.2</Mass>\n    </statBases>\n    <tools>\n      <li>\n        <label>blade</label>\n        <capacities>\n          <li>Cut</li>\n        </capacities>\n        <power>17</power>\n        <cooldownTime>2.0</cooldownTime>\n      </li>\n      <li>\n        <label>handle</label>\n        <capacities>\n          <li>Blunt</li>\n        </capacities>\n        <power>9</power>\n        <cooldownTime>2.0</cooldownTime>\n      </li>\n    </tools>\n    <recipeMaker>\n      <recipeUsers>\n        <li>ElectricSmithy</li>\n        <li>FueledSmithy</li>\n      </recipeUsers>\n      <researchPrerequisite>Smithing</researchPrerequisite>\n      <skillRequirements>\n        <Crafting>4</Crafting>\n      </skillRequirements>\n    </recipeMaker>\n    <weaponTags>\n      <li>MedievalMeleeBasic</li>\n    </weaponTags>\n  </ThingDef>\n\n  <!-- A simple gun and its bullet. -->\n  <ThingDef ParentName=\"BaseHumanMakeableGun\">\n    <defName>{{PREFIX}}_HuntingPistol</defName>\n    <label>hunting pistol</label>\n    <description>A long-barrelled single-shot pistol. Slow, but it hits hard.</description>\n    <graphicData>\n      <texPath>Things/Item/Equipment/WeaponRanged/Revolver</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <soundInteract>Interact_Revolver</soundInteract>\n    <techLevel>Industrial</techLevel>\n    <statBases>\n      <WorkToMake>12000</WorkToMake>\n      <Mass>1.6</Mass>\n      <AccuracyTouch>0.70</AccuracyTouch>\n      <AccuracyShort>0.80</AccuracyShort>\n      <AccuracyMedium>0.65</AccuracyMedium>\n      <AccuracyLong>0.45</AccuracyLong>\n      <RangedWeapon_Cooldown>1.9</RangedWeapon_Cooldown>\n    </statBases>\n    <costList>\n      <Steel>40</Steel>\n      <ComponentIndustrial>2</ComponentIndustrial>\n    </costList>\n    <recipeMaker>\n      <researchPrerequisite>Gunsmithing</researchPrerequisite>\n      <skillRequirements>\n        <Crafting>3</Crafting>\n      </skillRequirements>\n    </recipeMaker>\n    <weaponTags>\n      <li>SimpleGun</li>\n    </weaponTags>\n    <verbs>\n      <li>\n        <verbClass>Verb_Shoot</verbClass>\n        <hasStandardCommand>true</hasStandardCommand>\n        <defaultProjectile>{{PREFIX}}_Bullet_HuntingPistol</defaultProjectile>\n        <warmupTime>0.6</warmupTime>\n        <range>28.9</range>\n        <soundCast>Shot_Revolver</soundCast>\n        <soundCastTail>GunTail_Light</soundCastTail>\n        <muzzleFlashScale>9</muzzleFlashScale>\n      </li>\n    </verbs>\n    <tools>\n      <li>\n        <label>grip</label>\n        <capacities>\n          <li>Blunt</li>\n        </capacities>\n        <power>9</power>\n        <cooldownTime>2</cooldownTime>\n      </li>\n    </tools>\n  </ThingDef>\n\n  <ThingDef ParentName=\"BaseBullet\">\n    <defName>{{PREFIX}}_Bullet_HuntingPistol</defName>\n    <label>hunting pistol bullet</label>\n    <graphicData>\n      <texPath>Things/Projectile/Bullet_Small</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <projectile>\n      <damageDef>Bullet</damageDef>\n      <damageAmountBase>16</damageAmountBase>\n      <speed>60</speed>\n    </projectile>\n  </ThingDef>\n\n</Defs>\n"
  },
  "en": [
   "Weapons",
   "A melee weapon and a gun with its bullet."
  ],
  "es": [
   "Armas",
   "Un arma cuerpo a cuerpo y un arma de fuego con su bala."
  ]
 },
 {
  "id": "apparel",
  "icon": "👕",
  "files": {
   "Defs/Apparel.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <ThingDef ParentName=\"ApparelMakeableBase\">\n    <defName>{{PREFIX}}_WorkApron</defName>\n    <label>work apron</label>\n    <description>A thick apron worn over other clothes. It keeps sparks and spills off the wearer.</description>\n    <graphicData>\n      <texPath>Things/Pawn/Humanlike/Apparel/Duster/Duster</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <costStuffCount>45</costStuffCount>\n    <stuffCategories>\n      <li>Fabric</li>\n      <li>Leathery</li>\n    </stuffCategories>\n    <statBases>\n      <WorkToMake>4000</WorkToMake>\n      <Mass>0.6</Mass>\n      <StuffEffectMultiplierArmor>0.25</StuffEffectMultiplierArmor>\n      <StuffEffectMultiplierInsulation_Cold>0.15</StuffEffectMultiplierInsulation_Cold>\n      <EquipDelay>2</EquipDelay>\n    </statBases>\n    <thingCategories>\n      <li>ApparelMisc</li>\n    </thingCategories>\n    <apparel>\n      <bodyPartGroups>\n        <li>Torso</li>\n        <li>Legs</li>\n      </bodyPartGroups>\n      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/Duster/Duster</wornGraphicPath>\n      <layers>\n        <li>Shell</li>\n      </layers>\n      <tags>\n        <li>IndustrialBasic</li>\n      </tags>\n    </apparel>\n    <recipeMaker>\n      <recipeUsers>\n        <li>ElectricTailoringBench</li>\n        <li>HandTailoringBench</li>\n      </recipeUsers>\n    </recipeMaker>\n  </ThingDef>\n\n</Defs>\n"
  },
  "en": [
   "Apparel",
   "A piece of clothing with layers and body parts."
  ],
  "es": [
   "Ropa",
   "Una prenda con capas y partes del cuerpo."
  ]
 },
 {
  "id": "furniture",
  "icon": "🪑",
  "files": {
   "Defs/Furniture.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <ThingDef ParentName=\"FurnitureWithQualityBase\">\n    <defName>{{PREFIX}}_Stool</defName>\n    <label>stool</label>\n    <description>A small seat without a back. Cheap and quick to build.</description>\n    <graphicData>\n      <texPath>Things/Building/Furniture/Stool</texPath>\n      <graphicClass>Graphic_Multi</graphicClass>\n      <drawSize>(1,1)</drawSize>\n    </graphicData>\n    <altitudeLayer>Building</altitudeLayer>\n    <costStuffCount>25</costStuffCount>\n    <stuffCategories>\n      <li>Metallic</li>\n      <li>Woody</li>\n      <li>Stony</li>\n    </stuffCategories>\n    <statBases>\n      <MaxHitPoints>60</MaxHitPoints>\n      <WorkToBuild>700</WorkToBuild>\n      <Mass>3</Mass>\n      <Flammability>1.0</Flammability>\n      <Beauty>0</Beauty>\n      <Comfort>0.4</Comfort>\n    </statBases>\n    <building>\n      <isSittable>true</isSittable>\n    </building>\n    <size>(1,1)</size>\n    <passability>PassThroughOnly</passability>\n    <pathCost>30</pathCost>\n    <designationCategory>Furniture</designationCategory>\n    <rotatable>true</rotatable>\n    <canOverlapZones>false</canOverlapZones>\n  </ThingDef>\n\n</Defs>\n"
  },
  "en": [
   "Furniture",
   "A seat you can build from any material."
  ],
  "es": [
   "Muebles",
   "Un asiento que se construye de cualquier material."
  ]
 },
 {
  "id": "hair",
  "icon": "✂",
  "files": {
   "Defs/Hair.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<Defs>\n\n  <HairDef>\n    <defName>{{PREFIX}}_ShortCrop</defName>\n    <label>short crop</label>\n    <texPath>Things/Pawn/Humanlike/Hairs/Burgundy</texPath>\n    <styleGender>Any</styleGender>\n    <styleTags>\n      <li>HairShort</li>\n    </styleTags>\n  </HairDef>\n\n</Defs>\n"
  },
  "en": [
   "Hair and styles",
   "A hairstyle with gender and style tags."
  ],
  "es": [
   "Peinados y estilos",
   "Un peinado con género y etiquetas de estilo."
  ]
 },
 {
  "id": "food",
  "icon": "🥕",
  "files": {
   "Defs/Food.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\r\n<Defs>\r\n\r\n  <!-- A raw ingredient. -->\r\n  <ThingDef ParentName=\"PlantFoodRawBase\">\r\n    <defName>{{PREFIX}}_RawTurnips</defName>\r\n    <label>turnips</label>\r\n    <description>Round white roots. Edible raw, better cooked.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Resource/PlantFoodRaw/Potatoes</texPath>\r\n      <graphicClass>Graphic_Single</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>1.1</MarketValue>\r\n      <Nutrition>0.05</Nutrition>\r\n    </statBases>\r\n    <comps>\r\n      <li Class=\"CompProperties_Rottable\">\r\n        <daysToRotStart>30</daysToRotStart>\r\n        <rotDestroys>true</rotDestroys>\r\n      </li>\r\n    </comps>\r\n    <ingestible>\r\n      <foodType>VegetableOrFruit</foodType>\r\n    </ingestible>\r\n  </ThingDef>\r\n\r\n  <!-- The plant that grows it. -->\r\n  <ThingDef ParentName=\"PlantBase\">\r\n    <defName>{{PREFIX}}_Plant_Turnip</defName>\r\n    <label>turnip plant</label>\r\n    <description>A fast, hardy root crop. It grows in poor soil.</description>\r\n    <statBases>\r\n      <MaxHitPoints>85</MaxHitPoints>\r\n      <Nutrition>0.18</Nutrition>\r\n    </statBases>\r\n    <graphicData>\r\n      <texPath>Things/Plant/PotatoPlant</texPath>\r\n      <graphicClass>Graphic_Random</graphicClass>\r\n    </graphicData>\r\n    <selectable>true</selectable>\r\n    <pathCost>14</pathCost>\r\n    <plant>\r\n      <dieIfLeafless>true</dieIfLeafless>\r\n      <harvestTag>Standard</harvestTag>\r\n      <harvestedThingDef>{{PREFIX}}_RawTurnips</harvestedThingDef>\r\n      <harvestYield>10</harvestYield>\r\n      <sowTags>\r\n        <li>Ground</li>\r\n        <li>Hydroponic</li>\r\n      </sowTags>\r\n      <topWindExposure>0.1</topWindExposure>\r\n      <growDays>5</growDays>\r\n      <fertilityMin>0.3</fertilityMin>\r\n      <fertilitySensitivity>0.5</fertilitySensitivity>\r\n      <immatureGraphicPath>Things/Plant/PotatoPlant_Immature</immatureGraphicPath>\r\n      <purpose>Food</purpose>\r\n    </plant>\r\n  </ThingDef>\r\n\r\n  <!-- A cooked meal and its recipe. -->\r\n  <ThingDef ParentName=\"MealCooked\">\r\n    <defName>{{PREFIX}}_TurnipStew</defName>\r\n    <label>turnip stew</label>\r\n    <description>A thick stew of turnips and whatever else was around.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Meal/Simple</texPath>\r\n      <graphicClass>Graphic_MealVariants</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>16</MarketValue>\r\n      <Nutrition>0.9</Nutrition>\r\n    </statBases>\r\n    <ingestible>\r\n      <preferability>MealSimple</preferability>\r\n    </ingestible>\r\n  </ThingDef>\r\n\r\n  <RecipeDef ParentName=\"CookMealBase\">\r\n    <defName>{{PREFIX}}_CookTurnipStew</defName>\r\n    <label>cook turnip stew</label>\r\n    <description>Cook a turnip stew.</description>\r\n    <jobString>Cooking turnip stew.</jobString>\r\n    <workAmount>300</workAmount>\r\n    <ingredients>\r\n      <li>\r\n        <filter>\r\n          <thingDefs>\r\n            <li>{{PREFIX}}_RawTurnips</li>\r\n          </thingDefs>\r\n        </filter>\r\n        <count>0.5</count>\r\n      </li>\r\n    </ingredients>\r\n    <fixedIngredientFilter>\r\n      <thingDefs>\r\n        <li>{{PREFIX}}_RawTurnips</li>\r\n      </thingDefs>\r\n    </fixedIngredientFilter>\r\n    <products>\r\n      <{{PREFIX}}_TurnipStew>1</{{PREFIX}}_TurnipStew>\r\n    </products>\r\n    <recipeUsers>\r\n      <li>ElectricStove</li>\r\n      <li>FueledStove</li>\r\n      <li>Campfire</li>\r\n    </recipeUsers>\r\n  </RecipeDef>\r\n\r\n</Defs>\r\n"
  },
  "en": [
   "Food and plants",
   "An ingredient, the plant that grows it, a meal and its recipe."
  ],
  "es": [
   "Comida y plantas",
   "Un ingrediente, la planta que lo da, una comida y su receta."
  ]
 },
 {
  "id": "medicine",
  "icon": "✚",
  "files": {
   "Defs/Medicine.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?>\r\n<Defs>\r\n\r\n  <!-- A medicine between herbal and industrial. -->\r\n  <ThingDef ParentName=\"MedicineBase\">\r\n    <defName>{{PREFIX}}_Poultice</defName>\r\n    <label>poultice</label>\r\n    <description>Crushed herbs and clean cloth. Better than plain herbal medicine, worse than factory medicine.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Resource/Medicine/MedicineHerbal</texPath>\r\n      <graphicClass>Graphic_StackCount</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>14</MarketValue>\r\n      <Mass>0.5</Mass>\r\n      <MedicalPotency>0.8</MedicalPotency>\r\n      <MedicalQualityMax>0.9</MedicalQualityMax>\r\n      <WorkToMake>500</WorkToMake>\r\n    </statBases>\r\n    <costList>\r\n      <MedicineHerbal>1</MedicineHerbal>\r\n      <Cloth>3</Cloth>\r\n    </costList>\r\n    <recipeMaker>\r\n      <recipeUsers>\r\n        <li>DrugLab</li>\r\n      </recipeUsers>\r\n      <workSpeedStat>DrugSynthesisSpeed</workSpeedStat>\r\n      <skillRequirements>\r\n        <Intellectual>2</Intellectual>\r\n      </skillRequirements>\r\n    </recipeMaker>\r\n  </ThingDef>\r\n\r\n  <!-- A mild social drug that gives a short good mood. -->\r\n  <ThingDef ParentName=\"MakeableDrugBase\">\r\n    <defName>{{PREFIX}}_CalmTea</defName>\r\n    <label>calm tea</label>\r\n    <description>A warm herbal tea that relaxes the drinker for a few hours.</description>\r\n    <graphicData>\r\n      <texPath>Things/Item/Drug/Beer</texPath>\r\n      <graphicClass>Graphic_StackCount</graphicClass>\r\n    </graphicData>\r\n    <statBases>\r\n      <MarketValue>9</MarketValue>\r\n      <Mass>0.1</Mass>\r\n      <WorkToMake>400</WorkToMake>\r\n    </statBases>\r\n    <costList>\r\n      <RawBerries>2</RawBerries>\r\n    </costList>\r\n    <ingestible>\r\n      <foodType>Fluid, Processed</foodType>\r\n      <drugCategory>Social</drugCategory>\r\n      <joyKind>Chemical</joyKind>\r\n      <joy>0.2</joy>\r\n      <outcomeDoers>\r\n        <li Class=\"IngestionOutcomeDoer_GiveHediff\">\r\n          <hediffDef>{{PREFIX}}_CalmTeaHigh</hediffDef>\r\n          <severity>0.5</severity>\r\n        </li>\r\n      </outcomeDoers>\r\n    </ingestible>\r\n    <comps>\r\n      <!-- Every drug needs this part, even one that is not addictive:\r\n           the game sorts the drug policy list by its listOrder. -->\r\n      <li Class=\"CompProperties_Drug\">\r\n        <listOrder>1000</listOrder>\r\n      </li>\r\n    </comps>\r\n    <recipeMaker>\r\n      <recipeUsers>\r\n        <li>DrugLab</li>\r\n        <li>CraftingSpot</li>\r\n      </recipeUsers>\r\n    </recipeMaker>\r\n  </ThingDef>\r\n\r\n  <HediffDef>\r\n    <defName>{{PREFIX}}_CalmTeaHigh</defName>\r\n    <label>calm</label>\r\n    <description>Relaxed after a cup of calm tea.</description>\r\n    <hediffClass>HediffWithComps</hediffClass>\r\n    <defaultLabelColor>(0.6, 0.9, 0.7)</defaultLabelColor>\r\n    <scenarioCanAdd>true</scenarioCanAdd>\r\n    <maxSeverity>1.0</maxSeverity>\r\n    <isBad>false</isBad>\r\n    <comps>\r\n      <li Class=\"HediffCompProperties_SeverityPerDay\">\r\n        <severityPerDay>-3</severityPerDay>\r\n      </li>\r\n    </comps>\r\n    <stages>\r\n      <li>\r\n        <statOffsets>\r\n          <MentalBreakThreshold>-0.04</MentalBreakThreshold>\r\n        </statOffsets>\r\n      </li>\r\n    </stages>\r\n  </HediffDef>\r\n\r\n</Defs>\r\n"
  },
  "en": [
   "Medicine and drugs",
   "A medicine, a drug and the effect it gives."
  ],
  "es": [
   "Medicinas y drogas",
   "Una medicina, una droga y el efecto que da."
  ]
 },
 {
  "id": "retexture",
  "icon": "🎨",
  "files": {},
  "en": [
   "Retexture addon",
   "New pictures for another mod."
  ],
  "es": [
   "Retextura para otro mod",
   "Imágenes nuevas para otro mod."
  ]
 },
 {
  "id": "patch",
  "icon": "🔧",
  "files": {},
  "en": [
   "Patch addon",
   "Change values of the game or another mod."
  ],
  "es": [
   "Parche para otro mod",
   "Cambia valores del juego o de otro mod."
  ]
 },
 {
  "id": "csharp",
  "icon": "{ }",
  "files": {},
  "en": [
   "C# + Harmony",
   "Your own code, set up for 1.6 and 1.7."
  ],
  "es": [
   "C# + Harmony",
   "Tu propio código, preparado para 1.6 y 1.7."
  ]
 },
 {
  "id": "race",
  "icon": "☺",
  "files": {},
  "en": [
   "Race (HAR or xenotype)",
   "A new race with body, head and addons."
  ],
  "es": [
   "Raza (HAR o xenotipo)",
   "Una raza nueva con cuerpo, cabeza y añadidos."
  ]
 }
];
