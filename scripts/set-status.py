#!/usr/bin/env python3
"""Set the build status of screens in docs/frontend/screens.json and regenerate SCREENS.md.
usage: scripts/set-status.py <todo|wip|done|shell|blocked> <nodeId|CODE prefix> ...
A CODE prefix such as HOME.3 matches every state of that screen; IA.1 matches IA.1.1 … IA.1.8."""
import json, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
status, keys = sys.argv[1], sys.argv[2:]
assert status in {"todo", "wip", "done", "shell", "blocked"}, status
path = root / "docs/frontend/screens.json"
data = json.loads(path.read_text())
n = 0
for s in data["screens"]:
    if any(s["id"] == k or s["code"] == k or s["code"].startswith(k + ".") for k in keys):
        s["status"] = status
        n += 1
path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
subprocess.run([sys.executable, str(root / "scripts/build-inventory.py")], check=True, capture_output=True)
print(f"{n} screens set to {status}")
