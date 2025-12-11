const IS_DEBUG = import.meta.env.VITE_DEBUG === "true";

export const logError = (...messages: Parameters<typeof console.error>) => {
  console.error(...messages);
};

export const logWarn = (...messages: Parameters<typeof console.warn>) => {
  console.warn(...messages);
};

export const logDebug = (...messages: Parameters<typeof console.debug>) => {
  if (IS_DEBUG) {
    console.debug(...messages);
  }
};

export const ensureError = (error: unknown): Error => {
  if (error instanceof Error) return error;
  return new Error(error as string);
};
