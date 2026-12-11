"""python -m mentat"""
import argparse
import os
import sys

from . import llm
from .data import ROOT


def main(argv=None):
    parser = argparse.ArgumentParser(prog="mentat", description="Simulated Indian audience chatter")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--host", default="127.0.0.1",
                        help="only change this inside a container, and publish the port to 127.0.0.1 only")
    parser.add_argument("--runs", default=str(ROOT / "runs"), help="folder where runs are saved")
    args = parser.parse_args(argv)

    try:
        backend = llm.from_settings()
    except llm.LLMError as err:
        sys.exit(f"Settings problem: {err}")

    runs = os.path.abspath(args.runs)
    os.makedirs(runs, exist_ok=True)
    os.chdir(runs)               # OASIS writes its ./log folder wherever we are
    print("Loading the OASIS engine (this takes a few seconds)...", flush=True)
    import oasis  # noqa: F401  (fail here, with a clear message, if not installed)

    from .server import App, make_server
    app = App(backend, runs)
    server = make_server(app, args.port, args.host)
    mode = "DEMO mode (no model, placeholder text)" if backend.is_demo \
        else f"{backend.provider} / {backend.model}"
    print(f"Mentat Research is running at http://127.0.0.1:{args.port}  [{mode}]", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        app.stop()


if __name__ == "__main__":
    main()
