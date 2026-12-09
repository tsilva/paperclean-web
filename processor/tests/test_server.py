from paperclean_processor.server import estimate_max_charge_cents, page_events, safe_filename


def test_estimate_includes_job_fee_and_conservative_page_ceiling() -> None:
    assert estimate_max_charge_cents(1) == 630
    assert estimate_max_charge_cents(100) == 60_030


def test_page_events_never_allocates_cost_to_fallback() -> None:
    events = page_events(
        {
            "cost_usd": 1.0,
            "pages": [
                {"page": 1, "status": "model_generated_clean", "attempts": [{}]},
                {"page": 2, "status": "original_fallback", "attempts": [{}, {}]},
            ],
        }
    )
    assert events[0]["providerCostMicros"] == 500_000
    assert events[1]["providerCostMicros"] == 0


def test_safe_filename_strips_paths() -> None:
    assert safe_filename("..%2F..%2Finvoice.pdf") == "invoice.pdf"


def test_process_uses_only_gateway_configuration(tmp_path, monkeypatch):
    import io
    import json
    from types import SimpleNamespace

    from paperclean_processor import server

    source = tmp_path / "synthetic.png"
    source.write_bytes(b"source")
    output = tmp_path / "result.png"
    output.write_bytes(b"result")
    output.with_name("result.png.report.json").write_text(json.dumps({"pages": []}))
    handler = object.__new__(server.Handler)
    handler.headers = {
        "x-paperclean-callback-url": "https://callback.example/process",
        "x-paperclean-callback-secret": "synthetic-callback",
        "x-agentbridge-base-url": "https://gateway.example/api/v1",
    }
    handler.wfile = io.BytesIO()
    handler.send_response = lambda *_: None
    handler.send_header = lambda *_: None
    handler.end_headers = lambda: None
    monkeypatch.setenv("OPENROUTER_API_KEY", "upstream-only")
    monkeypatch.setattr(server, "callback", lambda *_: None)

    def run(command, **options):
        assert "--backend" not in command
        assert options["env"]["AGENTBRIDGE_BASE_URL"] == "https://gateway.example/api/v1"
        assert options["env"]["AGENTBRIDGE_API_KEY"] == ""
        assert "OPENROUTER_API_KEY" not in options["env"]
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr(server.subprocess, "run", run)
    handler._process(source, "synthetic-job")
    assert handler.wfile.getvalue() == b"result"
