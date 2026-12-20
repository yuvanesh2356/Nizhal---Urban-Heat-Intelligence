import math
import os
import tempfile
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("STATE_DIR", tempfile.mkdtemp())

from app.data import dataset
from app.main import app
from app.ward_intelligence import (
    analyze_ward,
    compute_builtup_norm,
    compute_distribution_benchmarks,
    compute_heat_norm,
    compute_veg_deficit,
)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.mark.parametrize("mode", ["demo", "observed"])
def test_intelligence_all_200_wards(mode):
    d = dataset(mode)
    all_props = [f["properties"] for f in d["features"]]
    assert len(all_props) == 200
    bm = compute_distribution_benchmarks(all_props)

    for p in all_props:
        intel = analyze_ward(p, bm, d["metadata"]["population_status"], d["metadata"]["source"])
        assert intel["ward_id"] == p["id"]
        assert intel["hazard"]["indicator_type"] == "LST-based surface heat indicator"
        assert intel["hazard"]["normalization_parameters"]["provisional"] is True
        assert "not ambient air temperature" in intel["hazard"]["method"].lower()
        assert intel["hazard"]["heat_norm"] is not None
        assert 0.0 <= intel["hazard"]["heat_norm"] <= 1.0
        assert math.isfinite(intel["hazard"]["heat_norm"])

        assert intel["exposure"]["is_synthetic"] is True
        assert intel["exposure"]["population_type"] == "synthetic"
        assert intel["exposure"]["total_population"] == p["population"]
        assert "synthetic" in intel["exposure"]["label"].lower()
        assert 0.0 <= intel["exposure"]["exposure_norm"] <= 1.0

        assert intel["suitability"]["classification"] == "provisional_candidate_screening"
        assert intel["suitability"]["is_proxy"] is True
        assert len(intel["suitability"]["interventions"]) == 4
        # Corridors must never be reported as confirmed/provisional candidate without road data
        assert intel["suitability"]["interventions"]["corridors"]["screening_status"] == "insufficient_evidence"
        assert intel["suitability"]["interventions"]["corridors"]["candidate"] is False

        assert intel["diagnosis"]["data_sources"]["thermal_and_indices"] == d["metadata"]["source"]
        assert intel["diagnosis"]["category"] in {
            "compound",
            "vegetation-deficit dominant",
            "built-up dominant",
            "exposure-dominant",
            "moderate-baseline",
        }


def test_ward_119_intelligence_observed_and_demo(client):
    obs = client.get("/api/wards/119/intelligence?mode=observed")
    assert obs.status_code == 200
    o = obs.json()
    assert o["mode"] == "observed"
    assert o["ward_id"] == "119"
    assert o["hazard"]["lst_c"] == 41.089
    assert o["hazard"]["heat_norm"] == 0.727
    assert o["hazard"]["band"] == "High"
    assert o["diagnosis"]["diagnostics"]["veg_deficit"] == 0.471
    assert o["diagnosis"]["diagnostics"]["builtup_norm"] == 0.335
    assert o["exposure"]["is_synthetic"] is True
    assert o["exposure"]["total_population"] == 35139
    assert o["exposure"]["population_density_per_km2"] == 25444.6
    # Ward 119 NDBI is -0.032 (< 0) -> roofs marginal; corridors -> insufficient_evidence
    assert o["suitability"]["interventions"]["roofs"]["screening_status"] == "marginal"
    assert o["suitability"]["interventions"]["roofs"]["candidate"] is False
    assert o["suitability"]["interventions"]["trees"]["screening_status"] == "provisional_candidate"
    assert o["suitability"]["interventions"]["trees"]["candidate"] is True
    assert o["suitability"]["interventions"]["corridors"]["screening_status"] == "insufficient_evidence"
    assert o["suitability"]["interventions"]["corridors"]["candidate"] is False
    assert "synthetic population density" in o["diagnosis"]["explanation"].lower()

    demo = client.get("/api/wards/119/intelligence?mode=demo")
    assert demo.status_code == 200
    d = demo.json()
    assert d["mode"] == "demo"
    assert d["ward_id"] == "119"
    assert 0.0 <= d["hazard"]["heat_norm"] <= 1.0
    assert d["exposure"]["is_synthetic"] is True


def test_total_population_vs_density_separation():
    # Two wards with equal total population but different areas must show distinct densities
    small_ward = {"id": "10", "area_km2": 0.5, "lst": 39.0, "ndvi": 0.2, "ndbi": 0.1, "population": 20000}
    large_ward = {"id": "11", "area_km2": 2.0, "lst": 39.0, "ndvi": 0.2, "ndbi": 0.1, "population": 20000}
    bm = compute_distribution_benchmarks([small_ward, large_ward])

    r_small = analyze_ward(small_ward, bm, population_status="User-imported ward totals")
    r_large = analyze_ward(large_ward, bm, population_status="User-imported ward totals")

    assert r_small["exposure"]["total_population"] == 20000
    assert r_large["exposure"]["total_population"] == 20000
    assert r_small["exposure"]["population_density_per_km2"] == 40000.0
    assert r_large["exposure"]["population_density_per_km2"] == 10000.0
    assert r_small["exposure"]["exposure_norm"] > r_large["exposure"]["exposure_norm"]
    assert r_small["exposure"]["population_type"] == "user_imported"
    assert r_small["exposure"]["is_synthetic"] is False


def test_independent_missing_lst_ndvi_ndbi_and_zeros():
    # Valid zero values must not be treated as missing
    assert compute_heat_norm(0.0) == 0.0
    assert compute_veg_deficit(0.0) == 0.875
    assert compute_builtup_norm(0.0) == 0.375

    zero_ward = {"id": "1", "area_km2": 1.0, "lst": 0.0, "ndvi": 0.0, "ndbi": 0.0, "population": 0}
    res_zero = analyze_ward(zero_ward)
    assert res_zero["hazard"]["heat_norm"] == 0.0
    assert res_zero["diagnosis"]["diagnostics"]["veg_deficit"] == 0.875
    assert res_zero["diagnosis"]["diagnostics"]["builtup_norm"] == 0.375

    # Missing LST only (NDVI & NDBI present)
    no_lst = {"id": "2", "area_km2": 1.0, "lst": None, "ndvi": 0.2, "ndbi": 0.1, "population": 15000}
    r_no_lst = analyze_ward(no_lst)
    assert r_no_lst["hazard"]["heat_norm"] is None
    assert r_no_lst["hazard"]["band"] == "No data"
    assert r_no_lst["diagnosis"]["category"] == "insufficient-data"
    assert r_no_lst["suitability"]["provisional_candidates"] == []
    assert set(r_no_lst["suitability"]["insufficient_evidence_kinds"]) == {"trees", "roofs", "parks", "corridors"}

    # Missing NDVI only (LST & NDBI present) -> trees & parks insufficient_evidence, roofs still provisional_candidate
    no_ndvi = {"id": "3", "area_km2": 1.0, "lst": 40.0, "ndvi": None, "ndbi": 0.1, "population": 15000}
    r_no_ndvi = analyze_ward(no_ndvi)
    assert r_no_ndvi["hazard"]["heat_norm"] is not None
    assert r_no_ndvi["diagnosis"]["diagnostics"]["veg_deficit"] is None
    assert r_no_ndvi["diagnosis"]["diagnostics"]["builtup_norm"] is not None
    assert r_no_ndvi["suitability"]["interventions"]["trees"]["screening_status"] == "insufficient_evidence"
    assert r_no_ndvi["suitability"]["interventions"]["parks"]["screening_status"] == "insufficient_evidence"
    assert r_no_ndvi["suitability"]["interventions"]["roofs"]["screening_status"] == "provisional_candidate"

    # Missing NDBI only (LST & NDVI present) -> roofs insufficient_evidence, trees & parks still provisional_candidate
    no_ndbi = {"id": "4", "area_km2": 1.0, "lst": 40.0, "ndvi": 0.2, "ndbi": None, "population": 15000}
    r_no_ndbi = analyze_ward(no_ndbi)
    assert r_no_ndbi["hazard"]["heat_norm"] is not None
    assert r_no_ndbi["diagnosis"]["diagnostics"]["builtup_norm"] is None
    assert r_no_ndbi["diagnosis"]["diagnostics"]["veg_deficit"] is not None
    assert r_no_ndbi["suitability"]["interventions"]["roofs"]["screening_status"] == "insufficient_evidence"
    assert r_no_ndbi["suitability"]["interventions"]["trees"]["screening_status"] == "provisional_candidate"
    assert r_no_ndbi["suitability"]["interventions"]["parks"]["screening_status"] == "provisional_candidate"

    # NaN LST handled cleanly
    assert compute_heat_norm(float("nan")) is None


def test_intelligence_invalid_ward_and_recommendations_compat(client):
    r404 = client.get("/api/wards/999/intelligence?mode=observed")
    assert r404.status_code == 404

    r422 = client.get("/api/wards/119/intelligence?mode=invalid")
    assert r422.status_code == 422

    # Existing recommendations endpoint remains backward-compatible
    rec = client.get("/api/wards/119/recommendations?mode=observed")
    assert rec.status_code == 200
    body = rec.json()
    assert len(body["recommendations"]) == 4
    assert all(
        {"kind", "label", "cost_lakh", "capacity", "estimated_cooling_per_unit", "score", "reason"}.issubset(item.keys())
        for item in body["recommendations"]
    )
