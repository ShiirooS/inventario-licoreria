export type Messages = Readonly<Record<string, string>>;
export type Translate = (key: string) => string;

/** Returns the key itself when a text is missing, so the gap is visible on screen. */
export const createTranslate =
  (messages: Messages): Translate =>
  (key) =>
    messages[key] ?? key;
