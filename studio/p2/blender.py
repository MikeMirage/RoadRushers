"""Import unbatched PRL glTFs as separate, editable Blender files."""
import bpy, sys, os, json
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
parts,output=map(Path,args[:2])
qa=os.path.expanduser('~/.codex/skills/blender-asset-qa/scripts')
if Path(qa).exists():
    sys.path.insert(0,qa)
    import qa_check
output.mkdir(parents=True,exist_ok=True)
for path in sorted(parts.glob('*.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    scene.view_settings.view_transform='Standard'
    bpy.context.preferences.filepaths.save_version=0
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(path),merge_vertices=False)
    meshes=[o for o in scene.objects if o.type=='MESH']
    assert len(meshes)>140
    for pos in ('FL','FR','RL','RR'):
        assert scene.objects.get('Wheel_'+pos)
        assert scene.objects.get('Pivot_'+pos)
    if path.stem=='stratos':assert scene.objects.get('Headlamp_1')
    for m in bpy.data.materials:
        for node in m.node_tree.nodes if m.use_nodes else []:
            if node.type=='BSDF_PRINCIPLED':
                m.diffuse_color=node.inputs['Base Color'].default_value[:]
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.shading.type='SOLID'
                view.shading.color_type='MATERIAL'
                view.shading.show_cavity=True
                view.overlay.show_overlays=False
                view.region_3d.view_rotation=Vector((-4,4,-4)).to_track_quat('-Z','Y')
                view.region_3d.view_location=(0,0,.78)
                view.region_3d.view_distance=6.9
                view.region_3d.view_perspective='ORTHO'
    scene['notes']='Metros · +Z arriba · morro hacia -Y · carrocería Body · ruedas Wheel · dirección Pivot'
    for o in scene.objects:o.select_set(False)
    bpy.context.view_layer.update()
    if 'qa_check' in globals():
        report=qa_check.run(objects=[o.name for o in meshes],profile='game',eps=.0001,tol=.0002)
        print('REPORT',path.stem,len(meshes),len(report['errors']),len(report['warnings']),report['errors'][:2],flush=True)
        (output/(path.stem+'-QA.json')).write_text(json.dumps(report,default=str,ensure_ascii=False,indent=2))
    assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(output/(path.stem+'.blend')),compress=True)

