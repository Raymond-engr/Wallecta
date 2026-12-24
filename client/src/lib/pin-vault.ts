let current: string | null = null;

export const readPin = () => current;

export async function withPin<T>(pin: string, run: () => Promise<T>): Promise<T> {
  current = pin;
  try {
    return await run();
  } finally {
    current = null;
  }
}
