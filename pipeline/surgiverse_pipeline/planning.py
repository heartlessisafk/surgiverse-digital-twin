from __future__ import annotations

from .models import SurgicalRisk


def estimate_risk(tumor_volume_ml: float, nearest_vessel_mm: float) -> SurgicalRisk:
    if nearest_vessel_mm < 4:
        score = "high"
    elif nearest_vessel_mm < 10:
        score = "moderate"
    else:
        score = "low"

    route_confidence = max(0.35, min(0.98, nearest_vessel_mm / 7.9))
    return SurgicalRisk(
        score=score,
        tumor_volume_ml=tumor_volume_ml,
        nearest_vessel_mm=nearest_vessel_mm,
        route_confidence=route_confidence,
        recommended_route="Posterolateral lower-pole approach",
    )


def shortest_safe_route_placeholder() -> list[tuple[float, float, float]]:
    return [
        (-0.98, 0.76, 0.52),
        (-0.56, 0.58, 0.42),
        (-0.12, 0.55, 0.36),
        (0.28, 0.52, 0.38),
        (0.52, 0.46, 0.38),
    ]
