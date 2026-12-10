#!/usr/bin/env python3
"""Resolve git conflict blocks in append-only files by keeping both sides (ours first), dropping exact duplicate lines."""
import re, sys
from pathlib import Path
for name in sys.argv[1:]:
    p = Path(name); text = p.read_text()
    def keep_both(m):
        ours, theirs = m.group(1).splitlines(True), m.group(2).splitlines(True)
        return "".join(ours + [l for l in theirs if l not in ours])
    text, n = re.subn(r"<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n", keep_both, text, flags=re.S)
    p.write_text(text); print(name, n, "blocks")
