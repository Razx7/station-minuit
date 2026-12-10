"""Le Pompiste, modélisé dans Blender par script (low-poly, budget mobile).

Lancer :  python3 tools/blender/pompiste.py   (module « bpy » : pip install bpy)
Produit : src/modeles/pompiste.js (données du jeu) et tools/blender/pompiste.blend.

Corps : squelette de sommets + modificateur Peau (Skin) + Subdivision, puis matériaux
par zone (mains et cou pâles, bande rouge, bottes). Tête séparée (pivot au cou) pour être
penchée et secouée par le jeu : crâne allongé, orbites creuses, casquette à visière.
"""
import math, os, sys
import bpy, bmesh
from mathutils import Matrix, Vector

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import export_sm

RACINE = os.path.dirname(os.path.dirname(ICI))
MATERIAUX = ['tenue', 'peau', 'rouge', 'sombre', 'yeux']
COULEURS = {'tenue': (0.03, 0.05, 0.07), 'peau': (0.62, 0.57, 0.46), 'rouge': (0.28, 0.02, 0.015),
            'sombre': (0.012, 0.012, 0.014), 'yeux': (0.0, 0.0, 0.0)}
COU = Vector((0, -0.09, 1.91))

bpy.ops.wm.read_factory_settings(use_empty=True)


def materiau(nom):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom)
    m.diffuse_color = COULEURS[nom] + (1,)
    return m


def objet(nom, me):
    o = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(o)
    for n in MATERIAUX:
        o.data.materials.append(materiau(n))
    return o


def appliquer(o):
    """Applique les modificateurs (maillage évalué → nouveau maillage)."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    for n in MATERIAUX:
        if n not in [m.name for m in me.materials]:
            me.materials.append(materiau(n))


# ---------- Corps : squelette + Peau ----------
# (position, rayon x, rayon y) ; Blender : Z en haut, le Pompiste regarde vers −Y.
S = []
A = []


def pt(x, y, z, rx, ry=None):
    S.append(((x, y, z), rx, ry if ry is not None else rx))
    return len(S) - 1


def chaine(depart, points):
    prec = depart
    for p in points:
        i = pt(*p)
        A.append((prec, i))
        prec = i
    return prec


bassin = pt(0, 0.0, 1.02, 0.16, 0.11)
dos = chaine(bassin, [(0, 0.02, 1.28, 0.15, 0.1), (0, 0.07, 1.5, 0.17, 0.12),
                      (0, 0.1, 1.68, 0.2, 0.13)])                  # dos voûté
cou = chaine(dos, [(0, 0.02, 1.81, 0.065), (0, -0.09, 1.91, 0.045)])
for c in (-1, 1):
    # jambes maigres, genoux légèrement fléchis, bottes
    chaine(bassin, [(c * 0.11, 0.0, 0.98, 0.085), (c * 0.13, -0.03, 0.55, 0.062),
                    (c * 0.135, 0.0, 0.1, 0.05), (c * 0.14, -0.05, 0.05, 0.06, 0.07),
                    (c * 0.14, -0.17, 0.035, 0.05, 0.035)])
    # bras trop longs : épaule, coude, poignet sous les genoux
    poignet = chaine(dos, [(c * 0.27, 0.05, 1.7, 0.06), (c * 0.36, 0.03, 1.3, 0.048),
                           (c * 0.39, -0.03, 0.8, 0.034), (c * 0.395, -0.05, 0.7, 0.03, 0.022)])
    for k, d in enumerate((-0.035, 0.0, 0.035)):                   # doigts interminables
        chaine(poignet, [(c * (0.395 + d * 0.3), -0.05 + d, 0.6, 0.011),
                         (c * (0.39 + d * 0.5), -0.06 + d, 0.47 - abs(d), 0.009),
                         (c * (0.385 + d * 0.5), -0.09 + d, 0.4 - abs(d), 0.006)])

me = bpy.data.meshes.new('corps')
me.from_pydata([s[0] for s in S], A, [])
corps = objet('Corps', me)
corps.modifiers.new('peau', 'SKIN')
for i, s in enumerate(S):
    sv = me.skin_vertices[0].data[i]
    sv.radius = (s[1], s[2])
    sv.use_root = (i == bassin)
sub = corps.modifiers.new('lissage', 'SUBSURF')
sub.levels = 1
corps.modifiers.new('allegement', 'DECIMATE').ratio = 0.45      # budget mobile
appliquer(corps)

for p in corps.data.polygons:              # matériaux par zone
    c = p.center
    if c.z > 1.86:
        p.material_index = MATERIAUX.index('peau')                 # cou
    elif c.z < 0.74 and abs(c.x) > 0.3:
        p.material_index = MATERIAUX.index('peau')                 # mains
    elif c.z < 0.13:
        p.material_index = MATERIAUX.index('sombre')               # bottes
    elif 1.26 < c.z < 1.34 and abs(c.x) < 0.22:
        p.material_index = MATERIAUX.index('rouge')                # bande de l'uniforme
    elif 0.8 < c.z < 0.86 and abs(c.x) > 0.3:
        p.material_index = MATERIAUX.index('rouge')                # poignets
    else:
        p.material_index = MATERIAUX.index('tenue')
    p.use_smooth = True

# ---------- Tête : crâne allongé, orbites creuses, casquette ----------
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1)
for v in bm.verts:
    x, y, z = v.co
    z *= 1.25 if z < 0 else 1.0                                    # mâchoire étirée
    v.co = Vector((x * 0.115, y * 0.125 - (0.02 if z < -0.3 else 0), z * 0.16))
    for ex in (-0.045, 0.045):                                     # orbites
        d = (Vector((ex, -0.12, 0.01)) - v.co).length
        if d < 0.06:
            v.co.y += 0.045 * (1 - d / 0.06)
ORBITES = [Vector((ex, -0.12, 0.01)) for ex in (-0.045, 0.045)]
for f in bm.faces:
    c = f.calc_center_median()
    f.material_index = MATERIAUX.index('peau')
    f.smooth = True
# fond des orbites : ellipsoïdes noirs, étirés vers le bas, logés dans les creux
for o in ORBITES:
    oeil = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1,
                                     matrix=Matrix.Translation((o.x, -0.083, o.z - 0.006))
                                     @ Matrix.Rotation(0.25 if o.x > 0 else -0.25, 4, 'Y')
                                     @ Matrix.Diagonal((0.021, 0.012, 0.027, 1)))
    vs = set(oeil['verts'])
    for f in bm.faces:
        if all(v in vs for v in f.verts):
            f.material_index = MATERIAUX.index('yeux')
# casquette : calotte rouge posée sur le crâne, visière sombre inclinée
calotte = bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.13, radius2=0.112, depth=0.075,
                                matrix=Matrix.Translation((0, 0.005, 0.135)))
visiere = bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, -0.165, 0.112))
                                @ Matrix.Rotation(-0.25, 4, 'X') @ Matrix.Diagonal((0.2, 0.09, 0.012, 1)))
for groupe, nom in ((calotte, 'rouge'), (visiere, 'sombre')):
    vs = set(groupe['verts'])
    for f in bm.faces:
        if all(v in vs for v in f.verts):
            f.material_index = MATERIAUX.index(nom)
me = bpy.data.meshes.new('tete')
bm.to_mesh(me)
bm.free()
tete = objet('Tete', me)
tete.location = COU + Vector((0, 0, 0.12))
appliquer(tete)
for p in tete.data.polygons:
    p.use_smooth = True

# ---------- Export ----------
bpy.context.view_layer.update()
pc, nc = export_sm.partie(corps, MATERIAUX, Vector((0, 0, 0)))
pt_, nt = export_sm.partie(tete, MATERIAUX, COU)
print('triangles : corps %d, tête %d' % (nc, nt))
export_sm.ecrire(os.path.join(RACINE, 'src', 'modeles', 'pompiste.js'), 'pompiste',
                 'Le Pompiste : maillage low-poly (corps + tête pivotant au cou).',
                 MATERIAUX, {'corps': pc, 'tete': pt_})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, 'pompiste.blend'), compress=True)
