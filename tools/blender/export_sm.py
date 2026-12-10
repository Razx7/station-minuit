"""Export des objets Blender vers un fichier JS de Station Minuit (sans chargeur glTF).

Chaque partie devient { pivot, s, p, n, i, groupes } :
  p : positions Int16 quantifiées (× s), relatives au pivot, repère Three (Y en haut)
  n : normales Int8 normalisées ; i : indices Uint16 ; groupes : [début, nombre, matériau]
  c : (facultatif) couleurs par sommet, Uint8 RVB en sRGB (attribut Blender « couleur »)
  f : (facultatif) formes Blender (shape keys) → morph targets Three, mêmes sommets, même s
  os, si, sw : (facultatif) squelette [nom, parent, x, y, z de la tête de l'os] et, par sommet,
      4 index d'os (Uint8) et 4 poids (Uint8 / 255) → THREE.SkinnedMesh
Le tout en base64, décodé par SM.models.maillage(). Fonctionne en file:// (simple script).
"""
import base64, struct, bpy


def _b64(fmt, valeurs):
    return base64.b64encode(struct.pack('<%d%s' % (len(valeurs), fmt), *valeurs)).decode('ascii')


def _octet_srgb(c):        # composante linéaire (Blender) → octet sRGB (précision dans les sombres)
    c = max(0.0, min(1.0, c))
    c = c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return int(round(c * 255))


def vers_three(v):          # Blender (Z en haut, face −Y) → Three (Y en haut, face +Z)
    return (v[0], v[2], -v[1])


def partie(obj, materiaux, pivot, armature=None):
    """Maillage évalué (modificateurs appliqués) de obj, matériaux nommés selon `materiaux`."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = obj.evaluated_get(dg).to_mesh()
    me.transform(obj.matrix_world)
    me.calc_loop_triangles()
    noms = [s.material.name if s.material else '' for s in obj.material_slots]
    att = me.color_attributes.get('couleur')
    cles, sommets, tris, couleurs = {}, [], [], []
    for t in me.loop_triangles:
        mat = materiaux.index(noms[t.material_index]) if noms else 0
        tri = []
        for li in t.loops:
            l = me.loops[li]
            n = me.corner_normals[li].vector
            rvb = ()
            if att:
                c = att.data[li if att.domain == 'CORNER' else l.vertex_index].color
                rvb = tuple(_octet_srgb(x) for x in c[:3])
            k = (l.vertex_index, round(n.x, 2), round(n.y, 2), round(n.z, 2), mat) + rvb
            if k not in cles:
                cles[k] = len(sommets)
                sommets.append((vers_three(me.vertices[l.vertex_index].co - pivot), vers_three(n), l.vertex_index))
                couleurs.extend(rvb)
            tri.append(cles[k])
        tris.append((mat, tri))
    obj.evaluated_get(dg).to_mesh_clear()
    assert len(sommets) < 65536, 'trop de sommets pour des indices 16 bits'
    tris.sort(key=lambda t: t[0])
    groupes, index = [], []
    for mat, tri in tris:
        if not groupes or groupes[-1][2] != mat:
            groupes.append([len(index), 0, mat])
        groupes[-1][1] += 3
        index.extend(tri)
    formes = []      # shape keys (sans modificateur : indices de sommets identiques)
    if obj.data.shape_keys:
        ref = obj.data.shape_keys.reference_key     # base = forme de référence, quelles que soient les valeurs
        sommets = [(vers_three(obj.matrix_world @ ref.data[v].co - pivot), n, v) for _, n, v in sommets]
        for k in obj.data.shape_keys.key_blocks[1:]:
            formes.append([vers_three(obj.matrix_world @ k.data[v].co - pivot) for _, _, v in sommets])
    m = max([abs(c) for p, _, _ in sommets for c in p] + [abs(c) for f in formes for p in f for c in p]) or 1
    s = m / 32767
    pos = [int(round(c / s)) for p, _, _ in sommets for c in p]
    nor = [max(-127, min(127, int(round(c * 127)))) for _, n, _ in sommets for c in n]
    d = {'pivot': [round(c, 4) for c in vers_three(pivot)], 's': s, 'p': _b64('h', pos),
         'n': _b64('b', nor), 'i': _b64('H', index), 'groupes': groupes}
    if couleurs:
        d['c'] = _b64('B', couleurs)
    if formes:
        d['f'] = [_b64('h', [int(round(c / s)) for p in f for c in p]) for f in formes]
    if armature:
        os_ = list(armature.data.bones)
        idx = {b.name: i for i, b in enumerate(os_)}
        d['os'] = [[b.name, idx[b.parent.name] if b.parent else -1]
                   + [round(c, 4) for c in vers_three(armature.matrix_world @ b.head_local - pivot)] for b in os_]
        nom_groupe = {g.index: g.name for g in obj.vertex_groups}
        si, sw = [], []
        for _, _, v in sommets:
            g = sorted(((x.weight, idx[nom_groupe[x.group]]) for x in obj.data.vertices[v].groups
                        if nom_groupe[x.group] in idx), reverse=True)[:4]
            tot = sum(w for w, _ in g) or 1
            g += [(0, 0)] * (4 - len(g))
            q = [int(round(w / tot * 255)) for w, _ in g]
            q[0] += 255 - sum(q)                      # somme exacte = 1
            si += [o for _, o in g]
            sw += q
        d['si'], d['sw'] = _b64('B', si), _b64('B', sw)
    return d, len(tris)


def ecrire(chemin, nom, description, materiaux, parties):
    import json
    donnees = {'materiaux': materiaux, 'parties': parties}
    with open(chemin, 'w', encoding='utf-8') as f:
        f.write("'use strict';\n/* %s\n   Généré par tools/blender/%s.py (Blender) : ne pas modifier à la main. */\n" % (description, nom))
        f.write('SM.modeles = SM.modeles || {};\nSM.modeles.%s = %s;\n' % (nom, json.dumps(donnees, separators=(',', ':'))))
