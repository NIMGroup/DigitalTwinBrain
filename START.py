#!/usr/bin/env python3
"""Run Digital Twin Brain 3.0 locally using the Python standard library."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
import webbrowser

ROOT = Path(__file__).resolve().parent

def build_server(port=8787):
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / "docs"))
    return ThreadingHTTPServer(("127.0.0.1", port), handler)

def main():
    parser = argparse.ArgumentParser(description="Digital Twin Brain 3.0 local preview")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    try:
        server = build_server(args.port)
    except OSError as error:
        print("Cannot start local server:", error)
        print("Try another port: python START.py --port 8788")
        return 1
    url = "http://127.0.0.1:%d/" % server.server_address[1]
    print("Digital Twin Brain 3.0:", url)
    print("Keep this window open. Press Ctrl+C to stop.")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
