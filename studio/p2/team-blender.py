"""Import the workshop performance as two independent Blender armatures."""
import bpy,sys,json
from pathlib import Path
from mathutils import Vector
folder=Path(sys.argv[sys.argv.index('--')+1])
skills=Path.home()/'.codex/skills'
for name in ['blender-character-rigging','blender-asset-qa','blender-game-optimization']:
    sys.path.insert(0,str(skills/name/'scripts'))
qa=(skills/'blender-asset-qa/scripts/qa_check.py').exists()
if qa:
    import qa_check,rig_check,mesh_stats
for name in ('pilot','mechanic'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.render.fps=30
    scene.unit_settings.system='METRIC'
    scene.view_settings.view_transform='Standard'
    bpy.ops.import_scene.gltf(filepath=str(folder/(name+'.glb')),merge_vertices=False)
    rigs=[o for o in scene.objects if o.type=='ARMATURE']
    meshes=[o for o in scene.objects if o.type=='MESH' and o.visible_get()]
    print('IMPORT',name,[(o.name,len(o.data.bones)) for o in rigs],[(m.name,len(m.data.polygons)) for m in meshes],list(bpy.data.actions.keys()),flush=True)
    assert len(rigs)==1 and len(rigs[0].data.bones)==51
    rig=rigs[0]
    rig.show_in_front=True
    rig.data.display_type='STICK'
    for act in bpy.data.actions:act.use_fake_user=True
    scene.frame_start=0
    scene.frame_end=120
    scene.frame_set(18)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.shading.type='SOLID'
                v.shading.color_type='VERTEX'
                v.overlay.show_overlays=False
                v.region_3d.view_location=(0,0,.95 if name=='pilot' else .73)
                v.region_3d.view_distance=3.05
                v.region_3d.view_rotation=Vector((-.37,1,-.18)).to_track_quat('-Z','Y')
                v.region_3d.view_perspective='ORTHO'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    if qa:
        skinned=[o.name for o in meshes if o.find_armature()==rig]
        data=qa_check.run(objects=skinned,profile='game',eps=.0001,tol=.0002)
        report=rig_check.run(armature=rig.name,meshes=skinned,profile='game')
        stats=mesh_stats.run(objects=[o.name for o in meshes],budget='mobile')
        print('QA',name,skinned,data['errors'][:4],data['warnings'][:3],str(report)[:250],flush=True)
        (folder/(name+'-check.json')).write_text(json.dumps([data,report,stats],default=str,indent=2))
