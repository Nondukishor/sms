export class InputError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function requireInput(
  condition: unknown,
  message: string,
  status = 400,
): asserts condition {
  if (!condition) throw new InputError(message, status);
}

export function field(
  form: FormData,
  name: string,
  label: string,
  max: number,
) {
  const raw = form.get(name);
  const value = typeof raw === "string" ? raw.trim() : "";
  requireInput(
    value.length > 0 && value.length <= max,
    label + " is required and must be at most " + max + " characters.",
  );
  return value;
}

/** Narrows `key` to an own key of `record`, e.g. a status or action name. */
export function isKeyOf<T extends object>(
  record: T,
  key: PropertyKey,
): key is keyof T {
  return Object.hasOwn(record, key);
}

export function parseId(value: unknown) {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value))
    return undefined;
  const id = Number(value);
  return id <= 2147483647 ? id : undefined;
}

export function idField(form: FormData, name: string) {
  const id = parseId(form.get(name));
  requireInput(id, "Choose a valid record.");
  return id;
}

export function dateField(form: FormData, name: string, label: string) {
  const raw = field(form, name, label, 10);
  const date = new Date(raw + "T00:00:00Z");
  requireInput(
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
      Number.isFinite(+date) &&
      date.toISOString().slice(0, 10) === raw &&
      date.getUTCFullYear() > 0,
    label + " must be a valid date.",
  );
  return date;
}

export function deadlineField(form: FormData) {
  const raw = field(form, "deadline", "Deadline", 16);
  const date = new Date(raw + ":00Z");
  requireInput(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) &&
      Number.isFinite(+date) &&
      date.toISOString().slice(0, 16) === raw,
    "Enter a valid UTC deadline.",
  );
  return date;
}

/** A single search-param value; repeated or missing params are ignored. */
export function queryValue(input: string | string[] | undefined) {
  return typeof input === "string" ? input : undefined;
}
