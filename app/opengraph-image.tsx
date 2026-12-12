import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";
import {
  babySquidDef, bowtieCatDef, cheeringCatDef, curlyArrowDef, daisyCatDef,
  dolphinDef, flowerCatDef, flowerRedDef, heartCatDef, puffyCloudDef,
  seahorseDef, sparkleFourDef, stackedCatsDef, sunBurstDef, type StickerDef,
} from "trazo";

import { akoderMarkLayers } from "@/config/akoder-mark";
import { siteConfig } from "@/config/site";

export const alt = "Trazo · Hand-drawn crayon sticker SVGs for React and web";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const shantellBold = await readFile(join(process.cwd(), "app/_fonts/ShantellSans-Bold.ttf"));
const INK = "#1f1e1b";
const MIX_STOPS = ["#ef4444", "#f97316", "#eab308", "#16a34a", "#38bdf8", "#2563eb", "#ec4899"] as const;

const ORBIT: readonly [StickerDef, number, number, number, number][] = [
  [heartCatDef, -8, 1.0, 100, 5], [sparkleFourDef, 18, 1.03, 80, 8], [daisyCatDef, 44, 0.97, 96, -6],
  [dolphinDef, 70, 1.02, 100, 6], [stackedCatsDef, 96, 0.99, 96, -5], [flowerRedDef, 122, 1.03, 86, -9],
  [bowtieCatDef, 148, 0.98, 96, 6], [curlyArrowDef, 174, 1.02, 86, -8], [seahorseDef, 200, 0.97, 98, 7],
  [puffyCloudDef, 226, 1.03, 86, -5], [babySquidDef, 252, 0.99, 96, 6], [flowerCatDef, 278, 1.02, 96, -7],
  [sunBurstDef, 304, 0.98, 86, 8], [cheeringCatDef, 330, 1.03, 96, -6],
];

const creditFont = { display: "flex", fontFamily: "Shantell Sans", fontWeight: 700, fontSize: "28px", lineHeight: 1, color: INK } as const;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff", position: "relative" }}>
        {ORBIT.map(([def, angle, radius, px, rotate]) => {
          const rad = (angle * Math.PI) / 180;
          const x = Math.round(size.width / 2 + Math.cos(rad) * 418 * radius - px / 2);
          const y = Math.round(size.height / 2 + Math.sin(rad) * 208 * radius - px / 2);
          const layers = def.layers?.length ? def.layers : [{ d: def.d, fill: def.mixColor }];
          return (
            <div key={def.id} style={{ position: "absolute", left: x, top: y, width: px, height: px, display: "flex", transform: `rotate(${rotate}deg)` }}>
              <svg viewBox={def.viewBox} width={px} height={px} fill="none">
                {layers.map((l, i) => <path key={i} d={l.d} fill={l.fill} fillRule="evenodd" />)}
              </svg>
            </div>
          );
        })}
        <div style={{ display: "flex", alignItems: "center", gap: "2px", paddingRight: "43px" }}>
          <svg viewBox="0 0 32 32" width="168" height="168" fill="none">
            <defs>
              <linearGradient id="trazo-mix" x1="7" y1="22" x2="25" y2="10" gradientUnits="userSpaceOnUse">
                {MIX_STOPS.map((hex, i) => <stop key={hex} offset={i / (MIX_STOPS.length - 1)} stopColor={hex} />)}
              </linearGradient>
            </defs>
            <path d={siteConfig.markStroke} fill="none" stroke="url(#trazo-mix)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="24.4" cy="10" r="2.1" fill={MIX_STOPS[MIX_STOPS.length - 1]} />
          </svg>
          <div style={{ display: "flex", fontFamily: "Shantell Sans", fontWeight: 700, fontSize: "124px", lineHeight: 1, letterSpacing: "-0.03em", color: INK, paddingBottom: "10px" }}>
            trazo
          </div>
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 32, display: "flex", alignItems: "center", gap: "2px" }}>
          <div style={{ ...creditFont, whiteSpace: "pre" }}>{"made by "}</div>
          <svg viewBox="0 1 16 15" width="32" height="30" fill="none">
            {akoderMarkLayers.map((l) => <path key={l.fill} d={l.d} fill={l.fill} />)}
          </svg>
          <div style={creditFont}>ditya</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Shantell Sans", data: shantellBold, style: "normal", weight: 700 }] },
  );
}
