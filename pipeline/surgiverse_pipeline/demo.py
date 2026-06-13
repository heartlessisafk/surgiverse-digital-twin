from __future__ import annotations

import json
from pathlib import Path

from .models import DigitalTwin, OrganMesh
from .planning import estimate_risk
from .reporting import build_report, render_report_text


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    case_path = root / "data" / "sample_patient" / "case_sv_2048.json"
    case = json.loads(case_path.read_text())

    risk = estimate_risk(
        tumor_volume_ml=case["metrics"]["tumor_volume_ml"],
        nearest_vessel_mm=case["metrics"]["artery_clearance_mm"],
    )
    report = build_report(
        patient_id=case["patient_id"],
        modality=case["modality"],
        slice_count=case["slice_count"],
        structures=[item["label"] for item in case["structures"]],
        risk=risk,
    )
    twin = DigitalTwin(
        patient_id=case["patient_id"],
        organ_meshes=[
            OrganMesh("Right kidney", "kidney_right", Path("assets/Kidney.glb"), "#be7567", None),
            OrganMesh("Tumor", "tumor_01", Path("assets/Tumor.glb"), "#d94748", case["metrics"]["tumor_volume_ml"]),
        ],
        vessel_graph_path=Path("assets/Renal_Artery.graph"),
        report=report,
    )

    print(json.dumps(twin.manifest(), indent=2, default=str))
    print()
    print(render_report_text(report))


if __name__ == "__main__":
    main()
