type Scalar = string | number | boolean | undefined;
type Evaluated = Scalar | { amount: number; tier: string };
type Token = { type: "literal"; value: string | number } | { type: "identifier" | "operator" | "end"; value: string };
type Expression =
  | { kind: "literal"; value: Scalar }
  | { kind: "variable"; name: string }
  | { kind: "call"; name: string; args: Expression[] }
  | { kind: "unary"; operator: string; value: Expression }
  | { kind: "binary"; operator: string; left: Expression; right: Expression }
  | { kind: "conditional"; condition: Expression; yes: Expression; no: Expression };
export interface BillingPreview { billing_expression?: unknown; tokens?: unknown; request?: unknown; }
/**
 * Local implementation of the contract visible in source/parts/330-Jte.js,
 * lines 328–386. The captured client defines the variables, MTok units,
 * conditional/tier example and cost/tier DTO; the private target evaluator
 * was not accessible with the supplied vendor principal.
 *
 * This parser implements that observed language subset without executing JS.
 * Grammar limits, default-zero tokens and request-prefix aliases are local
 * implementation choices rather than recovered private server logic.
 */
const TOKEN_NAMES = new Set(["p", "c", "cr", "cc", "cc1h", "len"]);
const REQUEST_NAMES = new Set(["speed", "service_tier", "stream", "output_config.effort", "thinking.type"]);
const PRECEDENCE = new Map([["||", 1], ["&&", 2], ["==", 3], ["!=", 3], ["===", 3], ["!==", 3],
  ["<", 4], ["<=", 4], [">", 4], [">=", 4], ["+", 5], ["-", 5], ["*", 6], ["/", 6]]);
const MAX_DEPTH = 64;

export class BillingExpressionError extends Error {
  readonly status = 400;
  readonly code: string;
  constructor(message: string, code = "invalid_billing_expression") {
    super(message);
    this.name = "BillingExpressionError";
    this.code = code;
  }
}

function invalid(message: string, code?: string): never { throw new BillingExpressionError(message, code); }
function number(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid("Expression must produce finite numeric values");
  return value;
}

function lex(source: string): Token[] {
  const tokens: Token[] = [];
  let offset = 0;
  while (offset < source.length) {
    if (/\s/.test(source[offset] ?? "")) { offset++; continue; }
    const start = offset;
    const rest = source.slice(offset);
    const numeric = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numeric) {
      tokens.push({ type: "literal", value: number(Number(numeric[0])) });
      offset += numeric[0].length;
    } else if (source[offset] === '"' || source[offset] === "'") {
      const quote = source[offset++];
      let value = "", closed = false;
      while (offset < source.length) {
        let char = source[offset++] ?? "";
        if (char === quote) { closed = true; break; }
        if (char.charCodeAt(0) < 32) invalid(`Unescaped control character at ${offset - 1}`);
        if (char === "\\") {
          char = source[offset++] ?? "";
          const escapes: Record<string, string> = { '"': '"', "'": "'", "\\": "\\", "/": "/", n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" };
          if (char === "u") {
            const hex = source.slice(offset, offset + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) invalid(`Invalid string escape at ${offset}`);
            value += String.fromCharCode(parseInt(hex, 16));
            offset += 4;
          } else if (Object.hasOwn(escapes, char)) value += escapes[char] ?? "";
          else invalid(`Invalid string escape at ${offset - 1}`);
        } else value += char;
      }
      if (!closed) invalid(`Unterminated string at ${start}`);
      tokens.push({ type: "literal", value });
    } else {
      const identifier = rest.match(/^[A-Za-z_][A-Za-z_0-9]*(?:\.[A-Za-z_][A-Za-z_0-9]*)*/);
      if (identifier) {
        tokens.push({ type: "identifier", value: identifier[0] });
        offset += identifier[0].length;
      } else {
        const operator = rest.match(/^(?:===|!==|<=|>=|==|!=|&&|\|\||[+*/<>()?,:!\-])/);
        if (!operator) invalid(`Unsupported character at ${offset}`);
        tokens.push({ type: "operator", value: operator[0] });
        offset += operator[0].length;
      }
    }
    if (tokens.length > 2048) invalid("Expression has too many tokens");
  }
  tokens.push({ type: "end", value: "<end>" });
  return tokens;
}

function parse(source: string): Expression {
  const tokens = lex(source);
  let cursor = 0;
  const peek = (): Token => tokens[cursor] ?? { type: "end", value: "<end>" };
  const accept = (value: string) => peek().type === "operator" && peek().value === value ? (cursor++, true) : false;
  const expect = (value: string) => { if (!accept(value)) invalid(`Expected ${value} at token ${cursor}`); };
  const depthCheck = (depth: number) => { if (depth > MAX_DEPTH) invalid("Expression nesting is too deep"); };

  function primary(depth: number): Expression {
    depthCheck(depth);
    const token = peek();
    if (token.type === "literal") { cursor++; return { kind: "literal", value: token.value }; }
    if (accept("(")) { const inner = conditional(depth + 1); expect(")"); return inner; }
    if (token.type !== "identifier") invalid(`Expected a value at token ${cursor}`);
    cursor++;
    if (["true", "false"].includes(token.value)) return { kind: "literal", value: token.value === "true" };
    if (accept("(")) {
      if (!["min", "max", "tier"].includes(token.value)) invalid(`Unsupported function: ${token.value}`);
      const args: Expression[] = [];
      if (!accept(")")) {
        do {
          args.push(conditional(depth + 1));
          if (args.length > 32) invalid("Function has too many arguments");
        } while (accept(","));
        expect(")");
      }
      if (token.value === "tier" ? args.length !== 2 : args.length === 0) invalid(`Invalid arguments for ${token.value}`);
      return { kind: "call", name: token.value, args };
    }
    const name = token.value.replace(/^request\./, "");
    if (!REQUEST_NAMES.has(name) && !(TOKEN_NAMES.has(name) && name === token.value)) invalid(`Unsupported variable: ${token.value}`);
    return { kind: "variable", name };
  }

  function unary(depth: number): Expression {
    depthCheck(depth);
    if (peek().type === "operator" && ["+", "-", "!"].includes(String(peek().value))) {
      return { kind: "unary", operator: String(tokens[cursor++]?.value), value: unary(depth + 1) };
    }
    return primary(depth + 1);
  }

  function binary(minimum: number, depth: number): Expression {
    depthCheck(depth);
    let left = unary(depth + 1);
    while (peek().type === "operator" && (PRECEDENCE.get(String(peek().value)) ?? 0) >= minimum) {
      const operator = String(tokens[cursor++]?.value);
      left = { kind: "binary", operator, left, right: binary((PRECEDENCE.get(operator) ?? 0) + 1, depth + 1) };
    }
    return left;
  }

  function conditional(depth: number): Expression {
    depthCheck(depth);
    const condition = binary(1, depth + 1);
    if (!accept("?")) return condition;
    const yes = conditional(depth + 1);
    expect(":");
    return { kind: "conditional", condition, yes, no: conditional(depth + 1) };
  }
  const ast = conditional(0);
  if (peek().type !== "end") invalid(`Unexpected token at ${cursor}`);
  return ast;
}

function ownValue(object: unknown, path: string): unknown {
  let value = object;
  for (const key of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, key)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

function variables(input: BillingPreview): Record<string, Scalar> {
  const tokens = (input.tokens ?? {}) as Record<string, unknown>;
  if (!tokens || typeof tokens !== "object" || Array.isArray(tokens)) invalid("tokens must be an object", "invalid_tokens");
  const values: Record<string, Scalar> = Object.create(null) as Record<string, Scalar>;
  for (const name of TOKEN_NAMES) {
    const value = Object.hasOwn(tokens, name) ? tokens[name] : 0;
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) invalid(`Invalid token count: ${name}`, "invalid_tokens");
    values[name] = value;
  }
  if (!Object.hasOwn(tokens, "len")) {
    values.len = number(values.p) + number(values.cr) + number(values.cc) + number(values.cc1h);
    if (!Number.isSafeInteger(values.len)) invalid("Invalid token count: len", "invalid_tokens");
  }
  const request = input.request ?? {};
  if (typeof request !== "object" || Array.isArray(request)) invalid("request must be an object", "invalid_billing_request");
  for (const name of REQUEST_NAMES) {
    const value = ownValue(request, name);
    if (value !== undefined && typeof value !== "string" && typeof value !== "boolean" && !(typeof value === "number" && Number.isFinite(value))) {
      invalid(`Invalid request parameter: ${name}`, "invalid_billing_request");
    }
    values[name] = value as Scalar;
  }
  return values;
}

function evaluate(ast: Expression, values: Record<string, Scalar>): Evaluated {
  let budget = 2048;
  function visit(node: Expression, depth = 0): Evaluated {
    if (--budget < 0 || depth > MAX_DEPTH) invalid("Expression is too complex");
    const next = (child: Expression): Evaluated => visit(child, depth + 1);
    if (node.kind === "literal") return node.value;
    if (node.kind === "variable") return values[node.name];
    if (node.kind === "conditional") return next(node.condition) ? next(node.yes) : next(node.no);
    if (node.kind === "unary") {
      const value = next(node.value);
      if (node.operator === "!") return !value;
      return node.operator === "-" ? -number(value) : number(value);
    }
    if (node.kind === "call") {
      const args = node.args.map(next);
      if (node.name === "tier") {
        if (typeof args[0] !== "string" || !args[0] || args[0].length > 128) invalid("tier requires a nonempty label of at most 128 characters");
        return { amount: number(args[1]), tier: args[0] };
      }
      return number((node.name === "min" ? Math.min : Math.max)(...args.map(number)));
    }
    const left = next(node.left);
    if (node.operator === "&&") return left ? next(node.right) : left;
    if (node.operator === "||") return left ? left : next(node.right);
    const right = next(node.right);
    switch (node.operator) {
      case "==": case "===": return left === right;
      case "!=": case "!==": return left !== right;
      case "<": case "<=": case ">": case ">=": {
        if (typeof left !== typeof right || !["number", "string"].includes(typeof left)) invalid("Comparison requires matching numeric or string operands");
        if (node.operator === "<") return (left as number) < (right as number);
        if (node.operator === "<=") return (left as number) <= (right as number);
        if (node.operator === ">") return (left as number) > (right as number);
        return (left as number) >= (right as number);
      }
      case "+": return number(number(left) + number(right));
      case "-": return number(number(left) - number(right));
      case "*": return number(number(left) * number(right));
      case "/":
        if (number(right) === 0) invalid("Division by zero");
        return number(number(left) / number(right));
      default: invalid("Unsupported operator");
    }
  }
  return visit(ast);
}

export function previewBillingExpression(input: BillingPreview = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) invalid("Expected a preview object");
  const expression = input.billing_expression;
  if (typeof expression !== "string" || expression.length > 4096 || !expression.trim().startsWith("v1:")) {
    invalid("billing_expression must start with v1: and contain at most 4096 characters");
  }
  const result = evaluate(parse(expression.trim().slice(3)), variables(input));
  const amount = number(result && typeof result === "object" ? result.amount : result);
  if (amount < 0) invalid("Billing cost must not be negative");
  return { cost: amount === 0 ? 0 : amount / 1_000_000, tier: typeof result === "object" ? result.tier : null };
}

/** The client requests the latest 100 rows and renders these persisted failures. */
export function recentBillingFailures<T extends { deleted_at?: unknown; created_at: string }>(rows: T[] = []) {
  return rows.map((row, index) => ({ row, index }))
    .filter(({ row }) => !row.deleted_at)
    .sort((a, b) => (Date.parse(b.row.created_at) || 0) - (Date.parse(a.row.created_at) || 0) || b.index - a.index)
    .slice(0, 100).map(({ row }) => row);
}
