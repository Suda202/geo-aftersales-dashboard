"""品牌页的「待归类名称」与「建议品牌」备用数据 → public/data/bewinch-brand-settings.json。

- lexicon：品牌词表里全部品牌的别名与域名（采纳建议品牌时用来补全识别名、别名、域名）。
- unmapped：词表里标为 uncertain 的名称（指标不计入），附出现的回答数、中文归类和建议动作（map 归到已有品牌 / add 设为品牌 / review 待核实 / ignore 忽略）。
  归类与建议是按词表里写的原因人工归纳的，前端只作为建议，由用户决定。

出现的回答数：回答正文或引用（标题、URL）里出现该名称的回答条数，区分大小写、按整词匹配；
只出现在引用域名里的名称（如 BOS → bos-water.com）同时按域名匹配。

用法：python3 scripts/build_bewinch_brand_settings.py
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[0]
LEXICON = REPO / ".agents/skills/geo-presales-report-builder/assets/brand_lexicon.water-purifier-sea.json"
CHATS = ROOT / "public/data/bewinch-chats.json"
OUT = ROOT / "public/data/bewinch-brand-settings.json"

# 名称 → (归类, 建议动作, 建议归到的品牌)；依据词表 uncertain[].reason
CLASSIFY = {
    "Snaptec": ("只出现在引用来源，疑似经销商", "ignore", None),
    "Delcol": ("只出现在引用来源，疑似经销商", "ignore", None),
    "HisoAir": ("只出现在引用来源，内容站或零售商", "ignore", None),
    "ZACHVO": ("只出现在引用来源", "ignore", None),
    "BOS": ("只出现在引用域名", "ignore", None),
    "Sharp": ("只出现在引用域名，非台式净饮机竞品", "ignore", None),
    "Slevoo": ("电商平台商品，非制造商品牌", "ignore", None),
    "NEESMOCO": ("电商平台商品，非制造商品牌", "ignore", None),
    "FuturLiving": ("本地经销商，非制造商品牌", "ignore", None),
    "Dyson": ("品类不符：只以空气净化器出现", "ignore", None),
    "Winix": ("品类不符：只以空气净化器出现", "ignore", None),
    "Honeywell": ("品类不符：只以空气净化器出现", "ignore", None),
    "IQAir": ("品类不符：只以空气净化器出现", "ignore", None),
    "Smartmi": ("品类不符：只以空气净化器出现", "ignore", None),
    "Intact": ("品类不符：户外全屋过滤", "ignore", None),
    "TOKIT": ("品类不符：厨房小家电", "ignore", None),
    "A.O. Smith": ("品类不符：厨下式 RO", "ignore", None),
    "Aquaguard": ("非本市场：只在印度相关段落出现", "ignore", None),
    "Pureit": ("非本市场：只在印度相关段落出现", "ignore", None),
    "Havells": ("非本市场：只在印度相关段落出现", "ignore", None),
    # 词表写「只出现一次」，但这批回答里 Ninja HydraSense 作为台式净水器出现在多条回答
    "Ninja": ("台式净水品牌（Ninja HydraSense），词表当时判为证据不足", "add", None),
    "BLACK+DECKER": ("证据不足：只提到一次", "review", None),
    "Corff": ("证据不足：只出现在抓取的对比片段", "review", None),
    "Epic Pure": ("归属不明：可能是 Epic Water Filters 的产品线", "review", None),
    "Coral": ("归属不明：既是 Brondell 滤芯系列名，也是新加坡品牌 Coral Pure Natural", "review", None),
    "Liv": ("归属不明：产品线名称，看不出属于哪个品牌", "review", None),
    "Lexy Electric": ("Bewinch 的母公司", "map", "Bewinch"),
}


def plain(html: str) -> str:
    return re.sub(r"<[^>]+>", " ", html or "")


def main() -> None:
    lexicon = json.loads(LEXICON.read_text(encoding="utf-8"))
    chats = json.loads(CHATS.read_text(encoding="utf-8"))

    texts = []
    for row in chats:
        cites = " ".join(f"{c.get('title') or ''} {c.get('url') or ''}" for c in row.get("citations") or [])
        texts.append(plain(row.get("answerHtml")) + " " + cites)

    unmapped = []
    for item in lexicon.get("uncertain") or []:
        name = item["name"]
        if name not in CLASSIFY:
            raise SystemExit(f"新的待归类名称没有归类：{name}")
        pattern = re.compile(r"(?<![A-Za-z0-9])" + re.escape(name) + r"(?![A-Za-z0-9])")
        # 域名只认「名称.」或「名称-xxx.」，避免 liv 命中 livingcare.com.sg
        domain = re.compile(r"(?<![a-z0-9])" + re.escape(name.lower()) + r"(?:-[a-z0-9]+)*\.[a-z]")
        answers = sum(1 for t in texts if pattern.search(t) or domain.search(t))
        label, action, target = CLASSIFY[name]
        unmapped.append({"name": name, "answers": answers, "label": label, "suggest": action,
                         "suggestTo": target, "reason": item.get("reason", "")})
    unmapped.sort(key=lambda u: (-u["answers"], u["name"]))

    brands = {
        b["name"]: {"aliases": b.get("aliases") or [b["name"]], "domains": b.get("domains") or []}
        for b in lexicon["brands"]
    }
    OUT.write_text(json.dumps({"lexicon": brands, "unmapped": unmapped}, ensure_ascii=False, separators=(",", ":")),
                   encoding="utf-8")
    print(f"词表 {len(brands)} 个品牌、待归类 {len(unmapped)} 个 → {OUT}")
    for u in unmapped[:8]:
        print(" ", u["name"], u["answers"], u["label"])


if __name__ == "__main__":
    main()
