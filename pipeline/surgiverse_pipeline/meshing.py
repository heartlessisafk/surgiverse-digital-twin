from __future__ import annotations

from pathlib import Path

import numpy as np


def mask_to_mesh(mask: np.ndarray, spacing: tuple[float, float, float], output_path: Path) -> Path:
    """Convert a binary mask to a mesh asset.

    Exports GLB when trimesh is installed and the output suffix is .glb.
    """

    try:
        from skimage.measure import marching_cubes
        import trimesh
    except ImportError as exc:
        raise RuntimeError(
            "Install scikit-image and trimesh for mesh export: pip install scikit-image trimesh"
        ) from exc

    vertices, faces, normals, _ = marching_cubes(mask.astype(np.float32), level=0.5, spacing=spacing)
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, vertex_normals=normals, process=True)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    mesh.export(output_path)
    return output_path
