"""Ward Intelligence Engine: non-blended heat indicator, exposure, provisional screening, and diagnosis.

Pure-Python module computed in memory from existing ward properties.
Does not modify or replace engine.risk(). All screening rules and diagnosis
thresholds are provisional planning heuristics, not externally validated models.
"""
from __future__ import annotations

import math
import statistics
from typing import Any

from .engine import OPTIONS, capacity


def _clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def _is_finite(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def compute_heat_norm(lst: float | None) -> float | None:
    """LST-based surface heat indicator: clamp((LST - 28) / 18, 0, 1).

    28°C and 18°C are provisional normalization parameters, not scientifically validated thresholds.
    """
    if not _is_finite(lst):
        return None
    return round(_clamp((float(lst) - 28.0) / 18.0), 3)


def compute_veg_deficit(ndvi: float | None) -> float | None:
    """Diagnostic vegetation deficit proxy: clamp(1 - (NDVI + 0.1) / 0.8, 0, 1)."""
    if not _is_finite(ndvi):
        return None
    return round(_clamp(1.0 - (float(ndvi) + 0.1) / 0.8), 3)


def compute_builtup_norm(ndbi: float | None) -> float | None:
    """Diagnostic built-up intensity proxy: clamp((NDBI + 0.3) / 0.8, 0, 1)."""
    if not _is_finite(ndbi):
        return None
    return round(_clamp((float(ndbi) + 0.3) / 0.8), 3)


def _hazard_band(heat_norm: float | None) -> str:
    if heat_norm is None:
        return "No data"
    if heat_norm >= 0.72:
        return "High"
    if heat_norm >= 0.50:
        return "Elevated"
    return "Moderate"


def compute_distribution_benchmarks(wards: list[dict[str, Any]]) -> dict[str, float]:
    """Compute city-wide medians and max density from available ward records."""
    vegs = [v for w in wards if (v := compute_veg_deficit(w.get("ndvi"))) is not None]
    builts = [b for w in wards if (b := compute_builtup_norm(w.get("ndbi"))) is not None]
    densities = [
        float(w.get("population") or 0) / max(float(w.get("area_km2") or 0.001), 0.001)
        for w in wards
        if _is_finite(w.get("area_km2")) and float(w["area_km2"]) > 0
    ]
    return {
        "veg_deficit_median": round(statistics.median(vegs), 3) if vegs else 0.5,
        "builtup_norm_median": round(statistics.median(builts), 3) if builts else 0.35,
        "density_median": round(statistics.median(densities), 1) if densities else 18500.0,
        "density_max": round(max(densities), 1) if densities else 26000.0,
    }


def _evaluate_suitability(p: dict[str, Any]) -> dict[str, Any]:
    """Provisional candidate screening per intervention type (not confirmed eligibility)."""
    lst = p.get("lst")
    ndvi = p.get("ndvi")
    ndbi = p.get("ndbi")
    area_km2 = float(p.get("area_km2") or 0.0)

    has_lst = _is_finite(lst)
    has_ndvi = _is_finite(ndvi)
    has_ndbi = _is_finite(ndbi)

    # (candidate: bool, screening_status: str, reason: str)
    trees_screen: tuple[bool, str, str]
    if not has_lst or not has_ndvi:
        trees_screen = (
            False,
            "insufficient_evidence",
            "Insufficient evidence: missing LST or NDVI observation for provisional canopy screening.",
        )
    elif float(ndvi) < 0.45:
        trees_screen = (
            True,
            "provisional_candidate",
            "Provisional candidate: NDVI < 0.45 proxy suggests room for canopy expansion; requires ground and soil/utility checks.",
        )
    else:
        trees_screen = (
            False,
            "marginal",
            "Marginal proxy signal: NDVI >= 0.45 indicates existing moderate-to-dense canopy.",
        )

    roofs_screen: tuple[bool, str, str]
    if not has_lst or not has_ndbi:
        roofs_screen = (
            False,
            "insufficient_evidence",
            "Insufficient evidence: missing LST or NDBI observation for provisional roof-stock screening.",
        )
    elif float(ndbi) >= 0.0:
        roofs_screen = (
            True,
            "provisional_candidate",
            "Provisional candidate: NDBI >= 0.0 proxy indicates built-up surfaces; roof suitability and owner consent require field checks.",
        )
    else:
        roofs_screen = (
            False,
            "marginal",
            "Marginal proxy signal: negative NDBI implies lower built/roof concentration relative to vegetated or open land.",
        )

    parks_screen: tuple[bool, str, str]
    if not has_lst or not has_ndvi or area_km2 <= 0:
        parks_screen = (
            False,
            "insufficient_evidence",
            "Insufficient evidence: missing LST, NDVI, or valid ward area for provisional park screening.",
        )
    elif area_km2 >= 0.4 and float(ndvi) < 0.50:
        parks_screen = (
            True,
            "provisional_candidate",
            "Provisional candidate by area/canopy proxy only; ward area alone does not imply vacant land availability — cadastral verification required.",
        )
    else:
        parks_screen = (
            False,
            "marginal",
            "Marginal proxy signal: ward area < 0.4 km² or NDVI >= 0.50; ward area alone does not imply vacant land availability.",
        )

    # Corridors require street/connectivity/right-of-way data not present in the dataset.
    corridors_screen: tuple[bool, str, str] = (
        False,
        "insufficient_evidence",
        "Insufficient evidence: valid LST alone does not establish corridor suitability; street-network, pedestrian connectivity, and right-of-way data are unavailable.",
    )

    rules = {
        "trees": trees_screen,
        "roofs": roofs_screen,
        "parks": parks_screen,
        "corridors": corridors_screen,
    }

    interventions: dict[str, dict[str, Any]] = {}
    for kind, meta in OPTIONS.items():
        candidate, status, reason = rules[kind]
        interventions[kind] = {
            "label": meta["label"],
            "candidate": bool(candidate),
            "screening_status": status,
            "capacity_proxy": capacity(p, kind) if has_lst else 0,
            "reason": reason,
        }

    return {
        "classification": "provisional_candidate_screening",
        "interventions": interventions,
        "provisional_candidates": [k for k, v in interventions.items() if v["candidate"]],
        "insufficient_evidence_kinds": [
            k for k, v in interventions.items() if v["screening_status"] == "insufficient_evidence"
        ],
        "is_proxy": True,
        "assumption_note": (
            "Provisional candidate screening only — not confirmed eligibility. "
            "Rules use NDVI, NDBI, and ward area as unvalidated proxies; "
            "vacant land, roof ownership, and road-network connectivity are unverified."
        ),
    }


def analyze_ward(
    p: dict[str, Any],
    benchmarks: dict[str, float] | None = None,
    population_status: str = "Simulated population",
    dataset_source: str | None = None,
) -> dict[str, Any]:
    """Compute non-blended surface heat indicator, exposure, provisional screening, and diagnosis."""
    bm = benchmarks or compute_distribution_benchmarks([p])

    lst = float(p["lst"]) if _is_finite(p.get("lst")) else None
    ndvi = float(p["ndvi"]) if _is_finite(p.get("ndvi")) else None
    ndbi = float(p["ndbi"]) if _is_finite(p.get("ndbi")) else None
    area_km2 = float(p.get("area_km2") or 0.0)
    total_population = int(p.get("population") or 0)

    heat_norm = compute_heat_norm(lst)
    veg_deficit = compute_veg_deficit(ndvi)
    builtup_norm = compute_builtup_norm(ndbi)

    density = round(total_population / max(area_km2, 0.001), 1) if area_km2 > 0 else 0.0
    exposure_norm = round(_clamp(density / max(bm["density_max"], 1.0)), 3)
    is_synthetic = population_status != "User-imported ward totals"

    hazard = {
        "indicator_type": "LST-based surface heat indicator",
        "heat_norm": heat_norm,
        "lst_c": lst,
        "band": _hazard_band(heat_norm),
        "normalization_parameters": {"baseline_c": 28.0, "span_c": 18.0, "provisional": True},
        "method": (
            "LST-based surface heat indicator: clamp((LST - 28) / 18, 0, 1). "
            "28°C and 18°C are provisional normalization parameters, not scientifically validated thresholds. "
            "Satellite LST measures surface skin temperature, not ambient air temperature or a direct human health-risk measurement."
        ),
    }

    pop_source = p.get("population_source") or (
        "Population values are modeled/synthetic estimates, not verified Census population counts."
        if is_synthetic
        else "User-imported ward totals"
    )

    exposure = {
        "total_population": total_population,
        "population_density_per_km2": density,
        "exposure_norm": exposure_norm,
        "population_type": "synthetic" if is_synthetic else "user_imported",
        "is_synthetic": is_synthetic,
        "label": (
            "Modeled/synthetic population estimate (not verified Census counts)"
            if is_synthetic
            else population_status
        ),
        "normalization_note": (
            "exposure_norm is density-normalized against the maximum ward density in the selected dataset; "
            "population density alone does not measure total exposed population."
        ),
        "source": pop_source,
    }

    suitability = _evaluate_suitability(p)

    # Dominant heat-related diagnosis (provisional proxy comparison against city medians; no ML)
    if heat_norm is None:
        category = "insufficient-data"
        label = "Insufficient satellite coverage"
        explanation = (
            f"{p.get('name', 'Ward')} lacks sufficient valid Landsat pixels (>=10 pixels and >=20% coverage) "
            "for a provisional surface heat diagnosis."
        )
    else:
        veg_high = veg_deficit is not None and veg_deficit >= bm["veg_deficit_median"]
        built_high = builtup_norm is not None and builtup_norm >= bm["builtup_norm_median"]
        exp_high = density >= bm["density_median"]

        if veg_high and built_high:
            category = "compound"
            label = "Compound proxy indicator (vegetation deficit + built-up)"
        elif veg_high:
            category = "vegetation-deficit dominant"
            label = "Vegetation-deficit dominant (proxy)"
        elif built_high:
            category = "built-up dominant"
            label = "Built-up dominant (proxy)"
        elif exp_high:
            category = "exposure-dominant"
            label = "Exposure-dominant (synthetic density)" if is_synthetic else "Exposure-dominant"
        else:
            category = "moderate-baseline"
            label = "Moderate / baseline thermal profile"

        pop_disclosure = (
            "Note: this diagnosis is materially driven by modeled/synthetic population density (not verified Census counts)."
            if category == "exposure-dominant" and is_synthetic
            else (
                "Population values used for exposure context are modeled/synthetic estimates (not verified Census counts)."
                if is_synthetic
                else f"Population values are from {pop_source}."
            )
        )
        explanation = (
            f"{p.get('name', 'Ward')} ({p.get('zone', 'Chennai')}) shows an LST-based surface heat indicator "
            f"of {heat_norm:.3f} (LST {lst:.2f}°C, {hazard['band']} band; not air temperature). "
            f"Provisional proxy diagnostics: veg_deficit={veg_deficit if veg_deficit is not None else 'N/A'} "
            f"(dataset median {bm['veg_deficit_median']:.3f}), builtup_norm={builtup_norm if builtup_norm is not None else 'N/A'} "
            f"(dataset median {bm['builtup_norm_median']:.3f}), total_population={total_population:,}, "
            f"population_density={density:,.0f}/km². Classified as {label}. {pop_disclosure}"
        )

    diagnosis = {
        "category": category,
        "label": label,
        "diagnostics": {
            "veg_deficit": veg_deficit,
            "builtup_norm": builtup_norm,
            "veg_deficit_median": bm["veg_deficit_median"],
            "builtup_norm_median": bm["builtup_norm_median"],
            "density_median": bm["density_median"],
        },
        "data_sources": {
            "thermal_and_indices": dataset_source or "Dataset environmental metrics (LST, NDVI, NDBI)",
            "boundaries": "DataMeet Municipal Spatial Data (Chennai 200 wards)",
            "population": pop_source,
        },
        "explanation": explanation,
        "method": (
            "Provisional proxy-based comparison against 200-ward dataset medians (not a trained ML classifier "
            "or verified field condition)."
        ),
    }

    return {
        "ward_id": str(p["id"]),
        "ward_name": p.get("name", f"Ward {p['id']}"),
        "zone": p.get("zone", "Chennai"),
        "area_km2": area_km2,
        "hazard": hazard,
        "exposure": exposure,
        "suitability": suitability,
        "diagnosis": diagnosis,
    }
