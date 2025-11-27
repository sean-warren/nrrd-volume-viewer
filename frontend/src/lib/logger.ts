const IS_DEBUG = import.meta.env.VITE_DEBUG === "true";

export const logError = (...messages: Parameters<typeof console.error>) => {
  console.error(...messages);
};

export const logDebug = (...message: Parameters<typeof console.debug>) => {
  if (IS_DEBUG) {
    console.debug(message);
  }
};

export const ensureError = (error: unknown): Error => {
  if (error instanceof Error) return error;
  return new Error(error as string);
};
