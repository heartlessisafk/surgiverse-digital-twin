from __future__ import annotations

from pathlib import Path
from typing import Iterable

import numpy as np


def load_dicom_series(paths: Iterable[Path]) -> np.ndarray:
    """Load a DICOM series and return a z, y, x volume.

    This function imports pydicom lazily so the package remains usable for demo
    metadata workflows even when imaging dependencies are not installed.
    """

    try:
        import pydicom
    except ImportError as exc:
        raise RuntimeError("Install pydicom to load DICOM studies: pip install pydicom") from exc

    slices = [pydicom.dcmread(str(path)) for path in paths]
    slices.sort(key=lambda item: float(getattr(item, "ImagePositionPatient", [0, 0, len(slices)])[2]))
    arrays = [apply_hu_transform(scan) for scan in slices]
    return np.stack(arrays).astype(np.int16)


def apply_hu_transform(scan) -> np.ndarray:
    pixels = scan.pixel_array.astype(np.float32)
    slope = float(getattr(scan, "RescaleSlope", 1.0))
    intercept = float(getattr(scan, "RescaleIntercept", 0.0))
    return pixels * slope + intercept


def threshold_tissue(volume: np.ndarray, lower_hu: int, upper_hu: int | None = None) -> np.ndarray:
    if upper_hu is None:
        return volume > lower_hu
    return (volume >= lower_hu) & (volume <= upper_hu)
