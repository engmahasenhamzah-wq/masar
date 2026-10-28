export type GeoGebraPlan = {
  reason: string;
  commands: string[];
};

const MAX_COMMANDS = 8;
const MAX_COMMAND_LENGTH = 160;
const MAX_REASON_LENGTH = 500;

const FUNCTION_NAMES = new Set([
  "sqrt",
  "sin",
  "cos",
  "tan",
  "log",
  "ln",
  "abs",
  "exp",
]);

const NUMBER_PATTERN = "[+-]?(?:(?:\\d+(?:\\.\\d*)?)|(?:\\.\\d+))";
const POINT_PATTERN = new RegExp(
  `^([A-Z])=\\((${NUMBER_PATTERN}),(${NUMBER_PATTERN})\\)$`
);
const SHAPE_PATTERN = /^(Segment|Line|Circle|Polygon)\((.*)\)$/;
const FORBIDDEN_COMMAND_PATTERN =
  /^(?:Execute|RunScript|URL|SetValue)(?:\(|$)/i;
const FENCE_PATTERN =
  /```geogebra(?=[\s\r\n])[ \t]*(?:\r?\n)?([\s\S]*?)```[ \t]*(?:\r?\n)?/gi;

type Token = {
  kind: "number" | "name" | "operator" | "paren";
  value: string;
};

class ExpressionParser {
  private index = 0;
  readonly variables = new Set<string>();

  constructor(private readonly tokens: Token[]) {}

  parse(): boolean {
    if (!this.parseAdditive()) return false;
    return this.index === this.tokens.length;
  }

  private current(): Token | undefined {
    return this.tokens[this.index];
  }

  private take(value?: string): Token | undefined {
    const token = this.current();
    if (!token || (value !== undefined && token.value !== value))
      return undefined;
    this.index += 1;
    return token;
  }

  private parseAdditive(): boolean {
    if (!this.parseMultiplicative()) return false;
    while (this.current()?.value === "+" || this.current()?.value === "-") {
      this.index += 1;
      if (!this.parseMultiplicative()) return false;
    }
    return true;
  }

  private parseMultiplicative(): boolean {
    if (!this.parseUnary()) return false;
    while (this.current()?.value === "*" || this.current()?.value === "/") {
      this.index += 1;
      if (!this.parseUnary()) return false;
    }
    return true;
  }

  private parseUnary(): boolean {
    if (this.current()?.value === "+" || this.current()?.value === "-") {
      this.index += 1;
      return this.parseUnary();
    }
    return this.parsePower();
  }

  private parsePower(): boolean {
    if (!this.parsePrimary()) return false;
    if (this.take("^")) return this.parseUnary();
    return true;
  }

  private parsePrimary(): boolean {
    const token = this.current();
    if (!token) return false;

    if (token.kind === "number") {
      this.index += 1;
      return true;
    }

    if (token.kind === "name") {
      this.index += 1;
      if (token.value === "x" || token.value === "y") {
        this.variables.add(token.value);
        return true;
      }
      if (!FUNCTION_NAMES.has(token.value) || !this.take("(")) return false;
      if (!this.parseAdditive() || !this.take(")")) return false;
      return true;
    }

    if (this.take("(")) {
      if (!this.parseAdditive() || !this.take(")")) return false;
      return true;
    }

    return false;
  }
}

function tokenizeExpression(source: string): Token[] | null {
  if (!source) return null;
  const tokens: Token[] = [];
  let index = 0;

  while (index < source.length) {
    const character = source[index];
    if ((character >= "0" && character <= "9") || character === ".") {
      const start = index;
      let digits = 0;
      while (
        index < source.length &&
        source[index] >= "0" &&
        source[index] <= "9"
      ) {
        index += 1;
        digits += 1;
      }
      if (source[index] === ".") {
        index += 1;
        while (
          index < source.length &&
          source[index] >= "0" &&
          source[index] <= "9"
        ) {
          index += 1;
          digits += 1;
        }
      }
      if (digits === 0) return null;
      tokens.push({ kind: "number", value: source.slice(start, index) });
      continue;
    }

    if (/[A-Za-z]/.test(character)) {
      const start = index;
      while (index < source.length && /[A-Za-z]/.test(source[index]))
        index += 1;
      tokens.push({
        kind: "name",
        value: source.slice(start, index).toLowerCase(),
      });
      continue;
    }

    if ("+-*/^".includes(character)) {
      tokens.push({ kind: "operator", value: character });
      index += 1;
      continue;
    }
    if (character === "(") {
      tokens.push({ kind: "paren", value: character });
      index += 1;
      continue;
    }
    if (character === ")") {
      tokens.push({ kind: "paren", value: character });
      index += 1;
      continue;
    }
    return null;
  }

  return tokens;
}

function compactCommand(input: unknown): string | null {
  if (typeof input !== "string") return null;
  if (!input.trim() || input.length > MAX_COMMAND_LENGTH) return null;
  if (/[\r\n]/.test(input)) return null;
  if (!/^[\x20-\x7e]+$/.test(input)) return null;
  const compact = input.trim().replace(/ +/g, "");
  return compact.length > 0 && compact.length <= MAX_COMMAND_LENGTH
    ? compact
    : null;
}

function normalizeRelationCommand(input: unknown): string | null {
  const compact = compactCommand(input);
  if (!compact || !/^[A-Za-z0-9+\-*/^().=]+$/.test(compact)) return null;
  if (
    compact.includes(",") ||
    compact.indexOf("=") !== compact.lastIndexOf("=")
  ) {
    return null;
  }

  const equalIndex = compact.indexOf("=");
  if (equalIndex <= 0 || equalIndex === compact.length - 1) return null;
  const left = compact
    .slice(0, equalIndex)
    .replace(/[A-Za-z]+/g, name => name.toLowerCase());
  const right = compact
    .slice(equalIndex + 1)
    .replace(/[A-Za-z]+/g, name => name.toLowerCase());
  const leftTokens = tokenizeExpression(left);
  const rightTokens = tokenizeExpression(right);
  if (!leftTokens || !rightTokens) return null;

  const leftParser = new ExpressionParser(leftTokens);
  const rightParser = new ExpressionParser(rightTokens);
  if (!leftParser.parse() || !rightParser.parse()) return null;
  const variables = new Set([
    ...leftParser.variables,
    ...rightParser.variables,
  ]);
  if (variables.size === 0) return null;
  return `${left}=${right}`;
}

function parsePointCommand(command: string): { name: string } | null {
  const match = command.match(POINT_PATTERN);
  if (!match) return null;
  for (const coordinate of [match[2], match[3]]) {
    if (!Number.isFinite(Number(coordinate))) return null;
  }
  return { name: match[1] };
}

function validateShapeCommand(
  command: string,
  declaredPoints: ReadonlySet<string>
): string | null {
  const match = command.match(SHAPE_PATTERN);
  if (!match) return null;
  const kind = match[1];
  const argumentsList = match[2].split(",");
  if (argumentsList.some(argument => !argument)) return null;

  if (kind === "Segment" || kind === "Line") {
    if (argumentsList.length !== 2) return null;
    if (
      !argumentsList.every(
        argument => /^[A-Z]$/.test(argument) && declaredPoints.has(argument)
      )
    ) {
      return null;
    }
    if (argumentsList[0] === argumentsList[1]) return null;
    return `${kind}(${argumentsList.join(",")})`;
  }

  if (kind === "Circle") {
    if (argumentsList.length !== 2 || !/^[A-Z]$/.test(argumentsList[0]))
      return null;
    if (!declaredPoints.has(argumentsList[0])) return null;
    if (!new RegExp(`^${NUMBER_PATTERN}$`).test(argumentsList[1])) return null;
    if (!(Number(argumentsList[1]) > 0)) return null;
    return `Circle(${argumentsList.join(",")})`;
  }

  if (argumentsList.length < 3) return null;
  if (
    !argumentsList.every(
      argument => /^[A-Z]$/.test(argument) && declaredPoints.has(argument)
    )
  ) {
    return null;
  }
  if (new Set(argumentsList).size !== argumentsList.length) return null;
  return `Polygon(${argumentsList.join(",")})`;
}

function validateCommand(
  input: unknown,
  declaredPoints: ReadonlySet<string>
): { command: string; point?: string } | null {
  const command = compactCommand(input);
  if (!command || FORBIDDEN_COMMAND_PATTERN.test(command)) return null;

  const point = parsePointCommand(command);
  if (point) {
    if (declaredPoints.has(point.name)) return null;
    return { command, point: point.name };
  }

  const shape = validateShapeCommand(command, declaredPoints);
  if (shape) return { command: shape };
  if (SHAPE_PATTERN.test(command)) return null;

  const relation = normalizeRelationCommand(command);
  return relation ? { command: relation } : null;
}

export function validateGeoGebraPlan(value: unknown): GeoGebraPlan | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { reason?: unknown; commands?: unknown };
  if (typeof candidate.reason !== "string" || !candidate.reason.trim())
    return null;
  if (
    candidate.reason.length > MAX_REASON_LENGTH ||
    !Array.isArray(candidate.commands)
  )
    return null;
  if (
    candidate.commands.length === 0 ||
    candidate.commands.length > MAX_COMMANDS
  )
    return null;

  const declaredPoints = new Set<string>();
  const commands: string[] = [];
  for (const input of candidate.commands) {
    const validated = validateCommand(input, declaredPoints);
    if (!validated) return null;
    commands.push(validated.command);
    if (validated.point) declaredPoints.add(validated.point);
  }

  return { reason: candidate.reason.trim(), commands };
}

export function extractGeoGebraPlan(text: string): {
  reply: string;
  plan?: GeoGebraPlan;
} {
  if (typeof text !== "string") return { reply: "" };
  const matches = [...text.matchAll(FENCE_PATTERN)];
  let plan: GeoGebraPlan | undefined;
  const lastMatch = matches.at(-1);
  if (lastMatch?.index !== undefined) {
    const fenceEnd = lastMatch.index + lastMatch[0].length;
    if (!text.slice(fenceEnd).trim()) {
      try {
        const parsed: unknown = JSON.parse(lastMatch[1].trim());
        plan = validateGeoGebraPlan(parsed) ?? undefined;
      } catch {
        plan = undefined;
      }
    }
  }

  const reply = text.replace(FENCE_PATTERN, "").trimEnd();
  return plan ? { reply, plan } : { reply };
}

export function normalizeGeoGebraEquation(input: string): string | null {
  if (typeof input !== "string" || /[\r\n]/.test(input)) return null;
  const normalized = input
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[−–]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "")
    .replace(/^f\(x\)=/i, "y=");
  if (!/^y=/i.test(normalized)) return null;
  const command = normalizeRelationCommand(
    `y=${normalized.slice(normalized.indexOf("=") + 1)}`
  );
  return command?.startsWith("y=") ? command : null;
}
