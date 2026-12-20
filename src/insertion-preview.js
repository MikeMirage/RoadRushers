export function installPreview(Workbench, Circuit, config, ribbon, Material, Group, dispose) {
  const proto = Workbench.prototype
  function sync(editor) {
    const catalog = editor.host?.querySelector('[data-editor-details="catalog"]')
    const {pieces, startHeight = 0} = editor.document.value
    const index = editor.dropIndex ?? (editor.focusSection == null ? pieces.length : editor.focusSection + 1)
    const piece = editor.hoverPiece || editor.palettePiece
    const enabled = catalog?.open && !catalog.hidden && pieces.length < 128
    const key = enabled ? JSON.stringify([index, piece, startHeight, pieces]) : ''
    if (key === editor.previewKey) return
    dispose(editor.insertionPreview)
    editor.insertionPreview = null
    editor.previewKey = key
    if (!enabled) return

    const draft = pieces.slice()
    draft.splice(index, 0, piece)
    const track = new Circuit({...config(draft), startHeight})
    const section = track.layout.sections[index]
    const range = [section.from / track.length, section.to / track.length]
    const group = new Group()
    group.name = 'insertion-preview'
    function strip(left, right, opacity, order) {
      const material = new Material({color: 0x21ddff, transparent: true, opacity,
        side: 2, depthTest: false, depthWrite: false, toneMapped: false})
      const mesh = ribbon(track, left, right, .09, material, range)
      mesh.renderOrder = order
      mesh.raycast = () => {}
      group.add(mesh)
    }
    const half = t => track.widthAt(t) / 2
    strip(t => -half(t), half, .43, 100)
    strip(t => -half(t), t => -half(t) + .34, 1, 101)
    strip(t => half(t) - .34, half, 1, 101)
    editor.scene.add(group)
    editor.insertionPreview = group
  }

  proto.syncInsertion = function(){ sync(this) }
  for (const method of ['renderPanel', 'rebuildCourse']) {
    const original = proto[method]
    proto[method] = function(...args) {
      const result = original.apply(this, args)
      if (method === 'renderPanel') {
        const catalog = this.host?.querySelector('[data-editor-details="catalog"]')
        if (catalog) {
          catalog.ontoggle = () => sync(this)
          const help = catalog.querySelector('.editor-help')
          if (help) help.prepend('Vista previa en azul. ')
        }
      }
      sync(this)
      return result
    }
  }
}
