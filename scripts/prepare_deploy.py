#!/usr/bin/env python3
"""Prepare approved production metadata and optionally stage the public output."""
from pathlib import Path
from urllib.parse import urlparse
import argparse
import json
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
site = root / "site"
parser = argparse.ArgumentParser(description="Prepare static portfolio metadata")
parser.add_argument("--origin", required=True, help="Actual HTTPS portfolio origin without path")
parser.add_argument("--output", help="Stage a clean deployment directory inside the repository")
args = parser.parse_args()
origin = args.origin.rstrip("/")
parsed = urlparse(origin)
if (parsed.scheme != "https" or not parsed.netloc or parsed.path or parsed.query
        or parsed.fragment or parsed.username or parsed.password or "YOUR-" in origin.upper()):
    raise SystemExit("Provide a real HTTPS origin without a path")

output = None
if args.output:
    output = (root / args.output).resolve()
    # Only replace a dedicated build directory. Never erase source or evidence.
    if output.parent != root or output.name not in ("dist", "public-build"):
        raise SystemExit("Output must be the repository's dist or public-build directory")

# Reject stale or unapproved publication before preparing a release.
generator = str(root / "scripts/generate_home.cjs")
subprocess.run(["node", generator, "--check"], check=True)
# Persist the origin as an authoritative generator input. Future generation and
# check:generated share the metadata and exact-content asset versions.
(root / "content/deployment.json").write_text(json.dumps({"origin": origin}, indent=2) + "\n")
subprocess.run(["node", generator], check=True)
subprocess.run(["node", generator, "--check"], check=True)

if output:
    if output.exists():
        shutil.rmtree(output)
    shutil.copytree(site, output, ignore=shutil.ignore_patterns(".*", "*.md", "captures.json"))
    # Retain the cinematic runtime and licenses, excluding standalone previews.
    public_pages = {"index.html", "projects.html", "profile.html", "journal.html", "404.html"}
    for page in output.glob("*.html"):
        if page.name not in public_pages:
            page.unlink()
    for page in (output / "labs").glob("*.html"):
        page.unlink()
    for asset in (output / "labs").iterdir():
        if asset.is_file() and asset.name != "rift-directors-cut.js":
            asset.unlink()
    print("Staged production files in", output)
print("Prepared production metadata for", origin)
