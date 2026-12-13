export type TestimonialAlign = "left" | "right" | "center";
export type UnderlineVariant = "arc" | "wave" | "swoosh";

export interface CanvasTestimonial {
  id: string;
  author: string;
  handle: string;
  avatar: string;
  url: string;
  date: string;
  quote: string;
  fullQuote: string;
  accent: string;
  x: number;
  y: number;
  rotate: number;
  align: TestimonialAlign;
  underline: UnderlineVariant;
  mobileY?: number;
}

export const canvasTestimonials: readonly CanvasTestimonial[] = [
  { id: "jesseddy", author: "Jess - UI Goodies ♡", handle: "@jesseddy", avatar: "/testimonials/jesseddy.jpg", url: "https://x.com/jesseddy/status/2123893200289218982", date: "Nov 20, 2026", quote: "Featured on UI Goodies ♡", fullQuote: "Added Trazo to UI Goodies today: 70+ hand-drawn crayon stickers you can recolor, copy as SVG, or install from npm.", accent: "#ec4899", x: 0, y: -242, mobileY: -316, rotate: -1, align: "center", underline: "swoosh" },
  { id: "tilljanek", author: "Till Janek", handle: "@tilljanek", avatar: "/testimonials/tilljanek.jpg", url: "https://x.com/tilljanek/status/2124139355728228612", date: "Nov 21, 2026", quote: "“Cool project. Instant bookmark :)”", fullQuote: "Cool project. Instant bookmark :)", accent: "#2563eb", x: -555, y: -202, rotate: -2.5, align: "left", underline: "arc" },
  { id: "dingyi", author: "Ding", handle: "@dingyi", avatar: "/testimonials/dingyi.jpg", url: "https://x.com/dingyi/status/2123985496749818113", date: "Nov 21, 2026", quote: "“好看!”", fullQuote: "好看！", accent: "#f97316", x: 555, y: -202, rotate: 2.5, align: "right", underline: "wave" },
  { id: "surajmaurya_m", author: "Suraj", handle: "@surajmaurya_m", avatar: "/testimonials/surajmaurya_m.jpg", url: "https://x.com/surajmaurya_m/status/2124521615920963711", date: "Nov 22, 2026", quote: "“Look good”", fullQuote: "Look good", accent: "#16a34a", x: -555, y: 330, rotate: 2, align: "left", underline: "arc" },
  { id: "kawaidgaf", author: "Kawai", handle: "@kawaidgaf", avatar: "/testimonials/kawaidgaf.jpg", url: "https://x.com/kawaidgaf/status/2124264906874835076", date: "Nov 21, 2026", quote: "“good work”", fullQuote: "good work", accent: "#38bdf8", x: 555, y: 330, rotate: -2, align: "right", underline: "wave" },
] as const;
