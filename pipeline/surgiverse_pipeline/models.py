from __future__ import annotations

from dataclasses import asdict, dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class OrganMesh:
    name: str
    source_mask: str
    asset_path: Path
    color: str
    volume_ml: float | None = None


@dataclass(frozen=True)
class SurgicalRisk:
    score: str
    tumor_volume_ml: float
    nearest_vessel_mm: float
    route_confidence: float
    recommended_route: str


@dataclass(frozen=True)
class PipelineReport:
    patient_id: str
    modality: str
    slice_count: int
    structures: list[str]
    risk: SurgicalRisk
    disclaimer: str = "Research-only output. Not for diagnosis or clinical use."


@dataclass
class DigitalTwin:
    patient_id: str
    organ_meshes: list[OrganMesh] = field(default_factory=list)
    vessel_graph_path: Path | None = None
    report: PipelineReport | None = None

    def manifest(self) -> dict:
        return {
            "patient_id": self.patient_id,
            "organs": [
                {
                    "name": mesh.name,
                    "asset": str(mesh.asset_path),
                    "source_mask": mesh.source_mask,
                    "color": mesh.color,
                    "volume_ml": mesh.volume_ml,
                }
                for mesh in self.organ_meshes
            ],
            "vessel_graph": str(self.vessel_graph_path) if self.vessel_graph_path else None,
            "report": asdict(self.report) if self.report else None,
        }
