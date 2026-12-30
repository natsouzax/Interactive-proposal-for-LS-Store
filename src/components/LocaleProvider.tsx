"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { Locale } from "@/locales/config";
import englishMessages from "@/locales/en-GB.json";

type LocaleContextValue = {
  locale: Locale;
  toggleLocale: () => void;
  t: (source: string, values?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);
const english: Readonly<Record<string, string>> = englishMessages;
const localeChange = "ls-store:localechange";

function getLocale(): Locale {
  return new URLSearchParams(window.location.search).get("lang") === "en" ? "en-GB" : "pt-BR";
}

function getDefaultLocale(): Locale {
  return "pt-BR";
}

function subscribeToLocale(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(localeChange, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(localeChange, onChange);
  };
}

function toggleLocale() {
  const url = new URL(window.location.href);
  if (getLocale() === "en-GB") {
    url.searchParams.delete("lang");
  } else {
    url.searchParams.set("lang", "en");
  }

  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(localeChange));
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribeToLocale, getLocale, getDefaultLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      toggleLocale,
      t(source, values) {
        const message = locale === "en-GB" && Object.hasOwn(english, source) ? english[source] : source;
        return values
          ? message.replace(/\{(\w+)\}/g, (token, key: string) => String(values[key] ?? token))
          : message;
      },
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("useLocale requires a LocaleProvider");
  }
  return value;
}
