import { Group, MeshBasicMaterial } from 'three'
import { TrackWorkbench } from './track-workbench.js'
import { samplePiece, kitConfig, compileLayout } from './track-pieces.js'
import { Circuit } from './circuit.js'
import { roadRibbon } from './road-geometry.js'
import { installPreview } from './insertion-preview.js'
import { installDesktop } from './editor-desktop.js'
import { installAutomaticClosure } from './automatic-closure.js'
import './editor-desktop.css'

function disposePreview(group){
  if(!group)return
  group.removeFromParent()
  for(const mesh of group.children){
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
}
installPreview(TrackWorkbench,Circuit,kitConfig,roadRibbon,MeshBasicMaterial,Group,disposePreview)
installDesktop(TrackWorkbench,samplePiece)
installAutomaticClosure(TrackWorkbench,compileLayout)
export { TrackWorkbench }
import {installAutotest} from './editor-autotest.js'
import './editor-autotest.css'
installAutotest(TrackWorkbench)
