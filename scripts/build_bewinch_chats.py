#!/usr/bin/env python3
"""重建「所有聊天」数据（含中英双语）。

源数据是 Bewinch 售前诊断报告里的 window.REPORT_DATA.details，
每个 (region|platform|qid) 一条记录，天然带 answer_html（英文原文）
和 answer_zh_html（中文译文）。

输出 ai-analyze3/public/data/bewinch-chats.json。

情感标签沿用上一版输出的口径，不在这里重算；其余字段全部从售前报告重建。
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SRC = (
    REPO_ROOT
    / "10-售前诊断报告/评测数据/Bewinch/2026-09-15-crawler-audit/report/Bewinch-售前诊断报告.html"
)
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "public/data/bewinch-chats.json"
DEFAULT_QUESTIONS_OUT = Path(__file__).resolve().parents[1] / "public/data/bewinch-questions.json"

REGION_ZH = {"MY": "马来西亚", "SG": "新加坡"}
PLATFORM_ACCENT = {
    "ChatGPT": "#10A37F",
    "Gemini": "#8E75FF",
    "Perplexity": "#10B981",
    "AIO": "#4285F4",
}


def load_report_data(path: Path) -> dict:
    html = path.read_text(encoding="utf-8")
    match = re.search(r"window\.REPORT_DATA=(\{.*?\});?\s*</script>", html, re.S)
    if not match:
        raise SystemExit(f"未在 {path} 里找到 window.REPORT_DATA")
    return json.loads(match.group(1))


def collected_stamp(
    collect_root: Path | None, platform_dirs: dict, region_code: str, platform: str, qid: str
) -> datetime | None:
    """原始采集文件没有时间字段，用文件 mtime 作为采集时刻的近似。"""
    if collect_root is None:
        return None
    sub = platform_dirs.get(platform)
    if not sub:
        return None
    path = collect_root / f"scraper.{sub}" / region_code / f"{qid}.json"
    if not path.exists():
        return None
    return datetime.fromtimestamp(path.stat().st_mtime)


def build_records(
    report: dict,
    previous_sentiment: dict[str, str | None],
    collect_root: Path | None = None,
) -> list[dict]:
    questions = {str(q["qid"]).zfill(4): q for q in report["meta"]["questions"]}
    platform_dirs = report["meta"].get("platform_dirs", {})
    records: list[dict] = []

    for key, entry in report["details"].items():
        region_code, platform, qid = key.split("|")
        question = questions.get(qid, {})

        brands = [
            {
                "name": (b.get("name") or "").replace("★", "").strip(),
                "domain": b.get("domain"),
                "rank": b.get("rank"),
                "target": bool(b.get("target")),
            }
            for b in entry.get("brands", [])
        ]
        target = next((b for b in brands if b["target"]), None)

        citations = [
            {
                "title": c.get("title") or c.get("url"),
                "url": c.get("url"),
                "host": c.get("host"),
            }
            for c in entry.get("citations", [])
        ]
        platform_citations = [
            {"url": c.get("url"), "host": c.get("host")}
            for c in entry.get("platform_citations", [])
        ]
        search_results = [r.get("url") for r in entry.get("search_results", []) if r.get("url")]

        sentiment_brands = []
        for sb in (entry.get("sentiment") or {}).get("brands", []):
            sentiment_brands.append(
                {
                    "brand": sb.get("brand"),
                    "pos": [
                        {"label": c.get("label"), "sentence": c.get("sentence")}
                        for c in sb.get("pos_claims", [])
                    ],
                    "neg": [
                        {"label": c.get("label"), "sentence": c.get("sentence")}
                        for c in sb.get("neg_claims", [])
                    ],
                }
            )

        stamp = collected_stamp(collect_root, platform_dirs, region_code, platform, qid)

        records.append(
            {
                "idx": qid,
                "collectedOn": stamp.strftime("%Y-%m-%d") if stamp else None,
                "collectedAt": stamp.strftime("%Y-%m-%d %H:%M") if stamp else None,
                "qid": question.get("qid"),
                "regionCode": region_code,
                "region": REGION_ZH.get(region_code, region_code),
                "platform": platform,
                "accent": PLATFORM_ACCENT.get(platform, "#6b7280"),
                "topic": question.get("topic"),
                "intent": question.get("intent"),
                "diagnosticIntent": question.get("diagnostic_intent"),
                "tag": question.get("tag"),
                "promptEn": question.get("en"),
                "promptZh": question.get("zh") or entry.get("question_zh"),
                "answerHtml": entry.get("answer_html") or "",
                "answerZhHtml": entry.get("answer_zh_html") or "",
                "brands": brands,
                "mentioned": target is not None,
                "rank": target["rank"] if target else None,
                "sentiment": previous_sentiment.get(f"{region_code}|{platform}|{qid}"),
                "sentimentBrands": sentiment_brands,
                "citations": citations,
                "platformCitations": platform_citations,
                "searchResults": search_results,
                "citationShare": entry.get("citation_share") or "—",
                "citationOccurrences": entry.get("citation_occurrences"),
            }
        )

    records.sort(key=lambda r: (r["qid"] or 0, r["regionCode"], r["platform"]))
    return records


def load_previous_sentiment(path: Path) -> dict[str, str | None]:
    """沿用上一版输出的情感标签，避免这次重建顺手改口径。"""
    if not path.exists():
        return {}
    try:
        old = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}
    reverse_region = {v: k for k, v in REGION_ZH.items()}
    out: dict[str, str | None] = {}
    for row in old:
        code = row.get("regionCode") or reverse_region.get(row.get("region"))
        if not code:
            continue
        out[f"{code}|{row.get('platform')}|{row.get('idx')}"] = row.get("sentiment")
    return out


def build_question_index(report: dict) -> dict:
    """问题级视图：问题清单 + 各切片下的指标。

    指标口径与售前报告附录「问题明细」一致，直接取
    slices[<region>|<platform>|<topic>].records，不在这里重算。
    """
    questions = [
        {
            "qid": q["qid"],
            "en": q.get("en"),
            "zh": q.get("zh"),
            "topic": q.get("topic"),
            "intent": q.get("intent"),
            "diagnosticIntent": q.get("diagnostic_intent"),
            "tag": q.get("tag"),
        }
        for q in report["meta"]["questions"]
    ]
    metrics: dict[str, dict] = {}
    for slice_key, payload in report["slices"].items():
        rows: dict[str, dict] = {}
        for row in payload.get("records", []):
            rows[str(row["qid"]).zfill(4)] = {
                "mentionRate": row.get("mention_rate"),
                "rank": row.get("rank"),
                "share": row.get("share"),
                "citationShare": row.get("citation_share"),
                "sentiment": row.get("sentiment"),
                "mentioned": row.get("mentioned"),
            }
        if rows:
            metrics[slice_key] = {"kpis": payload.get("kpis") or {}, "records": rows}
    return {"questions": questions, "metrics": metrics}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC, help="售前诊断报告 HTML")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="输出的 chats JSON")
    parser.add_argument(
        "--questions-out",
        type=Path,
        default=DEFAULT_QUESTIONS_OUT,
        help="输出的问题级 JSON（含切片指标）",
    )
    args = parser.parse_args()

    report = load_report_data(args.src)
    previous = load_previous_sentiment(args.out)
    source_collection = report["meta"].get("source_collection")
    collect_root = (REPO_ROOT / source_collection) if source_collection else None
    if collect_root is not None and not collect_root.exists():
        print(f"警告：找不到采集目录 {collect_root}，采集时间留空")
        collect_root = None
    records = build_records(report, previous, collect_root)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(records, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    with_zh = sum(1 for r in records if r["answerZhHtml"])
    print(f"写出 {len(records)} 条 → {args.out}")
    print(f"含中文译文 {with_zh} 条 / 含英文原文 {sum(1 for r in records if r['answerHtml'])} 条")
    print(f"沿用情感标签 {sum(1 for r in records if r['sentiment'])} 条")
    print(f"带回采集时间 {sum(1 for r in records if r['collectedOn'])} 条")

    index = build_question_index(report)
    args.questions_out.parent.mkdir(parents=True, exist_ok=True)
    args.questions_out.write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(f"写出 {len(index['questions'])} 个问题 / {len(index['metrics'])} 个切片 → {args.questions_out}")


if __name__ == "__main__":
    main()
