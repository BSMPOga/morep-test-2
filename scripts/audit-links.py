#!/usr/bin/env python3
"""Phase C: check every cross-route prototype link in screens.json against the code.
For a link from route A to route B (different routes), the component(s) serving A must reference B's path prefix
(router push, :to or RouterLink). Prints one line per link: OK, MISSING, or SKIP (source or target not built)."""
import json, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
d = json.loads((root / "docs/frontend/screens.json").read_text())
byid = {s["id"]: s for s in d["screens"]}
# route -> component files, from src/screens/*/routes.ts
comp = {}
for rf in (root / "src/screens").glob("*/routes.ts"):
    txt = rf.read_text()
    for m in re.finditer(r'path:\s*"([^"]+)"[^}]*?import\("\./([^"]+)"\)', txt, re.S):
        comp["/app/" + m.group(1)] = rf.parent / m.group(2)

def files_for(route):
    f = comp.get(route)
    if not f:
        return []
    out = [f]
    # include local components the screen imports
    for m in re.finditer(r'from "\./([^"]+\.vue)"', f.read_text()):
        out.append(f.parent / m.group(1))
    return out

def static_prefix(route):
    return route.split("/:")[0]

rows = []
for s in d["screens"]:
    for l in s.get("links") or []:
        t = byid.get(l["to"])
        if not t or s["route"] == t["route"] or s["route"].startswith("("):
            continue
        src = files_for(s["route"])
        if not src or s["status"] not in ("done",) or t["status"] not in ("done",):
            rows.append(("SKIP", s, l, t))
            continue
        prefix = static_prefix(t["route"])
        rel = prefix[len("/app"):]
        tail = t["route"].split("/")[-1]
        text = "\n".join(f.read_text() for f in src if f.exists())
        found = prefix in text or f'"{rel}' in text or f"`{rel}" in text or f"`/app{rel}" in text
        if not found and ":" in t["route"]:
            # dynamic: /app/x/${id}/tail
            found = bool(re.search(re.escape(static_prefix(t["route"])) + r"/\$\{", text)) or (("/" + tail) in text and not tail.startswith(":"))
        rows.append(("OK" if found else "MISSING", s, l, t))
for st, s, l, t in rows:
    print(f'{st:8} {s["code"]:10} {s["route"]:40} -> {t["code"]:10} {t["route"]}  ({l["from"]})')
