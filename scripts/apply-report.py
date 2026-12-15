#!/usr/bin/env python3
"""Apply the screen statuses listed in a package report table (columns Node and Status) to screens.json.
usage: scripts/apply-report.py docs/frontend/reports/<pkg>.md"""
import re, subprocess, sys
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parent.parent
text = Path(sys.argv[1]).read_text()
by_status = defaultdict(list)
cols = None
for line in text.splitlines():
    if not line.startswith("|"):
        cols = None
        continue
    cells = [c.strip().strip("`") for c in line.strip().strip("|").split("|")]
    if cols is None:
        low = [c.lower() for c in cells]
        nodecol = next((i for i, c in enumerate(low) if c in ("id", "node", "nodes") or "node" in c), None)
        if "status" in low and nodecol is not None:
            cols = (nodecol, low.index("status"))
        continue
    m = re.match(r"\w+", cells[cols[1]].lower())
    status = m.group(0) if m else ""
    if status in {"done", "shell", "blocked", "wip", "todo"}:
        by_status[status] += re.findall(r"\b\d+:\d+\b", cells[cols[0]])
for status, nodes in by_status.items():
    subprocess.run([sys.executable, str(root / "scripts/set-status.py"), status, *nodes], check=True)
