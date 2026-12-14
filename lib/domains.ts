/** Accept hostnames and HTTP(S) URLs; keep distinct subdomains. */
export function parseDomains(input: string) {
  const domains = new Set<string>();
  const invalid: string[] = [];

  for (const token of input.split(/[\s,，、;；]+/u).filter(Boolean)) {
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(token) ? token : `https://${token}`);
      const host = url.hostname.replace(/\.$/, "");
      if (!/^https?:$/.test(url.protocol) || url.username || url.password || host.length > 253 || !host.includes(".") || !host.split(".").every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)) || /^\d+(?:\.\d+){3}$/.test(host)) {
        invalid.push(token);
      } else {
        domains.add(host);
      }
    } catch {
      invalid.push(token);
    }
  }

  return { domains: [...domains], invalid };
}
