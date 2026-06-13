from __future__ import annotations

from .models import PipelineReport, SurgicalRisk


def build_report(patient_id: str, modality: str, slice_count: int, structures: list[str], risk: SurgicalRisk) -> PipelineReport:
    return PipelineReport(
        patient_id=patient_id,
        modality=modality,
        slice_count=slice_count,
        structures=structures,
        risk=risk,
    )


def render_report_text(report: PipelineReport) -> str:
    return "\n".join(
        [
            f"SurgiVerse Planning Report: {report.patient_id}",
            f"Modality: {report.modality}",
            f"Slices: {report.slice_count}",
            f"Structures: {', '.join(report.structures)}",
            f"Risk: {report.risk.score}",
            f"Tumor volume: {report.risk.tumor_volume_ml:.1f} ml",
            f"Nearest vessel: {report.risk.nearest_vessel_mm:.1f} mm",
            f"Route confidence: {report.risk.route_confidence:.0%}",
            f"Suggested route: {report.risk.recommended_route}",
            report.disclaimer,
        ]
    )
