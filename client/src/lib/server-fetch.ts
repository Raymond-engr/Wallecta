import type { ApiSuccess } from "@/types/api/common";

export async function serverFetch<T>(path: string, revalidate = 3600): Promise<T | null> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) return null;

  try {
    const res = await fetch(`${baseUrl}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    return ((await res.json()) as ApiSuccess<T>).data;
  } catch {
    return null;
  }
}
