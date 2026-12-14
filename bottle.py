import bpy,math,os
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,rgb,metal,glow=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.22
 if glow:
  p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=glow
 return m
steel=mat('Gunmetal',(.045,.074,.13),.8);blue=mat('Anodized cobalt',(.012,.16,.63),.64)
ice=mat('Nitrous charge',(.005,.85,1),.24,2.1);cap=mat('Valve',(.96,.27,.015),.48)
def trim(m,b=.02):
 o=bpy.context.object;o.data.materials.append(m)
 if b:
  v=o.modifiers.new('Round edges','BEVEL');v.width=b;v.segments=3
def tube(z,r,h,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=h,location=(0,0,z));trim(m)
tube(0,.316,1.06,blue)
for z in [-.5,.5]:
 tube(z,.33,.13,steel);tube(z*.79,.324,.058,ice)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=12,location=(0,0,.52),radius=.3);bpy.context.object.scale.z=.63;trim(blue,0)
tube(.73,.105,.21,steel);tube(.85,.169,.068,cap);tube(-.6,.286,.08,steel)
for i in range(4):
 a=i*math.pi/2
 bpy.ops.object.text_add(location=(math.sin(a)*.327,-math.cos(a)*.327,.0),rotation=(math.pi/2,0,a))
 t=bpy.context.object.data;t.body='N2O';t.align_x='CENTER';t.align_y='CENTER';t.size=.209;t.extrude=.009;t.shear=.24
 bpy.ops.object.convert(target='MESH');trim(ice,0)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('nitro.glb'),export_apply=True,export_format='GLB',export_yup=True)
