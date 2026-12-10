/**
 * The ONLY place the brand name lives. Renaming the business means editing
 * this file (and the logo files it points to), nothing else.
 */
export const BRAND = {
  name: { en: "AURGANIC", ar: "AURGANIC" },
  tagline: {
    en: "Dietitian-led nutrition, programs and products",
    ar: "تغذية بإشراف أخصائية، برامج ومنتجات",
  },
  colors: {
    ink: "#10343A",
    accent: "#0F6E73",
    tint: "#F6F3F0",
    warm: "#FDEEE3",
  },
  /** Example values until the store is live. */
  shop: {
    currency: "USD",
    freeDeliveryThreshold: 50,
    weeklyDeliveryDiscount: 0.1,
  },
} as const;
