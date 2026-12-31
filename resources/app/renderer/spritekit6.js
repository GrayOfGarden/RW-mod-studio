// THE SPRITE KIT, part 6: ONE PART FOR AN ANIMAL (horns, antlers, spikes, wings...), alone in its picture, seen from three sides.
// The pieces are the ones of the animal skeleton (spritekit3.js), put on a body that is not drawn. Used by the animals that
// evolve (lifeui.js), which put the picture in its place on any animal of the game.
'use strict';
{
  const A = KIT.get('animal'), horns = A.places.find(p => p.id === 'horns').kinds, back = A.places.find(p => p.id === 'back').kinds, ears = A.places.find(p => p.id === 'ears')?.kinds || [], tidy = (k, where, short) => ({ ...k, where, short, when: undefined, w: k.w || 1 });
  const H = { straight: ['horned', 'con cuernos'], curved: ['bull-horned', 'con cuernos de toro'], ram: ['ram-horned', 'con cuernos de carnero'], antlers: ['antlered', 'con astas'], one: ['one-horned', 'con un cuerno'], crown: ['crowned with horns', 'coronado de cuernos'] };
  const B = { mane: ['maned', 'con melena'], spikes: ['spiked', 'con púas'], plates: ['plated', 'con placas'], shell: ['shelled', 'con caparazón'], wings: ['winged', 'con alas'], sacs: ['with glowing sacs', 'con sacos que brillan'], humps: ['humped', 'con jorobas'], mushrooms: ['with mushrooms', 'con setas'], crystals: ['crystal-backed', 'con cristales'] };
  KIT.add({
    id: 'animalpart', icon: '🦌', t: ['A part for an animal (horns, spikes, wings)', 'Una parte para un animal (cuernos, púas, alas)'], size: 128, views: ['side', 'front', 'back'], tilt: 42, fill: [0.9, 0.9], line: 1, patOn: ['main'], multi: 'Graphic_Multi',
    order: ['part'], colours: { horn: ['horns, spikes', 'cuernos, púas'], accent: ['details', 'detalles'], dark: ['mane', 'melena'], main: ['humps', 'jorobas'], under: ['light parts', 'partes claras'] },
    frame() { const L = 0.5, W = 0.11, h = 0.12, by = 0.2; return { L, H: h, W, lh: 0.1, by, r: 0.09, nb: [L * 0.4, by + h * 0.25, 0], hp: [L * 0.55, by + h * 0.6, 0], slope: 0, snake: false, bird: false, tail: [-L * 0.47, by, 0], top: (q) => by + h * Math.sqrt(Math.max(0, 1 - (q * 1.9) ** 2)) }; },
    places: [{ id: 'part', t: ['The part', 'La parte'], own: () => ({ x: 0, y: 0.2, w: 0.3 }), kinds: [...horns.filter(k => k.id !== 'none' && H[k.id]).map(k => tidy(k, 'head', H[k.id])), ...back.filter(k => k.id !== 'none' && B[k.id]).map(k => tidy(k, 'back', B[k.id]))] }],
    palettes: [
      { t: ['bone', 'hueso'], w: 2, tags: ['beast', 'calm', 'bone'], c: { horn: '#e6dcc0', accent: '#d9a441', dark: '#4e3626', main: '#8a6444', under: '#c2a07c' } },
      { t: ['dark horn', 'cuerno oscuro'], w: 1.4, tags: ['dark', 'scary', 'fierce'], c: { horn: '#5a5048', accent: '#b8402c', dark: '#1f1d22', main: '#3d3b40', under: '#5d5a62' } },
      { t: ['grey', 'gris'], w: 1.2, tags: ['stone', 'cold'], c: { horn: '#b8b4aa', accent: '#5a90b8', dark: '#4c5359', main: '#8b9298', under: '#bfc5ca' } },
      { t: ['green', 'verde'], w: 0.9, tags: ['plant', 'poison', 'reptile'], c: { horn: '#cfd08e', accent: '#8fc03a', dark: '#3b5230', main: '#6f8f4a', under: '#cbd08e' } },
      { t: ['crystal blue', 'azul cristal'], w: 0.7, tags: ['mind', 'cold', 'space'], c: { horn: '#cfe8f4', accent: '#58c4e8', dark: '#44596a', main: '#7f9aa8', under: '#c4d4dc' } },
      { t: ['ember', 'ascua'], w: 0.7, odd: true, tags: ['fire', 'alien', 'blood'], c: { horn: '#4a2420', accent: '#ff8a2a', dark: '#4e1c1e', main: '#a03e36', under: '#d88a6c' } },
    ],
  });
}
