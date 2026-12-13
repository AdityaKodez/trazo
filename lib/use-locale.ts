"use client";

import { usePathname } from "next/navigation";
import { LazyMotion } from "motion/react";
import {
  createContext,
  createElement,
  startTransition,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { findStickerMeta } from "trazo/meta";

import { getMessages, hasLoadedMessages, loadMessages } from "@/config/i18n/messages";
import {
  getLocalizedStickerName,
  hasLoadedStickerLocale,
  loadStickerLocale,
} from "@/config/i18n/stickers";

const loadMotionFeatures = () => import("@/lib/motion-features").then((m) => m.default);

export type Locale = "en" | "zh-CN" | "ja";

interface LocaleOption {
  id: Locale;
  shortLabel: string;
  nativeLabel: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { id: "en", shortLabel: "EN", nativeLabel: "English" },
  { id: "zh-CN", shortLabel: "中文", nativeLabel: "简体中文" },
  { id: "ja", shortLabel: "日本語", nativeLabel: "日本語" },
] as const;

const STORAGE_KEY = "trazo:locale";
const DEFAULT_LOCALE: Locale = "en";

const urgentListeners = new Set<() => void>();
const committedListeners = new Set<(next: Locale) => void>();
const committedFallbackListeners = new Set<() => void>();

let urgentCache: Locale | null = null;
let committedCache: Locale = DEFAULT_LOCALE;
let requestSeq = 0;
let storageListenerCount = 0;

const LocaleContext = createContext<Locale | null>(null);

const isSupportedLocale = (v: string | null): v is Locale =>
  v === "en" || v === "zh-CN" || v === "ja";

function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const list = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of list) {
    const norm = raw?.toLowerCase();
    if (!norm) continue;
    if (norm === "zh" || norm.startsWith("zh-")) return "zh-CN";
    if (norm === "ja" || norm.startsWith("ja-")) return "ja";
    if (norm === "en" || norm.startsWith("en-")) return "en";
  }
  return DEFAULT_LOCALE;
}

function readLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLocale(stored)) return stored;
  } catch {}
  return detectBrowserLocale();
}

const isLocaleLoaded = (locale: Locale) =>
  locale === DEFAULT_LOCALE || (hasLoadedMessages(locale) && hasLoadedStickerLocale(locale));

export function preloadLocale(locale: Locale): Promise<void> {
  if (isLocaleLoaded(locale)) return Promise.resolve();
  return Promise.all([loadMessages(locale), loadStickerLocale(locale)]).then(() => {});
}

const getUrgentSnapshot = (): Locale => (urgentCache ??= readLocale());
const getCommittedSnapshot = (): Locale => committedCache;
const getServerSnapshot = (): Locale => DEFAULT_LOCALE;

function commitLocaleWhenReady(next: Locale, seq: number) {
  const finalize = () => {
    if (seq !== requestSeq || urgentCache !== next) return;
    if (typeof document !== "undefined" && document.documentElement.lang !== next) {
      document.documentElement.lang = next;
    }
    if (committedCache !== next) {
      committedCache = next;
      committedListeners.forEach((l) => l(next));
      committedFallbackListeners.forEach((l) => l());
    }
  };

  if (isLocaleLoaded(next)) {
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(finalize);
    } else {
      finalize();
    }
  } else {
    void preloadLocale(next).then(finalize).catch(() => {});
  }
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  const next = readLocale();
  const seq = ++requestSeq;
  if (urgentCache !== next) {
    urgentCache = next;
    urgentListeners.forEach((l) => l());
  }
  commitLocaleWhenReady(next, seq);
}

function retainStorage() {
  if (typeof window !== "undefined" && storageListenerCount++ === 0) {
    window.addEventListener("storage", onStorage);
  }
}

function releaseStorage() {
  if (typeof window !== "undefined" && storageListenerCount > 0 && --storageListenerCount === 0) {
    window.removeEventListener("storage", onStorage);
  }
}

function makeSubscriber(set: Set<() => void>) {
  return (onStoreChange: () => void) => {
    retainStorage();
    set.add(onStoreChange);
    return () => {
      set.delete(onStoreChange);
      releaseStorage();
    };
  };
}

const subscribeUrgent = makeSubscriber(urgentListeners);
const subscribeCommittedFallback = makeSubscriber(committedFallbackListeners);
const noopSubscribe = () => () => {};

if (typeof window !== "undefined") {
  const initial = (urgentCache = readLocale());
  if (initial !== DEFAULT_LOCALE) void preloadLocale(initial);
}

export function writeLocale(next: Locale) {
  const seq = ++requestSeq;
  if (urgentCache !== next) {
    urgentCache = next;
    urgentListeners.forEach((l) => l());
  }
  queueMicrotask(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  });
  commitLocaleWhenReady(next, seq);
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [committedLocale, setCommittedLocale] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    retainStorage();
    const onCommit = (next: Locale) => startTransition(() => setCommittedLocale(next));
    committedListeners.add(onCommit);

    const target = getUrgentSnapshot();
    if (target !== DEFAULT_LOCALE) {
      if (isLocaleLoaded(target)) {
        committedCache = target;
        if (document.documentElement.lang !== target) document.documentElement.lang = target;
        startTransition(() => setCommittedLocale(target));
      } else {
        commitLocaleWhenReady(target, requestSeq);
      }
    } else if (committedCache !== DEFAULT_LOCALE) {
      startTransition(() => setCommittedLocale(committedCache));
    }

    return () => {
      committedListeners.delete(onCommit);
      releaseStorage();
    };
  }, []);

  return createElement(
    LazyMotion,
    { features: loadMotionFeatures },
    createElement(LocaleContext.Provider, { value: committedLocale }, children),
  );
}

export function useUrgentLocale(): Locale {
  return useSyncExternalStore(subscribeUrgent, getUrgentSnapshot, getServerSnapshot);
}

export function useLocale(): Locale {
  const ctx = useContext(LocaleContext);
  const fallback = useSyncExternalStore(
    ctx !== null ? noopSubscribe : subscribeCommittedFallback,
    ctx !== null ? getServerSnapshot : getCommittedSnapshot,
    getServerSnapshot,
  );
  return ctx ?? fallback;
}

function resolveDocumentTitle(pathname: string, locale: Locale): string {
  const { titles } = getMessages(locale);
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return titles.home;
  if (segments[0] === "library") {
    if (segments.length === 1) return titles.library;
    if (segments.length === 2) {
      if (segments[1] === "skill") return titles.skill;
      if (segments[1] === "bookmarks") return titles.bookmarks;
      try {
        const sticker = findStickerMeta(decodeURIComponent(segments[1]));
        if (sticker) return titles.stickerDetail(getLocalizedStickerName(sticker, locale));
      } catch {
        return titles.notFound;
      }
    }
  }
  return titles.notFound;
}

export function DocumentLocaleSync(): null {
  const locale = useLocale();
  const pathname = usePathname();

  useEffect(() => {
    if (document.documentElement.lang !== locale) document.documentElement.lang = locale;
    const syncTitle = () => {
      const next = resolveDocumentTitle(window.location.pathname, locale);
      if (document.title !== next) document.title = next;
    };
    syncTitle();
    window.addEventListener("popstate", syncTitle);
    window.addEventListener("trazo:routechange", syncTitle);
    return () => {
      window.removeEventListener("popstate", syncTitle);
      window.removeEventListener("trazo:routechange", syncTitle);
    };
  }, [locale, pathname]);

  return null;
}

export function findLocaleOption(locale: Locale): LocaleOption {
  return LOCALE_OPTIONS.find((option) => option.id === locale) ?? LOCALE_OPTIONS[0];
}
