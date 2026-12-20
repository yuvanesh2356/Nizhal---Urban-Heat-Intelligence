import os
import tempfile
import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("STATE_DIR", tempfile.mkdtemp())

from app.data import dataset
from app.engine import OPTIONS, optimize
from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.mark.parametrize("mode", ["demo", "observed"])
@pytest.mark.parametrize("equity", [False, True])
def test_ward_scoped_optimize_matches_direct_optimize(client, mode, equity):
    wards = [f["properties"] for f in dataset(mode)["features"]]
    direct = optimize(wards, 50, ["trees", "roofs", "parks", "corridors"], ids=["119"], equity=equity)

    r = client.post(
        "/api/wards/119/optimize",
        json={"mode": mode, "budget_lakh": 50, "kinds": ["trees", "roofs", "parks", "corridors"], "equity": equity},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["ward_id"] == "119"
    assert body["status"] == direct["status"]
    assert body["allocations"] == direct["allocations"]
    assert body["result"] == direct["result"]
    assert body["objective_value"] == direct["objective_value"]
    assert "synthetic" in body["population_disclosure"].lower()
    assert "not verified physical site availability" in body["capacity_note"].lower()
    assert "not measured cooling" in body["impact_note"].lower()


def test_ward_scoped_optimize_validation_and_zero_budget(client):
    # Zero budget -> OPTIMAL, cost 0
    r0 = client.post("/api/wards/119/optimize", json={"mode": "observed", "budget_lakh": 0, "kinds": ["trees"]})
    assert r0.status_code == 200
    assert r0.json()["status"] == "OPTIMAL"
    assert r0.json()["result"]["cost_lakh"] == 0

    # Invalid ward ID -> 404
    assert client.post("/api/wards/999/optimize", json={"mode": "observed", "budget_lakh": 50}).status_code == 404

    # Invalid budget / empty kinds / duplicate kinds -> 422
    assert client.post("/api/wards/119/optimize", json={"mode": "observed", "budget_lakh": -5}).status_code == 422
    assert client.post("/api/wards/119/optimize", json={"mode": "observed", "budget_lakh": 50, "kinds": []}).status_code == 422
    assert client.post("/api/wards/119/optimize", json={"mode": "observed", "budget_lakh": 50, "kinds": ["trees", "trees"]}).status_code == 422


def test_budget_sweep_multiple_budgets_and_validation(client):
    budgets = [0, 25, 50, 100, 200]
    r = client.post(
        "/api/optimize/sweep",
        json={
            "mode": "observed",
            "budgets_lakh": budgets,
            "kinds": ["trees", "roofs", "parks", "corridors"],
            "equity": True,
            "time_limit_sec": 1.5,
        },
    )
    assert r.status_code == 200
    body = r.json()
    assert body["time_limit_per_run_sec"] == 1.5
    assert [pt["budget_lakh"] for pt in body["points"]] == budgets
    for pt in body["points"]:
        assert pt["status"] in ("OPTIMAL", "FEASIBLE")
        assert pt["feasible"] is True
        assert pt["cost_lakh"] <= pt["budget_lakh"]
    assert body["points"][0]["cost_lakh"] == 0
    assert body["points"][-1]["cost_lakh"] >= body["points"][1]["cost_lakh"]
    assert "not measured cooling" in body["impact_note"].lower()
    assert "synthetic" in body["population_disclosure"].lower()

    # Invalid sweep inputs -> 422
    assert client.post("/api/optimize/sweep", json={"budgets_lakh": []}).status_code == 422
    assert client.post("/api/optimize/sweep", json={"budgets_lakh": [-10]}).status_code == 422
    assert client.post("/api/optimize/sweep", json={"budgets_lakh": [50], "kinds": []}).status_code == 422
    assert client.post("/api/optimize/sweep", json={"budgets_lakh": [50], "time_limit_sec": 0}).status_code == 422


def test_equity_compare_matches_direct_calls(client):
    wards = [f["properties"] for f in dataset("observed")["features"]]
    direct_no_eq = optimize(wards, 100, list(OPTIONS), equity=False)
    direct_eq = optimize(wards, 100, list(OPTIONS), equity=True)

    r = client.post(
        "/api/optimize/equity-compare",
        json={"mode": "observed", "budget_lakh": 100, "kinds": list(OPTIONS)},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["without_equity"]["allocations"] == direct_no_eq["allocations"]
    assert body["without_equity"]["result"] == direct_no_eq["result"]
    assert body["with_equity"]["allocations"] == direct_eq["allocations"]
    assert body["with_equity"]["result"] == direct_eq["result"]
    assert body["comparison"]["cost_lakh"]["without_equity"] == direct_no_eq["result"]["cost_lakh"]
    assert body["comparison"]["cost_lakh"]["with_equity"] == direct_eq["result"]["cost_lakh"]
    assert "synthetic" in body["population_disclosure"].lower()


def test_infeasible_or_unknown_status_handled_gracefully(client, monkeypatch):
    import app.main as main_mod

    def fake_infeasible(*args, **kwargs):
        return {"status": "INFEASIBLE", "allocations": [], "result": None}

    monkeypatch.setattr(main_mod, "optimize", fake_infeasible)

    sweep_r = client.post("/api/optimize/sweep", json={"mode": "observed", "budgets_lakh": [50]})
    assert sweep_r.status_code == 200
    pt = sweep_r.json()["points"][0]
    assert pt["status"] == "INFEASIBLE"
    assert pt["feasible"] is False
    assert pt["cost_lakh"] is None
    assert pt["result"] is None

    eq_r = client.post("/api/optimize/equity-compare", json={"mode": "observed", "budget_lakh": 50})
    assert eq_r.status_code == 200
    comp = eq_r.json()["comparison"]
    assert comp["cost_lakh"]["without_equity"] is None
    assert comp["cost_lakh"]["delta"] is None
    assert comp["selected_wards_population_weighted_cooling_c"]["without_equity"] is None
    assert comp["wards_covered"]["common_wards"] == []


def test_selected_wards_cooling_one_multiple_zero_and_consistency(client):
    from app.engine import simulate
    wards = [f["properties"] for f in dataset("observed")["features"]]

    # 1. Zero funded wards
    z = simulate(wards, [{"ward_id": "119", "trees": 0, "roofs": 0, "parks": 0, "corridors": 0}])
    assert z["selected_wards_population_weighted_cooling_c"] == 0.0
    assert z["city_population_weighted_cooling_c"] == 0.0

    # 2. One funded ward -> selected-ward cooling equals that ward's cooling_c
    one = simulate(wards, [{"ward_id": "119", "trees": 2, "roofs": 1, "parks": 0, "corridors": 0}])
    assert one["selected_wards_population_weighted_cooling_c"] == pytest.approx(one["rows"][0]["cooling_c"], abs=1e-4)
    assert one["selected_wards_population_weighted_cooling_c"] > one["city_population_weighted_cooling_c"]

    # 3. Multiple funded wards -> population-weighted mean across funded wards
    multi = simulate(
        wards,
        [
            {"ward_id": "60", "trees": 5, "roofs": 0, "parks": 0, "corridors": 0},
            {"ward_id": "57", "trees": 3, "roofs": 0, "parks": 0, "corridors": 0},
        ],
    )
    num = sum(r["cooling_c"] * r["population"] for r in multi["rows"])
    den = sum(r["population"] for r in multi["rows"])
    assert multi["selected_wards_population_weighted_cooling_c"] == pytest.approx(round(num / den, 4), abs=1e-4)

    # 4. Response consistency across sweep and equity-compare endpoints
    sw = client.post("/api/optimize/sweep", json={"mode": "observed", "budgets_lakh": [0, 100], "equity": True}).json()
    assert sw["points"][0]["selected_wards_population_weighted_cooling_c"] == 0.0
    assert sw["points"][1]["selected_wards_population_weighted_cooling_c"] == sw["points"][1]["result"]["selected_wards_population_weighted_cooling_c"]

    eq = client.post("/api/optimize/equity-compare", json={"mode": "observed", "budget_lakh": 100}).json()
    assert eq["comparison"]["selected_wards_population_weighted_cooling_c"]["without_equity"] == eq["without_equity"]["result"]["selected_wards_population_weighted_cooling_c"]
    assert eq["comparison"]["selected_wards_population_weighted_cooling_c"]["with_equity"] == eq["with_equity"]["result"]["selected_wards_population_weighted_cooling_c"]
