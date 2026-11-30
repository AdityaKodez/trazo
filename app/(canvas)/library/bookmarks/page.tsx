import type { Metadata } from "next";
import { en } from "@/config/i18n/messages";

export const metadata: Metadata = {
  title: en.titles.bookmarks,
  robots: { index: false },
};

export default function BookmarksPage() {
  return null;
}
