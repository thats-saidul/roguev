// client/src/lib/banners.js
// Home page images. Files live in client/public/banners/
// Sizes: hero desktop 1920x800, hero mobile 900x1100 (optional), promo 1000x1250.

export const HERO_INTERVAL_MS = 3000; // auto slide every 3 seconds

export const HERO_SLIDES = [
  {
    id: "hero-1",
    desktop: "/banners/hero-1.jpg",
    mobile: "/banners/hero-1-mobile.jpg",
    alt: "RogueV new collection",
    link: "/shop",
  },
  {
    id: "hero-2",
    desktop: "/banners/hero-2.jpg",
    alt: "RogueV hoodies",
    link: "/shop?category=Hoodie",
  },
  {
    id: "hero-3",
    desktop: "/banners/hero-3.jpg",
    alt: "RogueV street cargo pants",
    link: "/shop?category=Pant",
  },
];

// Two big images near the bottom of the home page. Use an empty array [] to hide them.
export const PROMO_BANNERS = [
  {
    id: "promo-1",
    image: "/banners/promo-1.jpg",
    alt: "RogueV oversized t-shirts",
    link: "/shop?category=T-Shirt",
  },
  {
    id: "promo-2",
    image: "/banners/promo-2.jpg",
    alt: "RogueV hoodie season",
    link: "/shop?category=Hoodie",
  },
];
