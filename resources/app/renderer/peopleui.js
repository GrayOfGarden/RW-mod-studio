    { id: 'names', cat: 'story', icon: '🔤', t: ['Name generator (for people, factions, places)', 'Generador de nombres (personas, facciones, lugares)'],
      d: ['Makes names from parts: "[first] of [place]" with lists for each part. Factions, people kinds and places can use it.', 'Crea nombres a partir de partes: "[first] de [place]" con listas para cada parte. Facciones, tipos de personas y lugares pueden usarlo.'],
      label: ['amber names', 'nombres ámbar'], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name->[first] of [place]</li>
        <li>r_name->[first] [last]</li>
        <li>first->Amber</li>
        <li>first->Ash</li>
        <li>first->Cinder</li>
        <li>last->Vale</li>
        <li>last->Stone</li>
        <li>place->the Dunes</li>
        <li>place->the Long Road</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
