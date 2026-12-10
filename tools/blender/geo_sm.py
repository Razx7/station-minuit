"""Outils géométriques (bmesh) partagés par les scripts Blender de Station Minuit.

Manchons à bords déchirés, tubes (côtes, tendons, griffes), traits posés sur une surface
(fissures, coulures), couleurs par coin de face (attribut « couleur », exporté par export_sm).
"""
import math, random
import bmesh
from mathutils import Vector, noise


def lin(hexa):
    """Couleur sRGB 0xRRGGBB → RVB linéaire (comme Blender et Three la stockent)."""
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(((hexa >> s) & 255) / 255) for s in (16, 8, 0))


def mel(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def mul(a, k):
    return tuple(max(0.0, min(1.0, x * k)) for x in a)


def bruit(co, echelle, decalage=0.0):
    """Bruit de Perlin dans [−1 ; 1] (déterministe)."""
    return noise.noise(Vector(co) * echelle + Vector((decalage, decalage * 0.7, decalage * 1.3)))


def _repere(d):
    """Deux vecteurs perpendiculaires à l'axe d : u ≈ X du monde, v complète."""
    x = Vector((1, 0, 0))
    u = (x - d * x.dot(d))
    u = u.normalized() if u.length > 1e-4 else Vector((0, 1, 0))
    return u, d.cross(u).normalized()


def marquer(bm, faces, mat, role=0):
    couche = bm.faces.layers.int.get('role')
    if couche is None:                    # créer une couche invalide les faces : on les retrouve par index
        bm.faces.index_update()
        indices = [f.index for f in faces]
        couche = bm.faces.layers.int.new('role')
        bm.faces.ensure_lookup_table()
        faces = [bm.faces[i] for i in indices]
    for f in faces:
        f.material_index = mat
        f[couche] = role


def anneau(bm, haut, bas, rh, rb, mat, n=12, dents=0.0, dents_haut=0.0, graine=1, role=0):
    """Manchon ouvert de `haut` à `bas` (centres), rayons (rx, ry), bords en dents de scie."""
    rnd = random.Random(graine)
    haut, bas = Vector(haut), Vector(bas)
    d = (bas - haut).normalized()
    u, v = _repere(d)
    rh = rh if isinstance(rh, tuple) else (rh, rh)
    rb = rb if isinstance(rb, tuple) else (rb, rb)
    h, b = [], []
    for k in range(n):
        a = 2 * math.pi * k / n
        cu, sv = math.cos(a), math.sin(a)
        prof = lambda amp: amp * (rnd.uniform(0.45, 1.0) if k % 2 == 0 else rnd.uniform(0.0, 0.2))
        h.append(bm.verts.new(haut + u * cu * rh[0] + v * sv * rh[1] - d * prof(dents_haut)))
        b.append(bm.verts.new(bas + u * cu * rb[0] + v * sv * rb[1] + d * prof(dents)))
    faces = []
    for k in range(n):
        j = (k + 1) % n
        f = bm.faces.new((h[k], h[j], b[j], b[k]))
        f.normal_update()
        milieu = (haut + bas) / 2
        if f.normal.dot(f.calc_center_median() - milieu - d * d.dot(f.calc_center_median() - milieu)) < 0:
            f.normal_flip()
        f.smooth = True
        faces.append(f)
    marquer(bm, faces, mat, role)
    return faces


def tube(bm, points, rayons, mat, cotes=3, role=0, lisse=True):
    """Tube le long d'une polyligne ; un rayon nul au bout donne une pointe."""
    points = [Vector(p) for p in points]
    anneaux = []
    for i, (p, r) in enumerate(zip(points, rayons)):
        t = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        if r <= 0:
            anneaux.append([bm.verts.new(p)])
            continue
        u, v = _repere(t)
        anneaux.append([bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * r)
                        for a in (2 * math.pi * k / cotes for k in range(cotes))])
    faces = []
    for a, b in zip(anneaux, anneaux[1:]):
        for k in range(cotes):
            j = (k + 1) % cotes
            if len(b) == 1:
                faces.append(bm.faces.new((a[k], a[j], b[0])))
            else:
                faces.append(bm.faces.new((a[k], a[j], b[j], b[k])))
    for f in faces:
        f.smooth = lisse
    marquer(bm, faces, mat, role)
    return faces


def trait(bm, points, largeurs, mat, role=0):
    """Bande posée sur une surface : points = [(position, normale)], largeurs = demi-largeurs."""
    paires = []
    for i, ((p, n), l) in enumerate(zip(points, largeurs)):
        t = (points[min(i + 1, len(points) - 1)][0] - points[max(i - 1, 0)][0]).normalized()
        cote = t.cross(n).normalized() * l
        paires.append((bm.verts.new(p - cote), bm.verts.new(p + cote)))
    faces = []
    for (a, b), (c, d) in zip(paires, paires[1:]):
        f = bm.faces.new((a, c, d, b))
        f.normal_update()
        if f.normal.dot(points[0][1]) < 0:
            f.normal_flip()
        faces.append(f)
    marquer(bm, faces, mat, role)
    return faces


def peindre(me, fonction):
    """Attribut « couleur » par coin : fonction(nom_materiau, role, position, normale, sommet)."""
    att = me.color_attributes.get('couleur') or me.color_attributes.new('couleur', 'FLOAT_COLOR', 'CORNER')
    roles = me.attributes.get('role')
    for p in me.polygons:
        nom = me.materials[p.material_index].name if me.materials else ''
        r = roles.data[p.index].value if roles else 0
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index
            att.data[li].color = tuple(fonction(nom, r, me.vertices[vi].co, p.normal, vi)) + (1.0,)
    me.color_attributes.active_color = att
