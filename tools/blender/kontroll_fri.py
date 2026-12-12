"""Kjør fra prosjektroten i Blender med --background --factory-startup."""
import bpy,json,math
from pathlib import Path
out={}
for name in ('domkirken','kilden','kunstsilo','christiansholm'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(Path('assets/landmarks/'+name+'.glb').resolve()))
    meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    assert meshes
    points=[obj.matrix_world@v.co for obj in meshes for v in obj.data.vertices]
    assert all(math.isfinite(v) for p in points for v in p)
    out[name]=dict(objekter=len(meshes),trekanter=sum(len(f.vertices)-2 for obj in meshes for f in obj.data.polygons),hoyde=round(max(p.z for p in points)-min(p.z for p in points),2))
Path('docs/modeller.json').write_text(json.dumps(out,indent=2))
