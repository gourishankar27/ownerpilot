import type { MarketplaceKey, TradeKey } from "@ownerpilot/contracts";

type Starter = {
  /** Costs people in this work usually have. The last one is always their own. */
  costs: string[];
  minutes: number;
  /** What a quote usually promises. Customers see these. */
  includes: string[];
  /** What to bring, do and not forget. Only the person sees these. */
  checklist: string[];
  /** An example name for a job or product, shown as a hint. */
  example: string;
  /** How someone might describe a job out loud. */
  spoken: string;
  sample: {
    title: string;
    customer: string;
    costs: [string, number][];
    minutes: number;
  };
};

export const starters: Record<TradeKey, Starter> = {
  chef: {
    costs: ["Ingredients", "Helper", "Rentals and supplies", "Travel"],
    minutes: 480,
    includes: ["Menu, cooking and serving", "Clean-up included"],
    checklist: [
      "Confirm the head count and allergies",
      "Shop for ingredients",
      "Pack knives, pans and serving dishes",
      "Prep what can be made ahead",
      "Clean the kitchen before leaving",
    ],
    example: "Birthday dinner for 25",
    spoken:
      "Birthday dinner for 25 people for Maria, next Saturday. About 300 dollars of ingredients, 120 for a helper, and eight hours of my time.",
    sample: {
      title: "Birthday dinner for 25",
      customer: "Maria",
      costs: [
        ["Ingredients", 31000],
        ["Helper", 12000],
        ["Travel", 2500],
      ],
      minutes: 480,
    },
  },
  bar: {
    costs: ["Mixers, ice and fruit", "Glass rental", "Helper", "Travel"],
    minutes: 360,
    includes: ["Bar set-up and service", "Mixers, ice and garnish"],
    checklist: [
      "Confirm the guest count and drinks",
      "Check what alcohol permit is needed",
      "Buy ice, mixers and fruit",
      "Pack shakers, openers and bar towels",
      "Pack up and wipe down the bar",
    ],
    example: "Wedding bar for 60",
    spoken:
      "Wedding bar for 60 guests for Priya on June 12. 180 for mixers and ice, 90 to rent glasses, and six hours.",
    sample: {
      title: "Wedding bar for 60",
      customer: "Priya",
      costs: [
        ["Mixers, ice and fruit", 14000],
        ["Glass rental", 9000],
        ["Travel", 2000],
      ],
      minutes: 420,
    },
  },
  mech: {
    costs: ["Parts", "Shop supplies", "Travel"],
    minutes: 180,
    includes: ["Parts and labor", "Test drive after the repair"],
    checklist: [
      "Take photos before starting",
      "Check that the parts fit",
      "Pack the jack, stands and tools",
      "Do the repair",
      "Test drive",
      "Take away old parts and fluids",
    ],
    example: "Front brake replacement",
    spoken:
      "Front brakes on Sam’s pickup, on Tuesday. Parts are 165 dollars and it takes about three hours with the drive.",
    sample: {
      title: "Front brake replacement",
      customer: "Sam",
      costs: [
        ["Pads and rotors", 16500],
        ["Shop supplies", 1500],
        ["Travel", 1800],
      ],
      minutes: 180,
    },
  },
  dev: {
    costs: ["Hosting and tools", "Images and fonts", "Outside help"],
    minutes: 1200,
    includes: ["Design and build", "Two rounds of changes", "30 days of fixes"],
    checklist: [
      "Agree on what is included",
      "Get logins, logo and text",
      "Share a first version",
      "Test on a phone",
      "Put it online",
      "Hand over logins and a short guide",
    ],
    example: "Booking page for a gym",
    spoken:
      "A booking page for a gym, for Alex. 40 dollars for hosting, and about 20 hours of work.",
    sample: {
      title: "Booking page for a gym",
      customer: "Jordan",
      costs: [
        ["Hosting and tools", 6000],
        ["Images and fonts", 3500],
        ["Outside help", 15000],
      ],
      minutes: 1440,
    },
  },
  sell: {
    costs: [
      "Making or buying one",
      "Box and label",
      "Shipping",
      "Ads for each sale",
    ],
    minutes: 10,
    includes: [],
    checklist: [],
    example: "Soy candle, 8 oz",
    spoken:
      "Twenty candles for Jo’s wedding. Five dollars of wax and glass for each, and four hours to make them.",
    sample: {
      title: "Soy candle, 8 oz",
      customer: "",
      costs: [
        ["Making one", 550],
        ["Box and label", 125],
        ["Shipping", 575],
        ["Ads for each sale", 150],
      ],
      minutes: 12,
    },
  },
  clean: {
    costs: ["Supplies", "Helper", "Travel"],
    minutes: 240,
    includes: ["Kitchen, bathrooms and floors", "Supplies included"],
    checklist: [
      "Get the key or door code",
      "Pack supplies and the vacuum",
      "Take photos before starting",
      "Kitchen",
      "Bathrooms",
      "Floors",
      "Lock up and return the key",
    ],
    example: "Move-out clean, 2 bedrooms",
    spoken:
      "Move-out clean for Dana on Friday, two bedrooms. 25 dollars of supplies and five hours.",
    sample: {
      title: "Move-out clean, 2 bedrooms",
      customer: "Alex",
      costs: [
        ["Supplies", 2200],
        ["Helper", 7000],
        ["Travel", 1200],
      ],
      minutes: 300,
    },
  },
  photo: {
    costs: ["Prints", "Location or permit", "Assistant", "Travel"],
    minutes: 300,
    includes: ["One-hour session", "20 edited photos"],
    checklist: [
      "Confirm the time and place",
      "Charge batteries and clear cards",
      "Pack lenses and lights",
      "Back up the photos the same day",
      "Edit",
      "Send the photos",
    ],
    example: "Family portraits",
    spoken:
      "Family portraits for the Lees on Sunday. 30 dollars to park and drive, two hours there and three hours of editing.",
    sample: {
      title: "Family portraits",
      customer: "Taylor",
      costs: [
        ["Prints", 4500],
        ["Location or permit", 3000],
        ["Travel", 1500],
      ],
      minutes: 300,
    },
  },
  other: {
    costs: ["Supplies", "Helper", "Travel"],
    minutes: 240,
    includes: ["All labor", "Supplies included"],
    checklist: [
      "Confirm the day, time and address",
      "Pack tools and supplies",
      "Take photos before starting",
      "Do the work",
      "Clean up",
      "Ask if they are happy with it",
    ],
    example: "What a customer asked you to do",
    spoken:
      "Fix the fence for Chris on Monday. 80 dollars of wood and four hours.",
    sample: {
      title: "My first job",
      customer: "Casey",
      costs: [
        ["Supplies", 6000],
        ["Helper", 5000],
        ["Travel", 1500],
      ],
      minutes: 240,
    },
  },
};

type Marketplace = {
  key: MarketplaceKey;
  name: string;
  feeBps: number;
  feeFixedCents: number;
  note: string;
};

/**
 * Usual US seller fees, checked in December 2026. They change and differ by
 * product type, so people can always type their own.
 */
export const marketplaces: Marketplace[] = [
  {
    key: "etsy",
    name: "Etsy",
    feeBps: 950,
    feeFixedCents: 45,
    note: "6.5% of the sale, 3% + $0.25 for payment, and $0.20 to list.",
  },
  {
    key: "amazon",
    name: "Amazon",
    feeBps: 1500,
    feeFixedCents: 0,
    note: "15% for many kinds of products. Add $0.99 for each sale if you are on the Individual plan.",
  },
  {
    key: "ebay",
    name: "eBay",
    feeBps: 1360,
    feeFixedCents: 40,
    note: "13.6% for most kinds of products, plus $0.40 for orders over $10.",
  },
  {
    key: "site",
    name: "My own website",
    feeBps: 290,
    feeFixedCents: 30,
    note: "2.9% + $0.30 is a common card fee.",
  },
  {
    key: "person",
    name: "In person, for cash",
    feeBps: 0,
    feeFixedCents: 0,
    note: "No fee.",
  },
  {
    key: "other",
    name: "Somewhere else",
    feeBps: 0,
    feeFixedCents: 0,
    note: "Type the fee your marketplace charges.",
  },
];
