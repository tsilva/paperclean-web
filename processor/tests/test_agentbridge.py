import json

import httpx
import pytest
from PIL import Image

from paperclean.agentbridge import AgentBridgeClient
from paperclean.config import Settings


@pytest.mark.parametrize(
    ("gateway_key", "authorization"),
    [
        (None, None),
        ("", None),
        ("   ", None),
        ("synthetic-gateway-key", "Bearer synthetic-gateway-key"),
    ],
    ids=["missing-key", "empty-key", "blank-key", "configured-key"],
)
def test_default_metered_gateway_preflight_uses_only_configured_authorization(
    gateway_key: str | None, authorization: str | None
) -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("Authorization") == authorization
        assert request.headers["Content-Type"] == "application/json"
        requests.append(request)
        return httpx.Response(
            200,
            json={
                "data": {
                    "architecture": {"input_modalities": ["image", "text"]},
                    "endpoints": [
                        {
                            "provider_name": "Synthetic",
                            "provider_slug": "synthetic",
                            "supported_parameters": [
                                "input_references",
                                "response_format",
                                "max_tokens",
                            ],
                        }
                    ],
                }
            },
        )

    environ = {} if gateway_key is None else {"AGENTBRIDGE_API_KEY": gateway_key}
    settings = Settings.from_sources({}, environ)
    assert settings.image_model.startswith("openrouter/")
    assert settings.review_model.startswith("openrouter/")

    with AgentBridgeClient(settings, transport=httpx.MockTransport(handler)) as client:
        client.preflight()

    assert [request.method for request in requests] == ["GET", "GET"]
    assert [request.url.path for request in requests] == [
        "/api/v1/openrouter/images/models/openai/gpt-image-2/endpoints",
        "/api/v1/openrouter/models/openai/gpt-5.6-sol/endpoints",
    ]


def test_agentbridge_default_orientation_and_review_use_sol_high() -> None:
    requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        requests.append(body)
        schema = body["response_format"]["json_schema"]["schema"]
        if "rotation_degrees" in schema["properties"]:
            value = {"rotation_degrees": 0, "confidence": 1.0}
        else:
            value = {"content_match": True, "scanner_quality": True, "discrepancies": []}
        return httpx.Response(200, json={"choices": [{"message": {"content": json.dumps(value)}}]})

    settings = Settings.from_sources(
        {"image_model": "codex/gpt-6.1-sol", "review_model": "codex/gpt-6.1-sol"}, {}
    )
    image = Image.new("RGB", (16, 20), "white")
    with AgentBridgeClient(settings, transport=httpx.MockTransport(handler)) as client:
        assert client.reading_rotation(image) == 0
        assert client.review(image, image, view_name="synthetic page").accepted

    assert settings.image_model == "codex/gpt-6.1-sol"
    assert len(requests) == 2
    assert all(request["model"] == "codex/gpt-6.1-sol" for request in requests)
    assert all(request["reasoning_effort"] == "high" for request in requests)
