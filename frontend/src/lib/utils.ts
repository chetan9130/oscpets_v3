import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getApiUrl() {
  const envVal = import.meta.env.VITE_API_URL;
  // If the envVal is explicitly pointing to a remote host (not localhost), use it
  if (envVal && !envVal.includes("localhost") && !envVal.includes("127.0.0.1")) {
    return envVal;
  }
  // Fallback: Dynamically resolve host using the current browser location
  if (typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    return `${protocol}//${hostname}:3001`;
  }
  return envVal || "http://localhost:3001";
}

export const API_URL = getApiUrl();

export function formatImageUrl(url: string, apiBase: string) {
  if (!url) return "";
  if (url.includes("res.cloudinary.com")) {
    if (!url.includes("/upload/f_auto")) {
      return url.replace("/upload/", "/upload/f_auto,q_auto,w_800/");
    }
    return url;
  }
  if (url.startsWith("data:") || url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  // Prepend API base and clean relative path
  const cleanUrl = url.replace(/^\//, "");
  return `${apiBase}/${cleanUrl}`;
}
