import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCoins(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function generateClientSeed(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Extracts a readable error message from an Axios error response.
 * Handles both `{ error: "..." }` (app errors) and
 * `{ errors: { field: "..." } }` (Bean Validation errors) shapes.
 */
export function extractApiError(err: unknown): string {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (!data || typeof data !== "object") return "Something went wrong";
  const d = data as Record<string, unknown>;
  if (typeof d.error === "string" && d.error) return d.error;
  if (typeof d.errors === "object" && d.errors !== null) {
    const msgs = Object.values(d.errors as Record<string, string>).filter(Boolean);
    if (msgs.length > 0) return msgs[0];
  }
  if (typeof d.message === "string" && d.message) return d.message;
  return "Something went wrong";
}
