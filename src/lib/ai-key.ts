"use client";

import { useSyncExternalStore } from "react";

/**
 * The user's own Anthropic key, kept only in this browser (localStorage)
 * and sent to this app's server in a header when the user generates.
 */
const STORAGE_KEY = "lt.ai.key.v1";
const CHANGE_EVENT = "lt:ai-key";
const OPEN_EVENT = "lt:open-ai-dialog";
export const USER_KEY_HEADER = "x-anthropic-key";

export function getUserKey(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveUserKey(key: string) {
  try {
    if (key) window.localStorage.setItem(STORAGE_KEY, key);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Reactive: re-renders when the key is saved or removed (in any tab). */
export function useUserKey(): string {
  return useSyncExternalStore(subscribe, getUserKey, () => "");
}

/** Headers to add to /api/generate and /api/fix requests. */
export function aiHeaders(): Record<string, string> {
  const key = getUserKey();
  return key ? { [USER_KEY_HEADER]: key } : {};
}

export function openAIDialog() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenAIDialog(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}

export function maskKey(key: string): string {
  return key.length > 14 ? `${key.slice(0, 10)}…${key.slice(-4)}` : "••••";
}
