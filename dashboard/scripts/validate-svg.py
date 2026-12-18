#!/usr/bin/env python3
"""Strictly parse every tracked SVG file in the repository as XML."""
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET

result = subprocess.run(
    ["git", "ls-files", "-z", "--", "*.svg"],
    check=True,
    stdout=subprocess.PIPE,
)
paths = [Path(item.decode("utf-8")) for item in result.stdout.split(b"\0") if item]
if not paths:
    print("ERROR: no tracked SVG files found", file=sys.stderr)
    raise SystemExit(1)

failed = False
for path in paths:
    try:
        ET.parse(path)
        print(f"OK   {path}")
    except (ET.ParseError, OSError) as exc:
        failed = True
        print(f"FAIL {path}: {exc}", file=sys.stderr)

print(f"Validated {len(paths)} tracked SVG file(s).")
raise SystemExit(1 if failed else 0)
