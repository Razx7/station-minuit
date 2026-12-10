"""Le Pompiste, modélisé dans Blender par script (budget mobile ~9 000 triangles).

Lancer :  python3 tools/blender/pompiste.py   (module « bpy » : pip install bpy)
Produit : src/modeles/pompiste.js (données du jeu) et tools/blender/pompiste.blend.

Groom décharné de 2,25 m. Corps : squelette de sommets + Peau (Skin) + Subdivision.
Avant-bras à nu (chair sèche, tendons, bandage déchiré), poignets de manche lacérés à bande
rouge, mains immenses à 4 doigts noueux et griffes recourbées qui gouttent. Veste à col droit,
boutons, badge, ceinture rouge, basque, manches et pantalon ample déchirés en dents de scie,
plaies à vif, cage thoracique ouverte (côtes), bottes hautes usées.
Tête : masque fendillé, orbites noires qui coulent jusqu'à la bouche, casquette ronde de groom.
Bouche ouverte en permanence : lèvres en bourrelet, gencives, commissures déchirées jusqu'aux
joues, 42 dents longues et inégales (quelques-unes cassées) ; la forme « sourire » la rend béante.
Saleté et sang séché : couleurs par coin de face (attribut « couleur »), aucune image.
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import export_sm
from geo_sm import lin, mel, mul, bruit, marquer, anneau, tube, trait, peindre

RACINE = os.path.dirname(os.path.dirname(ICI))
MATERIAUX = ['tenue', 'peau', 'rouge', 'sombre', 'yeux', 'dents', 'gencive', 'chair']
# Teintes sRGB peintes en couleurs par sommet (les matériaux du jeu sont blancs × couleur).
TEINTES = {'tenue': 0x3b4760, 'peau': 0xddd4c0, 'rouge': 0x6a1c17, 'sombre': 0x221c17,
           'yeux': 0x000000, 'dents': 0xc8b98e, 'gencive': 0x6a1210, 'chair': 0x5c4038}
I = MATERIAUX.index
GRIFFES = []        # (bout du doigt, direction, côté)
COU = Vector((0, -0.09, 1.91))

if bpy.app.background:
    bpy.ops.wm.read_factory_settings(use_empty=True)
else:
    # Dans Blender ouvert (MCP) : read_factory_settings réinitialiserait les préférences
    # et désactiverait l'add-on MCP. On vide donc la scène à la main.
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.armatures, bpy.data.materials,
                 bpy.data.cameras, bpy.data.lights, bpy.data.collections, bpy.data.worlds):
        bpy.data.batch_remove(list(coll))


def materiau(nom):
    """Matériau Blender : couleur de base = attribut « couleur » (aperçu fidèle au jeu)."""
    m = bpy.data.materials.get(nom)
    if m:
        return m
    m = bpy.data.materials.new(nom)
    m.diffuse_color = lin(TEINTES[nom]) + (1,)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = {'dents': 0.3, 'gencive': 0.25, 'peau': 0.55, 'chair': 0.5}.get(nom, 0.85)
    if nom == 'yeux':
        p.inputs['Base Color'].default_value = (0, 0, 0, 1)
    else:
        a = nt.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'couleur'
        nt.links.new(a.outputs[0], p.inputs['Base Color'])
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


def distance_segment(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length, t


def faces_de(bm, res):
    vs = set(res['verts'])
    return [f for f in bm.faces if all(v in vs for v in f.verts)]


# ---------- Corps : squelette + Peau ----------
# (position, rayon x, rayon y) ; Blender : Z en haut, le Pompiste regarde vers −Y.
S = []
A = []
OS = []             # (nom de l'os, sommet de départ, sommet d'arrivée) : un os par segment


def pt(x, y, z, rx, ry=None):
    S.append(((x, y, z), rx, ry if ry is not None else rx))
    return len(S) - 1


def chaine(depart, points, noms):
    """Chaîne de sommets ; un nom None = sommet intermédiaire (galbe) sans os propre."""
    prec = os_dep = depart
    for p, nom in zip(points, noms):
        i = pt(*p)
        A.append((prec, i))
        if nom:
            OS.append((nom, os_dep, i))
            os_dep = i
        prec = i
    return prec


V = lambda *c: Vector(c)
bassin = pt(0, 0.0, 1.02, 0.12, 0.085)
dos = chaine(bassin, [(0, 0.025, 1.24, 0.092, 0.068), (0, 0.065, 1.47, 0.15, 0.095),
                      (0, 0.095, 1.66, 0.19, 0.11)], ['reins', 'dos', 'torse'])    # dos voûté, taille de guêpe
cou = chaine(dos, [(0, 0.03, 1.8, 0.034), (0, -0.09, 1.91, 0.029)], ['cou', 'nuque'])
EPAULE, COUDE, AVB, POIGNET = {}, {}, {}, {}
for c in (-1, 1):
    cote = 'g' if c > 0 else 'd'          # +x = gauche du Pompiste
    nm = lambda *noms: [x and x + '_' + cote for x in noms]
    # pantalon ample sur jambes maigres ; sommet intermédiaire = haut de botte
    chaine(bassin, [(c * 0.1, 0.0, 0.98, 0.078), (c * 0.11, -0.03, 0.6, 0.056),
                    (c * 0.115, -0.012, 0.5, 0.052, 0.056), (c * 0.12, 0.0, 0.1, 0.05, 0.056),
                    (c * 0.125, -0.06, 0.05, 0.064, 0.08), (c * 0.125, -0.22, 0.045, 0.058, 0.046)],
           nm('hanche', 'cuisse', None, 'tibia', 'pied', 'orteils'))
    # bras interminables : poignet à hauteur de genou, griffes sous le mollet
    EPAULE[c], COUDE[c] = V(c * 0.25, 0.07, 1.7), V(c * 0.32, 0.04, 1.27)
    AVB[c], POIGNET[c] = V(c * 0.34, 0.0, 0.97), V(c * 0.35, -0.03, 0.67)
    poignet = chaine(dos, [(c * 0.25, 0.07, 1.7, 0.055), (c * 0.32, 0.04, 1.27, 0.036),
                           (c * 0.34, 0.0, 0.97, 0.03, 0.022), (c * 0.35, -0.03, 0.67, 0.021),
                           (c * 0.355, -0.05, 0.55, 0.017, 0.036)],
                     nm('clavicule', 'bras', None, 'avantbras', 'main'))
    # 4 doigts osseux : jointures épaisses, phalanges fines, doigts qui s'écartent et se crochent
    for k, (dy, lg) in enumerate(((-0.045, 0.86), (-0.016, 1.0), (0.014, 0.96), (0.042, 0.78))):
        x0, y0 = c * 0.358, -0.05 + dy
        q = lambda z, rentre, ecart, r: (x0 - c * rentre, y0 + dy * ecart, z, r)
        k1, k2 = 0.535, 0.535 - 0.1 * lg
        bout = chaine(poignet, [q(k1, 0.0, 0.0, 0.0145), q((k1 + k2) / 2, 0.006, 0.2, 0.0092),
                                q(k2, 0.012, 0.4, 0.0125), q(k2 - 0.042 * lg, 0.022, 0.5, 0.0088),
                                q(k2 - 0.08 * lg, 0.036, 0.6, 0.0076)],
                      nm('doigt%d1' % k, None, 'doigt%d2' % k, None, 'doigt%d3' % k))
        GRIFFES.append((Vector(S[bout][0]), (Vector(S[bout][0]) - Vector(S[bout - 1][0])).normalized(), c))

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
corps.modifiers.new('allegement', 'DECIMATE').ratio = 0.78      # budget mobile
appliquer(corps)

SEGMENTS = [(nom, Vector(S[a][0]), Vector(S[b][0])) for nom, a, b in OS]


def os_proche(p):
    return min((distance_segment(p, a, b)[0], nom) for nom, a, b in SEGMENTS)[1].rsplit('_', 1)[0]


TROU = (V(0, -0.1, 1.34), 0.13, 0.1)                            # cage ouverte : centre, demi-largeur, demi-hauteur
PLAIES = [(V(0.1, -0.1, 1.56), 0.05), (V(-0.2, 0.0, 1.68), 0.045), (V(0.29, 0.02, 1.47), 0.04),
          (V(-0.3, 0.02, 1.38), 0.035), (V(0.16, -0.06, 1.62), 0.03), (V(0.09, -0.06, 0.8), 0.04),
          (V(-0.12, -0.06, 0.72), 0.045), (V(0.13, -0.05, 0.66), 0.035)]   # déchirures à vif


role = corps.data.attributes.new('role', 'INT', 'FACE')
for p in corps.data.polygons:              # matériaux par zone (os le plus proche)
    c, o = p.center, os_proche(p.center)
    m, r = 'tenue', 0
    jambe = o in ('cuisse', 'tibia', 'hanche')
    if (o in ('cou', 'nuque') and c.z > 1.79) or o in ('avantbras', 'main') or o.startswith('doigt'):
        m = 'chair'
    elif o in ('pied', 'orteils') or (jambe and c.z < 0.505):
        m = 'sombre'                                               # bottes hautes
    elif jambe and c.z < 0.62:
        m = 'chair'                                                # mollet à nu entre pantalon et botte
    elif o in ('reins', 'dos', 'torse') and c.y < 0.03 and \
            ((c.x / TROU[1]) ** 2 + ((c.z - TROU[0].z) / TROU[2]) ** 2) ** 0.5 + 0.3 * bruit(c, 22) < 1:
        m, r = 'chair', 3                                          # cage thoracique à vif
    p.material_index = I(m)
    role.data[p.index].value = r
    p.use_smooth = True

# ---------- Détails du corps ----------
bm = bmesh.new()
bm.from_mesh(corps.data)
arbre = BVHTree.FromBMesh(bm)


def sur_corps(x, z, decal, y0=-1.0):
    loc, nor, _, _ = arbre.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))
    return (loc + nor * decal, nor) if loc else (Vector((x, 1.0, z)), Vector((0, -1, 0)))   # y = 1 : manqué


rnd = random.Random(3)
# griffes longues et crochues, recourbées vers la paume ; certaines gouttent
for n_, (bout, dirn, c) in enumerate(GRIFFES):
    cote_ = Vector((-c, 0, 0))
    cote_ = (cote_ - dirn * cote_.dot(dirn)).normalized()
    pts, p = [bout - dirn * 0.005], bout - dirn * 0.005
    for i in range(1, 6):
        a = 0.26 * i
        p = p + (dirn * math.cos(a) + cote_ * math.sin(a)) * 0.02
        pts.append(p)
    tube(bm, pts, [0.0092, 0.0078, 0.0062, 0.0045, 0.0026, 0.0], I('sombre'), cotes=4, role=2)
    if n_ % 2 == 0:
        g = pts[2] + Vector((0, 0, -0.004))
        tube(bm, [g, g - Vector((0, 0, 0.03)), g - Vector((0, 0, 0.045)), g - Vector((0, 0, 0.053))],
             [0.0016, 0.0013, 0.0032, 0.0], I('sombre'), cotes=3, role=13)
# côtes en relief dans la cage ouverte
for s in (-1, 1):
    for i in range(5):
        z = 1.43 - i * 0.042
        pts = [sur_corps(s * (0.012 + 0.021 * k), z - 0.026 * (k / 4) ** 1.4, 0.003)[0] for k in range(5)]
        if any(p.y > 0.5 for p in pts):          # rayon manqué : pas de côte qui flotte
            continue
        tube(bm, pts, [0.0065, 0.0082, 0.0082, 0.0075, 0.0055], I('chair'), cotes=4, role=1)
# tendons des avant-bras et du cou
for c in (-1, 1):
    for dx, dz in ((-0.45, 0.0), (0.1, 0.03), (0.5, -0.02)):
        pts = []
        for t in (0.15, 0.4, 0.7, 0.97):
            ax = COUDE[c].lerp(POIGNET[c], t + dz)
            r = 0.031 * (1 - t) + 0.02 * t
            pts.append(ax + Vector((c * dx * r, -0.88 * r, 0)))
        tube(bm, pts, [0.0025, 0.0042, 0.0038, 0.0022], I('chair'), cotes=3, role=4)
    tube(bm, [V(c * 0.024, -0.075, 1.88), V(c * 0.022, -0.035, 1.83), V(c * 0.016, -0.0, 1.78)],
         [0.004, 0.006, 0.005], I('chair'), cotes=4, role=4)
# uniforme : ceinture, basque, col droit, manches, bandages, poignets, pantalon, bottes
anneau(bm, (0, 0.014, 1.175), (0, 0.006, 1.1), (0.124, 0.092), (0.132, 0.097), I('rouge'), n=18,
       dents=0.006, dents_haut=0.006)
anneau(bm, (0, 0.012, 1.12), (0, -0.004, 0.92), (0.122, 0.09), (0.19, 0.14), I('tenue'), n=20,
       dents=0.075, graine=2)
anneau(bm, (0, -0.005, 1.875), (0, 0.035, 1.78), (0.044, 0.044), (0.07, 0.064), I('tenue'), n=12)
for c in (-1, 1):
    anneau(bm, EPAULE[c].lerp(COUDE[c], 0.8), COUDE[c].lerp(AVB[c], 0.3), 0.05, 0.058, I('tenue'),
           n=12, dents=0.065, graine=3 + c)
    anneau(bm, COUDE[c].lerp(AVB[c], 0.66), AVB[c].lerp(POIGNET[c], 0.12), 0.0345, 0.032, I('tenue'),
           n=12, dents=0.04, dents_haut=0.035, graine=11 + c, role=12)          # bandage pâle déchiré
    anneau(bm, AVB[c].lerp(POIGNET[c], 0.5), POIGNET[c] + Vector((0, 0, -0.01)), 0.029, 0.027, I('tenue'),
           n=10, dents=0.03, dents_haut=0.035, graine=13 + c)                    # poignet de manche lacéré
    anneau(bm, AVB[c].lerp(POIGNET[c], 0.8), AVB[c].lerp(POIGNET[c], 0.9), 0.0305, 0.03, I('rouge'),
           n=10, dents=0.004, dents_haut=0.004, graine=5 + c)
    anneau(bm, (c * 0.108, -0.028, 0.7), (c * 0.114, -0.014, 0.52), 0.066, 0.076, I('tenue'), n=14,
           dents=0.075, graine=7 + c)
    anneau(bm, (c * 0.115, -0.012, 0.53), (c * 0.117, -0.01, 0.46), 0.061, 0.059, I('sombre'), n=12,
           dents_haut=0.022, graine=9 + c)
# rangée de boutons et badge
for z in (1.75, 1.69, 1.63, 1.57):
    p, n = sur_corps(0.028, z, 0.004)
    marquer(bm, faces_de(bm, bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.0085,
                                                         matrix=Matrix.Translation(p))), I('dents'), 6)
p, n = sur_corps(0.1, 1.49, 0.004)
marquer(bm, faces_de(bm, bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(p) @ Matrix.Rotation(-0.3, 4, 'Z')
                                               @ Matrix.Diagonal((0.055, 0.006, 0.026, 1)))), I('dents'), 7)
# coulées de sang séché : avant-bras, ventre, pantalon
for c in (-1, 1):
    for x0, z1, z2, m in ((c * 0.335, 1.18, 0.74, 'chair'), (c * 0.08, 0.9, 0.6, 'tenue'),
                          (c * 0.14, 0.88, 0.7, 'tenue')):
        pts = [sur_corps(x0 + math.sin(k * 1.9 + x0 * 30) * 0.004, z1 + (z2 - z1) * k / 7, 0.0015) for k in range(8)]
        if all(p.y < 0.5 for p, _ in pts):
            trait(bm, pts, [0.0045 * (1 - k / 10) + 0.0012 for k in range(8)], I(m), 15)
for x0 in (-0.05, 0.03, 0.07):
    pts = [sur_corps(x0 + math.sin(k * 2.3) * 0.003, 1.26 - 0.022 * k, 0.0015) for k in range(7)]
    trait(bm, pts, [0.004 * (1 - k / 9) + 0.001 for k in range(7)], I('tenue'), 15)
bm.to_mesh(corps.data)
bm.free()


def couleur_corps(mat, r, co, n, vi):
    g, s, f = bruit(co, 11), bruit(co, 3.5, 7), bruit(co, 26, 2)
    if r == 15:
        return mul(lin(0x2e0806), 0.8 + 0.3 * f)                           # coulées de sang
    if mat == 'tenue':
        if r == 12:                                                        # bandage : gaze sale tachée
            c = mul(mel(lin(0x9e9480), lin(0x6a6050), (g + 0.3)), 0.8 + 0.2 * f)
            c = mel(c, lin(0x4a1a14), (s + 0.1) * 1.2)
            return mel(c, lin(0x2a1a14), (bruit(co, 50, 9) - 0.3) * 1.5)
        c = mul(mel(lin(TEINTES['tenue']), lin(0x5a6680), (g + 0.2) * 0.7), 0.85 + 0.15 * f)   # bleu usé
        c = mel(c, lin(0x3a3128), (bruit(co, 6, 4) - 0.2) * 1.5)          # boue
        c = mel(c, lin(0x1a1612), (1.0 - co.z) / 0.5 * 0.6)              # crasse vers le bas
        c = mel(c, lin(0x45161a), (s - 0.2) * 2.5)                         # sang séché
        d = ((co.x / TROU[1]) ** 2 + ((co.z - TROU[0].z) / TROU[2]) ** 2) ** 0.5
        if co.y < 0:
            c = mel(c, lin(0x2a0c0b), (1.5 - d) * 2)                       # bords de la cage
        for p, rp in PLAIES:                                               # plaies : chair à vif, bords sombres
            d = (co - p).length + 0.012 * f
            c = mel(c, lin(0x1e0807), (rp * 1.45 - d) / (rp * 0.45))
            c = mel(c, mel(lin(0x4a1210), lin(0x6a3a30), s + 0.5), (rp - d) / (rp * 0.35))
        return c
    if mat == 'chair':
        if r == 1:
            return mul(mel(lin(0xa28c72), lin(0x5a2a22), (s + 0.3) * 0.7), 0.8 + 0.25 * f)   # côtes
        if r == 3:
            return mel(lin(0x260c0a), lin(0x4a1612), (g + 0.5) * 0.8)       # creux de la cage
        if r == 5:
            return mel(lin(0x3e100e), lin(0x1a0606), (f + 0.3))             # plaie à vif
        if r == 4:
            return mul(lin(0x8a6a58), 0.85 + 0.2 * f)                      # tendons
        c = mul(mel(lin(TEINTES['chair']), lin(0x8a6a5a), (f + 0.4) * 0.5), 0.8 + 0.25 * g)
        c = mel(c, lin(0x3a0e0c), (s + 0.3) * 1.3)                         # sang séché
        if abs(co.x) > 0.28:
            c = mel(c, lin(0x2c0806), (0.5 - co.z) / 0.2)                  # doigts noirs de sang
        return c
    if mat == 'sombre':
        if r == 2:
            return mel(lin(0x2a2018), lin(0x4a0c08), (0.42 - co.z) / 0.12)   # griffes, pointes sanglantes
        if r == 13:
            return lin(0x3a0604)                                           # gouttes
        c = mul(mel(lin(TEINTES['sombre']), lin(0x3e342a), (f + 0.1) * 0.9), 0.85 + 0.25 * g)   # cuir usé
        return mel(c, lin(0x4a4238), (0.07 - co.z) / 0.05)                # poussière sur la semelle
    if mat == 'rouge':
        c = mel(mul(lin(TEINTES['rouge']), 0.8 + 0.25 * f), lin(0x96483c), s * 0.8)   # rouge délavé
        return mel(c, lin(0x3a1210), (g - 0.3) * 1.5)
    if mat == 'dents':
        return mul(lin(0x8a7440), 0.7 + 0.3 * f)                           # laiton terni
    return lin(TEINTES.get(mat, 0x808080))


peindre(corps.data, couleur_corps)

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

groupes = {nom: corps.vertex_groups.new(name=nom) for nom in NOMS_OS[1:]}
for v in corps.data.vertices:
    d = sorted((distance_segment(v.co, a, b)[0], nom) for nom, a, b in SEGMENTS)[:3]
    w = [(1 / (x + 0.004) ** 4, nom) for x, nom in d]
    tot = sum(x for x, _ in w)
    for x, nom in w:
        if x / tot > 0.02:
            groupes[nom].add([v.index], x / tot, 'REPLACE')
corps.parent = armature
corps.modifiers.new('squelette', 'ARMATURE').object = armature

# ---------- Tête : masque allongé, orbites noires, fissures, coulures, casquette de groom ----------
ORBITES = [Vector((ex, -0.118, 0.045)) for ex in (-0.05, 0.05)]
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=22, radius=1)
for v in bm.verts:
    x, y, z = v.co
    z *= 1.3 if z < 0 else 1.0                                     # mâchoire étirée
    x *= 1 - 0.34 * max(0.0, min(1.0, (-z - 0.3) / 1.0))           # menton long et étroit
    v.co = Vector((x * 0.112, y * 0.122 - (0.016 if z < -0.3 else 0), z * 0.16))
    for o in ORBITES:                                              # orbites larges et profondes
        d = (o - v.co).length
        if d < 0.056:
            v.co.y += 0.05 * (1 - d / 0.056) ** 0.75
    for sx in (-1, 1):                                             # joues creusées sous les pommettes
        d = (v.co - Vector((sx * 0.078, -0.09, -0.03))).length
        if d < 0.045 and v.co.y < 0:
            v.co.y += 0.011 * (1 - d / 0.045)
    d = (v.co - Vector((0, -0.125, -0.008))).length                 # arête du nez
    if d < 0.024:
        v.co.y -= 0.008 * (1 - d / 0.024)
marquer(bm, list(bm.faces), I('peau'))
for f in bm.faces:
    f.smooth = True
arbre = BVHTree.FromBMesh(bm)            # surface du visage, pour y poser les détails


def projeter(x, z):
    """Point et normale du visage en (x, z) : rayon de face, sinon point le plus proche (bords)."""
    loc, nor, _, _ = arbre.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
    if loc is None:
        loc, nor, _, _ = arbre.find_nearest(Vector((x, -0.06, z)))
    return loc, nor


def surface(x, z, decal):
    """Point du visage en (x, z), décollé de `decal` vers l'extérieur."""
    loc, nor = projeter(x, z)
    return loc + nor * decal


def sur_visage(points, decal):
    return [(lambda l, n: (l + n * decal, n))(*projeter(x, z)) for x, z in points]


rnd = random.Random(4)
# coulures noires depuis les orbites jusqu'à la bouche (trois par œil, inégales)
for o in ORBITES:
    sx = 1 if o.x > 0 else -1
    for dx, long_, larg in ((-0.008, 0.07, 0.0042), (0.012, 0.105, 0.0048)):
        x0 = o.x + dx * sx
        pts = [(x0 + math.sin(k * 1.3 + o.x * 50 + dx * 90) * 0.003 + rnd.uniform(-0.001, 0.001),
                o.z - 0.026 - long_ * k / 8) for k in range(9)]
        trait(bm, sur_visage(pts, 0.0012), [larg * (1 - k / 9.5) ** 0.7 + 0.0007 + (0.0015 if k == 8 else 0)
                                            for k in range(9)], I('sombre'), 14)
# sang qui coule des commissures et de la lèvre sur le menton
for x0, z0, long_ in ((-0.075, -0.06, 0.08), (0.08, -0.055, 0.1), (0.02, -0.125, 0.06), (-0.03, -0.122, 0.05)):
    pts = [(x0 - math.copysign(0.002 * k, x0), z0 - long_ * k / 7) for k in range(8)]
    trait(bm, sur_visage(pts, 0.0012), [0.003 * (1 - k / 8.5) ** 0.7 + 0.0007 for k in range(8)], I('sombre'), 8)
# fissures du masque : traits fins en zigzag, ramifiés
FISSURES = [[(0.02, 0.15), (0.03, 0.12), (0.016, 0.1), (0.028, 0.085)],
            [(-0.06, 0.13), (-0.072, 0.1), (-0.06, 0.088), (-0.078, 0.08)],
            [(0.075, 0.03), (0.092, 0.0), (0.085, -0.02)],
            [(-0.005, -0.15), (0.01, -0.17), (0.0, -0.195)],
            [(-0.092, 0.0), (-0.084, -0.025), (-0.094, -0.04)],
            [(0.045, 0.14), (0.06, 0.12), (0.052, 0.105)],
            [(0.012, 0.03), (0.006, 0.012), (0.014, -0.004)],
            [(-0.05, -0.13), (-0.04, -0.15), (-0.046, -0.17)]]
for f_ in FISSURES:
    pts = []
    for (x1, z1), (x2, z2) in zip(f_, f_[1:]):
        pts += [(x1, z1), ((x1 + x2) / 2 + rnd.uniform(-0.005, 0.005), (z1 + z2) / 2)]
    pts.append(f_[-1])
    trait(bm, sur_visage(pts, 0.001), [0.0017 * (1 - k / (len(pts) + 1)) + 0.0006 for k in range(len(pts))],
          I('sombre'), 7)
# fond des orbites : ellipsoïdes noirs logés dans les creux
for o in ORBITES:
    marquer(bm, faces_de(bm, bmesh.ops.create_uvsphere(
        bm, u_segments=10, v_segments=6, radius=1,
        matrix=Matrix.Translation((o.x, -0.08, o.z - 0.004)) @ Matrix.Rotation(0.25 if o.x > 0 else -0.25, 4, 'Y')
        @ Matrix.Diagonal((0.031, 0.014, 0.034, 1)))), I('yeux'))
# casquette de groom : cylindre plat rouge (plus large que le crâne), bandeau sombre, petite visière
marquer(bm, faces_de(bm, bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.13, radius2=0.125,
                                               depth=0.08, matrix=Matrix.Translation((0, 0.006, 0.152)))),
        I('rouge'), 9)
marquer(bm, faces_de(bm, bmesh.ops.create_cone(bm, cap_ends=False, segments=20, radius1=0.1335, radius2=0.1325,
                                               depth=0.032, matrix=Matrix.Translation((0, 0.006, 0.126)))),
        I('sombre'), 10)
haut_, bas_ = [], []
for k in range(9):                                                 # visière : demi-anneau épais
    a = math.radians(-40 + 80 * k / 8) - math.pi / 2
    for r, tomb in ((0.128, 0.0), (0.165, 0.02)):
        p = Vector((math.cos(a) * r, 0.006 + math.sin(a) * r, 0.112 - tomb))
        haut_.append(bm.verts.new(p))
        bas_.append(bm.verts.new(p - Vector((0, 0, 0.006))))
faces = []
for k in range(8):
    i, j = 2 * k, 2 * k + 2
    faces.append(bm.faces.new((haut_[i], haut_[j], haut_[j + 1], haut_[i + 1])))
    faces.append(bm.faces.new((bas_[i], bas_[i + 1], bas_[j + 1], bas_[j])))
    faces.append(bm.faces.new((haut_[i + 1], haut_[j + 1], bas_[j + 1], bas_[i + 1])))
marquer(bm, faces, I('sombre'), 11)
me = bpy.data.meshes.new('tete')
bm.to_mesh(me)
bm.free()
tete = objet('Tete', me)
tete.location = COU + Vector((0, 0, 0.12))
appliquer(tete)

# contour de la bouche au repos (pour le sang autour des lèvres)
BW, BZ, BL = 0.088, -0.072, 0.03


def couleur_tete(mat, r, co, n, vi):
    g, s, f = bruit(co, 30), bruit(co, 12, 3), bruit(co, 70, 5)
    if mat == 'peau':
        c = mul(mel(lin(TEINTES['peau']), lin(0xb0a48c), (g + 0.3) * 0.6), 0.92 + 0.08 * f)   # ivoire marbré
        c = mel(c, lin(0x7a6e5e), (co.z - 0.1) / 0.04)                    # ombre sale sous la casquette
        for o in ORBITES:                                                  # suie autour des orbites
            c = mel(c, lin(0x2a2420), (0.068 - (co - o).length) / 0.028)
        u = max(-1.0, min(1.0, co.x / BW))
        dz = co.z - (BZ + BL * u * u)
        if abs(co.x) < BW * 1.15:                                          # lèvres et pourtour ensanglantés
            c = mel(c, lin(0x4a2a22), (0.045 - abs(dz)) / 0.03)
        for sx in (-1, 1):                                                 # commissures déchirées jusqu'aux joues
            d = Vector((co.x - sx * 0.095, co.z + 0.02)).length
            c = mel(c, lin(0x4a1410), (0.032 - d) / 0.02)
        return mel(c, lin(0x3a2a20), (s - 0.4) * 2)                       # taches de crasse
    if mat == 'rouge':
        c = mel(mul(lin(0x7a1e18), 0.8 + 0.25 * g), lin(0x9a5448), (s + 0.2) * 0.8)   # rouge délavé
        return mel(c, lin(0x2a1210), (co.z - 0.185) / 0.01 * 0.5 + (f - 0.5))   # bord du dessus usé
    if mat == 'sombre':
        if r == 8:
            return lin(0x300705)
        if r == 14:
            return lin(0x0a0605)
        if r == 7:
            return lin(0x2a221d)
        return mul(lin(0x1c1916), 0.85 + 0.3 * g)
    return lin(TEINTES.get(mat, 0x808080))


peindre(tete.data, couleur_tete)
for p in tete.data.polygons:
    p.use_smooth = True


# ---------- Bouche : ouverte au repos, béante avec la forme « sourire » ----------
def bouche(t):
    """Sommets, faces et couleurs ; même topologie pour t = 0 (rictus ouvert) et t = 1 (béant)."""
    rnd = random.Random(11)
    W, zc, lift = BW + 0.018 * t, BZ - 0.014 * t, BL + 0.012 * t
    ouv = lambda u: (0.027 + 0.03 * t) * (1 - u * u) ** 0.5 + 0.002
    haut = lambda u: zc + lift * u * u + ouv(u) * 0.8
    bas = lambda u: zc + lift * u * u - ouv(u) * 1.2
    Vs, F, C = [], [], []

    def v(x, z, decal, coul):
        Vs.append(tuple(surface(x, z, decal)))
        C.append(coul)
        return len(Vs) - 1

    def bande(points, couleurs, nom):
        """Quads entre paires de sommets successives."""
        for (a, b), (c_, d) in zip(points, points[1:]):
            F.append(((a, c_, d, b), nom))

    N, R = 24, 6                                                   # fond : gencives aux bords, gorge noire
    teinte = lambda j: lin(0x4a0e0c) if j in (0, R) else lin(0x220404) if j in (1, R - 1) else lin(0x040101)
    cols = [[v(W * u, haut(u) + (bas(u) - haut(u)) * j / R, 0.0015, teinte(j)) for j in range(R + 1)]
            for u in (-1 + 2 * i / N for i in range(N + 1))]
    for c1, c2 in zip(cols, cols[1:]):
        for j in range(R):
            F.append(((c1[j], c1[j + 1], c2[j + 1], c2[j]), 'gencive'))
    # gencives retroussées puis lèvres en bourrelet, au-dessus et au-dessous des dents
    for bord, sens in ((haut, 1), (bas, -1)):
        gen, lev = [], []
        for i in range(N + 1):
            u = -1 + 2 * i / N
            e = 1 - u * u * 0.5
            a = (v(W * u, bord(u), 0.0026, lin(0x5a100e)), v(W * u, bord(u) + sens * 0.007 * e, 0.0026, lin(0x3a0a08)))
            gen.append(a if sens > 0 else a[::-1])
            b = (v(W * u, bord(u) + sens * 0.006 * e, 0.0034, lin(0x3a1410)),
                 v(W * u, bord(u) + sens * 0.012 * e, 0.0018, lin(0x4a2a24)))
            lev.append(b if sens > 0 else b[::-1])
        bande(gen, None, 'gencive')
        bande(lev, None, 'gencive')
    # commissures déchirées qui remontent jusqu'aux joues
    for sx in (-1, 1):
        prs = []
        for k in range(8):
            x = sx * (W + 0.0035 * k * (1 - 0.4 * t))
            z = zc + lift + 0.0068 * k * (1 + 0.2 * t) + (0.0014 if k % 2 else 0)
            h = 0.0045 * (1 - k / 8) + 0.0006
            pr = (v(x, z + h, 0.0016, lin(0x3a0806)), v(x, z - h, 0.0016, lin(0x200404)))
            prs.append(pr if sx > 0 else pr[::-1])
        bande(prs, None, 'gencive')

    def dent(u, bord, sens, longueur, largeur, cassee):
        """Dent pyramidale (4 faces) : racine tachée, pointe ivoire."""
        x = W * u
        racine = lin(0x6a5030)
        pointe_c = lin(0x9a8660) if cassee else lin(0xd6c8a0) if rnd.random() < 0.7 else lin(0xb8a676)
        bl = v(x - largeur, bord((x - largeur) / W), 0.004, racine)
        br = v(x + largeur, bord((x + largeur) / W), 0.004, racine)
        av = v(x, bord(u) - sens * 0.002, 0.0075, racine)
        ar = v(x, bord(u) + sens * 0.002, 0.001, racine)
        pt_ = v(x + u * 0.002 + rnd.uniform(-0.0015, 0.0015), bord(u) - sens * longueur, 0.0085, pointe_c)
        tris = ((bl, av, pt_), (av, br, pt_), (br, ar, pt_), (ar, bl, pt_))
        for tri in tris:
            F.append((tri if sens > 0 else tri[::-1], 'dents'))

    long_ = lambda u: (0.026 + 0.016 * t) * (0.45 + 0.55 * (1 - u * u))
    for rang, nb, bord, sens, ech in ((0, 22, haut, 1, 1.0), (1, 20, bas, -1, 0.85)):
        for k in range(nb):
            u = (-0.94 + 1.88 * k / (nb - 1)) * (1 if rang == 0 else 0.96)
            cassee = rnd.random() < 0.15
            lg = long_(u) * ech * rnd.uniform(0.7, 1.3) * (0.35 if cassee else 1)
            dent(u, bord, sens, lg, W * (0.03 if rang == 0 else 0.028), cassee)
    return Vs, F, C


V0, F0, C0 = bouche(0)
V1, _, _ = bouche(1)
me = bpy.data.meshes.new('bouche')
me.from_pydata(V0, [], [f for f, _ in F0])
bouche_ = objet('Bouche', me)
for p, (_, nom) in zip(me.polygons, F0):
    p.material_index = I(nom)
    p.use_smooth = False
peindre(me, lambda mat, r, co, n, vi: C0[vi])
bouche_.location = tete.location
bouche_.shape_key_add(name='Base')
forme = bouche_.shape_key_add(name='sourire')                     # le sourire qui devient béant
forme.value = 0
for i, co in enumerate(V1):
    forme.data[i].co = co

# ---------- Export ----------
bpy.context.view_layer.update()
pc, nc = export_sm.partie(corps, MATERIAUX, Vector((0, 0, 0)), armature)
pt_, nt = export_sm.partie(tete, MATERIAUX, COU)
pb, nb = export_sm.partie(bouche_, MATERIAUX, COU)
print('triangles : corps %d, tête %d, bouche %d, total %d' % (nc, nt, nb, nc + nt + nb))
export_sm.ecrire(os.path.join(RACINE, 'src', 'modeles', 'pompiste.js'), 'pompiste',
                 'Le Pompiste : corps, tête pivotant au cou, bouche à forme « sourire » (morph).',
                 MATERIAUX, {'corps': pc, 'tete': pt_, 'bouche': pb})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ICI, 'pompiste.blend'), compress=True)
