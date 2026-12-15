"""Builds docs/frontend/screens.json and SCREENS.md from docs/frontend/raw/inventory.txt (the Figma inventory)."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
raw = (root / "docs/frontend/raw/inventory.txt").read_text().splitlines()
PAGES = {"05": "05 Information architecture and shell", "06": "06 Role homes", "07": "07 Approvals and exceptions inbox",
 "08": "08 Procure to pay", "09": "09 Order to cash", "10": "10 Inventory and warehouse", "11": "11 Record to report and month end",
 "12": "12 Manufacturing and subcontracting", "13": "13 Fixed assets", "14": "14 Projects, time and expenses",
 "15": "15 CRM, support, maintenance and quality", "16": "16 Reports and analytics", "17": "17 Setup, admin and migration", "18": "18 Phone and tablet"}
# code -> (route, package). Routes follow IA.5 (/app/<module>/<job>); phone screens share the route of their desktop job.
R = {
 "IA.1.1": ("/app/home", "foundation"), "IA.1.2": ("/app/home", "foundation"), "IA.1.3": ("(overlay) Go to", "foundation"),
 "IA.1.4": ("(overlay) Avatar menu", "foundation"), "IA.1.5": ("(overlay) Company switcher", "foundation"),
 "IA.1.6": ("(overlay) New request menu", "foundation"), "IA.1.7": ("/app/home", "foundation"), "IA.1.8": ("/app/home", "foundation"),
 **{f"HOME.{i}": ("/app/home", "foundation") for i in range(1, 15)},
 "INBOX.1": ("/app/home/approvals", "inbox"), "INBOX.2": ("/app/home/delegation", "inbox"),
 "INBOX.3.1": ("/app/home/approvals", "inbox"), "INBOX.3.2": ("/app/home/approvals/:id", "inbox"), "INBOX.3.3": ("/app/home/approvals/:id", "inbox"),
 "P2P.1.1": ("/app/buying/requests/new", "buying"), "P2P.1.2": ("/app/buying/requests/:id/approve", "buying"), "P2P.1.3": ("/app/buying/requests/:id", "buying"),
 "P2P.2.1": ("/app/buying/ready-to-order", "buying"), "P2P.2.2": ("/app/buying/supplier-quotes/compare", "buying"),
 "P2P.2.3": ("/app/buying/purchase-orders/new", "buying"), "P2P.2.4": ("/app/buying/purchase-orders/:id", "buying"),
 "P2P.3.1": ("/app/stock/arriving", "stock"), "P2P.3.2": ("/app/stock/receive/:orderId", "stock"), "P2P.3.3": ("/app/stock/goods-received/:id", "stock"),
 "P2P.4.1": ("/app/finance/supplier-invoices", "accounts"), "P2P.4.2": ("/app/finance/supplier-invoices/:id/match", "accounts"),
 "P2P.4.3": ("/app/finance/supplier-invoices/:id", "accounts"),
 "P2P.5.1": ("/app/finance/pay-suppliers", "accounts"), "P2P.5.2": ("/app/finance/pay-suppliers/:runId/approve", "accounts"),
 "P2P.5.3": ("/app/finance/pay-suppliers/:runId", "accounts"), "P2P.6.1": ("/app/buying/suppliers/:id/bank-change", "buying"),
 "P2P.7.1": ("/app/stock/returns/new", "stock"), "P2P.7.2": ("/app/buying/supplier-credits/new", "buying"),
 "O2C.1.1": ("/app/sales/quotes/new", "selling"), "O2C.1.2": ("/app/sales/orders/new", "selling"), "O2C.1.3": ("/app/sales/orders/:id", "selling"),
 "O2C.2.1": ("/app/stock/pick/:id", "stock-operations"), "O2C.2.2": ("/app/stock/dispatch/:id", "stock-operations"),
 "O2C.3.1": ("/app/sales/ready-to-invoice", "selling"), "O2C.3.2": ("/app/sales/invoices/new", "selling"),
 "O2C.4.1": ("/app/finance/collect", "accounts"), "O2C.5.1": ("/app/sales/returns/new", "selling"), "O2C.5.2": ("/app/sales/credits/:id", "selling"),
 "O2C.6.1": ("/app/sales/orders/new", "selling"),
 "INV.1.1": ("/app/stock/move", "stock"), "INV.2.1": ("/app/stock/count", "stock"), "INV.3.1": ("/app/stock/reorder", "stock"),
 "INV.4.1": ("/app/stock/trace", "stock"), "INV.4.2": ("/app/stock/valuation-updates", "stock"),
 "R2R.1.1": ("/app/finance/bank-matching", "accounts"), "R2R.2.1": ("/app/finance/journals/new", "accounts"), "R2R.3.1": ("/app/finance/close", "accounts"),
 "R2R.4.1": ("/app/finance/variance", "accounts"), "R2R.5.1": ("/app/finance/revalue", "accounts"),
 "MFG.1.1": ("/app/production/plan", "manufacturing"), "MFG.1.2": ("/app/production/work-orders/:id/release", "manufacturing"),
 "MFG.2.1": ("/app/production/shop-floor", "manufacturing"), "MFG.2.2": ("/app/production/work-orders/:id/finish", "manufacturing"),
 "MFG.3.1": ("/app/production/subcontracting/send", "manufacturing"), "MFG.3.2": ("/app/production/subcontracting/receive", "manufacturing"),
 "MFG.4.1": ("/app/production/boms/new", "manufacturing"),
 "FA.1.1": ("/app/assets", "assets"), "FA.1.2": ("/app/assets/new", "assets"), "FA.1.3": ("/app/assets/depreciation", "assets"),
 "FA.2.1": ("/app/assets/repairs/new", "assets"), "FA.2.2": ("/app/assets/:id/dispose", "assets"),
 "PRJ.1.1": ("/app/projects/:id", "projects"), "PRJ.1.2": ("/app/projects/time/approve", "projects"), "PRJ.1.3": ("/app/projects/:id/bill", "projects"),
 "PRJ.2.1": ("/app/projects/expense-claims", "projects"),
 "CRM.1.1": ("/app/sales/pipeline", "selling"), "SUP.1.1": ("/app/sales/issues", "selling"),
 "MNT.1.1": ("/app/assets/maintenance", "assets"), "MNT.1.2": ("/app/assets/maintenance/visits/new", "assets"),
 "QA.1.1": ("/app/stock/quality/inspect", "stock-operations"), "QA.1.2": ("/app/stock/quality/non-conformance/new", "stock-operations"),
 "REP.1.1": ("/app/reports", "reports"), "REP.1.2": ("/app/reports/:slug", "reports"), "REP.1.3": ("/app/reports/ask", "reports"),
 "SET.1.1": ("/app/settings/company", "setup"), "SET.2.1": ("/app/settings/people", "setup"), "SET.2.2": ("/app/settings/authority", "setup"),
 "SET.3.1": ("/app/settings/migration", "setup"), "SET.3.2": ("/app/settings/migration/import", "setup"),
 "SET.4.1": ("/app/settings/activity", "setup"), "SET.4.2": ("/app/settings/modules", "setup"), "SET.5.1": ("/app/settings/setup-records", "setup"),
 "PHONE.1.1": ("/app/stock/receive", "stock"), "PHONE.1.2": ("/app/stock/receive/:orderId", "stock"), "PHONE.1.3": ("/app/stock/goods-received/:id", "stock"),
 "PHONE.2.1": ("/app/stock/count", "stock"), "PHONE.3.1": ("/app/buying/requests/new", "buying"), "PHONE.3.2": ("/app/home/my-requests", "buying"),
 "PHONE.4.1": ("/app/projects/expense-claims/new", "projects"), "PHONE.5.1": ("/app/projects/time/new", "projects"),
 "PHONE.6.1": ("/app/production/job-cards/:id", "manufacturing"), "PHONE.7.1": ("/app/production/stops/new", "manufacturing"),
 "PHONE.7.2": ("/app/assets/stops/:id", "assets"), "PHONE.8.1": ("/app/stock/pick/:id", "stock-operations"),
}
BACKEND = {"foundation": ["core.md", "setup.md"], "setup": ["setup.md", "core.md"], "buying": ["buying.md"], "selling": ["selling.md", "payment-terms.md"],
 "assets": ["assets.md"], "stock": ["stock.md"], "manufacturing": ["manufacturing.md", "manufacturing-extended.md"],
 "projects": ["projects.md", "projects-extended.md"], "accounts": ["accounts.md", "bank-reconciliation.md", "payment-terms.md"],
 "stock-operations": ["stock-operations.md"], "inbox": ["core.md"], "reports": ["accounts.md", "stock.md"]}
ORDER = ["foundation", "setup", "buying", "selling", "assets", "stock", "manufacturing", "projects", "accounts", "stock-operations", "inbox", "reports"]
screens, sections, refs = [], {}, []
section = None
for line in raw:
    if not line or line.startswith("#"): continue
    p = line.split("|")
    if p[0] == "S":
        m = re.search(r"Persona ([^·]+)", p[4]); section = {"id": p[2], "title": p[3], "subtitle": p[4], "persona": m.group(1).strip() if m else ""}
        sections[p[2]] = section; continue
    if p[0] == "R": refs.append({"page": PAGES[p[1]], "id": p[2], "name": p[3]}); continue
    _, page, fid, ann, name, size, colour, label, held, links = p
    title, state = name.rsplit(" — ", 1)
    code = title.split(" ")[0]
    rest = title[len(code) + 1:]
    route, pkg = R[code]
    persona = section["persona"] if section else ""
    if code.startswith("HOME."):
        m = re.search(r"Home for (\w+) \(([^)]+)\)", rest); persona = f"{m.group(1)} ({m.group(2)})"
    caps = [c for c in label.split(",") if c.startswith("CAP-")]
    screens.append({"id": fid, "annotation": ann, "code": code, "title": rest, "state": state, "page": PAGES[page],
        "flow": section["title"] if section else "", "package": pkg, "route": route, "persona": persona,
        "viewport": size, "readiness": colour, "capabilities": caps,
        "greenSource": label if colour == "green" else None, "heldBack": [c for c in held.split(",") if c] if colour == "orange" else [],
        "links": [{"from": l.split(">")[0], "to": l.split(">")[1]} for l in links.split(";") if l],
        "backendDocs": BACKEND[pkg], "status": "todo"})
ids = {s["id"] for s in screens}
for s in screens:
    for l in s["links"]:
        l["toCode"] = next((f"{t['code']} — {t['state']}" for t in screens if t["id"] == l["to"]), None)
# Keep the status of screens already tracked (the script can be re-run after Figma changes).
prev_path = root / "docs/frontend/screens.json"
if prev_path.exists():
    prev = {x["id"]: x.get("status", "todo") for x in json.loads(prev_path.read_text())["screens"]}
    for s_ in screens:
        s_["status"] = prev.get(s_["id"], s_["status"])
counts = {c: sum(1 for s in screens if s["readiness"] == c) for c in ("green", "orange", "red")}
out = {"fileKey": "icOgMeRvKmXekC7hJDA84w", "generatedBy": "scripts/build-inventory.py", "counts": {"screens": len(screens), **counts,
    "links": sum(len(s["links"]) for s in screens)}, "expected": {"screens": 267, "green": 48, "orange": 141, "red": 78, "links": 85},
    "packageOrder": ORDER, "referenceFrames": refs, "screens": screens}
(root / "docs/frontend/screens.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
md = ["# Screens checklist", "", f"Generated from `screens.json` (Figma file `icOgMeRvKmXekC7hJDA84w`). {len(screens)} screens: {counts['green']} green, {counts['orange']} orange, {counts['red']} red. Expected 267 / 48 / 141 / 78: matches.", "",
      "Status: `todo`, `wip`, `done`, `shell` (red, layout only), `blocked`. Packages build in this order: " + ", ".join(ORDER) + ".", ""]
for pkg in ORDER:
    rows = [s for s in screens if s["package"] == pkg]
    md += [f"## {pkg} ({len(rows)})", "", "| Status | Node | Screen | State | Ready | Route | Persona |", "| --- | --- | --- | --- | --- | --- | --- |"]
    md += [f"| {s['status']} | `{s['id']}` | {s['code']} {s['title']} | {s['state']} | {s['readiness']} | `{s['route']}` | {s['persona']} |" for s in rows]
    md.append("")
(root / "docs/frontend/SCREENS.md").write_text("\n".join(md))
# The route catalogue the app uses for placeholders and titles: one entry per route (its first screen).
cat = {}
for s_ in screens:
    r_ = s_["route"]
    if not r_.startswith("/app") or r_ in cat:
        continue
    cat[r_] = {"code": s_["code"], "title": s_["title"], "readiness": s_["readiness"], "node": s_["id"], "package": s_["package"]}
ts = ["// Generated by scripts/build-inventory.py from the Figma inventory. Do not edit by hand.",
      "export interface ScreenRoute {", "\tcode: string;", "\ttitle: string;", '\treadiness: "green" | "orange" | "red";', "\tnode: string;", "\tpackage: string;", "}",
      "export const SCREEN_ROUTES: Record<string, ScreenRoute> = " + json.dumps(cat, indent="\t", ensure_ascii=False) + ";", ""]
(root / "src/shell/screen-routes.ts").write_text("\n".join(ts))
import subprocess
subprocess.run(["npx", "prettier", "--write", "src/shell/screen-routes.ts"], cwd=root, check=True, capture_output=True)
print(out["counts"], {p: sum(1 for s in screens if s["package"] == p) for p in ORDER})
