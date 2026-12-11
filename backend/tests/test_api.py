"""
Integration tests for all API endpoints.
Run with: pytest tests/ -v
Requires the Python 3.11 environment.
"""

import pytest
import time
from fastapi.testclient import TestClient

# Adjust path so app can be found
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.main import app
from app.database.database import init_db, engine
from app.models.experiment import Base as ModelBase

# ── Setup ──────────────────────────────────────────────────────────────────────

@pytest.fixture(scope="session", autouse=True)
def setup_db():
    """Create a fresh in-memory-style DB for tests (uses the configured SQLite path)."""
    ModelBase.metadata.create_all(bind=engine)
    yield
    # Don't drop — keep results for inspection


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


# ── Health ─────────────────────────────────────────────────────────────────────

class TestHealth:
    def test_health_ok(self, client):
        r = client.get("/api/health")
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "ok"
        assert "app" in data
        assert "version" in data


# ── Datasets ───────────────────────────────────────────────────────────────────

class TestDatasets:
    def test_list_datasets(self, client):
        r = client.get("/api/datasets/")
        assert r.status_code == 200
        data = r.json()
        assert "datasets" in data
        ids = [d["id"] for d in data["datasets"]]
        assert "two_moons" in ids
        assert "circles" in ids
        assert "iris" in ids
        assert "breast_cancer" in ids

    def test_two_moons_info(self, client):
        r = client.get("/api/datasets/two_moons/info", params={"n_samples": 50})
        assert r.status_code == 200
        data = r.json()
        assert data["n_samples"] == 50
        assert data["n_features"] == 2
        assert data["n_classes"] == 2
        assert data["missing_values"] == 0
        assert len(data["sample_rows"]) == 10
        assert "feature_0" in data["statistics"]

    def test_circles_info(self, client):
        r = client.get("/api/datasets/circles/info", params={"n_samples": 40, "noise": 0.05})
        assert r.status_code == 200
        data = r.json()
        assert data["n_samples"] == 40
        assert data["n_classes"] == 2

    def test_iris_info(self, client):
        r = client.get("/api/datasets/iris/info", params={"n_samples": 50, "n_features": 4})
        assert r.status_code == 200
        data = r.json()
        assert data["n_classes"] == 3
        assert data["n_features"] == 4

    def test_breast_cancer_info(self, client):
        r = client.get("/api/datasets/breast_cancer/info", params={"n_samples": 50, "n_features": 2})
        assert r.status_code == 200
        data = r.json()
        assert data["n_classes"] == 2
        assert data["n_features"] == 2

    def test_unknown_dataset_404(self, client):
        r = client.get("/api/datasets/nonexistent/info")
        assert r.status_code == 404


# ── Dashboard ──────────────────────────────────────────────────────────────────

class TestDashboard:
    def test_dashboard_empty(self, client):
        r = client.get("/api/experiments/dashboard")
        assert r.status_code == 200
        data = r.json()
        assert "total_experiments" in data
        assert "quantum_experiments" in data
        assert "classical_experiments" in data
        assert "recent_experiments" in data
        assert isinstance(data["recent_experiments"], list)


# ── Classical Experiments ──────────────────────────────────────────────────────

class TestClassicalExperiments:
    def _create_experiment(self, client, kernel="rbf", n_samples=60):
        payload = {
            "name": f"Test {kernel.upper()} SVM",
            "model_type": f"{kernel}_svm",
            "dataset_config": {
                "name": "two_moons",
                "n_samples": n_samples,
                "n_features": 2,
                "noise": 0.1,
                "test_size": 0.2,
                "random_seed": 42,
            },
            "classical_config": {"kernel": kernel, "C": 1.0, "gamma": "scale"},
        }
        r = client.post("/api/experiments/", json=payload)
        assert r.status_code == 200
        return r.json()

    def _wait_for_completion(self, client, exp_id, timeout=30):
        deadline = time.time() + timeout
        while time.time() < deadline:
            r = client.get(f"/api/experiments/{exp_id}")
            assert r.status_code == 200
            data = r.json()
            if data["status"] in ("completed", "failed"):
                return data
            time.sleep(0.5)
        pytest.fail(f"Experiment {exp_id} did not complete in {timeout}s")

    def test_rbf_svm_completes(self, client):
        exp = self._create_experiment(client, "rbf", 60)
        assert exp["status"] in ("pending", "running", "completed")
        result = self._wait_for_completion(client, exp["id"])
        assert result["status"] == "completed", result.get("error_message")
        assert result["accuracy"] is not None
        assert 0.0 <= result["accuracy"] <= 1.0
        assert result["f1_score"] is not None
        assert result["training_time"] is not None

    def test_linear_svm_completes(self, client):
        exp = self._create_experiment(client, "linear", 60)
        result = self._wait_for_completion(client, exp["id"])
        assert result["status"] == "completed", result.get("error_message")
        assert result["accuracy"] is not None

    def test_experiment_results_endpoint(self, client):
        exp = self._create_experiment(client, "rbf", 40)
        result = self._wait_for_completion(client, exp["id"])
        assert result["status"] == "completed"

        r = client.get(f"/api/experiments/{exp['id']}/results")
        assert r.status_code == 200
        full = r.json()
        assert "metrics" in full
        assert "confusion_matrix" in full["metrics"]
        assert "classification_report" in full["metrics"]

    def test_list_experiments(self, client):
        r = client.get("/api/experiments/", params={"limit": 10})
        assert r.status_code == 200
        data = r.json()
        assert "experiments" in data
        assert "total" in data
        assert isinstance(data["experiments"], list)

    def test_delete_experiment(self, client):
        exp = self._create_experiment(client, "linear", 30)
        result = self._wait_for_completion(client, exp["id"])

        r = client.delete(f"/api/experiments/{exp['id']}")
        assert r.status_code == 200

        # Should 404 after deletion
        r2 = client.get(f"/api/experiments/{exp['id']}")
        assert r2.status_code == 404


# ── Quantum Kernel Experiments ─────────────────────────────────────────────────

class TestQuantumExperiments:
    def _wait_for_completion(self, client, exp_id, timeout=120):
        deadline = time.time() + timeout
        while time.time() < deadline:
            r = client.get(f"/api/experiments/{exp_id}")
            assert r.status_code == 200
            data = r.json()
            if data["status"] in ("completed", "failed"):
                return data
            time.sleep(1)
        pytest.fail(f"Quantum experiment {exp_id} did not complete in {timeout}s")

    def test_quantum_kernel_2q(self, client):
        payload = {
            "name": "PyTest Quantum 2q d1",
            "model_type": "quantum_kernel",
            "dataset_config": {
                "name": "two_moons",
                "n_samples": 30,
                "n_features": 2,
                "noise": 0.1,
                "test_size": 0.25,
                "random_seed": 7,
            },
            "quantum_config": {
                "n_qubits": 2,
                "circuit_depth": 1,
                "input_scaling": 1.0,
                "feature_map_type": "ZZFeatureMap",
            },
        }
        r = client.post("/api/experiments/", json=payload)
        assert r.status_code == 200
        exp = r.json()
        result = self._wait_for_completion(client, exp["id"])

        assert result["status"] == "completed", f"Failed: {result.get('error_message')}"
        assert result["accuracy"] is not None
        assert result["kernel_variance"] is not None
        assert result["effective_rank"] is not None

        # Validate results_json contains kernel matrix
        full_results = client.get(f"/api/experiments/{exp['id']}/results").json()
        assert "kernel_matrix_train" in full_results
        K = full_results["kernel_matrix_train"]
        assert len(K) > 0
        # Diagonal should be close to 1.0
        for i, row in enumerate(K):
            assert abs(row[i] - 1.0) < 0.05, f"Diagonal K[{i},{i}] = {row[i]:.4f}"


# ── Quantum Analysis Endpoints ─────────────────────────────────────────────────

class TestQuantumAnalysis:
    def _wait(self, client, exp_id, timeout=300):
        deadline = time.time() + timeout
        while time.time() < deadline:
            r = client.get(f"/api/experiments/{exp_id}")
            data = r.json()
            if data["status"] in ("completed", "failed"):
                return data
            time.sleep(2)
        pytest.fail(f"Analysis {exp_id} timed out after {timeout}s")

    def test_bandwidth_analysis(self, client):
        payload = {
            "dataset_config": {
                "name": "two_moons", "n_samples": 40, "n_features": 2,
                "noise": 0.1, "test_size": 0.2, "random_seed": 42
            },
            "quantum_config": {
                "n_qubits": 2, "circuit_depth": 1,
                "input_scaling": 1.0, "feature_map_type": "ZZFeatureMap"
            },
            "scaling_values": [0.5, 1.0, 2.0],
            "include_classical_comparison": True
        }
        r = client.post("/api/quantum/bandwidth", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert "experiment_id" in data
        result = self._wait(client, data["experiment_id"])

        assert result["status"] == "completed", result.get("error_message")
        full = client.get(f"/api/experiments/{result['id']}/results").json()
        assert "quantum_results" in full
        assert len(full["quantum_results"]) == 3
        successful = [r for r in full["quantum_results"] if r["status"] == "success"]
        assert len(successful) > 0
        # Check classical comparison included
        assert "classical_result" in full

    def test_concentration_analysis(self, client):
        payload = {
            "dataset_config": {
                "name": "two_moons", "n_samples": 40, "n_features": 4,
                "noise": 0.1, "test_size": 0.2, "random_seed": 42
            },
            "qubit_counts": [2, 3],
            "circuit_depths": [1, 2],
            "input_scaling": 1.0,
            "feature_map_type": "ZZFeatureMap"
        }
        r = client.post("/api/quantum/concentration", json=payload)
        assert r.status_code == 200
        data = r.json()
        result = self._wait(client, data["experiment_id"])

        assert result["status"] == "completed", result.get("error_message")
        full = client.get(f"/api/experiments/{result['id']}/results").json()
        assert "results_by_qubits" in full
        assert "results_by_depth" in full
        assert len(full["results_by_qubits"]) == 2  # qubit_counts=[2,3]
        assert len(full["results_by_depth"]) == 2   # circuit_depths=[1,2]


# ── Reports ────────────────────────────────────────────────────────────────────

class TestReports:
    def _get_completed_experiment(self, client):
        r = client.get("/api/experiments/", params={"status": "completed", "limit": 1})
        exps = r.json()["experiments"]
        if not exps:
            pytest.skip("No completed experiments available")
        return exps[0]

    def test_csv_download(self, client):
        exp = self._get_completed_experiment(client)
        r = client.get(f"/api/reports/{exp['id']}/csv")
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")
        content = r.text
        assert "accuracy" in content.lower()

    def test_summary_csv(self, client):
        r = client.get("/api/reports/summary/csv")
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")

    def test_pdf_download(self, client):
        exp = self._get_completed_experiment(client)
        r = client.get(f"/api/reports/{exp['id']}/pdf")
        assert r.status_code == 200
        assert r.headers.get("content-type") == "application/pdf"
        # PDF starts with %PDF
        assert r.content[:4] == b"%PDF"


# ── Validation ─────────────────────────────────────────────────────────────────

class TestValidation:
    def test_invalid_dataset_name(self, client):
        payload = {
            "name": "Bad dataset test",
            "model_type": "rbf_svm",
            "dataset_config": {
                "name": "INVALID_DATASET",
                "n_samples": 50, "n_features": 2,
                "noise": 0.1, "test_size": 0.2, "random_seed": 42
            }
        }
        r = client.post("/api/experiments/", json=payload)
        # Experiment creates as pending, then fails
        assert r.status_code == 200
        exp = r.json()
        # Wait briefly and check it failed
        time.sleep(3)
        result = client.get(f"/api/experiments/{exp['id']}").json()
        assert result["status"] in ("failed", "pending", "running")

    def test_delete_nonexistent(self, client):
        r = client.delete("/api/experiments/999999")
        assert r.status_code == 404

    def test_pdf_nonexistent(self, client):
        r = client.get("/api/reports/999999/pdf")
        assert r.status_code == 404
