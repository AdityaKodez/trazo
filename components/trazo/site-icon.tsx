import type { SVGProps } from "react";
import type iconWeights from "@/config/site-icon-weights.json";

export type SiteIconName = keyof typeof iconWeights;
export type SiteIconProps = Omit<SVGProps<SVGSVGElement>, "name"> & { size?: number | string };

const CORE_HOME_ICONS = new Set<SiteIconName>([
  "ArrowUpRight",
  "Check",
  "Copy",
  "Languages",
  "LayoutGrid",
  "X",
]);

export function SiteIcon({
  name,
  size = 24,
  color = "currentColor",
  ...props
}: SiteIconProps & { name: SiteIconName }) {
  const href = CORE_HOME_ICONS.has(name)
    ? `/ui-icons/sprite.svg#${name}`
    : `/ui-icons/overlay-sprite.svg?v=2#${name}`;
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true" {...props}>
      <use href={href} />
    </svg>
  );
}
