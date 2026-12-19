"""Export the supplied SKP meshes for the static viewer. Requires skppy==0.10.0."""
import base64
import json
from pathlib import Path
from collections import defaultdict
import numpy as np
import skppy
from skppy.triangulation import triangulate_face_3d

ROOT = Path(__file__).resolve().parents[1]

def export(name):
    model = skppy.load(str(ROOT / (name + '.skp')))
    definitions = {d.id: d for d in model.definitions}
    materials = {m.id: m for m in model.materials}
    parts = []
    stats = {'faces': 0, 'triangles': 0, 'emptyFaces': 0}

    def walk(entities, matrix=np.eye(4), inherited=None, path='root'):
        vertices = {v.id: (v.position.x, v.position.y, v.position.z) for v in entities.vertices}
        edges = {e.id: (e.start_vertex_id, e.end_vertex_id) for e in entities.edges}
        batches = defaultdict(lambda: {'position': [], 'normal': [], 'uv': []})
        adjacency = defaultdict(list)
        for f in entities.faces:
            n = np.array(f.plane[:3])
            for vid in f.outer_loop.vertex_ids(edges):
                adjacency[vid].append(n)
        for face in entities.faces:
            loops = [face.outer_loop] + face.inner_loops
            ids = [loop.vertex_ids(edges) for loop in loops]
            points = [[vertices[i] for i in loop] for loop in ids]
            triangles = triangulate_face_3d(points[0], points[1:], face.plane[:3])
            stats['faces'] += 1
            stats['triangles'] += len(triangles)
            if not triangles:
                stats['emptyFaces'] += 1
            flat = [p for loop in points for p in loop]
            flat_ids = [i for loop in ids for i in loop]
            mid = face.front_material_id or face.back_material_id or inherited
            material = materials.get(mid)
            uv = [(0, 0)] * len(flat)
            projection = face.front_uv or face.back_uv
            if material and material.texture and projection:
                uv = projection.compute_uvs(flat, material.texture.x_scale, material.texture.y_scale, face.plane[:3])
            batch = batches[mid]
            normal_matrix = np.linalg.inv(matrix[:3, :3]).T
            for triangle in triangles:
                for i in triangle:
                    p = (matrix @ np.array([*flat[i], 1]))[:3] * .0254
                    n = np.array(face.plane[:3])
                    if name == 'ka':
                        neighbors = [a for a in adjacency[flat_ids[i]] if np.dot(n, a) > .75]
                        if neighbors:
                            n = np.sum(neighbors, axis=0)
                    n = normal_matrix @ n
                    n /= max(np.linalg.norm(n), 1e-12)
                    batch['position'].extend([p[0], p[2], -p[1]])
                    batch['normal'].extend([n[0], n[2], -n[1]])
                    batch['uv'].extend(uv[i])
        for mid, data in batches.items():
            parts.append({'path': path, 'material': str(mid), **data})
        for instance in entities.groups + entities.component_instances:
            definition = definitions[instance.definition_id]
            walk(definition.entities, matrix @ skppy.Transform(instance.transform).matrix,
                 instance.material_id or inherited, path + '/' + definition.name + ':' + str(instance.id))

    walk(model.entities)
    all_positions = np.concatenate([np.array(p['position']).reshape(-1, 3) for p in parts])
    low, high = all_positions.min(0), all_positions.max(0)
    offset = np.array([(low[0]+high[0])/2, low[1], (low[2]+high[2])/2])
    for p in parts:
        p['position'] = (np.array(p['position']).reshape(-1, 3)-offset).flatten().tolist()
        for key in ('position','normal','uv'):
            p[key] = base64.b64encode(np.array(p[key], dtype='<f4').tobytes()).decode()
    mats = {'None': {'color': [235,235,235], 'alpha': 1}}
    for mid, material in materials.items():
        c = material.color
        data = {'color': [c.r,c.g,c.b], 'alpha': material.alpha, 'name': material.name}
        if material.texture:
            mime = 'image/png' if material.texture.data[:4] == b'\x89PNG' else 'image/jpeg'
            data['texture'] = 'data:' + mime + ';base64,' + base64.b64encode(material.texture.data).decode()
        mats[str(mid)] = data
    result = {'source': name+'.skp', 'size': (high-low).tolist(), 'parts': parts, 'materials': mats, 'stats': stats}
    print(name, result['size'], stats)
    return result

if __name__ == '__main__':
    assets = {name: export(name) for name in ('ka','floor','Sang')}
    (ROOT/'assets').mkdir(exist_ok=True)
    (ROOT/'assets'/'models.js').write_text('window.STAGE_MODELS='+json.dumps(assets,separators=(',',':'))+';\n',encoding='utf-8')
