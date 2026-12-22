# head centre + radius in final-picture pixels for every frame: heads.py <ep> <out.json>
import sys,os,json,math,bpy,time
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
ep,out=sys.argv[1:3]; R=os.path.dirname(os.path.abspath(__file__))+"/"
bpy.ops.wm.open_mainfile(filepath=f"{R}out/{ep}/{ep}.blend"); sc=bpy.context.scene
m=json.load(open(f"{R}out/{ep}/shots.json")); p=json.load(open(f"{R}out/{ep}/post.json"))
H=[o for o in bpy.data.objects if "head" in o.name.lower() and o.type=="MESH"]
print([o.name for o in H],[o.name for o in bpy.data.objects if o.name.startswith("he_")][:20])
if out=="-": sys.exit()
for o in bpy.data.objects:                       # only heads and cameras matter: hide the rest so stepping is quick
    if o not in H and o.type in("MESH","CURVE"): o.hide_viewport=True
sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=1080,1920,100
res={o.name:[] for o in H}; t0=time.time()
for f in range(1,m["nf"]+1):
    t=(f-1)/m["fps"]; s=[s for s in m["shots"] if round(s["t0"]*m["fps"])+1<=f][-1]
    sc.frame_set(f); cam=bpy.data.objects[s["cam"]]
    u=min(max((t-s["t0"])/max(s["t1"]-s["t0"],1e-3),0),1); u=u*u*(3-2*u); z=1+(s.get("push",1)-1)*u
    right=cam.matrix_world.to_3x3()@Vector((1,0,0))
    for o in H:
        c=o.matrix_world.translation if o.data.vertices[0].co.length<0.5 else o.matrix_world@(sum((Vector(b) for b in o.bound_box),Vector())/8)
        a,b=w2c(sc,cam,c),w2c(sc,cam,c+right*0.2)
        x,y=a.x*1080,(1-a.y)*1920
        res[o.name].append([round(540+(x-540)*z,1),round(960+(y-960)*z,1),round((b.x-a.x)*1080*z,1),round(a.z,2)])
json.dump(res,open(out,"w")); print("done",time.time()-t0)
