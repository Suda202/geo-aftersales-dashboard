"""给监测问题详情的「品牌对比」补每条回答的品牌数据，写进 public/data/bewinch-questions.json 的 answerBrands。

口径与售前报告同源，不另写识别逻辑：
- 提及与提及位置：report-data.json 里「地区|平台|」切片的 records[].brands（指标引擎结果）。
  这种切片每题只有一条回答，所以就是单条回答的值。chats JSON 里的 brands 是展示用的，
  目标品牌被置顶为 #1，不能拿来算位置。
- 官网引用：用 geo-presales-report-builder 的 _citation_entries 解析原始采集（不去重），
  按各品牌官网域名匹配。脚本会先用目标品牌复算每条回答的引用份额，与报告逐条对账。

用法：python3 scripts/build_bewinch_question_brands.py
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
BUILDER = REPO_ROOT / ".agents/skills/geo-presales-report-builder/scripts"
DEFAULT_REPORT = REPO_ROOT / "10-售前诊断报告/评测数据/Bewinch/2026-09-15-crawler-audit/report/report-data.json"
DEFAULT_QUESTIONS = Path(__file__).resolve().parents[1] / "public/data/bewinch-questions.json"


def fmt_pct(part: int, total: int) -> str:
    return f"{part / total * 100:.1f}%"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report-data", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--questions", type=Path, default=DEFAULT_QUESTIONS)
    args = parser.parse_args()

    sys.path.insert(0, str(BUILDER))
    import build_report_data as builder
    from geo_presales_core.util import domain_matches

    report = json.loads(args.report_data.read_text(encoding="utf-8"))
    objects = report["meta"]["objects"]
    collect = REPO_ROOT / report["meta"]["source_collection"]
    platforms = builder.discover_platforms(collect)
    builder.configure_platforms(platforms)

    answers: dict[str, dict] = {}
    for key, payload in report["slices"].items():
        region, platform, topic = key.split("|")
        if not region or not platform or topic:
            continue
        for row in payload.get("records", []):
            answers[f"{region}|{platform}|{row['qid']:04d}"] = {
                "valid": row.get("mention_rate") not in (None, "—"),
                "mentions": {
                    b["name"]: b.get("average_rank")
                    for b in row.get("brands", [])
                    if b.get("mention_count")
                },
            }

    citations: dict[str, tuple[int, dict[str, int]]] = {}
    for platform_dir, label in platforms:
        for region in report["meta"]["regions"]:
            folder = collect / f"scraper.{platform_dir}" / region
            if not folder.is_dir():
                continue
            for path in sorted(folder.glob("*.json")):
                result = json.loads(path.read_text(encoding="utf-8")).get("task_result") or {}
                text = str(result.get(builder.ANSWER_FIELD.get(platform_dir, "result_text")) or "").strip()
                if not text:
                    continue
                entries = builder._citation_entries(platform_dir, result, text)
                hits = {}
                for obj in objects:
                    n = sum(
                        1
                        for c in entries
                        if c.get("domain_hint") and any(domain_matches(c["domain_hint"], d) for d in obj["domains"])
                    )
                    if n:
                        hits[obj["name"]] = n
                citations[f"{region}|{label}|{path.stem}"] = (len(entries), hits)

    # 对账：目标品牌的单条回答引用份额必须与报告抽屉一致
    target = next(o["name"] for o in objects if o["role"] == "target")
    checked = mismatched = 0
    for key, detail in report["details"].items():
        if key not in citations:
            continue
        total, hits = citations[key]
        expected = detail.get("citation_share")
        actual = fmt_pct(hits.get(target, 0), total) if total else "—"
        checked += 1
        if expected not in (None, "", "—") and expected != actual:
            mismatched += 1
            print(f"对不上 {key}: 报告 {expected} / 复算 {actual}")
    print(f"目标品牌引用份额对账 {checked} 条，不一致 {mismatched} 条")
    if mismatched:
        raise SystemExit("引用口径与报告不一致，未写入")

    out = {}
    for key, answer in answers.items():
        total, hits = citations.get(key, (0, {}))
        names = list(answer["mentions"]) + [n for n in hits if n not in answer["mentions"]]
        out[key] = {
            "valid": answer["valid"],
            "citations": total,
            "brands": [
                [name, round(answer["mentions"][name], 2) if answer["mentions"].get(name) else None, hits.get(name, 0)]
                for name in names
            ],
        }

    index = json.loads(args.questions.read_text(encoding="utf-8"))
    index["answerBrands"] = out
    index["brandDomains"] = {o["name"]: o["domains"][0] for o in objects if o.get("domains")}
    args.questions.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"写出 {len(out)} 条回答的品牌数据 → {args.questions}")


if __name__ == "__main__":
    main()
