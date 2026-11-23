/** 别名一次可以填多个：中英文逗号、顿号、换行算分隔 */
export const ALIAS_SEPARATOR = /[,，、\n]+/;

/**
 * 别名只填品牌名覆盖不到的写法：中文名、本地语言名、缩写、常见拼错。
 * 含品牌名的写法（如 Bewinch G3）用品牌名就能识别，不必再加。
 */
export function containsBrandName(alias: string, brandName: string): boolean {
  const name = brandName.trim().toLowerCase();
  return Boolean(name) && alias.trim().toLowerCase().includes(name);
}

/** 把一段输入拆成别名：去空白、去空项、忽略大小写去重，排除已有名称和含品牌名的写法 */
export function splitAliases(text: string, brandName: string, existing: string[] = []) {
  const seen = new Set(existing.map((item) => item.trim().toLowerCase()).filter(Boolean));
  const aliases: string[] = [];
  let duplicate = 0;
  let redundant = 0;
  for (const raw of text.split(ALIAS_SEPARATOR)) {
    const value = raw.trim();
    const key = value.toLowerCase();
    if (!value) continue;
    if (containsBrandName(value, brandName)) {
      redundant += 1;
      continue;
    }
    if (seen.has(key)) {
      duplicate += 1;
      continue;
    }
    seen.add(key);
    aliases.push(value);
  }
  return { aliases, duplicate, redundant };
}
