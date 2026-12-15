export const BACKGROUND_STORAGE_KEY = "trazo:canvas-background";

export type BackgroundId =
  | "default"
  | "white"
  | "dark"
  | "cream"
  | "mint"
  | "sky"
  | "rose";

export type BackgroundOption = {
  id: BackgroundId;
  label: string;
  color: string;
  dark?: boolean;
};

export const backgroundOptions: BackgroundOption[] = [
  { id: "default", label: "Default", color: "#ffffff" },
  { id: "white", label: "White", color: "#ffffff" },
  { id: "dark", label: "Dark", color: "#1c1c1a", dark: true },
  { id: "cream", label: "Cream", color: "#fef3c7" },
  { id: "mint", label: "Mint", color: "#dcfce7" },
  { id: "sky", label: "Sky", color: "#dbeafe" },
  { id: "rose", label: "Rose", color: "#ffe4e6" },
];

export function isBackgroundId(value: string | null): value is BackgroundId {
  return backgroundOptions.some((option) => option.id === value);
}

export function findBackgroundOption(id: BackgroundId): BackgroundOption {
  return backgroundOptions.find((option) => option.id === id) ?? backgroundOptions[0];
}
