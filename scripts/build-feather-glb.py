"""
Headless Blender 5.3 script to build and export Meend's sculptural 3D peacock feather:
  - GEO-feather_vane: 48x96 curved 3D vane matching exact albedo aspect ratio (0.872441),
    with organic S-curve spine bend, concave cross-width camber around the true quill axis,
    ~10° base-to-tip twist, and delicate tip curl.
  - GEO-feather_rachis: smoothly tapered 3D tube following the exact visible quill curve
    inside feather-albedo.png, finished in warm horn-bronze (#4A3824).
Exports: public/media/3d/peacock-feather.glb
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ALBEDO_PATH = os.path.join(ROOT, "public", "media", "3d", "feather-albedo.png")
BUMP_PATH = os.path.join(ROOT, "public", "media", "3d", "feather-bump.png")
OUT_GLB = os.path.join(ROOT, "public", "media", "3d", "peacock-feather.glb")

# Exact aspect ratio from scripts/prep-feather-textures.mjs (554 / 635)
ASPECT = 554.0 / 635.0
HEIGHT = 2.6
WIDTH = HEIGHT * ASPECT

SEG_U = 48
SEG_V = 96


def vane_point(u: float, v: float) -> Vector:
    """Map normalized UV (0..1, 0..1) onto the sculpted curved 3D vane."""
    x0 = (u - 0.5) * WIDTH
    y0 = (v - 0.5) * HEIGHT

    # Signed perpendicular distance from the feather's actual diagonal quill spine
    # Quill runs approximately from (0.06, 0.06) through (0.48, 0.50) to (0.72, 0.78)
    dx = u - 0.06
    dy = v - 0.06
    # Direction vector along quill axis (normalized)
    ax, ay = 0.65, 0.72
    alen = math.hypot(ax, ay)
    ax /= alen
    ay /= alen
    # Signed distance across width perpendicular to quill
    perp = dx * (-ay) + dy * ax
    # Normalized position along quill (0 base -> 1 tip)
    along = dx * ax + dy * ay

    # 1. Gentle organic S-curve spine displacement along Z
    s_curve = 0.14 * math.sin(v * math.pi * 1.65 - 0.35) - 0.06 * math.cos(v * math.pi)

    # 2. Natural concave camber cupping around the quill so specular light rolls richly
    camber = -0.34 * (perp * perp) * (0.45 + 0.55 * math.sin(min(1.0, max(0.0, v)) * math.pi))

    # 3. Subtle tip curl back away from viewer
    curl = -0.22 * (max(0.0, v - 0.72) / 0.28) ** 2.1

    z = s_curve + camber + curl

    # 4. Graceful ~10 deg twist from base to tip around Y axis
    twist_rad = math.radians(10.0) * (v - 0.5)
    cos_t = math.cos(twist_rad)
    sin_t = math.sin(twist_rad)
    rx = x0 * cos_t + z * sin_t
    rz = -x0 * sin_t + z * cos_t

    return Vector((rx, y0, rz))


def quill_uv(t: float):
    """Exact quadratic Bezier matching the visible quill stem up to the ocellus base."""
    p0 = (0.062, 0.064)
    p1 = (0.245, 0.270)
    p2 = (0.435, 0.460)
    inv = 1.0 - t
    u = inv * inv * p0[0] + 2.0 * inv * t * p1[0] + t * t * p2[0]
    v = inv * inv * p0[1] + 2.0 * inv * t * p1[1] + t * t * p2[1]
    return u, v


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_vane():
    mesh = bpy.data.meshes.new("GEO-feather_vane_mesh")
    obj = bpy.data.objects.new("GEO-feather_vane", mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    grid = []
    for iv in range(SEG_V + 1):
        v = iv / SEG_V
        row = []
        for iu in range(SEG_U + 1):
            u = iu / SEG_U
            co = vane_point(u, v)
            # Blender is Z-up; map our Y-up Three.js coords directly cleanly as (x, -z, y)
            # so glTF +Y up exporter maps back exactly to (x, y, z)!
            row.append(bm.verts.new((co.x, -co.z, co.y)))
        grid.append(row)

    bm.verts.ensure_lookup_table()
    for iv in range(SEG_V):
        for iu in range(SEG_U):
            v00 = grid[iv][iu]
            v10 = grid[iv][iu + 1]
            v11 = grid[iv + 1][iu + 1]
            v01 = grid[iv + 1][iu]
            face = bm.faces.new((v00, v10, v11, v01))
            face.smooth = True
            uvs = [
                (iu / SEG_U, iv / SEG_V),
                ((iu + 1) / SEG_U, iv / SEG_V),
                ((iu + 1) / SEG_U, (iv + 1) / SEG_V),
                (iu / SEG_U, (iv + 1) / SEG_V),
            ]
            for loop, uv in zip(face.loops, uvs):
                loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    # Material with packed albedo + alpha mask
    mat = bpy.data.materials.new("MAT-feather_vane")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.46
    bsdf.inputs["Metallic"].default_value = 0.08
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.2

    tex_albedo = nt.nodes.new("ShaderNodeTexImage")
    img_albedo = bpy.data.images.load(ALBEDO_PATH)
    img_albedo.pack()
    tex_albedo.image = img_albedo

    nt.links.new(tex_albedo.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_albedo.outputs["Alpha"], bsdf.inputs["Alpha"])

    # Also embed subtle luminance-derived bump map via Normal socket for self-contained GLB
    if os.path.exists(BUMP_PATH):
        tex_bump = nt.nodes.new("ShaderNodeTexImage")
        img_bump = bpy.data.images.load(BUMP_PATH)
        img_bump.colorspace_settings.name = "Non-Color"
        img_bump.pack()
        tex_bump.image = img_bump
        bump_node = nt.nodes.new("ShaderNodeBump")
        bump_node.inputs["Strength"].default_value = 0.25
        bump_node.inputs["Distance"].default_value = 0.018
        nt.links.new(tex_bump.outputs["Color"], bump_node.inputs["Height"])
        nt.links.new(bump_node.outputs["Normal"], bsdf.inputs["Normal"])

    # Remove deprecated surface_render_method noise cleanly
    if hasattr(mat, "blend_method"):
        mat.blend_method = "CLIP"

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    obj.data.materials.append(mat)
    return obj


def build_rachis():
    """Smoothly tapered 3D tube following the exact diagonal quill spine."""
    steps = 40
    rings = 10
    mesh = bpy.data.meshes.new("GEO-feather_rachis_mesh")
    obj = bpy.data.objects.new("GEO-feather_rachis", mesh)
    bpy.context.collection.objects.link(obj)

    pts = []
    for i in range(steps + 1):
        t = i / steps
        u, v = quill_uv(t)
        p = vane_point(u, v)
        # Tuck cleanly behind the vane (-Z in Three.js) so the front ocellus stays pristine
        # while side / 3/4 angles reveal genuine 3D physical thickness
        z_offset = -0.020 * (1.0 - t) - 0.026 * t
        pts.append(Vector((p.x, -(p.z + z_offset), p.y)))

    bm = bmesh.new()
    ring_verts = []
    for i, p in enumerate(pts):
        t = i / steps
        if i == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif i == steps:
            tangent = (pts[-1] - pts[-2]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()

        up_ref = Vector((0.0, 1.0, 0.0))
        if abs(tangent.dot(up_ref)) > 0.92:
            up_ref = Vector((1.0, 0.0, 0.0))
        normal = tangent.cross(up_ref).normalized()
        binormal = tangent.cross(normal).normalized()

        # Taper from warm stout base quill to razor-fine tip beneath ocellus
        radius = 0.014 * ((1.0 - t) ** 1.35) + 0.002
        ring = []
        for j in range(rings):
            ang = (j / rings) * math.tau
            offset = (normal * math.cos(ang) + binormal * math.sin(ang)) * radius
            ring.append(bm.verts.new(p + offset))
        ring_verts.append(ring)

    bm.verts.ensure_lookup_table()
    for i in range(steps):
        for j in range(rings):
            jn = (j + 1) % rings
            f = bm.faces.new((
                ring_verts[i][j],
                ring_verts[i][jn],
                ring_verts[i + 1][jn],
                ring_verts[i + 1][j],
            ))
            f.smooth = True

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    mat = bpy.data.materials.new("MAT-feather_rachis")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        # Warm dark horn-bronze (#4A3824 linear approximation)
        bsdf.inputs["Base Color"].default_value = (0.068, 0.039, 0.017, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.35
        bsdf.inputs["Metallic"].default_value = 0.25
    obj.data.materials.append(mat)
    return obj


def main():
    clear_scene()
    vane = build_vane()
    rachis = build_rachis()

    bpy.ops.object.select_all(action="DESELECT")
    vane.select_set(True)
    rachis.select_set(True)
    bpy.context.view_layer.objects.active = vane

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )

    size_kb = os.path.getsize(OUT_GLB) / 1024.0
    print(f"EXPORTED_GLB={OUT_GLB}")
    print(f"GLB_SIZE_KB={size_kb:.1f}")
    print(f"VANE_VERTS={len(vane.data.vertices)}")
    print(f"RACHIS_VERTS={len(rachis.data.vertices)}")


if __name__ == "__main__":
    main()
