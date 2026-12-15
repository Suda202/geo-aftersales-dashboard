#!/usr/bin/env python3
"""Join the legacy sentiment labels to the dashboard's published answer snapshot."""
import argparse
from html import unescape
import json
import re
from pathlib import Path

PLATFORMS = {"chatgpt": "ChatGPT", "gemini": "Gemini", "perplexity": "Perplexity", "overview": "AIO"}


def normalized_text(text: str) -> str:
    return re.sub(r"[^\w]+", "", unescape(re.sub(r"<[^>]+>", "", text)).casefold())


def build(report: Path, chats_path: Path) -> dict:
    details = json.loads((report / "report-data.json").read_text())["details"]
    sentences = json.loads((report / "sentiment-claims/Bewinch.json").read_text())
    grouped = json.loads((report / "sentiment-claims/Bewinch-claims.json").read_text())
    records = json.loads(chats_path.read_text())
    chats = {f"{row['regionCode']}|{row['platform']}|{row['idx']}": row for row in records}
    if len(chats) != len(records) or chats.keys() != details.keys():
        raise ValueError("Dashboard and source report must contain the same unique answer keys")
    result = {}
    for polarity in ("positive", "negative"):
        for group in grouped[polarity]:
            occurrences = {}
            for index in group["indices"]:
                sentence = sentences[polarity][index]
                qid = sentence["question_id"]
                key = f"{sentence['region']}|{PLATFORMS[sentence['platform']]}|{qid}"
                chat = chats[key]
                quote = sentence["sentence"]
                normalized_quote = normalized_text(quote)
                if not normalized_quote or normalized_quote not in normalized_text(chat["answerHtml"]):
                    quote = ""
                if key in occurrences and (occurrences[key]["quote"] or not quote):
                    continue
                occurrences[key] = dict(
                    qid=qid, platform=chat["platform"], region=chat["region"],
                    prompt=chat["promptZh"] or chat["promptEn"], quote=quote,
                    sources=[{k: source.get(k, "") for k in ("url", "host", "title")}
                             for source in chat["citations"] if source.get("url") and source.get("host")],
                )
            result[group["label"]] = list(occurrences.values())
    return {"answerCount": len(chats), "claims": result}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", required=True, type=Path)
    parser.add_argument("--chats", type=Path, default=Path("public/data/bewinch-chats.json"))
    parser.add_argument("--out", type=Path, default=Path("features/overview/data/bewinch-claim-evidence.json"))
    args = parser.parse_args()
    data = build(args.report, args.chats)
    args.out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
