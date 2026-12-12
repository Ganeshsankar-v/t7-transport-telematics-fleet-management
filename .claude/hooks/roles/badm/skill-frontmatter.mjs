// Base hygiene: a skill loads only with valid frontmatter whose name matches its folder.
export default function check(ctx) {
  const m = /^\.claude\/skills\/([^/]+)\/SKILL\.md$/i.exec(ctx.rel || '');
  if (!m) return null;
  const text = ctx.readFile(ctx.rel);
  if (text == null) return null;
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const problems = [];
  if (!fm) problems.push('no frontmatter block (--- ... ---) at the top');
  else {
    const name = /^name:\s*(.+)$/m.exec(fm[1])?.[1].trim().replace(/^['"]|['"]$/g, '');
    if (!name) problems.push('frontmatter has no "name:"');
    else if (name !== m[1]) problems.push(`name "${name}" does not match the folder "${m[1]}"`);
    if (!/^description:\s*\S/m.test(fm[1])) problems.push('frontmatter has no "description:"');
  }
  return problems.length ? { block: `${ctx.rel}: ${problems.join('; ')}` } : null;
}
