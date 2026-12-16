"""Fail CI for incomplete coverage, skipped cases or unsuccessful assertions."""
import json
import os
from pathlib import Path
from xml.etree import ElementTree

QA = Path(__file__).resolve().parent
cases = json.loads((QA / "cases.json").read_text(encoding="utf8"))
expected = [f"TC{i:03d}" for i in range(1, 70)]
if [c["id"] for c in cases] != expected:
    raise SystemExit("Danh sách phải có đủ TC001–TC069, mỗi mã đúng một lần.")
results = {}
for test in ElementTree.parse(QA / "results.xml").iter("testcase"):
    name = test.attrib["name"]
    case_id = name.split()[0]
    if case_id not in expected or case_id in results:
        raise SystemExit(f"Mã không hợp lệ hoặc trùng: {name}")
    row = cases[expected.index(case_id)]
    if name != " ".join(row[k] for k in ("id", "uc", "channel", "title")):
        raise SystemExit(f"Sai tên ca: {name}")
    if test.find("skipped") is not None:
        result = "SKIP"
    elif test.find("failure") is not None or test.find("error") is not None:
        result = "FAIL"
    else:
        result = "PASS"
    results[case_id] = result

passed = list(results.values()).count("PASS")
lines = [f"## TROHN · {passed}/69 ca đạt", ""]
for channel, total in (("API", 57), ("UI", 12)):
    ids = [c["id"] for c in cases if c["channel"] == channel]
    if len(ids) != total:
        raise SystemExit(f"Sai số ca {channel}")
    lines.append(f"- {channel} đạt {sum(results.get(i) == 'PASS' for i in ids)}/{total}")
lines.extend(["", "| Mã | UC | Kênh | Tình huống | Kết quả |", "|---|---|---|---|---|"])
for c in cases:
    outcome = results.get(c["id"], "MISSING")
    lines.append(f"| {c['id']} | {c['uc']} | {c['channel']} | {c['title']} | {outcome} |")
report = "\n".join(lines) + "\n"
(QA / "summary.md").write_text(report, encoding="utf8")
if os.getenv("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf8") as output:
        output.write(report)
print("\n".join(lines[:4]))
raise SystemExit(0 if passed == 69 else 1)
