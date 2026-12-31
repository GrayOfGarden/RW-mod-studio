// SOUND, MUSIC AND EFFECTS in the builder. Sounds and songs take audio files from your PC (.ogg / .wav / .mp3) into the
// mod's Sounds folder; a sound plays one of its files at random (variants). Visual effects (flecks, effecters) and
// animations start as copies of the game's.
'use strict';

window.BUILD_CATS.push({ id: 'media', icon: '🔊', t: ['Sound, music and effects', 'Sonido, música y efectos'] });

window.BUILD_TEMPLATES.push(
  { id: 'sound', cat: 'media', icon: '🔊', t: ['Sound (from your audio files: shots, hits, voices…)', 'Sonido (desde tus archivos: disparos, golpes, voces…)'],
    d: ['A sound the game plays once (a shot, a hit, a click…). Pick one or more audio files; it plays one of them at random.', 'Un sonido que el juego reproduce una vez (un disparo, un golpe, un clic…). Elige uno o más archivos; suena uno al azar.'],
    label: ['amber zap', 'zap ámbar'], file: 'Sounds', after: (def, P, N) => MediaUI.importAudio(`${P}/${N}`), xml: [`  <SoundDef>
    <defName>{P}_{N}</defName>
    <context>MapOnly</context>
    <maxSimultaneous>4</maxSimultaneous>
    <subSounds>
      <li>
        <grains>
          <li Class="AudioGrain_Folder">
            <clipFolderPath>{P}/{N}</clipFolderPath>
          </li>
        </grains>
        <volumeRange>30~40</volumeRange>
        <pitchRange>0.94~1.06</pitchRange>
        <distRange>12~60</distRange>
      </li>
    </subSounds>
  </SoundDef>`] },
  { id: 'soundLoop', cat: 'media', icon: '🔁', t: ['Looping sound (machines, ambience, a fire…)', 'Sonido en bucle (máquinas, ambiente, un fuego…)'],
    d: ['A sound that keeps playing while something is on (a machine, an aura, an ambience).', 'Un sonido que sigue sonando mientras algo está activo (una máquina, un aura, un ambiente).'],
    label: ['amber hum', 'zumbido ámbar'], file: 'Sounds', after: (def, P, N) => MediaUI.importAudio(`${P}/${N}`), xml: [`  <SoundDef>
    <defName>{P}_{N}</defName>
    <context>MapOnly</context>
    <sustain>true</sustain>
    <priorityMode>PrioritizeNearest</priorityMode>
    <subSounds>
      <li>
        <grains>
          <li Class="AudioGrain_Folder">
            <clipFolderPath>{P}/{N}</clipFolderPath>
          </li>
        </grains>
        <volumeRange>20~25</volumeRange>
        <distRange>8~30</distRange>
        <sustainLoop>true</sustainLoop>
      </li>
    </subSounds>
  </SoundDef>`] },
  { id: 'song', cat: 'media', icon: '🎵', t: ['Music (a song from your file)', 'Música (una canción de tu archivo)'],
    d: ['A song the game plays: calm or tense, which seasons and times of day.', 'Una canción que pone el juego: tranquila o tensa, en qué estaciones y horas.'],
    label: ['amber dawn', 'amanecer ámbar'], file: 'Music', after: (def, P, N) => MediaUI.importAudio(`Songs/${P}_${N}`, true), xml: [`  <SongDef>
    <defName>{P}_{N}</defName>
    <clipPath>Songs/{P}_{N}</clipPath>
    <volume>0.8</volume>
    <tense>false</tense>
  </SongDef>`] },
  STUDIO_COPY('soundCopy', 'media', '🔊', 'SoundDef', 'Game sound', 'Sonido del juego', ['my sound', 'mi sonido'], 'Sounds'),
  STUDIO_COPY('songCopy', 'media', '🎵', 'SongDef', 'Game song', 'Canción del juego', ['my song', 'mi canción'], 'Music'),
  STUDIO_COPY('fleckCopy', 'media', '✨', 'FleckDef', 'Visual effect piece (fleck: sparks, smoke, glow…)', 'Pieza de efecto (fleck: chispas, humo, brillo…)', ['amber sparks', 'chispas ámbar'], 'Effects'),
  STUDIO_COPY('effecterCopy', 'media', '🎆', 'EffecterDef', 'Visual effect (effecter: several pieces and sounds)', 'Efecto visual (effecter: varias piezas y sonidos)', ['amber burst', 'estallido ámbar'], 'Effects'),
  STUDIO_COPY('animationCopy', 'media', '💃', 'AnimationDef', 'Pawn animation (Anomaly)', 'Animación de personaje (Anomaly)', ['amber dance', 'baile ámbar'], 'Effects'),
);

const MediaUI = {
  // copy audio files into <mod>/Sounds/<folder>/ (a sound: any number of variants) or <mod>/Sounds/<path>.<ext> (one song)
  async importAudio(target, single) {
    if (!S.project) return null;
    // tests can't answer a dialog; a person may cancel it: then a short silent placeholder, so the mod still loads
    const f = (await api.paths()).test ? null : await api.openFileDialog({ filters: [{ name: t('md.audio'), extensions: ['ogg', 'wav', 'mp3'] }] });
    if (!f) return MediaUI.placeholder(target, single);
    return MediaUI.copyIn(f, target, single);
  },
  async placeholder(target, single) {
    const n = 2205, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
    const s = (o, x) => [...x].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    let bin = ''; for (const x of b) bin += String.fromCharCode(x);
    const dest = single ? `${S.project}\\Sounds\\${target.replace(/\//g, '\\')}.wav` : `${S.project}\\Sounds\\${target.replace(/\//g, '\\')}\\placeholder.wav`;
    await api.writeBase64(dest, btoa(bin));
    $('stLibrary').textContent = t('md.placeholder');
    return dest;
  },
  async copyIn(file, target, single) {
    const ext = file.split('.').pop().toLowerCase();
    const name = file.split(/[\\/]/).pop().replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_');
    const dest = single ? `${S.project}\\Sounds\\${target.replace(/\//g, '\\')}.${ext}` : `${S.project}\\Sounds\\${target.replace(/\//g, '\\')}\\${name}.${ext}`;
    await api.writeBase64(dest, await api.readBase64(file));
    $('stLibrary').textContent = t('md.imported', { f: dest.replace(S.project + '\\', '') });
    return dest;
  },
  // the sound's panel: its files (play, add a variant), volume, pitch, distance
  async soundCard(card, d) {
    const e = BodyNodes.defElement();
    const folder = e?.querySelector('clipFolderPath')?.textContent.trim();
    const clip = e?.querySelector('clipPath')?.textContent.trim();
    const where = folder ? `${S.project}\\Sounds\\${folder.replace(/\//g, '\\')}` : null;
    const box = el('div', 'mdfiles');
    card.appendChild(box);
    const add = el('button', 'mini', t('md.addFile')); add.dataset.key = 'md#add';
    add.onclick = async () => { if (folder) { const f = await api.openFileDialog({ filters: [{ name: t('md.audio'), extensions: ['ogg', 'wav', 'mp3'] }] }); if (f) { await MediaUI.copyIn(f, folder); Builder.render(); } } };
    card.append(add, el('div', 'small dim', t(folder ? 'md.help' : 'md.helpClip', { p: folder || clip || '' })));
    if (!where) return;
    let files = [];
    try { files = (await api.list(where)).filter(x => /\.(ogg|wav|mp3)$/i.test(x)); } catch (er) { }
    if (!files.length) { box.appendChild(el('div', 'small bad', t('md.noFiles', { p: 'Sounds/' + folder }))); return; }
    for (const f of files) {
      const path = f, name = f.split(/[\\/]/).pop();
      const r = el('div', 'mdfile');
      const play = el('button', 'mini', '▶'); play.title = t('md.play');
      play.onclick = async () => { const ext = name.split('.').pop().toLowerCase(); new Audio(`data:audio/${ext === 'mp3' ? 'mpeg' : ext};base64,` + await api.readBase64(path)).play(); };
      r.append(play, el('span', 'small', ' ' + name));
      box.appendChild(r);
    }
  },
};
