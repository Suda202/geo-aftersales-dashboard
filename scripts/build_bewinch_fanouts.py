"""从 Bewinch 售后 ChatGPT 采集里抽出查询扩展（query fan-out），供看板「查询扩展」tab 使用。

数据源：10-售前诊断报告/评测数据/Bewinch/售后/bewinch-sg-my-gpt-20260923-175100
  - config.json 的 queries：33 条售后监测问题（原文）
  - raw/<MY|SG>/scraper.chatgpt/qNN-rMM.json 的 task_result.search_model_queries.queries
只有 ChatGPT 返回这个字段；每次执行（一个文件）算一次 execution。

输出 public/data/bewinch-fanouts.json：
  [{qid, en, zh, topic, executions, queryCount, avgPerExecution, queries:[{text, count, regions}]}]
queryCount = 去重后的查询数；avgPerExecution = 每次执行平均生成的查询条数（不去重）。
子查询中文译文读 scripts/data/bewinch-fanout-zh.json（英文原文 → 中文），没有译文的子查询不带 zh。
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SRC = ROOT / "10-售前诊断报告/评测数据/Bewinch/售后/bewinch-sg-my-gpt-20260923-175100"
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "public/data/bewinch-fanouts.json"
DEFAULT_ZH = Path(__file__).resolve().parent / "data/bewinch-fanout-zh.json"
REGION_LABEL = {"MY": "马来西亚", "SG": "新加坡"}


def file_queries(path: Path) -> list[str] | None:
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("status") != "success":
        return None
    smq = (data.get("task_result") or {}).get("search_model_queries") or {}
    queries = smq.get("queries") if isinstance(smq, dict) else None
    return [q.strip() for q in queries or [] if isinstance(q, str) and q.strip()]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--zh", type=Path, default=DEFAULT_ZH)
    args = parser.parse_args()
    zh: dict[str, str] = json.loads(args.zh.read_text(encoding="utf-8")) if args.zh.exists() else {}

    config = json.loads((args.src / "config.json").read_text(encoding="utf-8"))
    questions = {int(q["query_id"]): q for q in config["queries"]}

    executions: dict[int, int] = defaultdict(int)
    total_queries: dict[int, int] = defaultdict(int)
    counts: dict[int, Counter] = defaultdict(Counter)
    regions: dict[int, dict[str, set[str]]] = defaultdict(lambda: defaultdict(set))

    for region in ("MY", "SG"):
        for path in sorted((args.src / "raw" / region / "scraper.chatgpt").glob("q*-r*.json")):
            match = re.match(r"q(\d+)-r\d+\.json$", path.name)
            if not match:
                continue
            qid = int(match.group(1))
            queries = file_queries(path)
            if queries is None:
                continue
            executions[qid] += 1
            total_queries[qid] += len(queries)
            for text in queries:
                counts[qid][text] += 1
                regions[qid][text].add(REGION_LABEL[region])

    rows = []
    for qid in sorted(executions):
        q = questions.get(qid, {})
        rows.append(
            {
                "qid": qid,
                "en": q.get("query", ""),
                "zh": q.get("question_zh", ""),
                "topic": q.get("topic", ""),
                "executions": executions[qid],
                "queryCount": len(counts[qid]),
                "avgPerExecution": round(total_queries[qid] / executions[qid], 1) if executions[qid] else 0,
                "queries": [
                    {"text": text, **({"zh": zh[text]} if zh.get(text) else {}), "count": n, "regions": sorted(regions[qid][text])}
                    for text, n in counts[qid].most_common()
                ],
            }
        )
    rows.sort(key=lambda r: r["queryCount"], reverse=True)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"写出 {len(rows)} 个监测问题 / {sum(r['executions'] for r in rows)} 次执行 → {args.out}")


if __name__ == "__main__":
    main()
