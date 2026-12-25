const REDACTED = '[REDACTED]';

const SENSITIVE_KEY_PATTERNS = [
  /^x-api-key$/i,
  /^authorization$/i,
  /^api[-_]?key$/i,
  /^secret$/i,
  /^token$/i,
  /^password$/i,
  /^x-auth-token$/i,
];

const PII_KEY_PATTERNS = [
  /^email$/i,
  /^phone$/i,
  /^mobile$/i,
  /^full[-_]?name$/i,
  /^first[-_]?name$/i,
  /^last[-_]?name$/i,
  /^address$/i,
  /^passport$/i,
  /^aadhaar$/i,
  /^pan$/i,
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Redacts an API key for safe display in logs or diagnostics.
 * Short keys are fully masked; longer keys keep only the trailing 4 characters.
 */
export function redactApiKey(apiKey: string): string {
  if (!apiKey) {
    return REDACTED;
  }
  if (apiKey.length <= 8) {
    return REDACTED;
  }
  return `***${apiKey.slice(-4)}`;
}

/**
 * Scrubs known API keys, bearer tokens, and key-value secret patterns from arbitrary text.
 */
export function redactString(input: string, secrets: string[] = []): string {
  let result = input;

  for (const secret of secrets) {
    if (secret && secret.length >= 4) {
      result = result.replace(new RegExp(escapeRegExp(secret), 'g'), REDACTED);
    }
  }

  result = result
    .replace(/(Bearer\s+)[A-Za-z0-9._\-~+/]+=*/gi, `$1${REDACTED}`)
    .replace(/(X-API-Key['"]?\s*[:=]\s*['"]?)[^\s"',}]+/gi, `$1${REDACTED}`)
    .replace(/(api[_-]?key['"]?\s*[:=]\s*['"]?)[^\s"',}]+/gi, `$1${REDACTED}`)
    .replace(/\b(?:sk|pk|hhk)_(?:live|test|dev)_[A-Za-z0-9_-]{6,}\b/gi, REDACTED);

  return result;
}

/**
 * Returns a shallow-copied headers object with sensitive headers replaced by `[REDACTED]`.
 */
export function redactHeaders(
  headers: Record<string, string>,
  secrets: string[] = [],
): Record<string, string> {
  const output: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key))) {
      output[key] = REDACTED;
    } else {
      output[key] = redactString(value, secrets);
    }
  }
  return output;
}

/**
 * Recursively redacts secrets (and optionally guest PII) from arbitrary objects before logging.
 */
export function redactObject(
  value: unknown,
  options: { secrets?: string[]; stripPII?: boolean } = {},
  seen = new WeakSet<object>(),
): unknown {
  const secrets = options.secrets ?? [];
  const stripPII = options.stripPII ?? false;

  if (typeof value === 'string') {
    return redactString(value, secrets);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) {
    return '[CIRCULAR]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactObject(item, options, seen));
  }

  const output: Record<string, unknown> = {};
  for (const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
    const isSecret = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
    const isPII = stripPII && PII_KEY_PATTERNS.some((pattern) => pattern.test(key));
    if (isSecret || isPII) {
      output[key] = REDACTED;
    } else {
      output[key] = redactObject(entryValue, options, seen);
    }
  }
  return output;
}
