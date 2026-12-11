"""Writes the API contract to docs/openapi.json.

    python -m scripts.export_openapi
"""

import json
from pathlib import Path

from app.main import create_app

OUT = Path(__file__).resolve().parents[2] / "docs" / "openapi.json"


def spec() -> dict:
    return create_app().openapi()


if __name__ == "__main__":
    OUT.write_text(json.dumps(spec(), indent=2) + "\n")
    print(f"wrote {OUT}")
