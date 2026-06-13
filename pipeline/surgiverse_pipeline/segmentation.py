from __future__ import annotations

from pathlib import Path

import numpy as np


class SegmentationAdapter:
    """Boundary around TotalSegmentator, MONAI Label, or nnUNet.

    The demo fallback creates simple HU-threshold masks. Production use should
    call validated medical segmentation tooling and preserve model provenance.
    """

    def segment(self, volume: np.ndarray, output_dir: Path) -> dict[str, np.ndarray]:
        output_dir.mkdir(parents=True, exist_ok=True)
        return {
            "bone": volume > 300,
            "soft_tissue": (volume > -100) & (volume < 180),
            "vessel_candidate": (volume > 120) & (volume < 340),
        }


class TotalSegmentatorAdapter(SegmentationAdapter):
    def segment(self, volume: np.ndarray, output_dir: Path) -> dict[str, np.ndarray]:
        raise NotImplementedError(
            "Wire this adapter to TotalSegmentator CLI or Python API once installed."
        )
