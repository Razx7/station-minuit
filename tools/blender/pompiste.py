"""Le Pompiste, modélisé dans Blender par script (low-poly, budget mobile).

Lancer :  python3 tools/blender/pompiste.py   (module « bpy » : pip install bpy)
Produit : src/modeles/pompiste.js (données du jeu) et tools/blender/pompiste.blend.

Corps : squelette de sommets + modificateur Peau (Skin) + Subdivision, puis matériaux
par zone (mains et cou pâles, bande rouge, bottes), griffes noires, badge. Tête séparée
(pivot au cou) : crâne allongé, orbites creuses, traînées noires, casquette à visière.
Bouche : sourire fendu et 27 dents en aiguille, posés sur le visage par lancer de rayons ;
une forme (shape key) « sourire » l'élargit et allonge les dents (morph target en jeu).
"""
import math, os, sys
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import export_sm

RACINE = os.path.dirname(os.path.dirname(ICI))
MATERIAUX = ['tenue', 'peau', 'rouge', 'sombre', 'yeux', 'dents', 'gencive']
COULEURS = {'tenue': (0.03, 0.05, 0.07), 'peau': (0.62, 0.57, 0.46), 'rouge': (0.28, 0.02, 0.015),
            'sombre': (0.012, 0.012, 0.014), 'yeux': (0.0, 0.0, 0.0), 'dents': (0.45, 0.38, 0.22),
            'gencive': (0.06, 0.004, 0.004)}
GRIFFES = []        # (bout du doigt, direction)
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
OS = []             # (nom de l'os, sommet de départ, sommet d'arrivée) : un os par segment


def pt(x, y, z, rx, ry=None):
    S.append(((x, y, z), rx, ry if ry is not None else rx))
    return len(S) - 1


def chaine(depart, points, noms):
    prec = depart
    for p, nom in zip(points, noms):
        i = pt(*p)
        A.append((prec, i))
        OS.append((nom, prec, i))
        prec = i
    return prec


bassin = pt(0, 0.0, 1.02, 0.16, 0.11)
dos = chaine(bassin, [(0, 0.02, 1.28, 0.15, 0.1), (0, 0.07, 1.5, 0.17, 0.12),
                      (0, 0.1, 1.68, 0.2, 0.13)], ['reins', 'dos', 'torse'])   # dos voûté
cou = chaine(dos, [(0, 0.02, 1.81, 0.065), (0, -0.09, 1.91, 0.045)], ['cou', 'nuque'])
for c in (-1, 1):
    cote = 'g' if c > 0 else 'd'          # +x = gauche du Pompiste
    n = lambda *noms: [x + '_' + cote for x in noms]
    # jambes maigres, genoux légèrement fléchis, bottes
    chaine(bassin, [(c * 0.11, 0.0, 0.98, 0.085), (c * 0.13, -0.03, 0.55, 0.062),
                    (c * 0.135, 0.0, 0.1, 0.05), (c * 0.14, -0.05, 0.05, 0.06, 0.07),
                    (c * 0.14, -0.17, 0.035, 0.05, 0.035)], n('hanche', 'cuisse', 'tibia', 'pied', 'orteils'))
    # bras trop longs : épaule, coude, poignet sous les genoux
    poignet = chaine(dos, [(c * 0.27, 0.05, 1.7, 0.06), (c * 0.36, 0.03, 1.3, 0.048),
                           (c * 0.39, -0.03, 0.8, 0.034), (c * 0.395, -0.05, 0.7, 0.03, 0.022)],
                     n('clavicule', 'bras', 'avantbras', 'main'))
    for k, d in enumerate((-0.035, 0.0, 0.035)):                   # doigts interminables
        bout = chaine(poignet, [(c * (0.395 + d * 0.3), -0.05 + d, 0.6, 0.011),
                                (c * (0.39 + d * 0.5), -0.06 + d, 0.47 - abs(d), 0.009),
                                (c * (0.385 + d * 0.5), -0.09 + d, 0.4 - abs(d), 0.006)],
                      n('doigt%d1' % k, 'doigt%d2' % k, 'doigt%d3' % k))
        GRIFFES.append((Vector(S[bout][0]), (Vector(S[bout][0]) - Vector(S[bout - 1][0])).normalized()))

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

# Détails du corps : griffes noires au bout des doigts, badge sur la poitrine
bm = bmesh.new()
bm.from_mesh(corps.data)
arbre = BVHTree.FromBMesh(bm)


def ajouter(bm, res, nom, lisse=False):
    vs = set(res['verts'])
    for f in bm.faces:
        if all(v in vs for v in f.verts):
            f.material_index = MATERIAUX.index(nom)
            f.smooth = lisse


for bout, dirn in GRIFFES:
    m = Matrix.Translation(bout + dirn * 0.03) @ dirn.to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    ajouter(bm, bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.0075, radius2=0.0,
                                      depth=0.07, matrix=m), 'sombre')
hit = arbre.ray_cast(Vector((0.085, -1, 1.56)), Vector((0, 1, 0)))
if hit[0]:
    ajouter(bm, bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(hit[0] - Vector((0, 0.004, 0)))
                                      @ Matrix.Diagonal((0.065, 0.006, 0.038, 1))), 'dents')
bm.to_mesh(corps.data)
bm.free()

# ---------- Squelette : armature Blender + poids (distance de chaque sommet aux os) ----------
arm = bpy.data.armatures.new('squelette')
armature = bpy.data.objects.new('Squelette', arm)
bpy.context.scene.collection.objects.link(armature)
bpy.context.view_layer.objects.active = armature
bpy.ops.object.mode_set(mode='EDIT')
racine = arm.edit_bones.new('racine')
racine.head, racine.tail = Vector(S[bassin][0]), Vector(S[bassin][0]) + Vector((0, 0, 0.1))
fin = {bassin: racine}                    # sommet → os qui s'y termine
for nom, a, b in OS:
    e = arm.edit_bones.new(nom)
    e.head, e.tail = Vector(S[a][0]), Vector(S[b][0])
    e.parent = fin[a]
    e.use_connect = False
    fin[b] = e
bpy.ops.object.mode_set(mode='OBJECT')
NOMS_OS = ['racine'] + [o[0] for o in OS]


def distance_segment(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length


groupes = {nom: corps.vertex_groups.new(name=nom) for nom in NOMS_OS[1:]}
segments = [(nom, Vector(S[a][0]), Vector(S[b][0])) for nom, a, b in OS]
for v in corps.data.vertices:
    d = sorted((distance_segment(v.co, a, b), nom) for nom, a, b in segments)[:3]
    w = [(1 / (x + 0.004) ** 4, nom) for x, nom in d]
    tot = sum(x for x, _ in w)
    for x, nom in w:
        if x / tot > 0.02:
            groupes[nom].add([v.index], x / tot, 'REPLACE')
corps.parent = armature
corps.modifiers.new('squelette', 'ARMATURE').object = armature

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
    f.material_index = MATERIAUX.index('peau')
    f.smooth = True
arbre = BVHTree.FromBMesh(bm)            # surface du visage, pour y poser les détails


def surface(x, z, decal):
    """Point du visage en (x, z), décollé de `decal` vers l'extérieur."""
    loc, nor, _, _ = arbre.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
    if loc is None:
        return Vector((x, -0.06, z))
    return loc + nor * decal


# traînées noires sous les orbites, comme des larmes séchées
for ex in (-0.045, 0.045):
    bord = []
    for k in range(7):
        z = -0.012 - k * 0.012
        l = 0.007 * (1 - k / 7) + 0.0015
        dx = ex + math.sin(k * 1.3 + ex * 40) * 0.003
        bord.append((bm.verts.new(surface(dx - l, z, 0.0012)), bm.verts.new(surface(dx + l, z, 0.0012))))
    for (a, b), (c_, d) in zip(bord, bord[1:]):
        f = bm.faces.new((a, c_, d, b))
        f.material_index = MATERIAUX.index('yeux')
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

# ---------- Bouche : sourire fendu, dents en aiguilles ; forme « sourire » = grand ouvert ----------
def bouche(t):
    """Sommets et faces de la bouche ; même topologie pour t = 0 (rictus) et t = 1 (béant)."""
    W, z0, lift = 0.055 + 0.045 * t, -0.088 - 0.008 * t, 0.025 + 0.035 * t
    ouv = lambda u: (0.004 + 0.032 * t) * (1 - u * u) ** 0.6 + 0.0015
    haut = lambda u: z0 + lift * u * u + ouv(u)
    bas = lambda u: z0 + lift * u * u - ouv(u) * 1.2
    V, F = [], []

    def v(x, z, decal):
        V.append(tuple(surface(x, z, decal)))
        return len(V) - 1

    N = 20                                                         # fond de la bouche
    R = 5                                                          # rangées posées sur le visage bombé
    cols = [[v(W * u, haut(u) + (bas(u) - haut(u)) * j / R, 0.0015) for j in range(R + 1)]
            for u in (-1 + 2 * i / N for i in range(N + 1))]
    for c1, c2 in zip(cols, cols[1:]):
        for j in range(R):
            F.append(((c1[j], c1[j + 1], c2[j + 1], c2[j]), 'gencive'))

    def dent(u, bord, sens, longueur, largeur):
        x, zb = W * u, bord(u)
        bl, br = v(x - largeur, bord((x - largeur) / W), 0.0035), v(x + largeur, bord((x + largeur) / W), 0.0035)
        dos = v(x, zb + sens * 0.004, 0.001)
        pointe = v(x + u * 0.002, zb - sens * longueur, 0.008)
        if sens > 0:
            F.extend((((bl, pointe, br), 'dents'), ((br, pointe, dos), 'dents'), ((dos, pointe, bl), 'dents')))
        else:
            F.extend((((bl, br, pointe), 'dents'), ((br, dos, pointe), 'dents'), ((dos, bl, pointe), 'dents')))

    long_ = lambda u: (0.014 + 0.014 * t) * (0.5 + 0.5 * (1 - u * u))
    for k in range(14):                                            # rangée du haut, pointes vers le bas
        u = -0.92 + 1.84 * k / 13
        dent(u, haut, 1, long_(u), W * 0.042)
    for k in range(13):                                            # rangée du bas, intercalée
        u = -0.85 + 1.7 * k / 12
        dent(u, bas, -1, long_(u) * 0.85, W * 0.04)
    return V, F


V0, F0 = bouche(0)
V1, _ = bouche(1)
me = bpy.data.meshes.new('bouche')
me.from_pydata(V0, [], [f for f, _ in F0])
bouche_ = objet('Bouche', me)
for p, (_, nom) in zip(me.polygons, F0):
    p.material_index = MATERIAUX.index(nom)
    p.use_smooth = False
bouche_.location = tete.location
bouche_.shape_key_add(name='Base')
forme = bouche_.shape_key_add(name='sourire')                     # le sourire qui s'élargit
forme.value = 0
for i, co in enumerate(V1):
    forme.data[i].co = co

# ---------- Export ----------
bpy.context.view_layer.update()
pc, nc = export_sm.partie(corps, MATERIAUX, Vector((0, 0, 0)), armature)
pt_, nt = export_sm.partie(tete, MATERIAUX, COU)
pb, nb = export_sm.partie(bouche_, MATERIAUX, COU)
print('triangles : corps %d, tête %d, bouche %d' % (nc, nt, nb))
export_sm.ecrire(os.path.join(RACINE, 'src', 'modeles', 'pompiste.js'), 'pompiste',
                 'Le Pompiste : corps, tête pivotant au cou, bouche à forme « sourire » (morph).',
                 MATERIAUX, {'corps': pc, 'tete': pt_, 'bouche': pb})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, 'pompiste.blend'), compress=True)
