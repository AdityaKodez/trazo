import type { StickerCategory } from "trazo/core";
import { findStickerMeta } from "trazo/meta";

export const CANVAS_WORLD = {
  width: 3456,
  height: 2880,
  halfWidth: 1728,
  halfHeight: 1440,
} as const;

export const CANVAS_SHOWCASE_CATEGORY = "winter" satisfies StickerCategory;

/**
 * Radial spread applied to the authored coordinates. Keeps the hand-placed
 * sheet readable while giving the hero and each sticker cluster room to breathe.
 */
const CANVAS_SPREAD = 1.2;

export interface ZoneAnchor {
  id: StickerCategory;
  label: string;
  x: number;
  y: number;
}

const zoneAnchors: readonly ZoneAnchor[] = [
  {
    id: CANVAS_SHOWCASE_CATEGORY,
    label: "Winter stickers",
    x: 0,
    y: -255,
  },
  {
    id: "ocean",
    label: "Ocean & sea life",
    x: 0,
    y: -552,
  },
  {
    id: "arrows",
    label: "Arrows & flow",
    x: -980,
    y: -60,
  },
  {
    id: "nature",
    label: "Nature & weather",
    x: 0,
    y: -690,
  },
  {
    id: "hearts",
    label: "Hearts & sparks",
    x: 980,
    y: -60,
  },
  {
    id: "symbols",
    label: "Symbols & marks",
    x: 0,
    y: 690,
  },
  {
    id: "cats",
    label: "Cats & kitties",
    x: 1065,
    y: 685,
  },
  {
    id: "characters",
    label: "Characters",
    x: -1065,
    y: 685,
  },
  {
    id: "school",
    label: "School & desk",
    x: 1050,
    y: -685,
  },
  {
    id: "food",
    label: "Food & snacks",
    x: -1020,
    y: -740,
  },
  {
    id: "games",
    label: "Games",
    x: 0,
    y: 985,
  },
  {
    id: "music",
    label: "Music",
    x: 0,
    y: -950,
  },
  {
    id: "sports",
    label: "Sports",
    x: 875,
    y: 905,
  },
  {
    id: "retro-tech",
    label: "Retro tech",
    x: 980,
    y: -967,
  },
] as const;

export const canvasZones: readonly ZoneAnchor[] = zoneAnchors.map((zone) => ({
  ...zone,
  x: Math.round(zone.x * CANVAS_SPREAD),
  y: Math.round(zone.y * CANVAS_SPREAD),
}));

export interface CanvasStickerPlacement {
  id: string;
  /** World X coordinate relative to (0, 0) center. */
  x: number;
  /** World Y coordinate relative to (0, 0) center. */
  y: number;
  /** Optional mobile world Y coordinate for stickers framing the introduction. */
  mobileY?: number;
  /** Rendered sticker pixel size on canvas. */
  size: number;
  /** Subtle rotation in degrees for a hand-placed sticker sheet feel. */
  rotate: number;
  /** Optional handwritten margin note displayed near edge-peeking items. */
  marginNote?: string;
  /** Optional placement of the handwritten margin note. */
  noteSide?: "top" | "bottom" | "left" | "right";
}

const stickerPlacements: readonly CanvasStickerPlacement[] = [
  // ---------------------------------------------------------------------------
  // WINTER SHOWCASE: Larger silhouettes framing the introduction
  // ---------------------------------------------------------------------------
  {
    id: "snowman",
    x: -185,
    y: -270,
    mobileY: -284,
    size: 111,
    rotate: -7,
    marginNote: "Click a sticker to customize",
    noteSide: "left",
  },
  {
    id: "snowflake",
    x: 177,
    y: -277,
    mobileY: -290,
    size: 89,
    rotate: 13,
  },
  {
    id: "knitted-mitten",
    x: 365,
    y: -199,
    size: 101,
    rotate: 13,
    marginNote: "Recolor from the dock below",
    noteSide: "bottom",
  },
  {
    id: "bobble-hat",
    x: -420,
    y: -65,
    size: 105,
    rotate: -15,
  },
  {
    id: "winter-robin",
    x: -416,
    y: 122,
    size: 108,
    rotate: 5,
  },
  {
    id: "ice-skate",
    x: 422,
    y: 103,
    size: 112,
    rotate: -9,
  },
  {
    id: "wooden-sled",
    x: -168,
    y: 224,
    mobileY: 260,
    size: 113,
    rotate: -6,
    marginNote: "Drag paper to explore",
    noteSide: "left",
  },
  {
    id: "hot-cocoa",
    x: 180,
    y: 219,
    mobileY: 262,
    size: 110,
    rotate: 8,
  },

  // OCEAN: Upper and lower reaches of the canvas
  { id: "baby-squid", x: -189, y: -430, mobileY: -578, size: 88, rotate: -7 },
  { id: "flapjack-octopus", x: 155, y: -439, mobileY: -579, size: 96, rotate: 6 },
  { id: "seahorse", x: 311, y: -452, size: 106, rotate: 7 },
  { id: "sea-turtle", x: -370, y: -577, size: 110, rotate: -6 },
  { id: "red-crab", x: -210, y: 443, mobileY: 565, size: 106, rotate: -5 },
  { id: "pink-jellyfish", x: 372, y: 438, size: 110, rotate: 7 },
  { id: "dolphin", x: -392, y: 410, size: 112, rotate: -6 },
  { id: "pearl-clam", x: 0, y: 505, mobileY: 585, size: 104, rotate: 5 },
  { id: "striped-fish", x: 198, y: 403, mobileY: 569, size: 106, rotate: 6 },
  {
    id: "conch-shell",
    x: -342,
    y: -458,
    size: 81,
    rotate: -5,
  },
  {
    id: "shrimp",
    x: -627,
    y: -415,
    size: 78,
    rotate: 8,
  },
  {
    id: "starfish",
    x: 654,
    y: -378,
    size: 80,
    rotate: -9,
  },
  {
    id: "sea-bubble",
    x: 635,
    y: 306,
    size: 66,
    rotate: 5,
  },
  {
    id: "red-octopus",
    x: 539,
    y: 449,
    size: 94,
    rotate: 6,
  },
  {
    id: "scallop-shell",
    x: 326,
    y: 537,
    size: 78,
    rotate: -7,
  },
  {
    id: "blue-minnow",
    x: -643,
    y: 423,
    size: 78,
    rotate: -8,
  },

  // ---------------------------------------------------------------------------
  // NORTH QUADRANTS: Nature & weather (12 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "puffy-cloud",
    x: -210,
    y: -572,
    size: 84,
    rotate: -6,
  },
  {
    id: "sun-burst",
    x: 0,
    y: -580,
    size: 86,
    rotate: 8,
  },
  {
    id: "flower-yellow",
    x: 215,
    y: -566,
    size: 78,
    rotate: 10,
  },
  {
    id: "flower-red",
    x: -520,
    y: -475,
    size: 84,
    rotate: -9,
  },
  {
    id: "ocean-waves",
    x: 525,
    y: -470,
    size: 94,
    rotate: 5,
  },
  {
    id: "splash-drops",
    x: -350,
    y: -665,
    size: 86,
    rotate: -7,
  },
  {
    id: "triple-zigzag",
    x: 355,
    y: -665,
    size: 88,
    rotate: 6,
  },
  {
    id: "scalloped-wave",
    x: -636,
    y: -553,
    size: 94,
    rotate: -4,
  },
  {
    id: "spiky-grass",
    x: 225,
    y: -815,
    size: 90,
    rotate: 4,
  },
  {
    id: "earth",
    x: 140,
    y: -650,
    size: 110,
    rotate: -5,
  },
  {
    id: "mushroom",
    x: -175,
    y: -790,
    size: 88,
    rotate: -5,
  },
  {
    id: "sleepy-fox",
    x: -365,
    y: -835,
    size: 92,
    rotate: 4,
  },

  // ---------------------------------------------------------------------------
  // WEST QUADRANTS: Arrows & flow (12 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "curly-arrow",
    x: -725,
    y: -225,
    size: 92,
    rotate: 9,
  },
  {
    id: "spiral",
    x: -742,
    y: 50,
    size: 84,
    rotate: -8,
  },
  {
    id: "loop-arrow-orange",
    x: -706,
    y: 285,
    size: 88,
    rotate: -11,
  },
  {
    id: "loop-ribbon",
    x: -820,
    y: -330,
    size: 90,
    rotate: -6,
  },
  {
    id: "square-spiral",
    x: -845,
    y: 145,
    size: 86,
    rotate: 5,
  },
  {
    id: "zigzag-scribble",
    x: -790,
    y: 410,
    size: 86,
    rotate: -8,
  },
  {
    id: "down-arrow",
    x: -1370,
    y: -318,
    size: 86,
    rotate: 4,
  },
  {
    id: "vertical-zigzag",
    x: -1110,
    y: -270,
    size: 88,
    rotate: -5,
  },
  {
    id: "peach-coil",
    x: -1105,
    y: 50,
    size: 86,
    rotate: 8,
  },
  {
    id: "sky-coil",
    x: -1050,
    y: 330,
    size: 88,
    rotate: -6,
  },
  {
    id: "paper-plane",
    x: -850,
    y: -155,
    size: 86,
    rotate: -6,
  },
  {
    id: "wavy-underline",
    x: -1275,
    y: -115,
    size: 82,
    rotate: -3,
  },

  // ---------------------------------------------------------------------------
  // EAST QUADRANTS: Hearts & sparks (14 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "heart-burst",
    x: 713,
    y: -213,
    size: 92,
    rotate: -8,
  },
  {
    id: "sparkle-four",
    x: 727,
    y: 40,
    size: 84,
    rotate: 7,
  },
  {
    id: "double-hearts",
    x: 734,
    y: 270,
    size: 88,
    rotate: 10,
  },
  {
    id: "crown-rays",
    x: 825,
    y: -325,
    size: 88,
    rotate: 9,
  },
  {
    id: "six-star",
    x: 850,
    y: 140,
    size: 88,
    rotate: -6,
  },
  {
    id: "bowtie-loop",
    x: 795,
    y: 410,
    size: 86,
    rotate: -7,
  },
  {
    id: "solid-star",
    x: 780,
    y: -545,
    size: 84,
    rotate: 12,
  },
  {
    id: "heart-chevron",
    x: 1065,
    y: -335,
    size: 86,
    rotate: -8,
  },
  {
    id: "sparkle-cross",
    x: 1110,
    y: -80,
    size: 86,
    rotate: 6,
  },
  {
    id: "triple-heart-swirl",
    x: 1085,
    y: 175,
    size: 94,
    rotate: -5,
  },
  {
    id: "star-outline",
    x: 1035,
    y: 425,
    size: 88,
    rotate: 8,
  },
  {
    id: "crosshair-burst",
    x: 1255,
    y: 55,
    size: 86,
    rotate: -6,
  },
  {
    id: "party-popper",
    x: 840,
    y: -150,
    size: 88,
    rotate: -5,
  },
  {
    id: "crown",
    x: 1245,
    y: -225,
    size: 84,
    rotate: 6,
  },

  // ---------------------------------------------------------------------------
  // SOUTH QUADRANTS: Symbols & marks (14 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "lightning-bolt",
    x: -276,
    y: 543,
    size: 80,
    rotate: -9,
  },
  {
    id: "asterisk",
    x: -550,
    y: 985,
    size: 76,
    rotate: 11,
  },
  {
    id: "diamond",
    x: 598,
    y: 914,
    size: 78,
    rotate: 7,
  },
  {
    id: "question-mark",
    x: -435,
    y: 535,
    size: 86,
    rotate: -8,
  },
  {
    id: "exclamation-mark",
    x: 440,
    y: 535,
    size: 86,
    rotate: 9,
  },
  {
    id: "anger-mark",
    x: -330,
    y: 715,
    size: 86,
    rotate: -6,
  },
  {
    id: "circle-ring",
    x: 335,
    y: 715,
    size: 82,
    rotate: -7,
  },
  {
    id: "hashtag",
    x: 0,
    y: 825,
    size: 86,
    rotate: 5,
  },
  {
    id: "triangle",
    x: -713,
    y: 950,
    size: 84,
    rotate: 8,
  },
  {
    id: "diagonal-hatch",
    x: 635,
    y: 675,
    size: 86,
    rotate: -5,
  },
  {
    id: "trophy",
    x: -175,
    y: 625,
    size: 82,
    rotate: -4,
  },
  {
    id: "rocket",
    x: -215,
    y: 850,
    size: 84,
    rotate: 4,
  },
  {
    id: "speech-bubble",
    x: 225,
    y: 850,
    size: 82,
    rotate: -4,
  },
  {
    id: "checkmark",
    x: 525,
    y: 835,
    size: 76,
    rotate: 5,
  },

  // ---------------------------------------------------------------------------
  // SOUTH-EAST QUADRANT: Cats & kitties (6 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "banana-cat",
    x: 901,
    y: 601,
    size: 104,
    rotate: -6,
  },
  {
    id: "banana-cat-sunglasses",
    x: 1080,
    y: 557,
    size: 104,
    rotate: 5,
  },
  {
    id: "flame-cat",
    x: 1223,
    y: 626,
    size: 108,
    rotate: -4,
  },
  {
    id: "popcorn-cat",
    x: 930,
    y: 772,
    size: 106,
    rotate: -5,
  },
  {
    id: "dumpling-cat",
    x: 1118,
    y: 814,
    size: 108,
    rotate: 5,
  },
  {
    id: "juice-box-cat",
    x: 1242,
    y: 765,
    size: 108,
    rotate: -6,
  },

  // ---------------------------------------------------------------------------
  // SOUTH-WEST QUADRANT: Characters (12 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "spider-man",
    x: -1250,
    y: 775,
    size: 112,
    rotate: -5,
  },
  {
    id: "pink-dino",
    x: -1065,
    y: 760,
    size: 110,
    rotate: 6,
  },
  {
    id: "stitch",
    x: -880,
    y: 780,
    size: 120,
    rotate: -4,
  },
  {
    id: "little-green-alien",
    x: -1264,
    y: 579,
    size: 126,
    rotate: 5,
  },
  {
    id: "woody-wink",
    x: -860,
    y: 576,
    size: 118,
    rotate: -5,
  },
  {
    id: "snoopy",
    x: -1123,
    y: 542,
    size: 104,
    rotate: -7,
  },
  {
    id: "pingu",
    x: -1325,
    y: 877,
    size: 96,
    rotate: 8,
  },
  {
    id: "totoro",
    x: -777,
    y: 673,
    size: 118,
    rotate: -4,
  },
  {
    id: "perry-the-platypus",
    x: -1363,
    y: 694,
    size: 103,
    rotate: -7,
  },
  {
    id: "gromit",
    x: -995,
    y: 582,
    size: 94,
    rotate: 4,
  },
  {
    id: "moomin",
    x: -1120,
    y: 908,
    size: 98,
    rotate: -4,
  },
  {
    id: "pink-croc-gold-star",
    x: -920,
    y: 926,
    size: 104,
    rotate: 5,
  },

  // ---------------------------------------------------------------------------
  // NORTH-EAST QUADRANT: School & desk accessories (13 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "pencil-sharpener",
    x: 560,
    y: -855,
    size: 98,
    rotate: -6,
  },
  {
    id: "crayon-box",
    x: 755,
    y: -865,
    size: 108,
    rotate: 5,
  },
  {
    id: "yellow-pencil",
    x: 960,
    y: -865,
    size: 104,
    rotate: -6,
  },
  {
    id: "blue-crayon",
    x: 1155,
    y: -860,
    size: 104,
    rotate: 6,
  },
  {
    id: "highlighter",
    x: 1335,
    y: -835,
    size: 102,
    rotate: -5,
  },
  {
    id: "spiral-notebook",
    x: 680,
    y: -690,
    size: 104,
    rotate: -5,
    marginNote: "School & desk kit",
    noteSide: "left",
  },
  {
    id: "book-stack",
    x: 865,
    y: -715,
    size: 108,
    rotate: 4,
  },
  {
    id: "open-book",
    x: 1215,
    y: -700,
    size: 108,
    rotate: -4,
  },
  {
    id: "tiny-paperclip",
    x: 1195,
    y: -448,
    size: 82,
    rotate: -7,
  },
  {
    id: "school-backpack",
    x: 1355,
    y: -645,
    size: 108,
    rotate: 5,
  },
  {
    id: "school-eraser",
    x: 945,
    y: -555,
    size: 98,
    rotate: 6,
  },
  {
    id: "wooden-ruler",
    x: 1125,
    y: -545,
    size: 104,
    rotate: -5,
  },
  {
    id: "craft-scissors",
    x: 1315,
    y: -475,
    size: 104,
    rotate: 6,
  },

  // ---------------------------------------------------------------------------
  // NORTH-WEST QUADRANT: Food & snacks (7 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "pizza",
    x: -1235,
    y: -835,
    size: 106,
    rotate: -6,
  },
  {
    id: "iced-coffee",
    x: -1025,
    y: -860,
    size: 98,
    rotate: -4,
  },
  {
    id: "burger",
    x: -825,
    y: -845,
    size: 104,
    rotate: 5,
    marginNote: "Fresh food & snacks",
    noteSide: "top",
  },
  {
    id: "french-fries",
    x: -1275,
    y: -645,
    size: 102,
    rotate: 4,
  },
  {
    id: "sandwich",
    x: -1055,
    y: -635,
    size: 100,
    rotate: -4,
  },
  {
    id: "pastry",
    x: -795,
    y: -650,
    size: 100,
    rotate: 6,
  },
  {
    id: "glazed-donut",
    x: -1185,
    y: -480,
    size: 94,
    rotate: 6,
  },
  // ---------------------------------------------------------------------------
  // FAR SOUTH QUADRANT: Games (8 stickers)
  // ---------------------------------------------------------------------------
  {
    id: "game-coin",
    x: -355,
    y: 995,
    size: 76,
    rotate: -7,
  },
  {
    id: "game-coral-key",
    x: 340,
    y: 985,
    size: 82,
    rotate: 8,
  },
  {
    id: "game-coin-stack",
    x: -485,
    y: 1140,
    size: 80,
    rotate: 4,
  },
  {
    id: "game-mint-gem",
    x: -165,
    y: 1110,
    size: 78,
    rotate: -5,
  },
  {
    id: "game-xp-badge",
    x: 135,
    y: 1145,
    size: 76,
    rotate: 5,
  },
  {
    id: "game-reward-chest",
    x: 445,
    y: 1125,
    size: 84,
    rotate: -4,
  },
  {
    id: "chess-knight",
    x: -85,
    y: 980,
    size: 94,
    rotate: -6,
  },
  {
    id: "ludo-die",
    x: 100,
    y: 988,
    size: 96,
    rotate: 4,
  },
  // FAR NORTH QUADRANT: Music (6 stickers)
  {
    id: "headphones",
    x: -170,
    y: -1080,
    size: 96,
    rotate: -7,
  },
  {
    id: "cassette",
    x: -35,
    y: -1140,
    size: 90,
    rotate: 5,
  },
  {
    id: "vinyl-record",
    x: 158,
    y: -1110,
    size: 100,
    rotate: 6,
  },
  {
    id: "electric-guitar",
    x: -211,
    y: -920,
    size: 102,
    rotate: -7,
  },
  {
    id: "microphone",
    x: 172,
    y: -965,
    size: 91,
    rotate: 6,
  },
  {
    id: "music-notes",
    x: -322,
    y: -1068,
    size: 82,
    rotate: -8,
  },
  // SOUTHEAST: Sports (6 stickers)
  {
    id: "badminton",
    x: 708,
    y: 975,
    size: 96,
    rotate: -6,
  },
  {
    id: "football",
    x: 870,
    y: 972,
    size: 90,
    rotate: 5,
  },
  {
    id: "table-tennis",
    x: 1125,
    y: 1015,
    size: 91,
    rotate: 5,
  },
  {
    id: "cricket-bat",
    x: 750,
    y: 1112,
    size: 102,
    rotate: -3,
  },
  {
    id: "cricket-ball",
    x: 874,
    y: 1140,
    size: 77,
    rotate: -6,
  },
  {
    id: "cricket-stumps",
    x: 1004,
    y: 1126,
    size: 98,
    rotate: 4,
  },
  // FAR NORTHEAST: Retro Tech
  { id: "crt-monitor", x: 947, y: -1080, size: 116, rotate: -5 },
  { id: "mechanical-keyboard", x: 1120, y: -1102, size: 108, rotate: 5 },
  { id: "wired-mouse", x: 1260, y: -1035, size: 90, rotate: 8 },
  { id: "floppy-disk", x: 752, y: -1070, size: 87, rotate: -8 },
  { id: "instant-camera", x: 586, y: -1038, size: 100, rotate: 5 },
  // NORTHWEST: Food & snacks
  { id: "ramen-bowl", x: -1288, y: -1031, size: 112, rotate: -5 },
  { id: "onigiri", x: -1105, y: -1048, size: 92, rotate: 6 },
  { id: "strawberry", x: -932, y: -1018, size: 83, rotate: -9 },
  { id: "fried-egg", x: -752, y: -1038, size: 88, rotate: 6 },
  { id: "soft-serve-cone", x: -966, y: -434, size: 98, rotate: -9 },
  // NORTH: Nature & weather
  { id: "potted-cactus", x: -510, y: -953, size: 102, rotate: -4 },
  { id: "monstera-leaf", x: -494, y: -731, size: 89, rotate: -12 },
  { id: "snail", x: -33, y: -822, size: 101, rotate: 3 },
  { id: "butterfly", x: 390, y: -829, size: 90, rotate: 8 },
  { id: "crescent-moon", x: 505, y: -597, size: 93, rotate: -6 },
  // SOUTH: Symbols & marks
  { id: "torn-masking-tape", x: -503, y: 833, size: 103, rotate: -8 },
  { id: "map-pin", x: 176, y: 677, size: 89, rotate: 6 },
  { id: "hand-drawn-x", x: -123, y: 744, size: 78, rotate: -6 },
  { id: "corner-brackets", x: 502, y: 710, size: 91, rotate: 3 },
  // WEST: Arrows & flow
  { id: "dotted-trail", x: -1215, y: 204, size: 98, rotate: -6 },
] as const;

export interface ResolvedCanvasStickerPlacement extends CanvasStickerPlacement {
  category: StickerCategory;
}

export const canvasPlacements: readonly ResolvedCanvasStickerPlacement[] =
  stickerPlacements.map((placement) => ({
    ...placement,
    x: Math.round(placement.x * CANVAS_SPREAD),
    y: Math.round(placement.y * CANVAS_SPREAD),
    mobileY:
      placement.mobileY === undefined
        ? undefined
        : Math.round(placement.mobileY * CANVAS_SPREAD),
    category: findStickerMeta(placement.id)?.category ?? "ocean",
  }));

const canvasPlacementById = new Map<string, ResolvedCanvasStickerPlacement>(
  canvasPlacements.map((item) => [item.id, item]),
);

export function clampCanvasStickerOffsetY(
  placement: CanvasStickerPlacement,
  offsetY: number,
) {
  // A saved drag offset must keep the sticker on the sheet at either breakpoint.
  const mobileY = placement.mobileY ?? placement.y;
  const min = -CANVAS_WORLD.halfHeight - Math.min(placement.y, mobileY);
  const max = CANVAS_WORLD.halfHeight - Math.max(placement.y, mobileY);
  return Math.min(Math.max(offsetY, min), max);
}

export function findCanvasPlacement(
  id: string,
): ResolvedCanvasStickerPlacement | undefined {
  return canvasPlacementById.get(id);
}
