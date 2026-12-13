import type { StickerCategory } from "trazo/core";
import { findStickerMeta } from "trazo/meta";

export const CANVAS_WORLD = {
  width: 3456,
  height: 2880,
  halfWidth: 1728,
  halfHeight: 1440,
} as const;

export const CANVAS_SHOWCASE_CATEGORY = "winter" satisfies StickerCategory;

const CANVAS_SPREAD = 1.2;

interface ZoneAnchor {
  id: StickerCategory;
  label: string;
  x: number;
  y: number;
}

type NoteSide = "top" | "bottom" | "left" | "right";
type ZoneTuple = readonly [StickerCategory, string, number, number];
type PlacementTuple = readonly [
  id: string,
  x: number,
  y: number,
  size: number,
  rotate: number,
  mobileY?: number,
  marginNote?: string,
  noteSide?: NoteSide,
];

const RAW_ZONES: readonly ZoneTuple[] = [
  ["winter", "Winter stickers", 0, -255],
  ["ocean", "Ocean & sea life", 0, -552],
  ["arrows", "Arrows & flow", -980, -60],
  ["nature", "Nature & weather", 0, -690],
  ["hearts", "Hearts & sparks", 980, -60],
  ["symbols", "Symbols & marks", 0, 690],
  ["cats", "Cats & kitties", 1065, 685],
  ["characters", "Characters", -1065, 685],
  ["school", "School & desk", 1050, -685],
  ["food", "Food & snacks", -1020, -740],
  ["games", "Games", 0, 985],
  ["music", "Music", 0, -950],
  ["sports", "Sports", 875, 905],
  ["retro-tech", "Retro tech", 980, -967],
];

export const canvasZones: readonly ZoneAnchor[] = RAW_ZONES.map(([id, label, x, y]) => ({
  id,
  label,
  x: Math.round(x * CANVAS_SPREAD),
  y: Math.round(y * CANVAS_SPREAD),
}));

interface CanvasStickerPlacement {
  id: string;
  x: number;
  y: number;
  mobileY?: number;
  size: number;
  rotate: number;
  marginNote?: string;
  noteSide?: NoteSide;
}

const RAW_PLACEMENTS: readonly PlacementTuple[] = [
  ["snowman", -185, -270, 111, -7, -284, "Click a sticker to customize", "left"],
  ["snowflake", 177, -277, 89, 13, -290],
  ["knitted-mitten", 365, -199, 101, 13, undefined, "Recolor from the dock below", "bottom"],
  ["bobble-hat", -420, -65, 105, -15],
  ["winter-robin", -416, 122, 108, 5],
  ["ice-skate", 422, 103, 112, -9],
  ["wooden-sled", -168, 224, 113, -6, 260, "Drag paper to explore", "left"],
  ["hot-cocoa", 180, 219, 110, 8, 262],
  ["baby-squid", -189, -430, 88, -7, -578],
  ["flapjack-octopus", 155, -439, 96, 6, -579],
  ["seahorse", 311, -452, 106, 7],
  ["sea-turtle", -370, -577, 110, -6],
  ["red-crab", -210, 443, 106, -5, 565],
  ["pink-jellyfish", 372, 438, 110, 7],
  ["dolphin", -392, 410, 112, -6],
  ["pearl-clam", 0, 505, 104, 5, 585],
  ["striped-fish", 198, 403, 106, 6, 569],
  ["conch-shell", -342, -458, 81, -5],
  ["shrimp", -627, -415, 78, 8],
  ["starfish", 654, -378, 80, -9],
  ["sea-bubble", 635, 306, 66, 5],
  ["red-octopus", 539, 449, 94, 6],
  ["scallop-shell", 326, 537, 78, -7],
  ["blue-minnow", -643, 423, 78, -8],
  ["puffy-cloud", -210, -572, 84, -6],
  ["sun-burst", 0, -580, 86, 8],
  ["flower-yellow", 215, -566, 78, 10],
  ["flower-red", -520, -475, 84, -9],
  ["ocean-waves", 525, -470, 94, 5],
  ["splash-drops", -350, -665, 86, -7],
  ["triple-zigzag", 355, -665, 88, 6],
  ["scalloped-wave", -636, -553, 94, -4],
  ["spiky-grass", 225, -815, 90, 4],
  ["earth", 140, -650, 110, -5],
  ["mushroom", -175, -790, 88, -5],
  ["sleepy-fox", -365, -835, 92, 4],
  ["curly-arrow", -725, -225, 92, 9],
  ["spiral", -742, 50, 84, -8],
  ["loop-arrow-orange", -706, 285, 88, -11],
  ["loop-ribbon", -820, -330, 90, -6],
  ["square-spiral", -845, 145, 86, 5],
  ["zigzag-scribble", -790, 410, 86, -8],
  ["down-arrow", -1370, -318, 86, 4],
  ["vertical-zigzag", -1110, -270, 88, -5],
  ["peach-coil", -1105, 50, 86, 8],
  ["sky-coil", -1050, 330, 88, -6],
  ["paper-plane", -850, -155, 86, -6],
  ["wavy-underline", -1275, -115, 82, -3],
  ["heart-burst", 713, -213, 92, -8],
  ["sparkle-four", 727, 40, 84, 7],
  ["double-hearts", 734, 270, 88, 10],
  ["crown-rays", 825, -325, 88, 9],
  ["six-star", 850, 140, 88, -6],
  ["bowtie-loop", 795, 410, 86, -7],
  ["solid-star", 780, -545, 84, 12],
  ["heart-chevron", 1065, -335, 86, -8],
  ["sparkle-cross", 1110, -80, 86, 6],
  ["triple-heart-swirl", 1085, 175, 94, -5],
  ["star-outline", 1035, 425, 88, 8],
  ["crosshair-burst", 1255, 55, 86, -6],
  ["party-popper", 840, -150, 88, -5],
  ["crown", 1245, -225, 84, 6],
  ["lightning-bolt", -276, 543, 80, -9],
  ["asterisk", -550, 985, 76, 11],
  ["diamond", 598, 914, 78, 7],
  ["question-mark", -435, 535, 86, -8],
  ["exclamation-mark", 440, 535, 86, 9],
  ["anger-mark", -330, 715, 86, -6],
  ["circle-ring", 335, 715, 82, -7],
  ["hashtag", 0, 825, 86, 5],
  ["triangle", -713, 950, 84, 8],
  ["diagonal-hatch", 635, 675, 86, -5],
  ["trophy", -175, 625, 82, -4],
  ["rocket", -215, 850, 84, 4],
  ["speech-bubble", 225, 850, 82, -4],
  ["checkmark", 525, 835, 76, 5],
  ["banana-cat", 901, 601, 104, -6],
  ["banana-cat-sunglasses", 1080, 557, 104, 5],
  ["flame-cat", 1223, 626, 108, -4],
  ["popcorn-cat", 930, 772, 106, -5],
  ["dumpling-cat", 1118, 814, 108, 5],
  ["juice-box-cat", 1242, 765, 108, -6],
  ["spider-man", -1250, 775, 112, -5],
  ["pink-dino", -1065, 760, 110, 6],
  ["stitch", -880, 780, 120, -4],
  ["little-green-alien", -1264, 579, 126, 5],
  ["woody-wink", -860, 576, 118, -5],
  ["snoopy", -1123, 542, 104, -7],
  ["pingu", -1325, 877, 96, 8],
  ["totoro", -777, 673, 118, -4],
  ["perry-the-platypus", -1363, 694, 103, -7],
  ["gromit", -995, 582, 94, 4],
  ["moomin", -1120, 908, 98, -4],
  ["pink-croc-gold-star", -920, 926, 104, 5],
  ["pencil-sharpener", 560, -855, 98, -6],
  ["crayon-box", 755, -865, 108, 5],
  ["yellow-pencil", 960, -865, 104, -6],
  ["blue-crayon", 1155, -860, 104, 6],
  ["highlighter", 1335, -835, 102, -5],
  ["spiral-notebook", 680, -690, 104, -5, undefined, "School & desk kit", "left"],
  ["book-stack", 865, -715, 108, 4],
  ["open-book", 1215, -700, 108, -4],
  ["tiny-paperclip", 1195, -448, 82, -7],
  ["school-backpack", 1355, -645, 108, 5],
  ["school-eraser", 945, -555, 98, 6],
  ["wooden-ruler", 1125, -545, 104, -5],
  ["craft-scissors", 1315, -475, 104, 6],
  ["pizza", -1235, -835, 106, -6],
  ["iced-coffee", -1025, -860, 98, -4],
  ["burger", -825, -845, 104, 5, undefined, "Fresh food & snacks", "top"],
  ["french-fries", -1275, -645, 102, 4],
  ["sandwich", -1055, -635, 100, -4],
  ["pastry", -795, -650, 100, 6],
  ["glazed-donut", -1185, -480, 94, 6],
  ["game-coin", -355, 995, 76, -7],
  ["game-coral-key", 340, 985, 82, 8],
  ["game-coin-stack", -485, 1140, 80, 4],
  ["game-mint-gem", -165, 1110, 78, -5],
  ["game-xp-badge", 135, 1145, 76, 5],
  ["game-reward-chest", 445, 1125, 84, -4],
  ["chess-knight", -85, 980, 94, -6],
  ["ludo-die", 100, 988, 96, 4],
  ["headphones", -170, -1080, 96, -7],
  ["cassette", -35, -1140, 90, 5],
  ["vinyl-record", 158, -1110, 100, 6],
  ["electric-guitar", -211, -920, 102, -7],
  ["microphone", 172, -965, 91, 6],
  ["music-notes", -322, -1068, 82, -8],
  ["badminton", 708, 975, 96, -6],
  ["football", 870, 972, 90, 5],
  ["table-tennis", 1125, 1015, 91, 5],
  ["cricket-bat", 750, 1112, 102, -3],
  ["cricket-ball", 874, 1140, 77, -6],
  ["cricket-stumps", 1004, 1126, 98, 4],
  ["crt-monitor", 947, -1080, 116, -5],
  ["mechanical-keyboard", 1120, -1102, 108, 5],
  ["wired-mouse", 1260, -1035, 90, 8],
  ["floppy-disk", 752, -1070, 87, -8],
  ["instant-camera", 586, -1038, 100, 5],
  ["ramen-bowl", -1288, -1031, 112, -5],
  ["onigiri", -1105, -1048, 92, 6],
  ["strawberry", -932, -1018, 83, -9],
  ["fried-egg", -752, -1038, 88, 6],
  ["soft-serve-cone", -966, -434, 98, -9],
  ["potted-cactus", -510, -953, 102, -4],
  ["monstera-leaf", -494, -731, 89, -12],
  ["snail", -33, -822, 101, 3],
  ["butterfly", 390, -829, 90, 8],
  ["crescent-moon", 505, -597, 93, -6],
  ["torn-masking-tape", -503, 833, 103, -8],
  ["map-pin", 176, 677, 89, 6],
  ["hand-drawn-x", -123, 744, 78, -6],
  ["corner-brackets", 502, 710, 91, 3],
  ["dotted-trail", -1215, 204, 98, -6],
];

export interface ResolvedCanvasStickerPlacement extends CanvasStickerPlacement {
  category: StickerCategory;
}

export const canvasPlacements: readonly ResolvedCanvasStickerPlacement[] = RAW_PLACEMENTS.map(
  ([id, x, y, size, rotate, mobileY, marginNote, noteSide]) => ({
    id,
    x: Math.round(x * CANVAS_SPREAD),
    y: Math.round(y * CANVAS_SPREAD),
    ...(mobileY !== undefined ? { mobileY: Math.round(mobileY * CANVAS_SPREAD) } : {}),
    size,
    rotate,
    ...(marginNote !== undefined ? { marginNote } : {}),
    ...(noteSide !== undefined ? { noteSide } : {}),
    category: findStickerMeta(id)?.category ?? "ocean",
  }),
);

const canvasPlacementById = new Map<string, ResolvedCanvasStickerPlacement>(
  canvasPlacements.map((item) => [item.id, item]),
);

export function clampCanvasStickerOffsetY(placement: CanvasStickerPlacement, offsetY: number) {
  const mobileY = placement.mobileY ?? placement.y;
  const min = -CANVAS_WORLD.halfHeight - Math.min(placement.y, mobileY);
  const max = CANVAS_WORLD.halfHeight - Math.max(placement.y, mobileY);
  return Math.min(Math.max(offsetY, min), max);
}

export function findCanvasPlacement(id: string): ResolvedCanvasStickerPlacement | undefined {
  return canvasPlacementById.get(id);
}
