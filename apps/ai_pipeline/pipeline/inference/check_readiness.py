"""CPU-only compatibility check run by the IT registry in the worker environment."""
from pathlib import Path
import sys

from .model_loader import load_model


if __name__ == "__main__":
    model = load_model(Path(sys.argv[1]), "cpu", sys.argv[2])
    if model.smoke_test:
        raise SystemExit("Smoke test weights cannot be deployed.")
