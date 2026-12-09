// Turns plain CSS into the object the shadcn registry takes in an item's `css`:
// { "<selector>": { "<prop>": "<value>" }, "@media (...)": { "<selector>": {...} } }.
// shortcut: handwritten, no CSS parser dependency; handles rules, nested at-rule blocks,
// declarations and statement at-rules (`@import x;`), not CSS nesting inside a rule.

type CssObject = { [key: string]: string | CssObject };

// Drops /* */ comments, leaving the ones inside strings alone.
function stripCssComments(css: string): string {
  let out = "";
  let quote = "";
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (quote) {
      out += char;
      if (char === "\\") out += css[++i] ?? "";
      else if (char === quote) quote = "";
    } else if (char === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end < 0) throw new Error("Unterminated CSS comment");
      i = end + 1;
    } else {
      if (char === '"' || char === "'") quote = char;
      out += char;
    }
  }
  return out;
}

function merge(target: CssObject, key: string, value: string | CssObject) {
  const current = target[key];
  if (typeof current === "object" && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) merge(current, k, v);
  } else {
    target[key] = value;
  }
}

export function cssToRegistryObject(css: string): Record<string, unknown> {
  const source = stripCssComments(css);
  let pos = 0;

  // Reads up to the next top-level `{`, `;` or `}` (quotes and parentheses are opaque).
  function readUntilDelimiter(): { text: string; delimiter: string } {
    let text = "";
    let quote = "";
    let depth = 0;
    while (pos < source.length) {
      const char = source[pos];
      if (quote) {
        text += char;
        if (char === "\\") text += source[++pos] ?? "";
        else if (char === quote) quote = "";
      } else if (char === '"' || char === "'") {
        quote = char;
        text += char;
      } else if (char === "(") {
        depth++;
        text += char;
      } else if (char === ")") {
        depth--;
        text += char;
      } else if (depth === 0 && (char === "{" || char === ";" || char === "}")) {
        return { text: text.trim(), delimiter: char };
      } else {
        text += char;
      }
      pos++;
    }
    return { text: text.trim(), delimiter: "" };
  }

  function parseBlock(nested: boolean): CssObject {
    const result: CssObject = {};
    while (true) {
      const { text, delimiter } = readUntilDelimiter();
      pos++;
      if (delimiter === "{") {
        if (!text) throw new Error("CSS block without a selector");
        merge(result, text, parseBlock(true));
      } else if (delimiter === "}") {
        if (!nested) throw new Error("Unbalanced CSS: unexpected }");
        if (text) addStatement(result, text);
        return result;
      } else if (delimiter === ";") {
        if (text) addStatement(result, text);
      } else {
        if (nested) throw new Error("Unbalanced CSS: missing }");
        if (text) addStatement(result, text);
        return result;
      }
    }
  }

  function addStatement(target: CssObject, statement: string) {
    if (statement.startsWith("@")) {
      const space = statement.search(/\s/);
      merge(target, space < 0 ? statement : statement.slice(0, space), statement.slice(space + 1));
      return;
    }
    const colon = statement.indexOf(":");
    if (colon < 0) throw new Error(`Invalid CSS declaration: ${statement}`);
    merge(target, statement.slice(0, colon).trim(), statement.slice(colon + 1).trim());
  }

  return parseBlock(false);
}
