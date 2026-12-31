// Guides library: undo, backups, finding things (plan 3, step 1). Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'undo-backups', cat: 'program', icon: '↶', tags: 'undo redo backup copy restore go back mistake lost save close deshacer rehacer copia seguridad volver error perdido guardar cerrar',
    t: ['Undo, backups and not losing work', 'Deshacer, copias y no perder trabajo'],
    intro: ['Every change of your mod can be undone, and the program keeps full copies of it.', 'Cada cambio de tu mod se puede deshacer, y el programa guarda copias completas.'],
    steps: [
      ['In the [Overview], [↶] takes back the last change and [↷] does it again. Put the mouse over them to read what they will change. Keys: **Ctrl+Z** and **Ctrl+Y**.', 'En la [Vista general], [↶] quita el último cambio y [↷] lo hace otra vez. Pon el ratón encima para leer qué van a cambiar. Teclas: **Ctrl+Z** y **Ctrl+Y**.', 'ws:overview #ovUndo'],
      ['One click of yours = one step. Making a vehicle writes many files, and one undo takes all of them back: things, pictures, patches and translations.', 'Un clic tuyo = un paso. Crear un vehículo escribe muchos archivos, y un deshacer los quita todos: cosas, imágenes, parches y traducciones.'],
      ['While you type in a box, Ctrl+Z only undoes the typing. [Script], [Art], [Textures] and [Stories] have their own undo.', 'Mientras escribes en una casilla, Ctrl+Z solo deshace lo escrito. [Código], [Arte], [Texturas] e [Historias] tienen su propio deshacer.'],
      ['The undo list is emptied when you close the program or open another mod. For older changes there are the backups.', 'La lista de deshacer se vacía al cerrar el programa o abrir otro mod. Para cambios más antiguos están las copias.'],
      ['Click [🕘 Backups]. A copy is made each time you open the mod (if something changed) and before big changes. The last 20 are kept, in Documents, in the folder of this program (Backups).', 'Haz clic en [🕘 Copias]. Se hace una copia cada vez que abres el mod (si algo cambió) y antes de los cambios grandes. Se guardan las últimas 20, en Documentos, en la carpeta de este programa (Backups).', 'ws:overview #ovBackups'],
      ['[Go back to this] makes the mod as it was that day. What you have now is backed up first, so you can always return.', '[Volver a esta] deja el mod como estaba ese día. Antes se hace una copia de lo que tienes ahora, así que siempre puedes regresar.'],
      ['Closing the window with something not saved asks first: save all, close without saving, or stay.', 'Cerrar la ventana con algo sin guardar pregunta antes: guardar todo, cerrar sin guardar o quedarte.'],
    ], see: ['find-things', 'overview'] },

  { id: 'find-things', cat: 'program', icon: '🔎', tags: 'search find replace all files filter card helper parts delete used by rename buscar encontrar reemplazar archivos filtro tarjeta piezas ayuda borrar usa renombrar',
    t: ['Find, replace and delete safely', 'Buscar, reemplazar y borrar sin romper nada'],
    intro: ['How to find a thing in a big mod, change a word everywhere, and delete without leaving broken pieces.', 'Cómo encontrar una cosa en un mod grande, cambiar una palabra en todas partes y borrar sin dejar piezas rotas.'],
    steps: [
      ['Write in **find a card…** in the [Overview]: only the cards with that name or kind stay. The list next to it shows only the ones **with errors** or with their **picture missing**.', 'Escribe en **buscar una tarjeta…** en la [Vista general]: solo quedan las tarjetas con ese nombre o tipo. La lista de al lado muestra solo las que están **con errores** o a las que les **falta la imagen**.', 'ws:overview #ovFind'],
      ['Some things need small pieces to work (a wheelchair has two hidden health conditions). They are folded in the card: click **▸ helper parts** to see them, or tick **Helper parts** to give them their own columns.', 'Algunas cosas necesitan piezas pequeñas para funcionar (una silla de ruedas tiene dos estados de salud ocultos). Van plegadas en la tarjeta: haz clic en **▸ piezas de ayuda** para verlas, o marca **Piezas de ayuda** para darles sus propias columnas.', 'ws:overview #ovHelpersL'],
      ['[Delete] in the panel tells you who still uses the thing, and offers to delete its parts too (its recipe, its bullet, its hidden pieces).', '[Borrar] en el panel te dice quién usa todavía la cosa, y ofrece borrar también sus piezas (su receta, su bala, sus piezas ocultas).', 'ws:overview #ovSide'],
      ['To search inside the files, open [Script] and click [Search], or press **Ctrl+Shift+F** with a word marked. Click a result to go to its line.', 'Para buscar dentro de los archivos, abre [Código] y haz clic en [Buscar], o pulsa **Ctrl+Shift+F** con una palabra marcada. Haz clic en un resultado para ir a su línea.', 'ws:script'],
      ['**Aa** = capitals matter. **whole word** = "Sword" does not find "SwordBig". **pattern** = a regular expression, for people who know them.', '**Aa** = importan las mayúsculas. **palabra entera** = "Sword" no encuentra "SwordBig". **patrón** = una expresión regular, para quien las conozca.'],
      ['Write the new word in **replace with…** and click [Replace all]. You can untick files. A backup is made first and one undo brings everything back.', 'Escribe la palabra nueva en **reemplazar por…** y haz clic en [Reemplazar todo]. Puedes desmarcar archivos. Antes se hace una copia y un solo deshacer lo trae todo de vuelta.'],
    ], see: ['undo-backups', 'script'] },
);
