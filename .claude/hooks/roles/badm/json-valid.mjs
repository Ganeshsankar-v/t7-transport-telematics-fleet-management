// Base hygiene: a broken settings.json or manifest breaks every project that syncs it.
const JSON_FILES = [/^\.claude\/settings(\.local)?\.json$/i, /^\.pod\/[^/]+\.json$/i, /^\.mcp\.json$/i];

export default function check(ctx) {
  if (!JSON_FILES.some((re) => re.test(ctx.rel || ''))) return null;
  const text = ctx.readFile(ctx.rel);
  if (text == null) return null;
  try {
    JSON.parse(text);
    return null;
  } catch (err) {
    return { block: `${ctx.rel} is not valid JSON: ${err.message}` };
  }
}
