"""Validate the design inventory without requiring application dependencies."""

import os
import re
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent


def read(path):
    return path.read_text(encoding="utf-8-sig")


def main():
    matrix = read(ROOT / "coverage.md")
    expected = {
        f"{prefix}-{n:02}"
        for prefix, count in (("FR", 94), ("NFR", 12), ("DR", 5), ("UC", 44))
        for n in range(1, count + 1)
    }
    rows = [line for line in matrix.splitlines() if line.startswith(("| UC-", "| FR-", "| NFR-", "| DR-"))]
    found = {line.split("|")[1].strip() for line in rows}
    assert found == expected and len(rows) == len(expected), found ^ expected
    cases = set()
    for row in rows:
        ref = row.split("|")[1].strip()
        targets = re.findall(r"\[(TC-[A-Z]+)\]\(([^)#]+)#([^)]+)\)", row)
        assert targets, ref
        for case, path, anchor in targets:
            assert anchor == case.lower(), case
            section = read(ROOT / path).split(f"\n## {case}\n", 1)[1].split("\n## ")[0]
            assert ref in section and "Expected results" in section, (case, ref)
            cases.add(case)

    for directory, subdirs, files in os.walk(ROOT):
        subdirs[:] = [name for name in subdirs if name != "node_modules"]
        for name in files:
            if not name.endswith(".md"):
                continue
            path = Path(directory) / name
            for link in re.findall(r"\]\(([^)]+)\)", read(path)):
                if "://" not in link and not link.startswith("#"):
                    assert (path.parent / unquote(link.split("#")[0])).exists(), (path, link)

    acceptance = re.findall(r"^## (TC-[A-Z]+-\d+)$", read(ROOT / "acceptance.md"), re.M)
    assert len(acceptance) == len(set(acceptance)) == 24
    ui = ROOT / "frontend/uiux"
    checks = [line.split("|")[1].strip() for path in ui.glob("*/MK-*.md")
              for line in read(path).splitlines() if line.startswith("| MK-")]
    assert len(checks) == len(set(checks)) == 57
    assert len(list(ui.glob("flows/*/TC-*.md"))) == 18
    assert len(list((ROOT / "security/rbac-matrix").glob("RBAC-*.md"))) == 7
    print(f"Verified {len(rows)} mappings, {len(cases)} scenarios, acceptance, UI, RBAC and local links.")


if __name__ == "__main__":
    main()
