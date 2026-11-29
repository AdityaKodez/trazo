#!/usr/bin/env node
/**
 * Comprehensive benchmark for `isStickerSearchKeyboardMash`.
 *
 * Run with:
 *   node --no-warnings --experimental-strip-types scripts/benchmark-keyboard-mash.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isStickerSearchKeyboardMash } from "../config/i18n/keyboard-mash.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

/** @type {Record<string, { expected: boolean; cases: string[] }>} */
const CURATED_SUITES = {
  // ── POSITIVE SUITES (expected: true) ───────────────────────────────────────
  "pos:row-walks": {
    expected: true,
    cases: [
      "qwerty", "qwert", "qwertyui", "qwertyuiop", "qwer", "wert", "erty", "rtyu", "tyui", "yuio", "uiop",
      "werty", "ertyu", "rtyui", "tyuio", "yuiop", "wertyu", "ertyui", "rtyuio", "tyuiop",
      "asdf", "asdfg", "asdfgh", "asdfghj", "asdfghjk", "asdfghjkl", "sdfg", "dfgh", "fghj", "ghjk", "hjkl",
      "sdfgh", "dfghj", "fghjk", "ghjkl", "sdfghj", "dfghjk", "fghjkl", "sdfghjk", "dfghjkl",
      "zxcv", "zxcvb", "zxcvbn", "zxcvbnm", "xcvb", "cvbn", "vbnm", "xcvbn", "cvbnm", "xcvbnm",
      "poiu", "poiuyt", "poiuytre", "poiuytrewq", "oiuyt", "iuytre", "uytrew", "ytrewq", "trewq", "rewq",
      "lkjh", "lkjhg", "lkjhgf", "lkjhgfd", "lkjhgfds", "lkjhgfdsa", "kjhgf", "jhgfd", "hgfds", "gfdsa", "fdsa",
      "mnbv", "mnbvc", "mnbvcx", "mnbvcxz", "nbvcx", "bvcxz", "vcxz",
      "qwertz", "qwertzuiop", "azerty", "azertyuiop", "aoeuidhtns", "arstgmneio",
      "asdfghjkl;", "asdfghjkl;'", "qwertyuiop[]", "zxcvbnm,./", ";lkjh", ";lkjhgf", ".,mnbv", "/.,mnb",
    ],
  },

  "pos:column-diagonal-sweeps": {
    expected: true,
    cases: [
      "qazwsx", "qazwsxedc", "wsxedcrfv", "edcrfvtgb", "rfvtgbyhn", "tgbyhnujm", "yhnujmik",
      "qazxsw", "zaqwsx", "xswedc", "qscwdv", "plmokn", "okmijn", "ijnuhb", "uhbygv", "ygvtfc", "tfcrdx",
      "qweasd", "asdzxc", "qweasdzxc", "qwerasdfzxcv", "werdfg", "ertsdf", "tyughj", "uiopjkl", "iopklm",
      "qazplm", "wsxokn", "qpalzm", "qpalzmwo", "1qaz2wsx", "1qaz2wsx3edc", "1q2w3e4r", "1q2w3e4r5t",
      "q1w2e3r4", "q1w2e3r4t5", "a1s2d3f4", "a1s2d3f4g5", "2wsx3edc", "1qaz", "2wsx", "3edc", "4rfv", "5tgb",
      "6yhn", "7ujm", "qweasdzxcv", "rtyfghvbn", "rtyufghjvbnm", "qwertasdfgzxcvb", "werasdfzxc",
      "qazwsxedcrfv", "plokijuhyg", "zmxncbv", "zmxncbvalskdjfhg", "mznxbcv", "mznxbcvlaksjdhfg",
    ],
  },

  "pos:two-hand-alternating": {
    expected: true,
    cases: [
      "fjdksla", "fjdksla;", "jfkdls", "jfkdlsa", "djfkls", "kfjdhg", "slkdjf", "ajsdhf", "askdjf",
      "fjdhgs", "kdjfhg", "alskdjfhg", "laskdjfhg", "apslkdjfhg", "fjghdksl", "ghjklasdf", "jklasdf",
      "fjdksl", "ajksdhfkjashdf", "skdjfhlskdjfh", "dhfjskal", "ksjdhfg", "lksjdfh", "dskfjghsdkfjgh",
      "aslkdfjhaslkdfjh", "qpwoei", "qpwoeiruty", "woeiruty", "qwoieuroiqwue", "asodifjasodifj",
      "ajsdhfaksjdfh", "alskdj", "aslkdj", "dfkljg", "fkjshd", "ajksdf", "ksjdf", "lskdj", "dkfjg",
      "weroiu", "iuweyriuweyr", "eoiwruqpoiwuer", "oaiwuefoaiwuef", "asidufhasidufh", "aoisdjfaoisdjf",
      "aoisdufhaosiduf", "sdafsdafsdaf", "asdfjkl;", "asdf;lkj", "a;sldkfj", ";alskdjf", "s;ldkfj",
      "dkfj;alskdjf", "f;j;d;k;s;l;a", "fjfjfjfj", "dkdkdkdk", "slslslsl", "ghghghgh", "jfjfjfjf",
      "djdjdjdj", "kjkjkjkj", "lklklklk", "fjdkslap", "fjghdksla", "dkslajf", "kldsjaf", "alskdfj",
      "pqowieuryt", "qweoiu", "asodifj", "laksjdf", "poiqweu", "pwoeir", "slkdjfa", "akjsdhf", "fjsdlk",
      "ajksdhfkajsdhf", "skdjfhgskdjfhg", "lkjhasdf", "jklhgfdsa", "fdsajkl;", "asdfghlkj",
    ],
  },

  "pos:repeated-keys-and-slips": {
    expected: true,
    cases: [
      "aaaaa", "sssssss", "dddddd", "ffffff", "gggggg", "hhhhhh", "jjjjjj", "kkkkkk", "llllll",
      "qqqqqq", "xxxxxx", "vvvvvv", "mmmmmm", "zzzzzz", "111111", "000000", "999999", "5555555",
      "aaaaaaaas", "sssssssd", "jjjjjjjk", "fffffffg", "kkkkkkkkkl", "ddddddddf", "aaaaabaaaa",
      "hhhhhhjhhh", "ggggggfggg", "dfffffff", "kjjjjjjj", "saaaaaaa", "lkkkkkkk",
      "ggggggghhhhhh", "fffffdddddd", "jjjjjkkkkk", "aaaaasssss", "ddddddfffff", "qqqqqwwwww",
      "zzzzzxxxxx", "ああああああ", "おおおおおお", "啊啊啊啊啊", "kkkkkllll", "ffffffggggg",
    ],
  },

  "pos:rhythmic-repeated-chunks": {
    expected: true,
    cases: [
      "asdasd", "asdasdasd", "sdfsdf", "sdfsdfsdf", "dfgdfg", "fghfgh", "ghjghj", "jkljkl",
      "qweqwe", "qweqweqwe", "werwer", "zxczxc", "xcvxcv", "cvbcvb", "bnmbnm", "uiouio", "iopiop",
      "rtyrty", "tyutyu", "sdfsd", "asdfs", "asdfa", "asdfas", "asdfsadf", "sadfasdf", "dfasdfas",
      "sdfsadfa", "qwerqwer", "uiopuiop", "asdfqwer", "zxcsdf", "jkl;jkl;", "fjfjfj", "dkdkdk",
      "jkjkjk", "xzxzxz", "qazqaz", "wsxwsx", "edcedc", "vbnvbn", "kljklj", "gfhgfh", "sdfasdf",
      "dfasdf", "asdfasdf", "zxcvzxcv", "hjklhjkl", "qwertyqwerty", "lkjlkj", "mnbmnb", "tytytyty",
    ],
  },

  "pos:random-gibberish": {
    expected: true,
    cases: [
      "xkqjvz", "bxzvqp", "qxvzjk", "zqxjkv", "vbnmjk", "wqrtxz", "kgjfdh", "pqlzmx", "dfjghk",
      "vmbnxc", "xckjvh", "bvxczn", "qwpzox", "zxmcnbv", "lkqjwh", "hgfdsaqw", "trwqazx",
      "vfrtgbnhy", "kjhgfd", "asdqwezxc", "fghjkltyu", "weruiopasdf", "ksjdhf", "djfhk", "sjdfh",
      "kljsdf", "gfhjkl", "bnmvxc", "gufkjhds", "qowierup", "zxoicuv", "vbnmwer", "kjhgasdf",
      "ejrkwt", "wueiryt", "oaiusdf", "iuqweyr", "xczvbn", "bvnmxz", "fkgjhd", "dfghjk", "cvbnm,",
      "asdfg;", "hjklyui", "jkluio", "sdfwer", "xcvsdf", "bnmghj", "vbnfgh", "ertdfg", "tyfghj",
      "yuighj", "iopjkl", "asdwqe", "sdafge", "kjsdfhgkjsdhfg", "nvmbcxzvmbn", "hjklfdsa",
      "ytrewqasdf", "uiophjkl", "bvcxzlkj", "dfghjkl;", "mnbvcxzlkj", "kjhgfdsapoiu",
      "asdfghjklqwerty", "zxcvbnmasdfghjkl", "qwertyuiopasdfghjkl", "xjkqwpzv", "fqzvwxkj",
      "kzvqmxpj", "wqxjzvkb", "jpxzqvkw", "zxcqweasd", "jhgfpoiuy", "bnmcvxz", "rtyuiasdfg",
      "ghjklzxcvb", "qwrtypsdfg", "xcvbnfghjk", "plmkoijnbhu", "zxasqw", "cvdfre", "bnghty",
      "mnbjkluio", "lkjpoiuyt", "fdsarewq", "vcxzrewq", "kjhgmnbv", "dfgcvbn", "wertydfgh",
    ],
  },

  "pos:multi-token-spaced": {
    expected: true,
    cases: [
      "asdf jkl;", "sadf sdfg", "lkj hgf dsa", "asd fgh jkl", "djfk lsdjf", "qwer asdf zxcv",
      "fkjsh dfkjshd", "a s d f g h", "q w e r t y", "z x c v b n", "asdfgh jkl;", "skdjf lksdjf",
      "fjdk slaj", "qwe rty uio", "zxc vbn m,.", "lkjh gfds", "asdf fdsa", "dfgh jkll", "jkl asdf",
      "ksjdfh ksjdfh", "ajsdhf kjasdhf", "qwe asd zxc", "sdfg hjkl", "poiu ytre", "mnbv cxz",
      "dfkjg lskdjf", "ajsdf hkasjdf", "qwer tyui op", "asdf ghjk l;", "zxcv bnm",
    ],
  },

  "pos:digits-symbols-mixed": {
    expected: true,
    cases: [
      "123456", "1234567", "1234567890", "0987654321", "234567", "345678", "4567890", "9876543",
      "123123123", "12341234", "asdf1234", "123qwe", "qwe123", "zxc123", "qwerty123", "asdfgh123",
      "234wer", "345ert", "1234qwer", "7890uiop", "qaz123", "wsx234", "123qweasd", "qwer1234asdf",
      "!@#$%", "!@#$%^", "!@#$%^&*", "!@#$%^&*()", "~!@#$", "^&*()", ";;;", ";;;;", "///", "////",
      ",,,", "...", "[[[[", "]]]]", "\\\\\\\\", "=-=-=-", "-=-=-=", ",.,.,.", "/.,/.,", ";';';'",
      "[][][]", "===", "+++", "$$$", "^^^", "~~~", "***", "???", "!!!", "?!?!?!", "asdf!@#", "jkl;[]",
      "12345678", "87654321", "567890", "qwe!@#", "asd$%^", "zxc&*(", "90-=p[]", "12345qwert",
    ],
  },

  "pos:case-and-fullwidth": {
    expected: true,
    cases: [
      "ASDFGHJKL", "QwErTyUiOp", "ＡＳＤＦＧＨＪＫＬ", "ＱＷＥＲＴＹ", "１２３４５６７",
      "AsDfJkL;", "ZXCVBNM", "FKJSHDFKJSHD", "  asdfgh  ", "  QWERTY  ", "ＡＳＤＦ　ＪＫＬ；",
      "PoIuYtReWq", "LkJhGfDsA", "QaZwSxEdC", "FjDkSlA;", "！！＠＃＄％",
    ],
  },

  // ── NEGATIVE SUITES (expected: false) ──────────────────────────────────────
  "neg:short-and-acronyms": {
    expected: false,
    cases: [
      "", " ", "a", "x", "q", "z", "?", "!", "??", "!!", "cat", "dog", "sun", "ai", "ui", "ux",
      "js", "ts", "tsx", "jsx", "3d", "2d", "xp", "hp", "mp", "ok", "no", "hi", "yo", "gg", "wp",
      "tv", "dj", "cd", "lp", "qr", "vr", "ar", "hd", "4k", "px", "css", "svg", "png", "pdf", "gif",
      "npm", "cli", "api", "sdk", "mcp", "llm", "gpt", "rgb", "hex", "hsl", "url", "faq", "diy",
      "vip", "mvp", "ceo", "cto", "omg", "lol", "wtf", "idk", "tbh", "imo", "fyi", "wip", "tbd",
      "brb", "afk", "smh", "ngl", "irl", "btw", "uwu", "owo", "xd", "sfx", "vfx", "cgi", "rpg",
      "mmo", "npc", "fps", "bpm", "nyc", "ufo", "dna", "gym", "sky", "fly", "cry", "try", "shy",
      "spy", "dry", "fry", "sly", "why", "wax", "fox", "box", "owl", "bee", "ant", "bug", "bat",
      "rat", "pig", "cow", "hen", "egg", "pie", "tea", "jam", "cup", "mug", "hat", "cap", "tie",
      "bow", "bag", "key", "car", "bus", "van", "jet", "gem", "map", "pin", "pen", "ink", "art",
      "web", "app", "dev", "bot", "zzz", "hmm", "umm", "oof", "yay", "aww", "boo", "meh", "red",
      "blu", "grn", "blk", "wht", "pnk", "org", "ylw", "prp", "rgb", "hsv", "cmyk", "html", "http",
      "json", "yaml", "toml", "wasm", "grpc", "sql", "xml", "csv", "txt", "zip", "tar", "dmg",
      "exe", "ios", "mac", "ps5", "nes", "snes", "gba", "xbox", "kpop", "jpop", "lofi", "y2k",
    ],
  },

  "neg:everyday-sticker-queries": {
    expected: false,
    cases: [
      "butterfly", "dinosaur", "unicorn", "mermaid", "narwhal", "axolotl", "capybara", "hedgehog",
      "raccoon", "squirrel", "penguin", "flamingo", "peacock", "toucan", "parrot", "pigeon",
      "sparrow", "ostrich", "cheetah", "leopard", "panther", "giraffe", "elephant", "kangaroo",
      "platypus", "chameleon", "salamander", "caterpillar", "ladybug", "firefly", "bumblebee",
      "scorpion", "tarantula", "centipede", "millipede", "manatee", "walrus", "pelican", "seagull",
      "albatross", "barnacle", "anemone", "nautilus", "cuttlefish", "stingray", "hammerhead",
      "swordfish", "barracuda", "piranha", "goldfish", "clownfish", "pufferfish", "anglerfish",
      "avocado", "broccoli", "spaghetti", "pineapple", "watermelon", "chocolate", "cupcake",
      "pancake", "waffle", "burrito", "croissant", "pretzel", "bagel", "muffin", "cookie",
      "brownie", "lollipop", "popsicle", "marshmallow", "espresso", "cappuccino", "matcha",
      "ramen", "sushi", "onigiri", "boba", "bubble tea", "ice cream", "hot dog", "french toast",
      "fried egg", "birthday cake", "green tea", "cherry blossom", "palm tree", "christmas tree",
      "maple leaf", "four leaf clover", "shooting star", "crescent moon", "full moon", "black hole",
      "solar system", "outer space", "hot air balloon", "paper airplane", "magnifying glass",
      "light bulb", "paint brush", "color palette", "sticky note", "push pin", "paper clip",
      "safety pin", "alarm clock", "hour glass", "magic wand", "crystal ball", "treasure map",
      "pirate ship", "rubber duck", "teddy bear", "snow globe", "wind chime", "dream catcher",
      "origami crane", "lucky cat", "shiba inu", "red panda", "polar bear", "koala bear",
      "sea otter", "killer whale", "blue whale", "great white shark", "baby elephant", "cute bunny",
      "happy ghost", "spooky pumpkin", "witch hat", "wizard hat", "coffee mug", "water bottle",
      "soda can", "wine glass", "beer mug", "pizza slice", "taco tuesday", "sushi roll",
      "ramen bowl", "bento box", "donut shop", "bakery", "astronaut", "telescope", "microscope",
      "submarine", "helicopter", "skateboard", "snowboard", "surfboard", "basketball", "volleyball",
      "football", "baseball", "badminton", "gymnastics", "archery", "trampoline", "saxophone",
      "xylophone", "accordion", "harmonica", "tambourine", "drumstick", "synthesizer", "turntable",
      "metronome", "lighthouse", "windmill", "skyscraper", "pyramid", "castle", "igloo", "volcano",
      "waterfall", "glacier", "mountain", "campfire", "lantern", "compass", "backpack", "suitcase",
      "umbrella", "sunglasses", "sneakers", "sweater", "scarf", "beanie", "headphones", "keyboard",
      "controller", "joystick", "laptop", "smartphone", "camera", "polaroid", "television",
      "projector", "battery", "magnet", "wrench", "hammer", "screwdriver", "scissors", "stapler",
      "clipboard", "calendar", "envelope", "postcard", "bookmark", "notebook", "dictionary",
      "graduation", "celebration", "anniversary", "halloween", "valentine", "christmas", "thanksgiving",
    ],
  },

  "neg:hard-english-words": {
    expected: false,
    cases: [
      // Single-row top row
      "typewriter", "proprietor", "perpetuity", "repertoire", "pepperwort", "pewter", "poetry",
      "pottery", "pretty", "proper", "purple", "puppets", "quiet", "quitter", "require", "retire",
      "rewire", "ripper", "router", "rupee", "territory", "tipper", "topper", "torture", "tower",
      "tripe", "trooper", "troupe", "twerp", "twitter", "upper", "utopia", "weep", "were", "wipe",
      "wire", "worry", "write", "writer", "yeti", "your", "yurt",
      // Single-row home row
      "alfalfa", "ashfall", "dallas", "dash", "fads", "fall", "falls", "flag", "flags", "flak",
      "flash", "flask", "flasks", "gala", "gall", "gash", "glad", "glass", "half", "hall", "halls",
      "hash", "hags", "jags", "lads", "lags", "lash", "saga", "salad", "salsa", "sash", "shad",
      "shag", "shah", "shall", "skald", "slag", "slash", "halfglass", "glassflask", "flagstaff",
      "flashcard", "flashcards",
      // Left-hand & right-hand words
      "stewardesses", "stewardess", "sweaterdresses", "aftereffects", "desegregated", "reverberated",
      "watercress", "aftertaste", "cataracts", "dwarfs", "dwarfed", "redressed", "staggered",
      "lollipop", "monopoly", "homophony", "polyphony", "opinion", "onion", "million", "billion",
      "minions", "minimum", "pumpkin", "plump", "mummy", "nylon", "lymph", "nymph", "hymn",
      "myopic", "joyful", "jolly", "holly", "pinion", "union", "unholy", "homily",
      // Heavy consonant clusters / vowel-light / rare letters
      "rhythm", "rhythms", "rhythmic", "strengths", "twelfths", "angsts", "lengths", "knights",
      "watchstrap", "catchphrase", "latchstring", "postscript", "matchstick", "nightshift",
      "witchcraft", "highschool", "backstroke", "offspring", "downstream", "sightseeing",
      "lightweight", "flashlight", "toothbrush", "paintbrush", "earthworm", "blacksmith",
      "thunderbolt", "background", "screenshot", "windshield", "wristband", "stopwatch",
      "nightmare", "playground", "strawberry", "grapefruit", "dragonfly", "hummingbird",
      "chipmunk", "chrysanthemum", "pterodactyl", "triceratops", "tyrannosaurus", "cryptocurrency",
      "cyberpunk", "synthwave", "typescript", "javascript", "postgresql", "kubernetes", "blockchain",
      "dashboard", "dropdown", "checkbox", "wireframe", "prototype", "thumbnail", "workflow",
      "markdown", "sphinx", "sphynx", "lynx", "lynxes", "glyph", "glyphs", "nymphs", "myth",
      "myths", "mythic", "crypt", "crypts", "cryptic", "psych", "psychic", "syzygy", "tryst",
      "trysts", "cyst", "cysts", "sync", "pygmy", "myrrh", "byway", "flyby", "chrysalis",
      "twelfth", "sixth", "sixths", "fifths", "eighths", "thousandths", "warmths", "depths",
      "widths", "breadths", "healths", "wealths", "stealths", "months", "tenths", "ninths",
      "sevenths", "sculpts", "scripts", "prompts", "attempts", "tempts", "exempts", "contempts",
      "glimpsed", "bursts", "firsts", "thirsts", "worlds", "ghosts", "crusts", "frosts", "trusts",
      "twists", "wrists", "chests", "crests", "beasts", "feasts", "priests", "artists", "tourists",
      "scientists", "dentists", "cyclists", "stylists", "playlists", "checklists", "waitlists",
      "sparkling", "sprinkling", "twinkling", "wrinkling", "crinkling", "scrambling", "stumbling",
      "stretched", "scratched", "sketched", "switched", "stitched", "snatched", "matched", "watched",
      "thoughtful", "breakthrough", "throughput", "christmassy", "chestnut", "wristwatch",
      "hopscotch", "butterscotch", "sassafras", "knickknack", "zigzag", "jazzy", "fuzzy", "fizzy",
      "dizzy", "pizzazz", "razzmatazz", "buzzword", "quizzical", "squeeze", "squishy", "squawk",
      "squeak", "squeal", "squint", "squirt", "squirm", "squid", "kitsch", "putsch", "borscht",
      "schnitzel", "dachshund", "schadenfreude", "zeitgeist", "poltergeist", "wanderlust",
      "kindergarten", "flabbergasted", "gobbledygook", "hullabaloo", "kerfuffle", "brouhaha",
      "balderdash", "pumpernickel", "knickerbocker", "whippersnapper", "lackadaisical",
    ],
  },

  "neg:realistic-typos": {
    expected: false,
    cases: [
      "butterfy", "buterfly", "buttrefly", "dinsoaur", "dinasaur", "dinosuar", "octpus", "octupus",
      "octopuss", "jelyfish", "jellyfsh", "strwberry", "strawbery", "mushrom", "mushrrom",
      "mushrooom", "spakle", "sprkle", "sparkel", "headphnes", "headphons", "microphne",
      "micrphone", "guitr", "gutar", "guitaar", "casete", "cassete", "backpck", "bckpack",
      "notebok", "notbook", "scisors", "scissrs", "sharpner", "shrpener", "pencle", "pencill",
      "crayn", "highligter", "hghlighter", "sandwhich", "sndwich", "hamburgr", "brger", "croisant",
      "avacado", "avocdo", "brocoli", "spagetti", "pineaple", "watermlon", "wtrmelon", "chocolte",
      "icecrem", "cupcke", "pncake", "wafle", "burito", "sushii", "matchaa", "espreso", "capuccino",
      "unicrn", "mermad", "narwal", "axlotl", "capybra", "hedghog", "racoon", "squirel", "pengun",
      "flmingo", "pecock", "tucan", "parot", "girafe", "elephnt", "kangroo", "platpus", "chamelon",
      "caterpilar", "ladybg", "firefy", "bumblebe", "seahrse", "dolphn", "strfish", "trtle",
      "shrmp", "crb", "jelifish", "rnibow", "rnbow", "lghtning", "thnder", "snwflake", "mountin",
      "volcno", "watrfall", "cactuss", "sunflwer", "lavnder", "blosom", "christms", "haloween",
      "valntine", "brthday", "baloon", "confeti", "ribboon", "envelpe", "pprclip", "calender",
      "hourglas", "telescpe", "microscpe", "lghtbulb", "scredriver", "submrine", "helicpter",
      "astrnaut", "satelite", "constelation", "skelton", "zombe", "vmpire", "drgon", "phoenx",
      "princes", "pirte", "smurai", "skteboard", "basktball", "saxphone", "xylphone", "stckers",
      "kboard", "doodel", "sktch", "arroww", "hart", "starr", "clowd", "flwer", "piza", "coffe",
      "donutt", "roket", "tropy", "crwon", "checkmrk",
    ],
  },

  "neg:multilingual-and-scripts": {
    expected: false,
    cases: [
      // European Latin
      "corazón", "estrella", "mariposa", "arcoíris", "pegatina", "dibujo", "coeur", "étoile",
      "papillon", "nuage", "soleil", "flèche", "gâteau", "fromage", "grenouille", "escargot",
      "champignon", "oiseau", "schmetterling", "wolke", "blume", "sonne", "pfeil", "bleistift",
      "kuchen", "frosch", "schnecke", "regenbogen", "geburtstag", "freundschaft", "schlüssel",
      "coração", "cachorro", "borboleta", "cogumelo", "raposa", "farfalla", "nuvola", "freccia",
      "matita", "gwiazda", "księżyc", "pszczoła", "chrząszcz", "szczęście", "przyjaciel",
      "hvězda", "vlinder", "stjärna", "hjärta", "yıldız", "çiçek", "kedi", "cwtch",
      // Romaji & Pinyin
      "kawaii", "sakura", "hoshi", "tsuki", "taiyou", "kumo", "hana", "sakana", "kurage", "iruka",
      "kitsune", "kinoko", "enpitsu", "kureyon", "nooto", "hasami", "keeki", "koohii", "doonatsu",
      "ongaku", "gitaa", "maiku", "yajirushi", "haato", "kirakira", "mendako", "usagi", "tanuki",
      "shiba", "maomi", "xiaomao", "xingxing", "aixin", "taiyang", "yueliang", "duoyun", "xiaohua",
      "haiyang", "zhangyu", "haigui", "haitun", "mogu", "huli", "qianbi", "bijiben", "kafei",
      "dangao", "pisa", "hanbao", "shutiao", "yinyue", "erji", "jita", "huojian", "huangguan", "jiangbei",
      // Non-Latin scripts
      "小猫", "可爱小狗", "星空", "海洋生物", "手绘贴纸", "找不到", "かわいい", "うさぎ",
      "ペンギン", "イラスト", "きらきら", "たこ焼き", "고양이", "강아지", "하트", "스티커",
      "кошка", "звезда", "сердце", "привет", "قطة", "نجمة",
    ],
  },

  "neg:brands-tech-numbers-emoticons-slang": {
    expected: false,
    cases: [
      // Pop culture / brands / tech
      "pikachu", "pokemon", "kirby", "mario", "luigi", "zelda", "totoro", "ghibli", "snoopy",
      "garfield", "pusheen", "sanrio", "kuromi", "cinnamoroll", "mymelody", "pompompurin",
      "keroppi", "pochacco", "miffy", "rilakkuma", "sumikko", "tamagotchi", "minecraft", "roblox",
      "fortnite", "valorant", "genshin", "metroid", "splatoon", "hollow knight", "stardew",
      "celeste", "undertale", "omori", "nyan cat", "pepe", "doge", "wojak", "figma", "notion",
      "vercel", "nextjs", "nextjs16", "react19", "svelte5", "vue3", "tailwind", "shadcn", "trazo",
      "github", "discord", "spotify", "youtube", "instagram", "tiktok", "reddit", "twitch", "steam",
      "nintendo", "playstation", "iphone", "macbook", "airpods", "lo-fi", "cottagecore", "vaporwave",
      "steampunk", "pixel art", "8bit", "8-bit", "16-bit", "3d icon", "2d art", "svg icon", "ui/ux",
      "html5", "css3", "es2025", "web3", "gpt-4", "claude", "gemini", "llama3", "midjourney",
      "dalle", "v0", "c++", "c#", "f#", "node.js", "next.js", "vue.js", "nuxt", "astro", "remix",
      "prisma", "trpc", "graphql", "docker", "linux", "ubuntu", "macos", "windows", "android", "ios18",
      // Meaningful numbers / hashtags / versions
      "404", "500", "200", "100", "100%", "2025", "2026", "90s", "80s", "70s", "24/7", "365",
      "5 star", "626", "#1", "#art", "#cat", "#cute", "#love", "#music", "v2", "v1.0", "mp3",
      "mp4", "1080p", "720p", "60fps",
      // Emoji, emoticons, kaomoji, expressive slang, world food
      "❤️", "🐱", "🌊", "⭐", "✨", "🔥", "💀", "🎉", "🍕", "☕", "🚀", "⚡", "✨✨✨", "❤️❤️❤️",
      ":)", ":-)", ":(", ":-(", ":D", ":-D", ";)", ";-)", "<3", "</3", "^_^", "^-^", ">_<", "T_T",
      ";_;", "o_o", "O_O", "u_u", "-_-", ":3", "xD", "XD", "¯\\_(ツ)_/¯",
      "hahaha", "hehehe", "lolol", "lalala", "nanana", "woohoo", "yipee", "yippee", "boohoo",
      "uhhh", "hmmm", "ahhh", "ohhh", "woah", "whoa", "bruh", "yeet", "meow", "woof", "oink",
      "quack", "chirp", "rawr", "purr", "blep", "mlem", "bonk", "boop", "smol", "chonk", "chonky",
      "floof", "birb", "snek", "doggo", "pupper", "kitter", "kitty", "mochi", "dango", "bento",
      "pocky", "taiyaki", "takoyaki", "okonomiyaki", "gyoza", "tempura", "tonkatsu", "udon", "soba",
      "bibimbap", "kimchi", "tteokbokki", "bulgogi", "pho", "banh mi", "pad thai", "tikka masala",
      "samosa", "naan", "churro", "empanada", "quesadilla", "guacamole", "jalapeno", "tiramisu",
      "gelato", "cannoli", "macaron", "eclair", "brioche", "focaccia", "ciabatta", "baklava",
      "falafel", "hummus", "shawarma", "kebab", "pierogi", "goulash", "paella", "gazpacho",
      "ceviche", "poutine", "beignet", "gumbo", "jambalaya",
    ],
  },
};

// ── HELD-OUT PROCEDURAL & CORPUS GENERALIZATION SUITE ────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHeldOutSuites() {
  const rand = mulberry32(20261129);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));

  // 1) Procedural positive mashes (400 unseen cases across 6 realistic mashing behaviors)
  const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  const leftHome = "asdfg";
  const rightHome = "hjkl;";
  const leftKeys = "qwertasdfgzxcvb";
  const rightKeys = "yuiophjklnm";
  const allAlpha = "abcdefghijklmnopqrstuvwxyz";

  const heldOutPos = new Set();

  // Style A: two-hand home-row / middle-row slam (lengths 7-18)
  while (heldOutPos.size < 80) {
    const len = randInt(7, 18);
    let s = "";
    let left = rand() < 0.5;
    for (let i = 0; i < len; i++) {
      const pool = left ? leftHome : rightHome;
      const ch = pool[Math.floor(rand() * pool.length)];
      if (ch === ";" && rand() < 0.6) {
        s += "hjkl"[Math.floor(rand() * 4)];
      } else {
        s += ch;
      }
      if (rand() < 0.72) left = !left;
    }
    heldOutPos.add(s);
  }

  // Style B: single-row random mash (lengths 7-16, avoiding pure English words)
  const singleRowTarget = heldOutPos.size + 70;
  while (heldOutPos.size < singleRowTarget) {
    const row = pick(rows);
    const len = randInt(7, 16);
    let pos = randInt(0, row.length - 1);
    let s = row[pos];
    for (let i = 1; i < len; i++) {
      const step = pick([-2, -1, -1, 1, 1, 2]);
      pos = Math.max(0, Math.min(row.length - 1, pos + step));
      s += row[pos];
    }
    heldOutPos.add(s);
  }

  // Style C: keyboard neighborhood walk across rows (lengths 8-18)
  const walkTarget = heldOutPos.size + 80;
  while (heldOutPos.size < walkTarget) {
    const len = randInt(8, 18);
    let r = randInt(0, 2);
    let c = randInt(0, rows[r].length - 1);
    let s = rows[r][c];
    for (let i = 1; i < len; i++) {
      r = Math.max(0, Math.min(2, r + pick([-1, 0, 0, 1])));
      c = Math.max(0, Math.min(rows[r].length - 1, c + pick([-1, 0, 1])));
      s += rows[r][c];
    }
    heldOutPos.add(s);
  }

  // Style D: two-hand alternating across all rows (lengths 8-18)
  const altTarget = heldOutPos.size + 70;
  while (heldOutPos.size < altTarget) {
    const len = randInt(8, 18);
    let s = "";
    let left = rand() < 0.5;
    for (let i = 0; i < len; i++) {
      const pool = left ? leftKeys : rightKeys;
      s += pool[Math.floor(rand() * pool.length)];
      if (rand() < 0.8) left = !left;
    }
    heldOutPos.add(s);
  }

  // Style E: uniform random letter mash (lengths 8-16)
  const randTarget = heldOutPos.size + 60;
  while (heldOutPos.size < randTarget) {
    const len = randInt(8, 16);
    let s = "";
    for (let i = 0; i < len; i++) {
      s += allAlpha[Math.floor(rand() * allAlpha.length)];
    }
    heldOutPos.add(s);
  }

  // Style F: multi-token spaced mash (2-3 chunks of 4-7 chars)
  const spacedTarget = heldOutPos.size + 40;
  while (heldOutPos.size < spacedTarget) {
    const chunks = [];
    const nChunks = randInt(2, 3);
    for (let k = 0; k < nChunks; k++) {
      const len = randInt(4, 7);
      let s = "";
      let r = randInt(0, 2);
      let c = randInt(0, rows[r].length - 1);
      for (let i = 0; i < len; i++) {
        s += rows[r][c];
        r = Math.max(0, Math.min(2, r + pick([-1, 0, 0, 1])));
        c = Math.max(0, Math.min(rows[r].length - 1, c + pick([-1, 0, 1])));
      }
      chunks.push(s);
    }
    heldOutPos.add(chunks.join(" "));
  }

  // 2) Held-out real words extracted from repo documentation/messages/catalog + synthetic 1-edit typos
  const corpusFiles = [
    "README.md",
    "config/i18n/messages.ts",
    "packages/trazo/README.md",
    "packages/trazo/skills/trazo-stickers/SKILL.md",
  ];
  const curatedNegSet = new Set(
    Object.values(CURATED_SUITES)
      .filter((s) => !s.expected)
      .flatMap((s) => s.cases.map((c) => c.toLowerCase())),
  );
  const curatedPosSet = new Set(
    Object.values(CURATED_SUITES)
      .filter((s) => s.expected)
      .flatMap((s) => s.cases.map((c) => c.toLowerCase())),
  );

  // Exclude code-only tokens/hex/acronyms/non-words from README/TS
  const skipWords = new Set([
    "tsx", "jsx", "mjs", "cjs", "svg", "svgs", "png", "pngs", "href", "xmlns", "viewbox",
    "classname", "currentcolor", "truetype", "typeof", "readonly", "string", "number", "boolean",
    "return", "const", "export", "import", "default", "async", "await", "null", "undefined",
    "http", "https", "www", "com", "org", "dev", "vercel", "npmjs", "github", "trazo",
    "qwerty", "asdf", "asdfghjkl", "zxcv", "hjkl", "nbsp", "utf", "aria", "labelledby",
    "describedby", "listbox", "combobox", "tabindex", "keydown", "keyup", "onclick",
    "onchange", "preventdefault", "stoppropagation", "src", "alt", "img", "div", "span",
    "btn", "nav", "ul", "li", "h1", "h2", "h3", "px", "rem", "em", "vw", "vh", "rgba",
    "hsla", "oklch", "cubic", "bezier", "woff", "ttf", "otf", "ico", "webp", "avif",
    "noopener", "noreferrer", "noopenernoreferrer", "eslint", "tsconfig", "nextconfig",
    "tailwindcss", "postcss", "shantell", "shantellsans", "akoder", "kawaidgaf",
    "surajmaurya", "tilljanek", "jesseddy", "dingyi", "talvess", "nfkc", "cmd", "ctrl",
    "kbd", "esc", "modkey", "mixcolor", "componentname", "catalogmeta", "stickercategory",
    "stickermeta", "scrolly", "scrollx", "minw", "maxw", "minh", "maxh", "bg", "fg",
    "sm", "md", "lg", "xl", "xxl", "xs", "xxs", "zh", "cn", "ja", "en", "jp",
    "pnpm", "npx", "bunx", "yarn", "vite", "webpack", "turbopack", "sveltekit", "nuxtjs",
    "llms", "sitemap", "opengraph", "jsonld", "robots", "favicon",
    "yyyy", "mmmm", "dddd", "hhhh", "ssss", "ffff", "xxxx",
  ]);

  const repoWords = new Set();
  for (const rel of corpusFiles) {
    const abs = path.join(repoRoot, rel);
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, "utf8");
    const matches = text.match(/\b[a-zA-Z]{4,18}\b/g) ?? [];
    for (const raw of matches) {
      // Skip camelCase/PascalCase identifiers like "searchAllCategories" or "AriaLabel"
      if (/[a-z][A-Z]/.test(raw)) continue;
      // Skip ALLCAPS abbreviations
      if (/^[A-Z]+$/.test(raw)) continue;
      const w = raw.toLowerCase();
      if (skipWords.has(w) || curatedNegSet.has(w) || curatedPosSet.has(w)) continue;
      repoWords.add(w);
    }
  }

  const heldOutRealWords = [...repoWords].sort().slice(0, 350);

  // Synthetic realistic 1-character typos (swap adjacent or drop one char) on 6+ letter real words
  const heldOutTypos = [];
  for (const w of heldOutRealWords) {
    if (w.length < 6 || heldOutTypos.length >= 100) continue;
    const idx = Math.floor(w.length / 2);
    const typo =
      heldOutTypos.length % 2 === 0
        ? w.slice(0, idx) + w.slice(idx + 1) // deletion
        : w.slice(0, idx - 1) + w[idx] + w[idx - 1] + w.slice(idx + 1); // transposition
    if (typo !== w && !curatedPosSet.has(typo)) {
      heldOutTypos.push(typo);
    }
  }

  return {
    "heldout:pos:procedural-mashes": { expected: true, cases: [...heldOutPos] },
    "heldout:neg:repo-real-words": { expected: false, cases: heldOutRealWords },
    "heldout:neg:synthetic-typos": { expected: false, cases: heldOutTypos },
  };
}

// ── RUNNER ───────────────────────────────────────────────────────────────────
const ALL_SUITES = { ...CURATED_SUITES, ...buildHeldOutSuites() };
const verbose = process.argv.includes("--verbose") || process.argv.includes("-v");

let totalCases = 0;
let totalCorrect = 0;
let totalTP = 0;
let totalTN = 0;
let totalFP = 0;
let totalFN = 0;

let curatedTotal = 0;
let curatedCorrect = 0;
let heldOutTotal = 0;
let heldOutCorrect = 0;

const t0 = performance.now();

console.log("Suite".padEnd(36) + "Pass / Total".padEnd(16) + "Accuracy".padEnd(10) + "Sample Failures");
console.log("-".repeat(100));

for (const [name, suite] of Object.entries(ALL_SUITES)) {
  let pass = 0;
  const failures = [];
  for (const q of suite.cases) {
    const got = isStickerSearchKeyboardMash(q);
    totalCases++;
    const isHeldOut = name.startsWith("heldout:");
    if (isHeldOut) heldOutTotal++;
    else curatedTotal++;

    if (got === suite.expected) {
      pass++;
      totalCorrect++;
      if (isHeldOut) heldOutCorrect++;
      else curatedCorrect++;
      if (suite.expected) totalTP++;
      else totalTN++;
    } else {
      failures.push(q);
      if (suite.expected) totalFN++;
      else totalFP++;
    }
  }
  const pct = ((pass / suite.cases.length) * 100).toFixed(2) + "%";
  const sample = failures
    .slice(0, verbose ? 30 : 6)
    .map((f) => JSON.stringify(f))
    .join(", ");
  console.log(
    name.padEnd(36) +
      `${pass}/${suite.cases.length}`.padEnd(16) +
      pct.padEnd(10) +
      (failures.length > 0 ? sample + (failures.length > (verbose ? 30 : 6) ? ` (+${failures.length - (verbose ? 30 : 6)} more)` : "") : "—"),
  );
}

const elapsedMs = performance.now() - t0;
const overallAcc = (totalCorrect / totalCases) * 100;
const curatedAcc = (curatedCorrect / curatedTotal) * 100;
const heldOutAcc = (heldOutCorrect / heldOutTotal) * 100;
const precision = totalTP + totalFP > 0 ? (totalTP / (totalTP + totalFP)) * 100 : 100;
const recall = totalTP + totalFN > 0 ? (totalTP / (totalTP + totalFN)) * 100 : 100;
const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

console.log("-".repeat(100));
console.log(
  `OVERALL:   ${totalCorrect}/${totalCases} (${overallAcc.toFixed(2)}%) | Curated: ${curatedCorrect}/${curatedTotal} (${curatedAcc.toFixed(2)}%) | Held-out: ${heldOutCorrect}/${heldOutTotal} (${heldOutAcc.toFixed(2)}%)`,
);
console.log(
  `CONFUSION: TP=${totalTP} TN=${totalTN} FP=${totalFP} FN=${totalFN} | Precision=${precision.toFixed(2)}% Recall=${recall.toFixed(2)}% F1=${f1.toFixed(2)}%`,
);
console.log(
  `PERF:      ${elapsedMs.toFixed(2)} ms total (${((elapsedMs / totalCases) * 1000).toFixed(2)} µs/query)`,
);

if (overallAcc < 99 || curatedAcc < 99 || heldOutAcc < 99) {
  process.exitCode = 1;
}
