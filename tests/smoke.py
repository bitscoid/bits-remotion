#!/usr/bin/env python3
"""CI smoke test for bits-remotion: layout/audit checks, compile, gate fixtures."""
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FAIL = []


def check(cond, msg):
    if not cond:
        FAIL.append(msg)


def run(cmd, cwd=None, expect=0):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    check(r.returncode == expect, f"{' '.join(map(str, cmd))} (cwd {cwd}) -> {r.returncode}, expected {expect}\n{r.stdout[-500:]}\n{r.stderr[-500:]}")
    return r


skill = (ROOT / "SKILL.md").read_text()
check(re.search(r"^name:\s*bits-remotion\s*$", skill, re.M), "frontmatter name")
check(re.search(r"^description:", skill, re.M), "frontmatter description")
docs = "\n".join(p.read_text() for p in ROOT.rglob("*.md") if ".git" not in p.parts)
for sec in ("§9", "§10", "§11", "§12", "§13", "§14"):
    check(re.search(r"aturan-bersama\.md`?\s*" + sec, docs), f"missing shared pointer {sec}")
check("pembagian-aturan.md" in docs, "missing pembagian-aturan pointer")
check("kinetic typography" in docs.lower() and "default" in docs.lower(), "kinetic typography default missing")
check("opener-konsep" not in docs, "removed opener reference present")
for p in ROOT.rglob("*"):
    if not p.is_file() or ".git" in p.parts or "node_modules" in p.parts or p.suffix not in (".md", ".py", ".mjs", ".js", ".ts", ".tsx", ".json"):
        continue
    if p.name == "smoke.py":
        continue
    t = p.read_text(errors="ignore")
    for bad in ("/root/", "/Users/", "/tmp/opencode"):
        check(bad not in t, f"absolute path {bad} in {p.relative_to(ROOT)}")

for f in (".claude-plugin/plugin.json", ".claude-plugin/marketplace.json"):
    p = ROOT / f
    check(p.exists(), f"missing {f}")
    if p.exists():
        try:
            json.loads(p.read_text())
        except Exception as e:
            check(False, f"{f} invalid JSON: {e}")

pkg = json.loads((ROOT / "scaffold" / "package.json").read_text())
deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
for d in ("remotion", "@remotion/three", "@react-three/fiber", "three", "puppeteer-core", "esbuild"):
    check(d in deps, f"package.json missing dependency {d}")

for p in (ROOT / "scaffold" / "qc").glob("*.mjs"):
    run(["node", "--check", str(p)])
run(["bash", "-n", str(ROOT / "scaffold" / "scripts" / "setup-shared-browser.sh")])
run(["bash", "-n", str(ROOT / "scaffold" / "scripts" / "siapkan-publik.sh")])

for p in (ROOT / "scripts").glob("*.py"):
    run([sys.executable, "-m", "py_compile", str(p)])

with tempfile.TemporaryDirectory() as td:
    d = Path(td) / "scaffold"
    shutil.copytree(ROOT / "scaffold", d, ignore=shutil.ignore_patterns("node_modules", "public", "out", "work"))
    run(["node", "qc/three_gate.mjs"], cwd=d)
    run(["node", "qc/safe_band.mjs"], cwd=d)
    run(["node", "qc/type_gate.mjs"], cwd=d, expect=1)
    tp = d / "src" / "type-presets.ts"
    tp.write_text(tp.read_text().replace("export const TYPE_PRESET: PresetKey | '' = '';", "export const TYPE_PRESET: PresetKey | '' = 'playful-bold';"))
    run(["node", "qc/type_gate.mjs"], cwd=d)

if FAIL:
    print("FAIL:")
    for f in FAIL:
        print(" -", f)
    sys.exit(1)
print("bits-remotion smoke OK")
