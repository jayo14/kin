import json

import pytest

from scripts.export_openapi import OUT, spec


@pytest.mark.skipif(not OUT.exists(), reason="docs/openapi.json not present")
def test_committed_openapi_is_current():
    assert json.loads(OUT.read_text()) == json.loads(json.dumps(spec())), (
        "docs/openapi.json is stale: run `python -m scripts.export_openapi`"
    )
