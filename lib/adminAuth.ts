"use client";

import { useSyncExternalStore } from "react";

const ADMIN_AUTH_KEY = "libraryos-admin-auth-v1";

const ADMIN_USERNAME = "admin";
const ADMIN_PIN = "1234";

let currentAuth = false;
let hasLoadedClientAuth = false;

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function readAuthFromStorage() {
  if (typeof window === "undefined") return false;

  return window.localStorage.getItem(ADMIN_AUTH_KEY) === "true";
}

function getServerSnapshot() {
  return false;
}

function getClientSnapshot() {
  if (!hasLoadedClientAuth && typeof window !== "undefined") {
    currentAuth = readAuthFromStorage();
    hasLoadedClientAuth = true;
  }

  return currentAuth;
}

export function useAdminAuth() {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}

export function loginAdmin(username: string, pin: string) {
  const isValid =
    username.trim().toLowerCase() === ADMIN_USERNAME && pin.trim() === ADMIN_PIN;

  if (!isValid) {
    return false;
  }

  currentAuth = true;
  hasLoadedClientAuth = true;

  if (typeof window !== "undefined") {
    window.localStorage.setItem(ADMIN_AUTH_KEY, "true");
  }

  emitChange();

  return true;
}

export function logoutAdmin() {
  currentAuth = false;
  hasLoadedClientAuth = true;

  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ADMIN_AUTH_KEY);
  }

  emitChange();
}