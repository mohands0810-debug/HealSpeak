export interface RedactionResult {
  redacted: string;
  redactedItems: string[];
}

export function redact(text: string): RedactionResult {
  let redacted = text;
  const redactedItems: string[] = [];

  // 1. Emails
  const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  redacted = redacted.replace(emailRegex, () => {
    redactedItems.push("email");
    return "[REDACTED_EMAIL]";
  });

  // 2. 12-digit IDs (e.g., Aadhaar-style 1234 5678 9012 or 123456789012)
  const id12Regex = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  redacted = redacted.replace(id12Regex, () => {
    redactedItems.push("12-digit ID");
    return "[REDACTED_ID]";
  });

  // 3. Phone numbers (at least 8 digits, optional country code / separators)
  const phoneRegex =
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g;
  redacted = redacted.replace(phoneRegex, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length >= 8 && digits.length <= 15) {
      redactedItems.push("phone number");
      return "[REDACTED_PHONE]";
    }
    return match;
  });

  // 4. "my name is X" / "patient name is X" patterns
  const nameRegex =
    /\b(my name is|patient(?:'s)? name is|i am)\s+([A-Za-z]+(?:\s+[A-Za-z]+){0,2})/gi;
  redacted = redacted.replace(nameRegex, (_match, prefix: string) => {
    redactedItems.push("name");
    return `${prefix} [REDACTED_NAME]`;
  });

  return {
    redacted,
    redactedItems: Array.from(new Set(redactedItems)),
  };
}
