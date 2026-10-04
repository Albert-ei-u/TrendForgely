// One pricing model used everywhere (landing + checkout).
export type Plan = {
  id: "single" | "pack" | "pro" | "studio";
  name: string;
  price: number; // USD
  interval?: "month";
  tagline: string;
  features: string[];
  popular?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "single",
    name: "Single Forge",
    price: 4,
    tagline: "One project, all assets",
    features: ["All texts for every platform", "HD thumbnail + variations", "Short video, no watermark"],
  },
  {
    id: "pack",
    name: "Creator Pack",
    price: 15,
    tagline: "5 projects, use anytime",
    features: ["Everything in Single", "5 project exports", "Never expires"],
    popular: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: 19,
    interval: "month",
    tagline: "For daily creators",
    features: ["Unlimited exports", "Priority generation", "Brand kit & saved tones"],
  },
  {
    id: "studio",
    name: "Studio",
    price: 49,
    interval: "month",
    tagline: "For teams & agencies",
    features: ["Everything in Pro", "Team seats", "API access"],
  },
];

export const getPlan = (id: string) => PLANS.find((p) => p.id === id);
