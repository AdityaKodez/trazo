export {
  Sticker,
  createStickerComponent,
  type NamedStickerProps,
  type StickerProps,
} from "./scribble";

export * from "./svg";

import { createStickerComponent } from "./scribble";
import {
  snowmanDef,
  snowflakeDef,
  knittedMittenDef,
  hotCocoaDef,
  iceSkateDef,
  winterRobinDef,
  bobbleHatDef,
  woodenSledDef,
} from "./catalog/winter";
import {
  crtMonitorDef,
  mechanicalKeyboardDef,
  wiredMouseDef,
  floppyDiskDef,
  instantCameraDef,
} from "./catalog/retro-tech";
import {
  babySquidDef,
  conchShellDef,
  flapjackOctopusDef,
  seahorseDef,
  shrimpDef,
  starfishDef,
  seaTurtleDef,
  redOctopusDef,
  blueMinnowDef,
  redCrabDef,
  pearlClamDef,
  pinkJellyfishDef,
  dolphinDef,
  scallopShellDef,
  stripedFishDef,
  seaBubbleDef,
} from "./catalog/ocean";
import {
  curlyArrowDef,
  spiralDef,
  squareSpiralDef,
  loopRibbonDef,
  zigzagScribbleDef,
  loopArrowOrangeDef,
  verticalZigzagDef,
  downArrowDef,
  peachCoilDef,
  skyCoilDef,
  wavyUnderlineDef,
  paperPlaneDef,
  dottedTrailDef,
} from "./catalog/arrows";
import {
  flowerRedDef,
  puffyCloudDef,
  flowerYellowDef,
  oceanWavesDef,
  sunBurstDef,
  splashDropsDef,
  tripleZigzagDef,
  spikyGrassDef,
  scallopedWaveDef,
  earthDef,
  mushroomDef,
  sleepyFoxDef,
  pottedCactusDef,
  monsteraLeafDef,
  snailDef,
  butterflyDef,
  crescentMoonDef,
} from "./catalog/nature";
import {
  crownRaysDef,
  heartBurstDef,
  sixStarDef,
  heartChevronDef,
  solidStarDef,
  sparkleFourDef,
  sparkleCrossDef,
  bowtieLoopDef,
  tripleHeartSwirlDef,
  doubleHeartsDef,
  starOutlineDef,
  crosshairBurstDef,
  partyPopperDef,
  crownDef,
} from "./catalog/hearts";
import {
  diamondDef,
  angerMarkDef,
  triangleDef,
  circleRingDef,
  asteriskDef,
  lightningBoltDef,
  questionMarkDef,
  exclamationMarkDef,
  diagonalHatchDef,
  hashtagDef,
  trophyDef,
  rocketDef,
  speechBubbleDef,
  checkmarkDef,
  tornMaskingTapeDef,
  mapPinDef,
  handDrawnXDef,
  cornerBracketsDef,
} from "./catalog/symbols";
import {
  coinDef,
  coinStackDef,
  mintGemDef,
  xpBadgeDef,
  rewardChestDef,
  coralKeyDef,
  chessKnightDef,
  ludoDieDef,
} from "./catalog/games";
import {
  badmintonDef,
  cricketBatDef,
  cricketBallDef,
  footballDef,
  cricketStumpsDef,
  tableTennisDef,
} from "./catalog/sports";
import {
  headphonesDef,
  cassetteDef,
  vinylRecordDef,
  electricGuitarDef,
  microphoneDef,
  musicNotesDef,
} from "./catalog/music";
import {
  heartCatDef,
  daisyCatDef,
  huggingCatsDef,
  flowerCatDef,
  bowtieCatDef,
  stackedCatsDef,
  cheeringCatDef,
  heartHugDef,
  bananaCatDef,
  bananaCatSunglassesDef,
  flameCatDef,
  popcornCatDef,
  dumplingCatDef,
  juiceBoxCatDef,
} from "./catalog/cats";
import {
  littleGreenAlienDef,
  pinkDinoDef,
  spiderManDef,
  stitchDef,
  woodyWinkDef,
  snoopyDef,
  pinguDef,
  totoroDef,
  perryThePlatypusDef,
  gromitDef,
  moominDef,
  pinkCrocGoldStarDef,
} from "./catalog/characters";
import {
  yellowPencilDef,
  blueCrayonDef,
  crayonBoxDef,
  highlighterDef,
  spiralNotebookDef,
  bookStackDef,
  openBookDef,
  schoolBackpackDef,
  schoolEraserDef,
  woodenRulerDef,
  craftScissorsDef,
  pencilSharpenerDef,
  tinyPaperclipDef,
} from "./catalog/school";
import {
  pizzaDef,
  burgerDef,
  frenchFriesDef,
  sandwichDef,
  pastryDef,
  icedCoffeeDef,
  glazedDonutDef,
  ramenBowlDef,
  onigiriDef,
  strawberryDef,
  friedEggDef,
  softServeConeDef,
} from "./catalog/food";

export const BabySquid = /*#__PURE__*/ createStickerComponent(babySquidDef);
export const ConchShell = /*#__PURE__*/ createStickerComponent(conchShellDef);
export const FlapjackOctopus = /*#__PURE__*/ createStickerComponent(flapjackOctopusDef);
export const Seahorse = /*#__PURE__*/ createStickerComponent(seahorseDef);
export const Shrimp = /*#__PURE__*/ createStickerComponent(shrimpDef);
export const Starfish = /*#__PURE__*/ createStickerComponent(starfishDef);
export const SeaTurtle = /*#__PURE__*/ createStickerComponent(seaTurtleDef);
export const RedOctopus = /*#__PURE__*/ createStickerComponent(redOctopusDef);
export const BlueMinnow = /*#__PURE__*/ createStickerComponent(blueMinnowDef);
export const RedCrab = /*#__PURE__*/ createStickerComponent(redCrabDef);
export const PearlClam = /*#__PURE__*/ createStickerComponent(pearlClamDef);
export const PinkJellyfish = /*#__PURE__*/ createStickerComponent(pinkJellyfishDef);
export const Dolphin = /*#__PURE__*/ createStickerComponent(dolphinDef);
export const ScallopShell = /*#__PURE__*/ createStickerComponent(scallopShellDef);
export const StripedFish = /*#__PURE__*/ createStickerComponent(stripedFishDef);
export const SeaBubble = /*#__PURE__*/ createStickerComponent(seaBubbleDef);
export const CurlyArrow = /*#__PURE__*/ createStickerComponent(curlyArrowDef);
export const Diamond = /*#__PURE__*/ createStickerComponent(diamondDef);
export const CrownRays = /*#__PURE__*/ createStickerComponent(crownRaysDef);
export const Spiral = /*#__PURE__*/ createStickerComponent(spiralDef);
export const FlowerRed = /*#__PURE__*/ createStickerComponent(flowerRedDef);
export const HeartBurst = /*#__PURE__*/ createStickerComponent(heartBurstDef);
export const PuffyCloud = /*#__PURE__*/ createStickerComponent(puffyCloudDef);
export const AngerMark = /*#__PURE__*/ createStickerComponent(angerMarkDef);
export const Triangle = /*#__PURE__*/ createStickerComponent(triangleDef);
export const FlowerYellow = /*#__PURE__*/ createStickerComponent(flowerYellowDef);
export const CircleRing = /*#__PURE__*/ createStickerComponent(circleRingDef);
export const OceanWaves = /*#__PURE__*/ createStickerComponent(oceanWavesDef);
export const SixStar = /*#__PURE__*/ createStickerComponent(sixStarDef);
export const SunBurst = /*#__PURE__*/ createStickerComponent(sunBurstDef);
export const SquareSpiral = /*#__PURE__*/ createStickerComponent(squareSpiralDef);
export const SplashDrops = /*#__PURE__*/ createStickerComponent(splashDropsDef);
export const HeartChevron = /*#__PURE__*/ createStickerComponent(heartChevronDef);
export const Asterisk = /*#__PURE__*/ createStickerComponent(asteriskDef);
export const SolidStar = /*#__PURE__*/ createStickerComponent(solidStarDef);
export const LoopRibbon = /*#__PURE__*/ createStickerComponent(loopRibbonDef);
export const SparkleFour = /*#__PURE__*/ createStickerComponent(sparkleFourDef);
export const LightningBolt = /*#__PURE__*/ createStickerComponent(lightningBoltDef);
export const SparkleCross = /*#__PURE__*/ createStickerComponent(sparkleCrossDef);
export const QuestionMark = /*#__PURE__*/ createStickerComponent(questionMarkDef);
export const ExclamationMark = /*#__PURE__*/ createStickerComponent(exclamationMarkDef);
export const BowtieLoop = /*#__PURE__*/ createStickerComponent(bowtieLoopDef);
export const ZigzagScribble = /*#__PURE__*/ createStickerComponent(zigzagScribbleDef);
export const TripleZigzag = /*#__PURE__*/ createStickerComponent(tripleZigzagDef);
export const DiagonalHatch = /*#__PURE__*/ createStickerComponent(diagonalHatchDef);
export const LoopArrowOrange = /*#__PURE__*/ createStickerComponent(loopArrowOrangeDef);
export const VerticalZigzag = /*#__PURE__*/ createStickerComponent(verticalZigzagDef);
export const DownArrow = /*#__PURE__*/ createStickerComponent(downArrowDef);
export const PeachCoil = /*#__PURE__*/ createStickerComponent(peachCoilDef);
export const TripleHeartSwirl = /*#__PURE__*/ createStickerComponent(tripleHeartSwirlDef);
export const Hashtag = /*#__PURE__*/ createStickerComponent(hashtagDef);
export const DoubleHearts = /*#__PURE__*/ createStickerComponent(doubleHeartsDef);
export const StarOutline = /*#__PURE__*/ createStickerComponent(starOutlineDef);
export const CrosshairBurst = /*#__PURE__*/ createStickerComponent(crosshairBurstDef);
export const SpikyGrass = /*#__PURE__*/ createStickerComponent(spikyGrassDef);
export const SkyCoil = /*#__PURE__*/ createStickerComponent(skyCoilDef);
export const ScallopedWave = /*#__PURE__*/ createStickerComponent(scallopedWaveDef);
export const HeartCat = /*#__PURE__*/ createStickerComponent(heartCatDef);
export const DaisyCat = /*#__PURE__*/ createStickerComponent(daisyCatDef);
export const HuggingCats = /*#__PURE__*/ createStickerComponent(huggingCatsDef);
export const FlowerCat = /*#__PURE__*/ createStickerComponent(flowerCatDef);
export const BowtieCat = /*#__PURE__*/ createStickerComponent(bowtieCatDef);
export const StackedCats = /*#__PURE__*/ createStickerComponent(stackedCatsDef);
export const CheeringCat = /*#__PURE__*/ createStickerComponent(cheeringCatDef);
export const HeartHug = /*#__PURE__*/ createStickerComponent(heartHugDef);
export const BananaCat = /*#__PURE__*/ createStickerComponent(bananaCatDef);
export const BananaCatSunglasses = /*#__PURE__*/ createStickerComponent(bananaCatSunglassesDef);
export const FlameCat = /*#__PURE__*/ createStickerComponent(flameCatDef);
export const PopcornCat = /*#__PURE__*/ createStickerComponent(popcornCatDef);
export const DumplingCat = /*#__PURE__*/ createStickerComponent(dumplingCatDef);
export const JuiceBoxCat = /*#__PURE__*/ createStickerComponent(juiceBoxCatDef);
export const PinkDino = /*#__PURE__*/ createStickerComponent(pinkDinoDef);
export const SpiderMan = /*#__PURE__*/ createStickerComponent(spiderManDef);
export const Stitch = /*#__PURE__*/ createStickerComponent(stitchDef);
export const LittleGreenAlien = /*#__PURE__*/ createStickerComponent(littleGreenAlienDef);
export const WoodyWink = /*#__PURE__*/ createStickerComponent(woodyWinkDef);
export const Snoopy = /*#__PURE__*/ createStickerComponent(snoopyDef);
export const Pingu = /*#__PURE__*/ createStickerComponent(pinguDef);
export const Totoro = /*#__PURE__*/ createStickerComponent(totoroDef);
export const PerryThePlatypus = /*#__PURE__*/ createStickerComponent(perryThePlatypusDef);
export const Gromit = /*#__PURE__*/ createStickerComponent(gromitDef);
export const Moomin = /*#__PURE__*/ createStickerComponent(moominDef);
export const PinkCrocGoldStar = /*#__PURE__*/ createStickerComponent(pinkCrocGoldStarDef);
export const Earth = /*#__PURE__*/ createStickerComponent(earthDef);
export const YellowPencil = /*#__PURE__*/ createStickerComponent(yellowPencilDef);
export const BlueCrayon = /*#__PURE__*/ createStickerComponent(blueCrayonDef);
export const CrayonBox = /*#__PURE__*/ createStickerComponent(crayonBoxDef);
export const Highlighter = /*#__PURE__*/ createStickerComponent(highlighterDef);
export const SpiralNotebook = /*#__PURE__*/ createStickerComponent(spiralNotebookDef);
export const BookStack = /*#__PURE__*/ createStickerComponent(bookStackDef);
export const OpenBook = /*#__PURE__*/ createStickerComponent(openBookDef);
export const SchoolBackpack = /*#__PURE__*/ createStickerComponent(schoolBackpackDef);
export const SchoolEraser = /*#__PURE__*/ createStickerComponent(schoolEraserDef);
export const WoodenRuler = /*#__PURE__*/ createStickerComponent(woodenRulerDef);
export const CraftScissors = /*#__PURE__*/ createStickerComponent(craftScissorsDef);
export const PencilSharpener = /*#__PURE__*/ createStickerComponent(pencilSharpenerDef);
export const TinyPaperclip = /*#__PURE__*/ createStickerComponent(tinyPaperclipDef);
export const Pizza = /*#__PURE__*/ createStickerComponent(pizzaDef);
export const Burger = /*#__PURE__*/ createStickerComponent(burgerDef);
export const FrenchFries = /*#__PURE__*/ createStickerComponent(frenchFriesDef);
export const Sandwich = /*#__PURE__*/ createStickerComponent(sandwichDef);
export const Pastry = /*#__PURE__*/ createStickerComponent(pastryDef);
export const PartyPopper = /*#__PURE__*/ createStickerComponent(partyPopperDef);
export const Crown = /*#__PURE__*/ createStickerComponent(crownDef);
export const Trophy = /*#__PURE__*/ createStickerComponent(trophyDef);
export const Rocket = /*#__PURE__*/ createStickerComponent(rocketDef);
export const SpeechBubble = /*#__PURE__*/ createStickerComponent(speechBubbleDef);
export const Checkmark = /*#__PURE__*/ createStickerComponent(checkmarkDef);
export const WavyUnderline = /*#__PURE__*/ createStickerComponent(wavyUnderlineDef);
export const PaperPlane = /*#__PURE__*/ createStickerComponent(paperPlaneDef);
export const IcedCoffee = /*#__PURE__*/ createStickerComponent(icedCoffeeDef);
export const GlazedDonut = /*#__PURE__*/ createStickerComponent(glazedDonutDef);
export const Mushroom = /*#__PURE__*/ createStickerComponent(mushroomDef);
export const SleepyFox = /*#__PURE__*/ createStickerComponent(sleepyFoxDef);
export const Coin = /*#__PURE__*/ createStickerComponent(coinDef);
export const CoinStack = /*#__PURE__*/ createStickerComponent(coinStackDef);
export const MintGem = /*#__PURE__*/ createStickerComponent(mintGemDef);
export const XpBadge = /*#__PURE__*/ createStickerComponent(xpBadgeDef);
export const RewardChest = /*#__PURE__*/ createStickerComponent(rewardChestDef);
export const CoralKey = /*#__PURE__*/ createStickerComponent(coralKeyDef);

export const Headphones = /*#__PURE__*/ createStickerComponent(headphonesDef);
export const Cassette = /*#__PURE__*/ createStickerComponent(cassetteDef);
export const VinylRecord = /*#__PURE__*/ createStickerComponent(vinylRecordDef);
export const ElectricGuitar = /*#__PURE__*/ createStickerComponent(electricGuitarDef);
export const Microphone = /*#__PURE__*/ createStickerComponent(microphoneDef);
export const MusicNotes = /*#__PURE__*/ createStickerComponent(musicNotesDef);

export const ChessKnight = /*#__PURE__*/ createStickerComponent(chessKnightDef);
export const LudoDie = /*#__PURE__*/ createStickerComponent(ludoDieDef);
export const Badminton = /*#__PURE__*/ createStickerComponent(badmintonDef);
export const CricketBat = /*#__PURE__*/ createStickerComponent(cricketBatDef);
export const CricketBall = /*#__PURE__*/ createStickerComponent(cricketBallDef);
export const Football = /*#__PURE__*/ createStickerComponent(footballDef);
export const CricketStumps = /*#__PURE__*/ createStickerComponent(cricketStumpsDef);
export const TableTennis = /*#__PURE__*/ createStickerComponent(tableTennisDef);
export const CrtMonitor = /*#__PURE__*/ createStickerComponent(crtMonitorDef);
export const Snowman = /*#__PURE__*/ createStickerComponent(snowmanDef);
export const Snowflake = /*#__PURE__*/ createStickerComponent(snowflakeDef);
export const KnittedMitten = /*#__PURE__*/ createStickerComponent(knittedMittenDef);
export const HotCocoa = /*#__PURE__*/ createStickerComponent(hotCocoaDef);
export const IceSkate = /*#__PURE__*/ createStickerComponent(iceSkateDef);
export const WinterRobin = /*#__PURE__*/ createStickerComponent(winterRobinDef);
export const BobbleHat = /*#__PURE__*/ createStickerComponent(bobbleHatDef);
export const WoodenSled = /*#__PURE__*/ createStickerComponent(woodenSledDef);
export const MechanicalKeyboard = /*#__PURE__*/ createStickerComponent(mechanicalKeyboardDef);
export const WiredMouse = /*#__PURE__*/ createStickerComponent(wiredMouseDef);
export const FloppyDisk = /*#__PURE__*/ createStickerComponent(floppyDiskDef);
export const InstantCamera = /*#__PURE__*/ createStickerComponent(instantCameraDef);
export const RamenBowl = /*#__PURE__*/ createStickerComponent(ramenBowlDef);
export const Onigiri = /*#__PURE__*/ createStickerComponent(onigiriDef);
export const Strawberry = /*#__PURE__*/ createStickerComponent(strawberryDef);
export const FriedEgg = /*#__PURE__*/ createStickerComponent(friedEggDef);
export const SoftServeCone = /*#__PURE__*/ createStickerComponent(softServeConeDef);
export const PottedCactus = /*#__PURE__*/ createStickerComponent(pottedCactusDef);
export const MonsteraLeaf = /*#__PURE__*/ createStickerComponent(monsteraLeafDef);
export const Snail = /*#__PURE__*/ createStickerComponent(snailDef);
export const Butterfly = /*#__PURE__*/ createStickerComponent(butterflyDef);
export const CrescentMoon = /*#__PURE__*/ createStickerComponent(crescentMoonDef);
export const TornMaskingTape = /*#__PURE__*/ createStickerComponent(tornMaskingTapeDef);
export const MapPin = /*#__PURE__*/ createStickerComponent(mapPinDef);
export const HandDrawnX = /*#__PURE__*/ createStickerComponent(handDrawnXDef);
export const DottedTrail = /*#__PURE__*/ createStickerComponent(dottedTrailDef);
export const CornerBrackets = /*#__PURE__*/ createStickerComponent(cornerBracketsDef);
