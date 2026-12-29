import {formatPrice,taxLabel} from '../../portal/src/shared/approvedPricing.js';
import {CountryPhoneInput} from '../../portal/src/shared/CountryPhoneInput.jsx';
import {COUNTRIES,normalizePhone} from '../../portal/src/shared/countryPhone.js';
import React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
} from "framer-motion";
import { createLucideIcon, ChevronDown, Gamepad2 } from "lucide-react";
import {
  Root as RadixRoot,
  Item as RadixItem,
  Header as RadixHeader,
  Trigger as RadixTrigger,
  Content as RadixContent,
} from "@radix-ui/react-accordion";
import {
  Link,
  useLocation,
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";
import { Toaster, toast } from "sonner";
import Lenis from "lenis";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
const cn = (...args) => twMerge(clsx(args));
const IconX = createLucideIcon("x", [
  [
    "path",
    {
      d: "M18 6 6 18",
      key: "1bl5f8",
    },
  ],
  [
    "path",
    {
      d: "m6 6 12 12",
      key: "d8bk6v",
    },
  ],
]);
const IconMenu = createLucideIcon("menu", [
  [
    "path",
    {
      d: "M4 12h16",
      key: "1lakjw",
    },
  ],
  [
    "path",
    {
      d: "M4 18h16",
      key: "19g7jn",
    },
  ],
  [
    "path",
    {
      d: "M4 6h16",
      key: "1o0s65",
    },
  ],
]);
const HynoxMark = (e) => {
  let { size: t = 34 } = e;
  return (
    <svg width={t} height={t} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#087F5B" />
      <path
        d="M12.5 10v20M27.5 10v20"
        stroke="#fff"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M12.5 20.5l3.75-3 3.75 3 3.75-3 3.75 3"
        stroke="#fff"
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
const BrandLogo = (e) => {
  let { dark: t = !1, size: n } = e;
  return (
    <span className="flex items-center gap-2.5">
      <HynoxMark size={n} />
      <span
        className={
          "landing-wordmark font-display text-[1.15rem] font-extrabold tracking-tight " +
          (t ? "text-white" : "text-ink")
        }
      >
        {"Pocket"}
        <span
          className={
            "ml-1 font-semibold " + (t ? "text-[#4FD1A5]" : "text-brand")
          }
        >
          {"Billing AI"}
        </span>
      </span>
    </span>
  );
};
const IconStore = createLucideIcon("store", [
  [
    "path",
    {
      d: "m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7",
      key: "ztvudi",
    },
  ],
  [
    "path",
    {
      d: "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8",
      key: "1b2hhj",
    },
  ],
  [
    "path",
    {
      d: "M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4",
      key: "2ebpfo",
    },
  ],
  [
    "path",
    {
      d: "M2 7h20",
      key: "1fcdvo",
    },
  ],
  [
    "path",
    {
      d: "M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7",
      key: "6c3vgh",
    },
  ],
]);
const IconShoppingBasket = createLucideIcon("shopping-basket", [
  [
    "path",
    {
      d: "m15 11-1 9",
      key: "5wnq3a",
    },
  ],
  [
    "path",
    {
      d: "m19 11-4-7",
      key: "cnml18",
    },
  ],
  [
    "path",
    {
      d: "M2 11h20",
      key: "3eubbj",
    },
  ],
  [
    "path",
    {
      d: "m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4",
      key: "yiazzp",
    },
  ],
  [
    "path",
    {
      d: "M4.5 15.5h15",
      key: "13mye1",
    },
  ],
  [
    "path",
    {
      d: "m5 11 4-7",
      key: "116ra9",
    },
  ],
  [
    "path",
    {
      d: "m9 11 1 9",
      key: "1ojof7",
    },
  ],
]);
const IconCupSoda = createLucideIcon("cup-soda", [
  [
    "path",
    {
      d: "m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8",
      key: "8166m8",
    },
  ],
  [
    "path",
    {
      d: "M5 8h14",
      key: "pcz4l3",
    },
  ],
  [
    "path",
    {
      d: "M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0",
      key: "yjz344",
    },
  ],
  [
    "path",
    {
      d: "m12 8 1-6h2",
      key: "3ybfa4",
    },
  ],
]);
const IconCoffee = createLucideIcon("coffee", [
  [
    "path",
    {
      d: "M10 2v2",
      key: "7u0qdc",
    },
  ],
  [
    "path",
    {
      d: "M14 2v2",
      key: "6buw04",
    },
  ],
  [
    "path",
    {
      d: "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1",
      key: "pwadti",
    },
  ],
  [
    "path",
    {
      d: "M6 2v2",
      key: "colzsn",
    },
  ],
]);
const IconUtensilsCrossed = createLucideIcon("utensils-crossed", [
  [
    "path",
    {
      d: "m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8",
      key: "n7qcjb",
    },
  ],
  [
    "path",
    {
      d: "M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7",
      key: "d0u48b",
    },
  ],
  [
    "path",
    {
      d: "m2.1 21.8 6.4-6.3",
      key: "yn04lh",
    },
  ],
  [
    "path",
    {
      d: "m19 5-7 7",
      key: "194lzd",
    },
  ],
]);
const IconCroissant = createLucideIcon("croissant", [
  [
    "path",
    {
      d: "m4.6 13.11 5.79-3.21c1.89-1.05 4.79 1.78 3.71 3.71l-3.22 5.81C8.8 23.16.79 15.23 4.6 13.11Z",
      key: "1ozxlb",
    },
  ],
  [
    "path",
    {
      d: "m10.5 9.5-1-2.29C9.2 6.48 8.8 6 8 6H4.5C2.79 6 2 6.5 2 8.5a7.71 7.71 0 0 0 2 4.83",
      key: "ffuyb5",
    },
  ],
  [
    "path",
    {
      d: "M8 6c0-1.55.24-4-2-4-2 0-2.5 2.17-2.5 4",
      key: "osnpzi",
    },
  ],
  [
    "path",
    {
      d: "m14.5 13.5 2.29 1c.73.3 1.21.7 1.21 1.5v3.5c0 1.71-.5 2.5-2.5 2.5a7.71 7.71 0 0 1-4.83-2",
      key: "1vubaw",
    },
  ],
  [
    "path",
    {
      d: "M18 16c1.55 0 4-.24 4 2 0 2-2.17 2.5-4 2.5",
      key: "wxr772",
    },
  ],
]);
const IconTruck = createLucideIcon("truck", [
  [
    "path",
    {
      d: "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2",
      key: "wrbu53",
    },
  ],
  [
    "path",
    {
      d: "M15 18H9",
      key: "1lyqi6",
    },
  ],
  [
    "path",
    {
      d: "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14",
      key: "lysw3i",
    },
  ],
  [
    "circle",
    {
      cx: "17",
      cy: "18",
      r: "2",
      key: "332jqn",
    },
  ],
  [
    "circle",
    {
      cx: "7",
      cy: "18",
      r: "2",
      key: "19iecd",
    },
  ],
]);
const IconScissors = createLucideIcon("scissors", [
  [
    "circle",
    {
      cx: "6",
      cy: "6",
      r: "3",
      key: "1lh9wr",
    },
  ],
  [
    "path",
    {
      d: "M8.12 8.12 12 12",
      key: "1alkpv",
    },
  ],
  [
    "path",
    {
      d: "M20 4 8.12 15.88",
      key: "xgtan2",
    },
  ],
  [
    "circle",
    {
      cx: "6",
      cy: "18",
      r: "3",
      key: "fqmcym",
    },
  ],
  [
    "path",
    {
      d: "M14.8 14.8 20 20",
      key: "ptml3r",
    },
  ],
]);
const IconShirt = createLucideIcon("shirt", [
  [
    "path",
    {
      d: "M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z",
      key: "1wgbhj",
    },
  ],
]);
const IconSmartphone = createLucideIcon("smartphone", [
  [
    "rect",
    {
      width: "14",
      height: "20",
      x: "5",
      y: "2",
      rx: "2",
      ry: "2",
      key: "1yt0o3",
    },
  ],
  [
    "path",
    {
      d: "M12 18h.01",
      key: "mhygvu",
    },
  ],
]);
const IconWarehouse = createLucideIcon("warehouse", [
  [
    "path",
    {
      d: "M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11",
      key: "pb2vm6",
    },
  ],
  [
    "path",
    {
      d: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z",
      key: "doq5xv",
    },
  ],
  [
    "path",
    {
      d: "M6 13h12",
      key: "yf64js",
    },
  ],
  [
    "path",
    {
      d: "M6 17h12",
      key: "1jwigz",
    },
  ],
]);
const IconWrench = createLucideIcon("wrench", [
  [
    "path",
    {
      d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
      key: "cbrjhi",
    },
  ],
]);
const navigationItems = [
  {
    id: "benefits",
    label: "Benefits",
  },
  {
    id: "features",
    label: "Features",
  },
  {
    id: "how-it-works",
    label: "How It Works",
  },
  {
    id: "businesses",
    label: "Businesses",
  },
  {
    id: "faq",
    label: "FAQ",
  },
  {
    id: "contact",
    label: "Contact",
  },
];
const businessTypes = [
  {
    icon: IconStore,
    name: "Retail shops",
    desc: "Quick counter billing for everyday products.",
  },
  {
    icon: IconShoppingBasket,
    name: "Grocery stores",
    desc: "Bill multiple items and share receipts digitally.",
  },
  {
    icon: IconCupSoda,
    name: "Tea shops",
    desc: "Fast billing for small, frequent orders.",
  },
  {
    icon: IconCoffee,
    name: "Caf\xe9s & coffee shops",
    desc: "Keep the counter moving during busy hours.",
  },
  {
    icon: IconUtensilsCrossed,
    name: "Restaurants",
    desc: "Simple bills with applicable taxes and totals.",
  },
  {
    icon: IconCroissant,
    name: "Bakeries",
    desc: "Bill fresh items without a printer queue.",
  },
  {
    icon: IconTruck,
    name: "Food trucks",
    desc: "Mobile billing that travels with you.",
  },
  {
    icon: IconScissors,
    name: "Salons & beauty",
    desc: "Bill services and share receipts with clients.",
  },
  {
    icon: IconShirt,
    name: "Boutiques & clothing",
    desc: "Clean digital bills for every purchase.",
  },
  {
    icon: IconSmartphone,
    name: "Electronics & mobile",
    desc: "Keep purchase records easy to retrieve.",
  },
  {
    icon: IconWarehouse,
    name: "Wholesale businesses",
    desc: "Organized records for larger orders.",
  },
  {
    icon: IconWrench,
    name: "Small service businesses",
    desc: "Bill on the spot after the job is done.",
  },
  {
    icon: Gamepad2,
    name: "Game centers",
    desc: "Track PC and console play with a shared session timer, hourly per-player pricing and one combined group bill.",
  },
];
const frequentlyAskedQuestions = [
  {
    q: "Do I need a computer to use Pocket Billing AI?",
    a: "Pocket Billing AI is designed around a mobile-first workflow, so many businesses can bill from a compatible mobile device. Use a modern mobile or desktop browser. A native Android or iOS app is not required for the web version.",
  },
  {
    q: "Do I need a printing machine?",
    a: "A printer is not required for a digital-only billing workflow when the necessary features and a compatible device are available. If your business prefers printed receipts, talk to our team about your workflow.",
  },
  {
    q: "Can I send bills through WhatsApp?",
    a: "Yes. After a bill is generated, your staff taps Share, chooses WhatsApp and selects the customer's chat to send the digital bill. Sharing is initiated by your staff, and depends on your device and supported sharing options. Bills are not sent automatically.",
  },
  {
    q: "Can I export GST-related reports for my auditor?",
    a: "You can export supported sales and tax reports as CSV files, which open in Excel and Google Sheets, and share them with your accountant or auditor. Report export does not file GST returns, and it does not replace professional accounting advice.",
  },
  {
    q: "Is it suitable for my business?",
    a: "Pocket Billing AI aims to support retail shops, grocery stores, tea shops, caf\xe9s, restaurants, bakeries, food trucks, salons, boutiques, electronics shops, wholesale, small service businesses and game centers. For specialised requirements, request information and we'll confirm what's supported.",
  },
  {
    q: "Are there setup charges?",
    a: "There is no separate onboarding or setup fee, subject to the published terms. Final commercial terms depend on the plan you choose.",
  },
  {
    q: "How long is the free trial?",
    a: "The standard free trial is 15 days; duration may vary by business category. Your actual trial length is shown before signup. Register using your business details and a password. Automatic subscription payment is not enabled in this build.",
  },
  {
    q: "What happens after the trial?",
    a: "Subscription availability and pricing are configured for each business category. Automatic renewal payments are not enabled in this build.",
  },
  {
    q: "Can I use it on my existing mobile?",
    a: "Use a modern web browser on a compatible Android, iOS or desktop device. Request information if you need help with device compatibility.",
  },
  {
    q: "How can I get support?",
    a: "Use the enquiry form on this page and our team will contact you on your preferred channel. Support contact and operating hours are provided by the business team.",
  },
];
const CONSENT_KEY = "hynox-cookie-consent";
function trackLocalEvent(e) {
  let t = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {};
  "accepted" === localStorage.getItem(CONSENT_KEY) &&
    ((window.dataLayer = window.dataLayer || []),
    window.dataLayer.push({
      event: e,
      ...t,
      ts: Date.now(),
    }));
}
function scrollToSection(e) {
  const t = document.getElementById(e);
  t &&
    (window.__lenis
      ? window.__lenis.scrollTo(t, {
          offset: -72,
          duration: 1.4,
        })
      : t.scrollIntoView({
          behavior: "smooth",
        }));
}
function selectEnquiry(e, t) {
  (trackLocalEvent("demo" === e ? "demo_cta_click" : "trial_cta_click", {
    source: t,
  }),
    window.dispatchEvent(
      new CustomEvent("hynox:intent", {
        detail: e,
      }),
    ),
    scrollToSection("contact"));
}
const SiteHeader = () => {
  const [e, t] = (0, React.useState)(!1),
    [n, r] = (0, React.useState)(!1);
  (0, React.useEffect)(() => {
    const e = () => t(window.scrollY > 24);
    return (
      e(),
      window.addEventListener("scroll", e, {
        passive: !0,
      }),
      () => window.removeEventListener("scroll", e)
    );
  }, []);
  const i = (e) => {
      (r(!1), scrollToSection(e));
    },
    o = (e) => {
      (r(!1), selectEnquiry(e, "nav"));
    };
  return (
    <header
      data-testid="site-nav"
      className={
        "fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-500 " +
        (e || n
          ? "border-b border-line bg-white/80 backdrop-blur-xl"
          : "border-b border-transparent")
      }
    >
      <div className="landing-header-bar mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          data-testid="nav-logo"
          onClick={() => i("top")}
          aria-label="Pocket Billing AI home"
        >
          <BrandLogo />
        </button>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {navigationItems.map((e) => (
            <button
              type="button"
              data-testid={`nav-link-${e.id}`}
              onClick={() => i(e.id)}
              className="rounded-full px-3.5 py-2 text-[14px] font-semibold text-ink/75 transition-colors hover:bg-mint hover:text-brand"
              key={e.id}
            >
              {e.label}
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <a href="/login" data-testid="nav-sign-in" className="rounded-full px-3 py-2.5 text-[14px] font-bold text-ink transition-colors hover:text-brand">Sign in</a>
          <button
            type="button"
            data-testid="nav-demo-btn"
            onClick={() => o("demo")}
            className="rounded-full px-4 py-2.5 text-[14px] font-bold text-ink transition-colors hover:text-brand"
          >
            {"Request info"}
          </button>
          <button
            type="button"
            data-testid="nav-trial-btn"
            onClick={() => o("trial")}
            className="rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-white transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-brand-dark"
          >
            {"Start Free Trial"}
          </button>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <a href="/login" data-testid="nav-mobile-sign-in" className="text-[13px] font-bold text-brand">Sign in</a>
          <button
            type="button"
            data-testid="nav-mobile-trial-btn"
            onClick={() => o("trial")}
            className="landing-mobile-trial rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-white"
          >
            {"Free Trial"}
          </button>
          <button
            type="button"
            data-testid="nav-mobile-toggle"
            aria-label="Toggle menu"
            aria-expanded={n}
            onClick={() => r((e) => !e)}
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white"
          >
            {n ? (
              <IconX className="h-5 w-5" />
            ) : (
              <IconMenu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {n && (
          <motion.div
            data-testid="nav-mobile-menu"
            initial={{
              height: 0,
              opacity: 0,
            }}
            animate={{
              height: "auto",
              opacity: 1,
            }}
            exit={{
              height: 0,
              opacity: 0,
            }}
            transition={{
              duration: 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="overflow-hidden border-t border-line bg-white lg:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-5">
              {navigationItems.map((e) => (
                <button
                  type="button"
                  data-testid={`nav-mobile-link-${e.id}`}
                  onClick={() => i(e.id)}
                  className="rounded-xl px-3 py-3 text-left font-display text-xl font-bold text-ink hover:bg-mint"
                  key={e.id}
                >
                  {e.label}
                </button>
              ))}
              <a href="/login" className="rounded-xl px-3 py-3 text-left font-display text-xl font-bold text-ink hover:bg-mint">Sign in</a>
              <button
                type="button"
                data-testid="nav-mobile-menu-trial-btn"
                onClick={() => o("trial")}
                className="mt-3 rounded-full bg-brand py-4 text-base font-bold text-white"
              >
                {"Start Free Trial"}
              </button>
              <button
                type="button"
                data-testid="nav-mobile-menu-demo-btn"
                onClick={() => o("demo")}
                className="rounded-full border border-line py-4 text-base font-bold text-ink"
              >
                {"Request info"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
const IconCheckCheck = createLucideIcon("check-check", [
  [
    "path",
    {
      d: "M18 6 7 17l-5-5",
      key: "116fxf",
    },
  ],
  [
    "path",
    {
      d: "m22 10-7.5 7.5L13 16",
      key: "ke71qq",
    },
  ],
]);
const IconPrinter = createLucideIcon("printer", [
  [
    "path",
    {
      d: "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",
      key: "143wyd",
    },
  ],
  [
    "path",
    {
      d: "M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",
      key: "1itne7",
    },
  ],
  [
    "rect",
    {
      x: "6",
      y: "14",
      width: "12",
      height: "8",
      rx: "1",
      key: "1ue0tg",
    },
  ],
]);
const IconCheck = createLucideIcon("check", [
  [
    "path",
    {
      d: "M20 6 9 17l-5-5",
      key: "1gmf2c",
    },
  ],
]);
const IconSignal = createLucideIcon("signal", [
  [
    "path",
    {
      d: "M2 20h.01",
      key: "4haj6o",
    },
  ],
  [
    "path",
    {
      d: "M7 20v-4",
      key: "j294jx",
    },
  ],
  [
    "path",
    {
      d: "M12 20v-8",
      key: "i3yub9",
    },
  ],
  [
    "path",
    {
      d: "M17 20V8",
      key: "1tkaf5",
    },
  ],
  [
    "path",
    {
      d: "M22 4v16",
      key: "sih9yq",
    },
  ],
]);
const IconWifi = createLucideIcon("wifi", [
  [
    "path",
    {
      d: "M12 20h.01",
      key: "zekei9",
    },
  ],
  [
    "path",
    {
      d: "M2 8.82a15 15 0 0 1 20 0",
      key: "dnpr2z",
    },
  ],
  [
    "path",
    {
      d: "M5 12.859a10 10 0 0 1 14 0",
      key: "1x1e6c",
    },
  ],
  [
    "path",
    {
      d: "M8.5 16.429a5 5 0 0 1 7 0",
      key: "1bycff",
    },
  ],
]);
const IconBatteryFull = createLucideIcon("battery-full", [
  [
    "path",
    {
      d: "M10 10v4",
      key: "1mb2ec",
    },
  ],
  [
    "path",
    {
      d: "M14 10v4",
      key: "1nt88p",
    },
  ],
  [
    "path",
    {
      d: "M22 14v-4",
      key: "14q9d5",
    },
  ],
  [
    "path",
    {
      d: "M6 10v4",
      key: "1n77qd",
    },
  ],
  [
    "rect",
    {
      x: "2",
      y: "6",
      width: "16",
      height: "12",
      rx: "2",
      key: "13zb55",
    },
  ],
]);
const PhoneFrame = (e) => {
  let { children: t, className: n = "", dark: r = !1 } = e;
  return (
    <div
      className={`relative aspect-[9/19] w-[260px] rounded-[2.9rem] bg-[#0e0e0e] p-[9px] shadow-phone sm:w-[285px] ${n}`}
    >
      <span className="absolute -left-[3px] top-24 h-10 w-[3px] rounded-l bg-[#222]" />
      <span className="absolute -left-[3px] top-36 h-14 w-[3px] rounded-l bg-[#222]" />
      <span className="absolute -right-[3px] top-32 h-16 w-[3px] rounded-r bg-[#222]" />
      <div
        className={
          "relative flex h-full w-full flex-col overflow-hidden rounded-[2.3rem] " +
          (r ? "bg-[#EFEAE2]" : "bg-white")
        }
      >
        <span className="absolute left-1/2 top-2 z-30 h-[22px] w-[82px] -translate-x-1/2 rounded-full bg-black" />
        <div className="relative z-20 flex h-9 shrink-0 items-center justify-between px-6 pt-1 text-[11px] font-bold text-ink">
          <span>{"9:41"}</span>
          <span className="flex items-center gap-1">
            <IconSignal className="h-3 w-3" />
            <IconWifi className="h-3 w-3" />
            <IconBatteryFull className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="relative min-h-0 flex-1">{t}</div>
      </div>
    </div>
  );
};
const IconSearch = createLucideIcon("search", [
  [
    "path",
    {
      d: "m21 21-4.34-4.34",
      key: "14j7rj",
    },
  ],
  [
    "circle",
    {
      cx: "11",
      cy: "11",
      r: "8",
      key: "4ej97u",
    },
  ],
]);
const IconMinus = createLucideIcon("minus", [
  [
    "path",
    {
      d: "M5 12h14",
      key: "1ays0h",
    },
  ],
]);
const IconPlus = createLucideIcon("plus", [
  [
    "path",
    {
      d: "M5 12h14",
      key: "1ays0h",
    },
  ],
  [
    "path",
    {
      d: "M12 5v14",
      key: "s699le",
    },
  ],
]);
const IconShare2 = createLucideIcon("share-2", [
  [
    "circle",
    {
      cx: "18",
      cy: "5",
      r: "3",
      key: "gq8acd",
    },
  ],
  [
    "circle",
    {
      cx: "6",
      cy: "12",
      r: "3",
      key: "w7nqdw",
    },
  ],
  [
    "circle",
    {
      cx: "18",
      cy: "19",
      r: "3",
      key: "1xt0gg",
    },
  ],
  [
    "line",
    {
      x1: "8.59",
      x2: "15.42",
      y1: "13.51",
      y2: "17.49",
      key: "47mynk",
    },
  ],
  [
    "line",
    {
      x1: "15.41",
      x2: "8.59",
      y1: "6.51",
      y2: "10.49",
      key: "1n3mei",
    },
  ],
]);
const IconChevronLeft = createLucideIcon("chevron-left", [
  [
    "path",
    {
      d: "m15 18-6-6 6-6",
      key: "1wnfg3",
    },
  ],
]);
const IconVideo = createLucideIcon("video", [
  [
    "path",
    {
      d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",
      key: "ftymec",
    },
  ],
  [
    "rect",
    {
      x: "2",
      y: "6",
      width: "14",
      height: "12",
      rx: "2",
      key: "158x01",
    },
  ],
]);
const IconPhone = createLucideIcon("phone", [
  [
    "path",
    {
      d: "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",
      key: "9njp5v",
    },
  ],
]);
const IconMessageCircle = createLucideIcon("message-circle", [
  [
    "path",
    {
      d: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z",
      key: "vv11sd",
    },
  ],
]);
const IconFileSpreadsheet = createLucideIcon("file-spreadsheet", [
  [
    "path",
    {
      d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
      key: "1rqfz7",
    },
  ],
  [
    "path",
    {
      d: "M14 2v4a2 2 0 0 0 2 2h4",
      key: "tnqrlb",
    },
  ],
  [
    "path",
    {
      d: "M8 13h2",
      key: "yr2amv",
    },
  ],
  [
    "path",
    {
      d: "M14 13h2",
      key: "un5t4a",
    },
  ],
  [
    "path",
    {
      d: "M8 17h2",
      key: "2yhykz",
    },
  ],
  [
    "path",
    {
      d: "M14 17h2",
      key: "10kma7",
    },
  ],
]);
const IconDownload = createLucideIcon("download", [
  [
    "path",
    {
      d: "M12 15V3",
      key: "m9g1x1",
    },
  ],
  [
    "path",
    {
      d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
      key: "ih7n3h",
    },
  ],
  [
    "path",
    {
      d: "m7 10 5 5 5-5",
      key: "brsn70",
    },
  ],
]);
const IconPencil = createLucideIcon("pencil", [
  [
    "path",
    {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      key: "1a8usu",
    },
  ],
  [
    "path",
    {
      d: "m15 5 4 4",
      key: "1mk7zo",
    },
  ],
]);
const formatINR = (e) =>
  `\u20b9${Number(e).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
const receiptItems = [
  {
    name: "Masala Chai",
    qty: 2,
    price: 30,
  },
  {
    name: "Veg Sandwich",
    qty: 1,
    price: 90,
  },
  {
    name: "Chocolate Brownie",
    qty: 1,
    price: 80,
  },
];
const receiptSubtotal = receiptItems.reduce((e, t) => e + t.qty * t.price, 0);
const receiptTax = +(0.025 * receiptSubtotal).toFixed(2);
const sampleBill = {
  business: "Green Leaf Caf\xe9",
  billNo: "HB-1042",
  date: "20 Oct 2026 \xb7 11:24 AM",
  items: receiptItems,
  subtotal: receiptSubtotal,
  cgst: receiptTax,
  sgst: receiptTax,
  total: +(receiptSubtotal + 2 * receiptTax).toFixed(2),
  payment: "Paid \xb7 UPI",
  thanks: "Thank you for visiting! See you again soon.",
};
const sampleReportRows = [
  ["HB-1037", "20-10-2026", "Walk-in", 180, "Cash"],
  ["HB-1038", "20-10-2026", "A. Kumar", 420, "UPI"],
  ["HB-1039", "20-10-2026", "Walk-in", 360, "Card"],
  ["HB-1040", "20-10-2026", "S. Iyer", 240, "UPI"],
  ["HB-1041", "20-10-2026", "Walk-in", 120, "Cash"],
  ["HB-1042", "20-10-2026", "R. Menon", 230, "UPI"],
].map((e) => {
  let [t, n, r, a, i] = e;
  const o = +(0.025 * a).toFixed(2);
  return {
    bill: t,
    date: n,
    customer: r,
    taxable: a,
    cgst: o,
    sgst: o,
    total: +(a + 2 * o).toFixed(2),
    mode: i,
  };
});
const PhoneHeading = (e) => {
  let { title: t, sub: n } = e;
  return (
    <div className="bg-brand px-4 pb-3 pt-1 text-white">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/75">
        {n}
      </p>
      <p className="font-display text-[15px] font-bold">{t}</p>
    </div>
  );
};
const DigitalReceipt = (e) => {
  let { compact: t = !1 } = e;
  return (
    <div className="rounded-xl border border-line bg-white p-3 text-ink shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-[13px] font-extrabold">
            {sampleBill.business}
          </p>
          <p className="font-mono text-[10px] text-sage">
            {"Bill "}
            {sampleBill.billNo}
          </p>
        </div>
        <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-brand">
          {sampleBill.payment}
        </span>
      </div>
      <div className="my-2 border-t border-dashed border-line" />
      {sampleBill.items.map((e) => (
        <div className="flex justify-between py-0.5 text-[11px]" key={e.name}>
          <span>
            {e.name}{" "}
            <span className="text-sage">
              {"\xd7 "}
              {e.qty}
            </span>
          </span>
          <span className="font-mono">{formatINR(e.qty * e.price)}</span>
        </div>
      ))}
      {!t && (
        <jsxRuntime.Fragment>
          <div className="mt-1.5 flex justify-between text-[10.5px] text-sage">
            <span>{"CGST 2.5%"}</span>
            <span className="font-mono">{formatINR(sampleBill.cgst)}</span>
          </div>
          <div className="flex justify-between text-[10.5px] text-sage">
            <span>{"SGST 2.5%"}</span>
            <span className="font-mono">{formatINR(sampleBill.sgst)}</span>
          </div>
        </jsxRuntime.Fragment>
      )}
      <div className="mt-2 flex justify-between border-t border-line pt-2 text-[12.5px] font-extrabold">
        <span>{"Total"}</span>
        <span className="font-mono">{formatINR(sampleBill.total)}</span>
      </div>
      <p className="mt-2 text-center text-[10.5px] italic text-brand">
        {sampleBill.thanks}
      </p>
    </div>
  );
};
const WhatsAppBill = () => (
  <div className="flex h-full flex-col bg-[#EFEAE2]">
    <div className="flex items-center gap-2 bg-[#0B6E5B] px-3 py-2 text-white">
      <IconChevronLeft className="h-4 w-4" />
      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 text-[11px] font-bold">
        {"RM"}
      </span>
      <div className="flex-1">
        <p className="text-[12px] font-bold">{"R. Menon"}</p>
        <p className="text-[10px] text-white/75">{"Customer"}</p>
      </div>
      <IconVideo className="h-4 w-4" />
      <IconPhone className="h-3.5 w-3.5" />
    </div>
    <div className="flex-1 space-y-2 overflow-hidden p-3">
      <p className="mx-auto w-fit rounded-md bg-white/80 px-2 py-0.5 text-[10px] text-sage">
        {"Today"}
      </p>
      <div className="ml-auto w-[88%] rounded-xl rounded-tr-sm bg-[#D9FDD3] p-1.5 shadow-sm">
        <DigitalReceipt compact={!0} />
        <p className="px-1 pt-1.5 text-[11px] leading-snug text-ink">
          {"Hi! Here is your bill from "}
          {sampleBill.business}
          {". Thank you \ud83d\ude4f"}
        </p>
        <p className="flex items-center justify-end gap-1 px-1 text-[9.5px] text-sage">
          {"11:24 "}
          <IconCheckCheck className="h-3 w-3 text-[#34B7F1]" />
        </p>
      </div>
    </div>
    <div className="m-2 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[11px] text-sage">
      <IconMessageCircle className="h-3.5 w-3.5" />
      {" Message"}
    </div>
  </div>
);
const IconArrowRight = createLucideIcon("arrow-right", [
  [
    "path",
    {
      d: "M5 12h14",
      key: "1ays0h",
    },
  ],
  [
    "path",
    {
      d: "m12 5 7 7-7 7",
      key: "xquz4c",
    },
  ],
]);
const TrialButton = (e) => {
  let {
    label: t = "Start Your Free Trial",
    source: n,
    testId: r,
    light: a = !1,
    className: i = "",
  } = e;
  return (
    <button
      type="button"
      data-testid={r}
      onClick={() => selectEnquiry("trial", n)}
      className={`group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-bold transition-[background-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 active:translate-y-0 ${a ? "bg-white text-brand-dark hover:bg-mint" : "bg-brand text-white shadow-[0_12px_30px_-10px_rgba(8,127,91,0.7)] hover:bg-brand-dark"} ${i}`}
    >
      {t}
      <IconArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
    </button>
  );
};
const SecondaryButton = (e) => {
  let {
    children: t,
    onClick: n,
    testId: r,
    light: a = !1,
    className: i = "",
  } = e;
  return (
    <button
      type="button"
      data-testid={r}
      onClick={n}
      className={`inline-flex items-center justify-center gap-2 rounded-full border px-6 py-3.5 text-[15px] font-bold transition-[background-color,border-color,color] duration-300 ${a ? "border-white/40 text-white hover:border-white hover:bg-white/10" : "border-ink/15 bg-white/60 text-ink hover:border-brand hover:text-brand"} ${i}`}
    >
      {t}
    </button>
  );
};
const motionEase = [0.22, 1, 0.36, 1];
const Reveal = (e) => {
  let { children: t, delay: n = 0, y: r = 28, className: a = "" } = e;
  return (
    <motion.div
      className={a}
      initial={{
        opacity: 0,
        y: r,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: !0,
        amount: 0.15,
      }}
      transition={{
        duration: 0.85,
        delay: n,
        ease: motionEase,
      }}
    >
      {t}
    </motion.div>
  );
};
const Eyebrow = (e) => {
  let { children: t, light: n = !1 } = e;
  return (
    <span
      className={
        "inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.2em] " +
        (n ? "text-[#8FE3C4]" : "text-brand")
      }
    >
      <span
        className={
          "h-1.5 w-1.5 rounded-full " + (n ? "bg-[#8FE3C4]" : "bg-brand")
        }
      />
      {t}
    </span>
  );
};
const SectionHeading = (e) => {
  let { eyebrow: t, title: n, sub: r, light: a = !1, className: i = "" } = e;
  return (
    <Reveal className={`max-w-3xl ${i}`}>
      <Eyebrow light={a}>{t}</Eyebrow>
      <h2
        className={
          "mt-5 font-display text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl " +
          (a ? "text-white" : "text-ink")
        }
      >
        {n}
      </h2>
      {r && (
        <p
          className={
            "mt-5 text-base leading-relaxed md:text-lg " +
            (a ? "text-zinc-300" : "text-sage")
          }
        >
          {r}
        </p>
      )}
    </Reveal>
  );
};
const IllustrativeLabel = (e) => {
  let { light: t = !1, children: n = "Illustrative UI \xb7 sample data" } = e;
  return (
    <span
      className={
        "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] " +
        (t ? "border-white/20 text-zinc-300" : "border-line bg-white text-sage")
      }
    >
      {n}
    </span>
  );
};
const heroHeadline = [
  {
    t: "Smarter Billing.",
    c: "text-ink",
  },
  {
    t: "Lower Costs.",
    c: "text-outline",
  },
  {
    t: "Happier Customers.",
    c: "text-brand italic",
  },
];
const heroBenefits = [
  "No dedicated computer required for a mobile-first setup",
  "No printer required for digital billing",
  "No setup charges, subject to the stated plan terms",
  "Convenient digital bills through WhatsApp",
  "Organized sales records and GST-related reporting",
  "Suitable for different types of businesses",
];
const HeroPhone = () => {
  const e = (0, React.useRef)(null),
    t = useMotionValue(0),
    n = useMotionValue(0),
    r = useSpring(useTransform(t, [-0.5, 0.5], [-14, 14]), {
      stiffness: 120,
      damping: 18,
    }),
    i = useSpring(useTransform(n, [-0.5, 0.5], [10, -10]), {
      stiffness: 120,
      damping: 18,
    }),
    { scrollYProgress: o } = useScroll({
      target: e,
      offset: ["start start", "end start"],
    }),
    s = useTransform(o, [0, 1], [0, 140]),
    l = useTransform(o, [0, 1], [0, -90]);
  return (
    <div
      ref={e}
      onMouseMove={(r) => {
        const a = e.current.getBoundingClientRect();
        (t.set((r.clientX - a.left) / a.width - 0.5),
          n.set((r.clientY - a.top) / a.height - 0.5));
      }}
      onMouseLeave={() => {
        (t.set(0), n.set(0));
      }}
      className="relative flex justify-center py-6 [perspective:1400px]"
      data-testid="hero-phone-stage"
    >
      <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint sm:h-[520px] sm:w-[520px]" />
      <svg
        className="spin-slow absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 sm:h-[600px] sm:w-[600px]"
        viewBox="0 0 200 200"
        aria-hidden="true"
      >
        <defs>
          <path
            id="ring"
            d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"
          />
        </defs>
        <text className="fill-brand font-mono text-[7.5px] uppercase tracking-[0.3em]">
          <textPath href="#ring">
            {
              "No expensive setup \xb7 No unnecessary equipment \xb7 Just smarter billing \xb7 "
            }
          </textPath>
        </text>
      </svg>
      <motion.div
        style={{
          y: s,
          rotateX: i,
          rotateY: r,
          transformStyle: "preserve-3d",
        }}
        initial={{
          opacity: 0,
          y: 120,
          rotateX: 28,
        }}
        animate={{
          opacity: 1,
          y: 0,
          rotateX: 0,
        }}
        transition={{
          duration: 1.4,
          delay: 0.5,
          ease: motionEase,
        }}
        className="relative"
      >
        <PhoneFrame dark={!0}>
          <WhatsAppBill />
        </PhoneFrame>
        <motion.div
          style={{
            y: l,
            translateZ: 80,
          }}
          initial={{
            opacity: 0,
            x: 40,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 1,
            delay: 1.5,
            ease: motionEase,
          }}
          className="absolute -right-6 top-16 w-[210px] rounded-2xl border border-white/60 bg-white/85 p-3 shadow-soft backdrop-blur-xl sm:-right-24"
          data-testid="hero-whatsapp-chip"
        >
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#25D366]">
              <IconCheckCheck className="h-4 w-4 text-ink" />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink">
                {"Bill "}
                {sampleBill.billNo}
                {" shared"}
              </p>
              <p className="text-[11px] text-sage">
                {"via WhatsApp \xb7 "}
                {formatINR(sampleBill.total)}
              </p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{
            opacity: 0,
            x: -40,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 1,
            delay: 1.75,
            ease: motionEase,
          }}
          className="absolute -left-6 bottom-24 flex items-center gap-2 rounded-2xl bg-ink px-3.5 py-3 text-white shadow-soft sm:-left-20"
        >
          <span className="relative grid h-8 w-8 place-items-center rounded-full bg-white/10">
            <IconPrinter className="h-4 w-4" />
            <span className="absolute h-[2px] w-9 rotate-45 bg-[#4FD1A5]" />
          </span>
          <span className="text-[12px] font-bold leading-tight">
            {"No printer needed"}
            <br />
            <span className="font-medium text-zinc-300">
              {"for digital bills"}
            </span>
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
};
const Hero = () => (
  <section
    id="top"
    data-testid="hero-section"
    className="relative overflow-hidden bg-white pb-16 pt-28 sm:pt-32 lg:pb-24"
  >
    <div className="grid-lines absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
    <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
      <div>
        <motion.div
          initial={{
            opacity: 0,
            y: 12,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.7,
            ease: motionEase,
          }}
        >
          <Eyebrow>{"Pocket Billing AI \xb7 Mobile-first billing"}</Eyebrow>
        </motion.div>
        <h1
          data-testid="hero-headline"
          className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[3.5rem] xl:text-[4.6rem]"
        >
          {heroHeadline.map((e, t) => (
            <span className="block overflow-hidden pb-[0.08em]" key={e.t}>
              <motion.span
                className={`block ${e.c}`}
                initial={{
                  y: "110%",
                }}
                animate={{
                  y: "0%",
                }}
                transition={{
                  duration: 1.1,
                  delay: 0.15 + 0.14 * t,
                  ease: motionEase,
                }}
              >
                {e.t}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.9,
            delay: 0.75,
            ease: motionEase,
          }}
        >
          <p className="mt-7 max-w-xl text-base leading-relaxed text-sage md:text-lg">
            {
              "Your business billing, simplified. Create bills, share digital receipts, manage sales and prepare organized reports \u2014 all through a simple billing solution."
            }
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <TrialButton source="hero" testId="hero-trial-btn" />
            <SecondaryButton
              testId="hero-how-btn"
              onClick={() => {
                (trackLocalEvent("see_how_click"),
                  scrollToSection("how-it-works"));
              }}
            >
              {"See How It Works"}
            </SecondaryButton>
          </div>
          <p
            className="mt-4 text-sm text-sage"
            data-testid="hero-trust-message"
          >
            {"Standard 15-day free trial; duration may vary by business category."}
          </p>
          <ul className="mt-9 grid max-w-2xl gap-x-6 gap-y-3 border-t border-line pt-7 sm:grid-cols-2">
            {heroBenefits.map((e) => (
              <li
                className="flex items-start gap-2.5 text-[14px] font-medium text-ink/85"
                key={e}
              >
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mint">
                  <IconCheck className="h-3 w-3 text-brand" />
                </span>
                {e}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
      <HeroPhone />
    </div>
  </section>
);
const marqueeItems = [
  {
    t: "No Expensive Setup",
    c: "text-ink",
    img: "/landing-assets/images/tap.jpg",
  },
  {
    t: "No Unnecessary Equipment",
    c: "text-outline",
    img: "/landing-assets/images/cafe.jpg",
  },
  {
    t: "Just Smarter Billing",
    c: "text-brand italic",
    img: "/landing-assets/images/phones.jpg",
  },
];
const MarqueeTrack = (e) => {
  let { hidden: t } = e;
  return (
    <div className="flex shrink-0 items-center" aria-hidden={t}>
      {marqueeItems.map((e) => (
        <span className="flex items-center" key={e.t}>
          <span
            className={`whitespace-nowrap px-6 font-display text-5xl font-extrabold tracking-[-0.03em] sm:text-7xl lg:text-[7.5rem] ${e.c}`}
          >
            {e.t}
          </span>
          <img
            src={e.img}
            alt=""
            loading="lazy"
            className="h-12 w-24 rounded-full object-cover grayscale-[30%] sm:h-16 sm:w-32 lg:h-24 lg:w-48"
          />
        </span>
      ))}
    </div>
  );
};
const EditorialMarquee = () => (
  <section
    data-testid="editorial-marquee"
    aria-label="No Expensive Setup. No Unnecessary Equipment. Just Smarter Billing."
    className="marquee-wrap overflow-hidden border-y border-line bg-mist py-8 lg:py-12"
  >
    <div className="marquee-track flex w-max">
      <MarqueeTrack />
      <MarqueeTrack hidden={!0} />
    </div>
  </section>
);
const IconMonitor = createLucideIcon("monitor", [
  [
    "rect",
    {
      width: "20",
      height: "14",
      x: "2",
      y: "3",
      rx: "2",
      key: "48i651",
    },
  ],
  [
    "line",
    {
      x1: "8",
      x2: "16",
      y1: "21",
      y2: "21",
      key: "1svkeh",
    },
  ],
  [
    "line",
    {
      x1: "12",
      x2: "12",
      y1: "17",
      y2: "21",
      key: "vw1qmm",
    },
  ],
]);
const IconFileX = createLucideIcon("file-x", [
  [
    "path",
    {
      d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
      key: "1rqfz7",
    },
  ],
  [
    "path",
    {
      d: "M14 2v4a2 2 0 0 0 2 2h4",
      key: "tnqrlb",
    },
  ],
  [
    "path",
    {
      d: "m14.5 12.5-5 5",
      key: "b62r18",
    },
  ],
  [
    "path",
    {
      d: "m9.5 12.5 5 5",
      key: "1rk7el",
    },
  ],
]);
const IconLayers = createLucideIcon("layers", [
  [
    "path",
    {
      d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
      key: "zw3jo",
    },
  ],
  [
    "path",
    {
      d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
      key: "1wduqc",
    },
  ],
  [
    "path",
    {
      d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
      key: "kqbvx6",
    },
  ],
]);
const IconUnplug = createLucideIcon("unplug", [
  [
    "path",
    {
      d: "m19 5 3-3",
      key: "yk6iyv",
    },
  ],
  [
    "path",
    {
      d: "m2 22 3-3",
      key: "19mgm9",
    },
  ],
  [
    "path",
    {
      d: "M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z",
      key: "goz73y",
    },
  ],
  [
    "path",
    {
      d: "M7.5 13.5 10 11",
      key: "7xgeeb",
    },
  ],
  [
    "path",
    {
      d: "M10.5 16.5 13 14",
      key: "10btkg",
    },
  ],
  [
    "path",
    {
      d: "m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z",
      key: "1snsnr",
    },
  ],
]);
const IconUsers = createLucideIcon("users", [
  [
    "path",
    {
      d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
      key: "1yyitq",
    },
  ],
  [
    "path",
    {
      d: "M16 3.128a4 4 0 0 1 0 7.744",
      key: "16gr8j",
    },
  ],
  [
    "path",
    {
      d: "M22 21v-2a4 4 0 0 0-3-3.87",
      key: "kshegd",
    },
  ],
  [
    "circle",
    {
      cx: "9",
      cy: "7",
      r: "4",
      key: "nufk8",
    },
  ],
]);
const IconReceipt = createLucideIcon("receipt", [
  [
    "path",
    {
      d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z",
      key: "q3az6g",
    },
  ],
  [
    "path",
    {
      d: "M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8",
      key: "1h4pet",
    },
  ],
  [
    "path",
    {
      d: "M12 17.5v-11",
      key: "1jc1ny",
    },
  ],
]);
const IconScrollText = createLucideIcon("scroll-text", [
  [
    "path",
    {
      d: "M15 12h-5",
      key: "r7krc0",
    },
  ],
  [
    "path",
    {
      d: "M15 8h-5",
      key: "1khuty",
    },
  ],
  [
    "path",
    {
      d: "M19 17V5a2 2 0 0 0-2-2H4",
      key: "zz82l3",
    },
  ],
  [
    "path",
    {
      d: "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3",
      key: "1ph1d7",
    },
  ],
]);
const traditionalCosts = [
  [IconMonitor, "Dedicated computer or POS equipment may be required."],
  [IconPrinter, "Printer and paper roll expenses."],
  [IconWrench, "Hardware maintenance and replacement."],
  [IconFileX, "Paper bills that customers can misplace."],
  [IconLayers, "Additional setup complexity."],
];
const hynoxBenefits = [
  [IconSmartphone, "Use a compatible mobile device."],
  [IconShare2, "Share digital bills instead of printing every receipt."],
  [IconUnplug, "Reduce dependence on dedicated billing hardware."],
  [IconUsers, "Make billing simpler for staff."],
  [IconReceipt, "Give customers convenient access to digital receipts."],
];
const ComparisonRow = (e) => {
  let { icon: t, text: n, good: r, i: a } = e;
  return (
    <motion.li
      initial={{
        opacity: 0,
        x: r ? 16 : -16,
      }}
      whileInView={{
        opacity: 1,
        x: 0,
      }}
      viewport={{
        once: !0,
        amount: 0.15,
      }}
      transition={{
        duration: 0.6,
        delay: 0.1 + 0.07 * a,
        ease: motionEase,
      }}
      className={
        "flex items-center gap-4 border-b py-4 last:border-0 " +
        (r ? "border-white/10" : "border-line")
      }
    >
      <span
        className={
          "grid h-10 w-10 shrink-0 place-items-center rounded-xl " +
          (r ? "bg-white/10 text-[#8FE3C4]" : "bg-white text-sage")
        }
      >
        {(0, jsxRuntime.jsx)(t, {
          className: "h-5 w-5",
        })}
      </span>
      <span
        className={
          "flex-1 text-[15px] font-medium " + (r ? "text-white" : "text-ink/80")
        }
      >
        {n}
      </span>
      {r ? (
        <IconCheck className="h-4 w-4 shrink-0 text-[#8FE3C4]" />
      ) : (
        <IconMinus className="h-4 w-4 shrink-0 text-sage" />
      )}
    </motion.li>
  );
};
const CostComparison = () => (
  <section
    id="benefits"
    data-testid="cost-section"
    className="relative bg-white py-24 lg:py-36"
  >
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <SectionHeading
        eyebrow="Why pay more to start billing?"
        title="Your Business Needs Smart Billing, Not Expensive Equipment."
      />
      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        <Reveal className="h-full">
          <div
            data-testid="cost-card-traditional"
            className="h-full rounded-[2rem] border border-line bg-mist p-7 sm:p-10"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-ink">
                {"Traditional billing setup"}
              </h3>
              <IconScrollText className="h-6 w-6 text-sage" />
            </div>
            <ul className="mt-6">
              {traditionalCosts.map((e, t) => {
                let [n, r] = e;
                return <ComparisonRow icon={n} text={r} i={t} key={r} />;
              })}
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="h-full">
          <div
            data-testid="cost-card-hynox"
            className="grain relative h-full overflow-hidden rounded-[2rem] bg-brand p-7 shadow-[0_40px_80px_-30px_rgba(8,127,91,0.6)] sm:p-10"
          >
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/15" />
            <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/15" />
            <div className="relative flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white">
                {"Pocket Billing AI"}
              </h3>
              <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
                {"Mobile-first"}
              </span>
            </div>
            <ul className="relative mt-6">
              {hynoxBenefits.map((e, t) => {
                let [n, r] = e;
                return (
                  <ComparisonRow icon={n} text={r} good={!0} i={t} key={r} />
                );
              })}
            </ul>
          </div>
        </Reveal>
      </div>
      <Reveal className="mt-16 grid items-end gap-6 lg:grid-cols-[1.4fr_1fr]">
        <p
          data-testid="cost-highlight"
          className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl lg:text-5xl"
        >
          {"Spend less on equipment. "}
          <span className="text-brand">
            {"Focus more on growing your business."}
          </span>
        </p>
        <p className="text-sm leading-relaxed text-sage lg:text-right">
          {
            "Equipment needs depend on your business and its chosen workflow. Some businesses may still prefer printed receipts or additional devices \u2014 Pocket Billing AI aims to make them optional, not mandatory."
          }
        </p>
      </Reveal>
    </div>
  </section>
);
const IconShoppingBag = createLucideIcon("shopping-bag", [
  [
    "path",
    {
      d: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z",
      key: "hou9p0",
    },
  ],
  [
    "path",
    {
      d: "M3 6h18",
      key: "d0wm0j",
    },
  ],
  [
    "path",
    {
      d: "M16 10a4 4 0 0 1-8 0",
      key: "1ltviw",
    },
  ],
]);
const IconReceiptText = createLucideIcon("receipt-text", [
  [
    "path",
    {
      d: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z",
      key: "q3az6g",
    },
  ],
  [
    "path",
    {
      d: "M14 8H8",
      key: "1l3xfs",
    },
  ],
  [
    "path",
    {
      d: "M16 12H8",
      key: "1fr5h0",
    },
  ],
  [
    "path",
    {
      d: "M13 16H8",
      key: "wsln4y",
    },
  ],
]);
const IconSend = createLucideIcon("send", [
  [
    "path",
    {
      d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
      key: "1ffxy3",
    },
  ],
  [
    "path",
    {
      d: "m21.854 2.147-10.94 10.939",
      key: "12cjpa",
    },
  ],
]);
const IconFileText = createLucideIcon("file-text", [
  [
    "path",
    {
      d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
      key: "1rqfz7",
    },
  ],
  [
    "path",
    {
      d: "M14 2v4a2 2 0 0 0 2 2h4",
      key: "tnqrlb",
    },
  ],
  [
    "path",
    {
      d: "M10 9H8",
      key: "b1mrlr",
    },
  ],
  [
    "path",
    {
      d: "M16 13H8",
      key: "t4e002",
    },
  ],
  [
    "path",
    {
      d: "M16 17H8",
      key: "z1uh3a",
    },
  ],
]);
const IconSparkles = createLucideIcon("sparkles", [
  [
    "path",
    {
      d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
      key: "4pj2yx",
    },
  ],
  [
    "path",
    {
      d: "M20 3v4",
      key: "1olli1",
    },
  ],
  [
    "path",
    {
      d: "M22 5h-4",
      key: "1gvqau",
    },
  ],
  [
    "path",
    {
      d: "M4 17v2",
      key: "vumght",
    },
  ],
  [
    "path",
    {
      d: "M5 18H3",
      key: "zchphs",
    },
  ],
]);
const IconFingerprint = createLucideIcon("fingerprint", [
  [
    "path",
    {
      d: "M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4",
      key: "1nerag",
    },
  ],
  [
    "path",
    {
      d: "M14 13.12c0 2.38 0 6.38-1 8.88",
      key: "o46ks0",
    },
  ],
  [
    "path",
    {
      d: "M17.29 21.02c.12-.6.43-2.3.5-3.02",
      key: "ptglia",
    },
  ],
  [
    "path",
    {
      d: "M2 12a10 10 0 0 1 18-6",
      key: "ydlgp0",
    },
  ],
  [
    "path",
    {
      d: "M2 16h.01",
      key: "1gqxmh",
    },
  ],
  [
    "path",
    {
      d: "M21.8 16c.2-2 .131-5.354 0-6",
      key: "drycrb",
    },
  ],
  [
    "path",
    {
      d: "M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2",
      key: "1tidbn",
    },
  ],
  [
    "path",
    {
      d: "M8.65 22c.21-.66.45-1.32.57-2",
      key: "13wd9y",
    },
  ],
  [
    "path",
    {
      d: "M9 6.8a6 6 0 0 1 9 5.2v2",
      key: "1fr1j5",
    },
  ],
]);
const IconRepeat = createLucideIcon("repeat", [
  [
    "path",
    {
      d: "m17 2 4 4-4 4",
      key: "nntrym",
    },
  ],
  [
    "path",
    {
      d: "M3 11v-1a4 4 0 0 1 4-4h14",
      key: "84bu3i",
    },
  ],
  [
    "path",
    {
      d: "m7 22-4-4 4-4",
      key: "1wqhfi",
    },
  ],
  [
    "path",
    {
      d: "M21 13v1a4 4 0 0 1-4 4H3",
      key: "1rx37r",
    },
  ],
]);
const IconGift = createLucideIcon("gift", [
  [
    "rect",
    {
      x: "3",
      y: "8",
      width: "18",
      height: "4",
      rx: "1",
      key: "bkv52",
    },
  ],
  [
    "path",
    {
      d: "M12 8v13",
      key: "1c76mn",
    },
  ],
  [
    "path",
    {
      d: "M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7",
      key: "6wjy6b",
    },
  ],
  [
    "path",
    {
      d: "M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5",
      key: "1ihvrl",
    },
  ],
]);
const IconHeart = createLucideIcon("heart", [
  [
    "path",
    {
      d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
      key: "c3ymky",
    },
  ],
]);
const customerSteps = [
  {
    icon: IconShoppingBag,
    title: "The customer makes a purchase.",
    body: "Items are added at the counter on your mobile.",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading title="Counter 1" sub="Customer at checkout" />
        <div className="flex-1 space-y-2 p-3">
          {sampleBill.items.map((e, t) => (
            <div
              className="flex items-center gap-2 rounded-lg bg-white p-2.5 shadow-sm"
              key={e.name}
            >
              <span className="grid h-8 w-8 place-items-center rounded-md bg-mint font-mono text-[11px] font-bold text-brand">
                {"0"}
                {t + 1}
              </span>
              <div className="flex-1">
                <p className="text-[12px] font-bold">{e.name}</p>
                <p className="text-[10px] text-sage">
                  {"Qty "}
                  {e.qty}
                </p>
              </div>
              <span className="font-mono text-[11px] font-bold">
                {formatINR(e.qty * e.price)}
              </span>
            </div>
          ))}
          <div className="rounded-lg border border-dashed border-line p-2.5 text-center text-[11px] text-sage">
            {"+ add more items"}
          </div>
        </div>
        <div className="m-3 rounded-lg bg-ink p-3 text-white">
          <div className="flex justify-between text-[11px] text-zinc-300">
            <span>{"3 items"}</span>
            <span>{"incl. GST"}</span>
          </div>
          <p className="font-mono text-[18px] font-bold">
            {formatINR(sampleBill.total)}
          </p>
        </div>
      </div>
    ),
    dark: !1,
  },
  {
    icon: IconReceiptText,
    title: "The business generates the bill.",
    body: "Taxes and totals are calculated using your configured settings.",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading title="Bill generated" sub="Ready to share" />
        <div className="flex-1 p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-bold text-brand">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
              <IconCheck className="h-3 w-3" />
            </span>
            {"Saved to billing history"}
          </div>
          <DigitalReceipt />
          <div className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-[#25D366] py-2 text-[12px] font-bold text-ink">
            <IconShare2 className="h-3.5 w-3.5" />
            {" Share on WhatsApp"}
          </div>
        </div>
      </div>
    ),
    dark: !1,
  },
  {
    icon: IconSend,
    title: "The customer receives a digital bill.",
    body: "Your staff taps Share and sends it through WhatsApp or another supported sharing method.",
    Screen: WhatsAppBill,
    dark: !0,
  },
];
const customerBenefits = [
  [IconFileText, "Give customers a convenient digital copy of their bill."],
  [IconSearch, "Help customers retrieve purchase information more easily."],
  [IconSparkles, "Make the checkout experience feel modern and professional."],
  [IconFingerprint, "Build a recognizable, consistent customer experience."],
  [IconRepeat, "Create a foundation for repeat-customer engagement."],
  [
    IconGift,
    "Reward repeat customers with configurable discounts, free items and eligible credits at checkout.",
  ],
];
const CustomerRelationship = () => {
  const [e, t] = (0, React.useState)(0),
    [n, r] = (0, React.useState)(!1);
  return (
    (0, React.useEffect)(() => {
      if (n) return;
      const e = setInterval(() => t((e) => (e + 1) % 3), 4200);
      return () => clearInterval(e);
    }, [n]),
    (
      <section
        data-testid="relationship-section"
        className="grain relative overflow-hidden bg-ink py-24 text-white lg:py-36"
      >
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-brand/25 blur-[120px]" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <SectionHeading
            light={!0}
            eyebrow="Every bill builds a relationship"
            title="A Bill Is More Than a Payment Record. It's a Customer Connection."
          />
          <div className="mt-14 grid items-center gap-14 lg:grid-cols-[1fr_auto] lg:gap-24">
            <div
              className="space-y-3"
              onMouseEnter={() => r(!0)}
              onMouseLeave={() => r(!1)}
            >
              {customerSteps.map((r, a) => {
                const i = a === e;
                return (
                  <button
                    type="button"
                    data-testid={`relationship-step-${a + 1}`}
                    onClick={() => t(a)}
                    className={
                      "relative w-full overflow-hidden rounded-2xl border p-5 text-left transition-[background-color,border-color] duration-500 sm:p-6 " +
                      (i
                        ? "border-white/20 bg-white/[0.07]"
                        : "border-white/5 hover:border-white/15")
                    }
                    key={r.title}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={
                          "grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-500 " +
                          (i
                            ? "bg-brand text-white"
                            : "bg-white/10 text-zinc-300")
                        }
                      >
                        <r.icon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
                          {"Step 0"}
                          {a + 1}
                        </p>
                        <p className="mt-1 font-display text-lg font-bold sm:text-xl">
                          {r.title}
                        </p>
                        <p className="mt-1 text-[15px] text-zinc-300">
                          {r.body}
                        </p>
                      </div>
                    </div>
                    {i && !n && (
                      <motion.span
                        className="absolute bottom-0 left-0 h-[2px] bg-[#4FD1A5]"
                        initial={{
                          width: "0%",
                        }}
                        animate={{
                          width: "100%",
                        }}
                        transition={{
                          duration: 4.2,
                          ease: "linear",
                        }}
                        key={`bar-${e}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col items-center gap-5">
              <div className="relative">
                <PhoneFrame dark={customerSteps[e].dark}>
                  <AnimatePresence initial={!1}>
                    {customerSteps.map(
                      (t, n) =>
                        n === e && (
                          <motion.div
                            className="absolute inset-0"
                            initial={{
                              opacity: 0,
                              y: 24,
                            }}
                            animate={{
                              opacity: 1,
                              y: 0,
                            }}
                            exit={{
                              opacity: 0,
                              y: -24,
                            }}
                            transition={{
                              duration: 0.5,
                              ease: motionEase,
                            }}
                            key={t.title}
                          >
                            <t.Screen />
                          </motion.div>
                        ),
                    )}
                  </AnimatePresence>
                </PhoneFrame>
              </div>
              <IllustrativeLabel light={!0} />
            </div>
          </div>
          <div className="mt-24 grid gap-px overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {customerBenefits.map((e, t) => {
              let [n, r] = e;
              return (
                <Reveal delay={0.05 * t} className="h-full" key={r}>
                  <div className="group h-full bg-ink p-7 transition-colors duration-500 hover:bg-[#161a18]">
                    {(0, jsxRuntime.jsx)(n, {
                      className:
                        "h-6 w-6 text-[#4FD1A5] transition-transform duration-500 group-hover:-translate-y-1",
                    })}
                    <p className="mt-5 text-[15px] leading-relaxed text-zinc-200">
                      {r}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
          <Reveal className="mt-8">
            <div
              data-testid="relationship-callout"
              className="flex flex-col gap-6 rounded-[2rem] bg-brand p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-center gap-5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-brand">
                  <IconHeart className="h-6 w-6" />
                </span>
                <h3 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
                  {"Make Every Customer Feel Valued."}
                </h3>
              </div>
              <p className="max-w-md text-base text-white/90">
                {
                  "Deliver a more convenient checkout experience with digital receipts and thoughtful customer communication."
                }
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    )
  );
};
const IconShieldCheck = createLucideIcon("shield-check", [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y",
    },
  ],
  [
    "path",
    {
      d: "m9 12 2 2 4-4",
      key: "dzmm74",
    },
  ],
]);
const IconFileDown = createLucideIcon("file-down", [
  [
    "path",
    {
      d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
      key: "1rqfz7",
    },
  ],
  [
    "path",
    {
      d: "M14 2v4a2 2 0 0 0 2 2h4",
      key: "tnqrlb",
    },
  ],
  [
    "path",
    {
      d: "M12 18v-6",
      key: "17g6i2",
    },
  ],
  [
    "path",
    {
      d: "m9 15 3 3 3-3",
      key: "1npd3o",
    },
  ],
]);
const IconUserCheck = createLucideIcon("user-check", [
  [
    "path",
    {
      d: "m16 11 2 2 4-4",
      key: "9rsbq5",
    },
  ],
  [
    "path",
    {
      d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
      key: "1yyitq",
    },
  ],
  [
    "circle",
    {
      cx: "9",
      cy: "7",
      r: "4",
      key: "nufk8",
    },
  ],
]);
const IconChartColumn = createLucideIcon("chart-column", [
  [
    "path",
    {
      d: "M3 3v16a2 2 0 0 0 2 2h16",
      key: "c24i48",
    },
  ],
  [
    "path",
    {
      d: "M18 17V9",
      key: "2bz60n",
    },
  ],
  [
    "path",
    {
      d: "M13 17V5",
      key: "1frdt8",
    },
  ],
  [
    "path",
    {
      d: "M8 17v-3",
      key: "17ska0",
    },
  ],
]);
const IconHistory = createLucideIcon("history", [
  [
    "path",
    {
      d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
      key: "1357e3",
    },
  ],
  [
    "path",
    {
      d: "M3 3v5h5",
      key: "1xhq8a",
    },
  ],
  [
    "path",
    {
      d: "M12 7v5l4 2",
      key: "1fdv2h",
    },
  ],
]);
const IconScale = createLucideIcon("scale", [
  [
    "path",
    {
      d: "m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",
      key: "7g6ntu",
    },
  ],
  [
    "path",
    {
      d: "m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z",
      key: "ijws7r",
    },
  ],
  [
    "path",
    {
      d: "M7 21h10",
      key: "1b0cd5",
    },
  ],
  [
    "path",
    {
      d: "M12 3v18",
      key: "108xh3",
    },
  ],
  [
    "path",
    {
      d: "M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2",
      key: "3gwbw2",
    },
  ],
]);
const reportBenefits = [
  [
    IconShieldCheck,
    "GST-Related Billing Records",
    "Capture applicable tax details in supported bill formats and keep transaction information organized.",
  ],
  [
    IconFileDown,
    "One-Click Report Export",
    "Export supported sales and tax reports into a compatible format, such as Excel or CSV, with one click.",
  ],
  [
    IconUserCheck,
    "Easy Auditor Handover",
    "Download organized reports and share them with your accountant or auditor instead of manually compiling multiple records.",
  ],
  [
    IconChartColumn,
    "Sales Summaries",
    "Review daily, weekly and monthly sales using available reporting features.",
  ],
  [
    IconHistory,
    "Transaction History",
    "Find previous bills and review recorded transactions.",
  ],
  [
    IconScale,
    "Simplified Reconciliation",
    "Help your accountant compare recorded sales and payments more efficiently.",
  ],
];
const reportTotal = (e) => sampleReportRows.reduce((t, n) => t + n[e], 0);
const ReportSpreadsheet = () => {
  const [e, t] = (0, React.useState)("sales");
  return (
    <div
      data-testid="report-spreadsheet"
      className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-soft"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-mist px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
            <IconFileSpreadsheet className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold">
              {"sales_register_20-10-2026.csv"}
            </p>
            <p className="text-xs text-sage">
              {"Supported format: CSV \xb7 opens in Excel & Google Sheets"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-line bg-white p-1 text-xs font-bold">
            {[
              ["sales", "Sales Register"],
              ["tax", "Tax Summary"],
            ].map((n) => {
              let [r, a] = n;
              return (
                <button
                  type="button"
                  data-testid={`report-view-${r}`}
                  onClick={() => t(r)}
                  className={
                    "relative rounded-full px-3 py-1.5 transition-colors " +
                    (e === r ? "text-white" : "text-sage hover:text-ink")
                  }
                  key={r}
                >
                  {e === r && (
                    <motion.span
                      layoutId="sheet-pill"
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative">{a}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            data-testid="report-export-btn"
            onClick={() => {
              (!(function () {
                const e = sampleReportRows.map((e) => [
                    e.bill,
                    e.date,
                    e.customer,
                    e.taxable.toFixed(2),
                    e.cgst.toFixed(2),
                    e.sgst.toFixed(2),
                    e.total.toFixed(2),
                    e.mode,
                  ]),
                  t = [
                    [
                      "Bill No",
                      "Date",
                      "Customer",
                      "Taxable Value",
                      "CGST 2.5%",
                      "SGST 2.5%",
                      "Total",
                      "Payment Mode",
                    ],
                    ...e,
                  ]
                    .map((e) => e.join(","))
                    .join("\n"),
                  n = URL.createObjectURL(
                    new Blob([t], {
                      type: "text/csv;charset=utf-8",
                    }),
                  ),
                  r = document.createElement("a");
                ((r.href = n),
                  (r.download = "hynox-sample-sales-register.csv"),
                  r.click(),
                  URL.revokeObjectURL(n));
              })(),
                trackLocalEvent("sample_report_download"),
                toast.success("Sample sales register downloaded (CSV)"));
            }}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-dark"
          >
            <IconDownload className="h-3.5 w-3.5" />
            {" Download sample CSV"}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        {"sales" === e ? (
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="font-mono text-[11px] uppercase tracking-wider text-sage">
              <tr>
                {[
                  "Bill No",
                  "Customer",
                  "Taxable",
                  "CGST 2.5%",
                  "SGST 2.5%",
                  "Total",
                  "Mode",
                ].map((e) => (
                  <th className="px-5 py-3 font-medium" key={e}>
                    {e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sampleReportRows.map((e) => (
                <tr
                  className="border-t border-line transition-colors hover:bg-mint/60"
                  key={e.bill}
                >
                  <td className="px-5 py-3 font-mono font-bold">{e.bill}</td>
                  <td className="px-5 py-3">{e.customer}</td>
                  <td className="px-5 py-3 font-mono">
                    {formatINR(e.taxable)}
                  </td>
                  <td className="px-5 py-3 font-mono">{formatINR(e.cgst)}</td>
                  <td className="px-5 py-3 font-mono">{formatINR(e.sgst)}</td>
                  <td className="px-5 py-3 font-mono font-bold">
                    {formatINR(e.total)}
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-mint px-2 py-0.5 text-xs font-bold text-brand">
                      {e.mode}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="font-mono text-[11px] uppercase tracking-wider text-sage">
              <tr>
                {[
                  "Tax rate",
                  "Bills",
                  "Taxable value",
                  "CGST",
                  "SGST",
                  "Total tax",
                ].map((e) => (
                  <th className="px-5 py-3 font-medium" key={e}>
                    {e}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <td className="px-5 py-3 font-bold">{"5% (2.5% + 2.5%)"}</td>
                <td className="px-5 py-3 font-mono">
                  {sampleReportRows.length}
                </td>
                <td className="px-5 py-3 font-mono">
                  {formatINR(reportTotal("taxable"))}
                </td>
                <td className="px-5 py-3 font-mono">
                  {formatINR(reportTotal("cgst"))}
                </td>
                <td className="px-5 py-3 font-mono">
                  {formatINR(reportTotal("sgst"))}
                </td>
                <td className="px-5 py-3 font-mono font-bold">
                  {formatINR(reportTotal("cgst") + reportTotal("sgst"))}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
        <IllustrativeLabel>
          {"Illustrative example \xb7 sample data"}
        </IllustrativeLabel>
        <p className="font-mono text-xs text-sage">
          {"Grand total "}
          {formatINR(reportTotal("total"))}
        </p>
      </div>
    </div>
  );
};
const SalesReports = () => (
  <section
    id="reports"
    data-testid="reports-section"
    className="bg-mist py-24 lg:py-36"
  >
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <SectionHeading
        eyebrow="GST-related reports · easier accounting"
        title="Less Time Organizing Bills. More Time Running Your Business."
        sub="Organized billing records make accounting preparation simpler. Keep transactions, applicable taxes and payment modes in one place, ready to hand over."
      />
      <Reveal className="mt-14">
        <h3 className="mb-6 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {"Export. Share. "}
          <span className="text-brand">{"Simplify Your Accounting."}</span>
        </h3>
        <ReportSpreadsheet />
      </Reveal>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reportBenefits.map((e, t) => {
          let [n, r, a] = e;
          return (
            <Reveal delay={(t % 3) * 0.08} className="h-full" key={r}>
              <div className="group h-full rounded-[1.5rem] border border-line bg-white p-7 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:border-brand/30 hover:shadow-soft">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-brand transition-colors duration-500 group-hover:bg-brand group-hover:text-white">
                  {(0, jsxRuntime.jsx)(n, {
                    className: "h-5 w-5",
                  })}
                </span>
                <h4 className="mt-5 font-display text-lg font-bold text-ink">
                  {r}
                </h4>
                <p className="mt-2 text-[15px] leading-relaxed text-sage">
                  {a}
                </p>
              </div>
            </Reveal>
          );
        })}
      </div>
      <p
        data-testid="reports-disclaimer"
        className="mt-8 max-w-3xl text-sm leading-relaxed text-sage"
      >
        {
          "Exported reports reflect the transactions recorded in Pocket Billing AI. Report export does not file GST returns, does not guarantee GST compliance and does not replace professional accounting advice."
        }
      </p>
    </div>
  </section>
);
const BusinessCategories = () => (
  <section
    id="businesses"
    data-testid="business-section"
    className="bg-white py-24 lg:py-36"
  >
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <SectionHeading
          eyebrow="Designed for every business"
          title="One Smarter Billing Experience. Countless Business Possibilities."
        />
        <Reveal>
          <p className="text-base leading-relaxed text-sage md:text-lg">
            {
              "Whether you sell products, serve food or run a local business, Pocket Billing AI aims to make everyday billing simpler."
            }
          </p>
        </Reveal>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {businessTypes.map((e, t) => (
          <motion.div
            data-testid={`business-card-${t + 1}`}
            initial={{
              opacity: 0,
              y: 24,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: !0,
              amount: 0.15,
            }}
            transition={{
              duration: 0.6,
              delay: (t % 4) * 0.06,
              ease: motionEase,
            }}
            className="group relative overflow-hidden rounded-[1.5rem] border border-line bg-mist p-5 transition-[transform,background-color,border-color] duration-500 hover:-translate-y-1.5 hover:border-brand hover:bg-white sm:p-7"
            key={e.name}
          >
            <span className="absolute right-4 top-4 font-mono text-xs text-sage">
              {String(t + 1).padStart(2, "0")}
            </span>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand shadow-sm transition-[background-color,color,transform] duration-500 group-hover:rotate-[-8deg] group-hover:bg-brand group-hover:text-white">
              <e.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-6 font-display text-base font-bold text-ink sm:text-lg">
              {e.name}
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-sage sm:text-sm">
              {e.desc}
            </p>
          </motion.div>
        ))}
      </div>
      <Reveal className="mt-10 flex flex-col items-start gap-4 rounded-[1.5rem] border border-dashed border-brand/30 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] text-ink/80">
          {
            "Have a specialised workflow? Request info and we'll confirm what's supported for your business."
          }
        </p>
        <SecondaryButton
          testId="business-demo-btn"
          onClick={() => selectEnquiry("demo", "businesses")}
        >
          {"Request info"}
        </SecondaryButton>
      </Reveal>
    </div>
  </section>
);
const IconZap = createLucideIcon("zap", [
  [
    "path",
    {
      d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
      key: "1xq2db",
    },
  ],
]);
const IconWallet = createLucideIcon("wallet", [
  [
    "path",
    {
      d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1",
      key: "18etb6",
    },
  ],
  [
    "path",
    {
      d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4",
      key: "xoc0q4",
    },
  ],
]);
const IconPackage = createLucideIcon("package", [
  [
    "path",
    {
      d: "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
      key: "1a0edw",
    },
  ],
  [
    "path",
    {
      d: "M12 22V12",
      key: "d0xqtd",
    },
  ],
  [
    "polyline",
    {
      points: "3.29 7 12 12 20.71 7",
      key: "ousv84",
    },
  ],
  [
    "path",
    {
      d: "m7.5 4.27 9 5.15",
      key: "1c824w",
    },
  ],
]);
const IconPercent = createLucideIcon("percent", [
  [
    "line",
    {
      x1: "19",
      x2: "5",
      y1: "5",
      y2: "19",
      key: "1x9vlm",
    },
  ],
  [
    "circle",
    {
      cx: "6.5",
      cy: "6.5",
      r: "2.5",
      key: "4mh3h7",
    },
  ],
  [
    "circle",
    {
      cx: "17.5",
      cy: "17.5",
      r: "2.5",
      key: "1mdrzq",
    },
  ],
]);
const IconLayoutDashboard = createLucideIcon("layout-dashboard", [
  [
    "rect",
    {
      width: "7",
      height: "9",
      x: "3",
      y: "3",
      rx: "1",
      key: "10lvy0",
    },
  ],
  [
    "rect",
    {
      width: "7",
      height: "5",
      x: "14",
      y: "3",
      rx: "1",
      key: "16une8",
    },
  ],
  [
    "rect",
    {
      width: "7",
      height: "9",
      x: "14",
      y: "12",
      rx: "1",
      key: "1hutg5",
    },
  ],
  [
    "rect",
    {
      width: "7",
      height: "5",
      x: "3",
      y: "16",
      rx: "1",
      key: "ldoo1y",
    },
  ],
]);
const FeatureCard = (e) => {
  let {
    icon: t,
    title: n,
    body: r,
    className: a = "",
    children: i,
    dark: o = !1,
    testId: s,
  } = e;
  return (
    <Reveal className={a}>
      <div
        data-testid={s}
        className={
          "group flex h-full flex-col overflow-hidden rounded-[1.75rem] border p-6 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-soft sm:p-8 " +
          (o ? "border-ink bg-ink text-white" : "border-line bg-white")
        }
      >
        <div className="flex items-center gap-3">
          <span
            className={
              "grid h-10 w-10 place-items-center rounded-xl " +
              (o ? "bg-white/10 text-[#4FD1A5]" : "bg-mint text-brand")
            }
          >
            {(0, jsxRuntime.jsx)(t, {
              className: "h-5 w-5",
            })}
          </span>
          <h3 className="font-display text-lg font-bold">{n}</h3>
        </div>
        <p
          className={
            "mt-3 text-[15px] leading-relaxed " +
            (o ? "text-zinc-300" : "text-sage")
          }
        >
          {r}
        </p>
        <div className="mt-6 flex flex-1 items-end">{i}</div>
      </div>
    </Reveal>
  );
};
const BillCreationDemo = () => (
  <div className="grid w-full gap-4 sm:grid-cols-[1fr_0.9fr]">
    <div className="space-y-2">
      {sampleBill.items.map((e) => (
        <div
          className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 ring-1 ring-white/10"
          key={e.name}
        >
          <span className="text-sm font-semibold">{e.name}</span>
          <span className="font-mono text-sm text-zinc-300">
            {e.qty}
            {" \xd7 "}
            {formatINR(e.price)}
          </span>
        </div>
      ))}
    </div>
    <div className="flex flex-col justify-between rounded-xl bg-brand p-4">
      <p className="font-mono text-xs uppercase tracking-widest text-white/80">
        {"Total incl. GST"}
      </p>
      <p className="font-display text-3xl font-extrabold">
        {formatINR(sampleBill.total)}
      </p>
      <span className="mt-3 rounded-lg bg-white py-2 text-center text-sm font-bold text-brand">
        {"Generate Bill"}
      </span>
    </div>
  </div>
);
const WhatsAppShareDemo = () => (
  <div className="w-full rounded-xl bg-[#EFEAE2] p-3">
    <div className="ml-auto w-fit max-w-[85%] rounded-xl rounded-tr-sm bg-[#D9FDD3] px-3 py-2 text-[13px] text-ink shadow-sm">
      {"Bill "}
      {sampleBill.billNo}
      {" \xb7 "}
      {formatINR(sampleBill.total)}
      <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-sage">
        {"11:24 "}
        <IconCheckCheck className="h-3 w-3 text-[#34B7F1]" />
      </span>
    </div>
  </div>
);
const FeaturePills = (e) => {
  let { items: t, active: n } = e;
  return (
    <div className="flex flex-wrap gap-2">
      {t.map((e) => (
        <span
          className={
            "rounded-full px-4 py-2 text-sm font-bold " +
            (e === n ? "bg-brand text-white" : "bg-mist text-ink/70")
          }
          key={e}
        >
          {e}
        </span>
      ))}
    </div>
  );
};
const DashboardChart = () => (
  <div className="flex h-28 w-full items-end gap-2">
    {[40, 62, 48, 75, 58, 92, 70, 84, 66, 78, 54, 88].map((e, t) => (
      <span
        style={{
          height: `${e}%`,
        }}
        className={
          "flex-1 rounded-t-md transition-colors duration-500 " +
          (5 === t ? "bg-brand" : "bg-mint group-hover:bg-[#B2D8C7]")
        }
        key={t}
      />
    ))}
  </div>
);
const Features = () => (
  <section
    id="features"
    data-testid="features-section"
    className="bg-mist py-24 lg:py-36"
  >
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          eyebrow="Features"
          title="Everything You Need for Everyday Billing"
        />
        <Reveal>
          <IllustrativeLabel>
            {"All example screens are illustrative UI \xb7 sample data"}
          </IllustrativeLabel>
        </Reveal>
      </div>
      <div className="mt-14 grid gap-4 lg:grid-cols-12">
        <FeatureCard
          testId="feature-fast-bill"
          dark={!0}
          className="lg:col-span-7 lg:row-span-2"
          icon={IconZap}
          title="Fast Bill Creation"
          body="Create bills through a straightforward billing interface."
        >
          <BillCreationDemo />
        </FeatureCard>
        <FeatureCard
          testId="feature-sharing"
          className="lg:col-span-5"
          icon={IconShare2}
          title="Digital Receipt Sharing"
          body="Share bills with customers using supported digital channels, including WhatsApp."
        >
          <WhatsAppShareDemo />
        </FeatureCard>
        <FeatureCard
          testId="feature-payments"
          className="lg:col-span-5"
          icon={IconWallet}
          title="Flexible Payment Recording"
          body="Record supported payment methods such as cash, UPI and card payments."
        >
          <FeaturePills items={["Cash", "UPI", "Card"]} active="UPI" />
        </FeatureCard>
        <FeatureCard
          testId="feature-products"
          className="lg:col-span-4"
          icon={IconPackage}
          title="Product and Item Management"
          body="Organize product names, prices and other supported item details."
        >
          <div className="w-full space-y-2">
            {[
              ["Filter Coffee", 40],
              ["Paneer Puff", 35],
            ].map((e) => {
              let [t, n] = e;
              return (
                <div
                  className="flex justify-between rounded-lg bg-mist px-3 py-2 text-sm"
                  key={t}
                >
                  <span className="font-semibold">{t}</span>
                  <span className="font-mono">{formatINR(n)}</span>
                </div>
              );
            })}
          </div>
        </FeatureCard>
        <FeatureCard
          testId="feature-discounts"
          className="lg:col-span-4"
          icon={IconPercent}
          title="Discounts and Taxes"
          body="Configure applicable discounts and tax details using supported settings."
        >
          <FeaturePills items={["0%", "5%", "12%", "18%"]} active="5%" />
        </FeatureCard>
        <FeatureCard
          testId="feature-history"
          className="lg:col-span-4"
          icon={IconHistory}
          title="Billing History"
          body="Find and review previous transactions."
        >
          <div className="w-full divide-y divide-line rounded-lg border border-line">
            {["HB-1042", "HB-1041"].map((e) => (
              <div
                className="flex items-center justify-between px-3 py-2 text-sm"
                key={e}
              >
                <span className="font-mono font-bold">{e}</span>
                <IconCheck className="h-4 w-4 text-brand" />
              </div>
            ))}
          </div>
        </FeatureCard>
        <FeatureCard
          testId="feature-dashboard"
          className="lg:col-span-7"
          icon={IconLayoutDashboard}
          title="Sales Dashboard"
          body="Review available sales summaries and business performance indicators."
        >
          <DashboardChart />
        </FeatureCard>
        <FeatureCard
          testId="feature-export"
          className="lg:col-span-5"
          icon={IconFileDown}
          title="Report Export"
          body="Export supported records for accounting and auditing workflows."
        >
          <div className="flex w-full items-center justify-between rounded-xl border border-dashed border-brand/40 bg-mint/50 px-4 py-3">
            <span className="font-mono text-sm font-bold">
              {"sales_register.csv"}
            </span>
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">
              {"CSV"}
            </span>
          </div>
        </FeatureCard>
      </div>
      <FeatureCard
        testId="feature-rewards-credits"
        className="mt-4"
        icon={IconGift}
        title="Rewards & Credits"
        body="Configure your own customer loyalty rules for repeat purchases, paid visits or gaming playtime. Match a customer by their mobile number during billing, review their eligible reward, and apply it at checkout. Choose a percentage or fixed discount, a free item, or free gaming minutes."
      >
        <div className="w-full">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">Loyalty rewards</span>
            <span className="text-sm text-sage">Illustrative examples · merchant-configured offers</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Repeat purchases", "5 qualifying paid visits", "Unlock a discount or a free menu item on the next purchase."],
              ["Gaming playtime", "10 qualifying paid hours", "Unlock a configurable free-play reward, such as 15 minutes."],
              ["Customer recognition", "Mobile number matched", "Review eligible credits at billing and apply the chosen offer."],
            ].map(([label, threshold, detail]) => (
              <div className="rounded-xl border border-line bg-mist p-4" key={label}>
                <p className="text-sm font-bold text-sage">{label}</p>
                <p className="mt-2 font-display text-lg font-extrabold text-brand">{threshold}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-sage">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </FeatureCard>
    </div>
  </section>
);
const howItWorksSteps = [
  [
    createLucideIcon("building-2", [
      [
        "path",
        {
          d: "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z",
          key: "1b4qmf",
        },
      ],
      [
        "path",
        {
          d: "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2",
          key: "i71pzd",
        },
      ],
      [
        "path",
        {
          d: "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2",
          key: "10jefs",
        },
      ],
      [
        "path",
        {
          d: "M10 6h4",
          key: "1itunk",
        },
      ],
      [
        "path",
        {
          d: "M10 10h4",
          key: "tcdvrf",
        },
      ],
      [
        "path",
        {
          d: "M10 14h4",
          key: "kelpxr",
        },
      ],
      [
        "path",
        {
          d: "M10 18h4",
          key: "1ulq68",
        },
      ],
    ]),
    "Set Up Your Business",
    "Add your business details and configure supported billing preferences.",
  ],
  [
    createLucideIcon("package-plus", [
      [
        "path",
        {
          d: "M16 16h6",
          key: "100bgy",
        },
      ],
      [
        "path",
        {
          d: "M19 13v6",
          key: "85cyf1",
        },
      ],
      [
        "path",
        {
          d: "M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14",
          key: "e7tb2h",
        },
      ],
      [
        "path",
        {
          d: "m7.5 4.27 9 5.15",
          key: "1c824w",
        },
      ],
      [
        "polyline",
        {
          points: "3.29 7 12 12 20.71 7",
          key: "ousv84",
        },
      ],
      [
        "line",
        {
          x1: "12",
          x2: "12",
          y1: "22",
          y2: "12",
          key: "a4e8g8",
        },
      ],
    ]),
    "Add Products or Services",
    "Enter the products, services and prices you need to bill.",
  ],
  [
    IconReceiptText,
    "Create a Bill",
    "Select items, quantities and applicable charges to generate a bill.",
  ],
  [
    IconSend,
    "Share Digitally",
    "Share the bill with the customer through WhatsApp or another supported channel.",
  ],
  [
    IconFileDown,
    "Review and Export",
    "Access available records and export supported reports when needed.",
  ],
];
const HowItWorks = () => (
  <section
    id="how-it-works"
    data-testid="how-section"
    className="bg-white py-24 lg:py-36"
  >
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <SectionHeading
        eyebrow="How it works"
        title="From setup to shared bill in five simple steps."
      />
      <div className="relative mt-16">
        <motion.span
          initial={{
            scaleX: 0,
          }}
          whileInView={{
            scaleX: 1,
          }}
          viewport={{
            once: !0,
            amount: 0.15,
          }}
          transition={{
            duration: 1.6,
            ease: motionEase,
          }}
          className="absolute left-0 right-0 top-7 hidden h-px origin-left bg-brand/40 lg:block"
        />
        <motion.span
          initial={{
            scaleY: 0,
          }}
          whileInView={{
            scaleY: 1,
          }}
          viewport={{
            once: !0,
            amount: 0.1,
          }}
          transition={{
            duration: 1.6,
            ease: motionEase,
          }}
          className="absolute bottom-6 left-7 top-7 w-px origin-top bg-brand/40 lg:hidden"
        />
        <ol className="grid gap-10 lg:grid-cols-5 lg:gap-6">
          {howItWorksSteps.map((e, t) => {
            let [n, r, a] = e;
            return (
              <Reveal delay={0.1 * t} key={r}>
                <li
                  data-testid={`how-step-${t + 1}`}
                  className="group relative flex gap-5 lg:flex-col"
                >
                  <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-line bg-white text-brand shadow-sm transition-[background-color,color,transform] duration-500 group-hover:-translate-y-1 group-hover:bg-brand group-hover:text-white">
                    {(0, jsxRuntime.jsx)(n, {
                      className: "h-6 w-6",
                    })}
                  </span>
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand">
                      {"Step "}
                      {t + 1}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold text-ink">
                      {r}
                    </h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-sage">
                      {a}
                    </p>
                  </div>
                </li>
              </Reveal>
            );
          })}
        </ol>
      </div>
      <Reveal className="mt-14">
        <TrialButton
          label="Try It Free"
          source="how-it-works"
          testId="how-trial-btn"
        />
      </Reveal>
    </div>
  </section>
);
const trialHighlights = [
  {
    icon: createLucideIcon("calendar-check", [
      [
        "path",
        {
          d: "M8 2v4",
          key: "1cmpym",
        },
      ],
      [
        "path",
        {
          d: "M16 2v4",
          key: "4m81vk",
        },
      ],
      [
        "rect",
        {
          width: "18",
          height: "18",
          x: "3",
          y: "4",
          rx: "2",
          key: "1hopcy",
        },
      ],
      [
        "path",
        {
          d: "M3 10h18",
          key: "8toen8",
        },
      ],
      [
        "path",
        {
          d: "m9 16 2 2 4-4",
          key: "19s6y9",
        },
      ],
    ]),
    big: "15",
    unit: "days",
    title: "Standard Free Trial",
    body: "The standard trial is 15 days. Duration may vary by business category and is shown before signup.",
  },
  {
    icon: createLucideIcon("badge-indian-rupee", [
      [
        "path",
        {
          d: "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z",
          key: "3c2336",
        },
      ],
      [
        "path",
        {
          d: "M8 8h8",
          key: "1bis0t",
        },
      ],
      [
        "path",
        {
          d: "M8 12h8",
          key: "1wcyev",
        },
      ],
      [
        "path",
        {
          d: "m13 17-5-1h1a4 4 0 0 0 0-8",
          key: "nu2bwa",
        },
      ],
    ]),
    big: "\u20b90",
    unit: "setup fee",
    title: "No Setup Charges",
    body: "No separate onboarding/setup fee, subject to the published terms.",
  },
  {
    icon: IconSmartphone,
    big: "0",
    unit: "printers required",
    title: "No Mandatory Printer for Digital Billing",
    body: "Share receipts digitally using a compatible device.",
  },
];
const trialTerms = [
  ["Payment method required for the trial?", "No payment card is requested at signup."],
  ["Does the trial convert automatically to a paid plan?", "Automatic renewal is not enabled in this build."],
  ["How does cancellation work?", "Contact the team to confirm plan changes."],
];
const TrialOffer = () => (
  <section data-testid="trial-section" className="bg-mist py-24 lg:py-36">
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
      <SectionHeading
        eyebrow="Simple, transparent start"
        title="Start Smarter. Without Unnecessary Setup Costs."
      />
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {trialHighlights.map((e, t) => (
          <Reveal delay={0.1 * t} className="h-full" key={e.title}>
            <div
              data-testid={`trial-card-${t + 1}`}
              className="group relative h-full overflow-hidden rounded-[2rem] border border-line bg-white p-8 transition-[transform,border-color] duration-500 hover:-translate-y-1.5 hover:border-brand sm:p-10"
            >
              <e.icon className="h-7 w-7 text-brand" />
              <p className="mt-10 flex items-baseline gap-2">
                <span className="font-display text-7xl font-extrabold tracking-tighter text-ink transition-colors duration-500 group-hover:text-brand">
                  {e.big}
                </span>
                <span className="font-mono text-sm uppercase tracking-wider text-sage">
                  {e.unit}
                </span>
              </p>
              <h3 className="mt-6 font-display text-xl font-bold text-ink">
                {e.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-sage">
                {e.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-6">
        <div
          data-testid="trial-terms"
          className="grid gap-6 rounded-[2rem] border border-line bg-white p-8 lg:grid-cols-[1fr_2fr] sm:p-10"
        >
          <div>
            <h3 className="font-display text-xl font-bold">
              {"Trial terms at a glance"}
            </h3>
            <p className="mt-2 text-sm text-sage">
              {
                "See your business plan details after signup. Payment and renewal terms should be confirmed before purchase."
              }
            </p>
          </div>
          <dl className="divide-y divide-line">
            {trialTerms.map((e) => {
              let [t, n] = e;
              return (
                <div
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6"
                  key={t}
                >
                  <dt className="text-[15px] font-semibold text-ink">{t}</dt>
                  <dd className="font-mono text-sm text-brand">{n}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </Reveal>
      <Reveal className="mt-10 flex flex-col gap-3 sm:flex-row">
        <TrialButton source="trial-section" testId="trial-section-trial-btn" />
        <SecondaryButton
          testId="trial-section-talk-btn"
          onClick={() => selectEnquiry("demo", "trial-section")}
        >
          {"Talk to Our Team"}
        </SecondaryButton>
      </Reveal>
    </div>
  </section>
);
const ownerBenefits = [
  [
    createLucideIcon("timer", [
      [
        "line",
        {
          x1: "10",
          x2: "14",
          y1: "2",
          y2: "2",
          key: "14vaq8",
        },
      ],
      [
        "line",
        {
          x1: "12",
          x2: "15",
          y1: "14",
          y2: "11",
          key: "17fdiu",
        },
      ],
      [
        "circle",
        {
          cx: "12",
          cy: "14",
          r: "8",
          key: "1e1u0o",
        },
      ],
    ]),
    "Spend less time preparing bills.",
  ],
  [
    createLucideIcon("leaf", [
      [
        "path",
        {
          d: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z",
          key: "nnexq3",
        },
      ],
      [
        "path",
        {
          d: "M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12",
          key: "mt58a7",
        },
      ],
    ]),
    "Reduce paper usage where digital receipts replace printouts.",
  ],
  [
    createLucideIcon("folder-check", [
      [
        "path",
        {
          d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
          key: "1kt360",
        },
      ],
      [
        "path",
        {
          d: "m9 13 2 2 4-4",
          key: "6343dt",
        },
      ],
    ]),
    "Keep sales records more organized.",
  ],
  [
    createLucideIcon("smile", [
      [
        "circle",
        {
          cx: "12",
          cy: "12",
          r: "10",
          key: "1mglay",
        },
      ],
      [
        "path",
        {
          d: "M8 14s1.5 2 4 2 4-2 4-2",
          key: "1y1vjs",
        },
      ],
      [
        "line",
        {
          x1: "9",
          x2: "9.01",
          y1: "9",
          y2: "9",
          key: "yxxnd0",
        },
      ],
      [
        "line",
        {
          x1: "15",
          x2: "15.01",
          y1: "9",
          y2: "9",
          key: "1p4y9e",
        },
      ],
    ]),
    "Give customers a convenient checkout experience.",
  ],
  [
    createLucideIcon("share", [
      [
        "path",
        {
          d: "M12 2v13",
          key: "1km8f5",
        },
      ],
      [
        "path",
        {
          d: "m16 6-4-4-4 4",
          key: "13yo43",
        },
      ],
      [
        "path",
        {
          d: "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8",
          key: "1b2hhj",
        },
      ],
    ]),
    "Make it easier to share records with your accountant.",
  ],
  [IconStore, "Focus more on service, products and customer satisfaction."],
];
const OwnerBenefits = () => {
  const e = (0, React.useRef)(null),
    { scrollYProgress: t } = useScroll({
      target: e,
      offset: ["start end", "end start"],
    }),
    n = useTransform(
      t,
      [0, 0.4],
      ["inset(10% 8% 10% 8% round 48px)", "inset(0% 0% 0% 0% round 0px)"],
    ),
    r = useTransform(t, [0, 1], ["-8%", "8%"]);
  return (
    <section ref={e} data-testid="lifestyle-section" className="bg-white">
      <motion.div
        style={{
          clipPath: n,
        }}
        className="relative h-[78vh] min-h-[520px] overflow-hidden bg-ink"
      >
        <motion.img
          style={{
            y: r,
          }}
          src="/landing-assets/images/counter.jpg"
          alt="Shop owner at her store counter"
          className="absolute inset-0 h-[116%] w-full -translate-y-[8%] object-cover"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,transparent_10%,rgba(17,17,17,0.85)_75%)]" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-5 pb-12 sm:px-8 lg:pb-20">
          <Eyebrow light={!0}>{"Built for busy business owners"}</Eyebrow>
          <h2 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {"Less Billing Hassle. More Time for Your Business."}
          </h2>
        </div>
      </motion.div>
      <div className="mx-auto grid max-w-[1400px] gap-px px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-3 lg:py-24">
        {ownerBenefits.map((e, t) => {
          let [n, r] = e;
          return (
            <Reveal delay={(t % 3) * 0.08} key={r}>
              <div className="flex items-start gap-4 border-t border-line py-6 pr-6">
                {(0, jsxRuntime.jsx)(n, {
                  className: "mt-0.5 h-5 w-5 shrink-0 text-brand",
                })}
                <p className="text-[17px] font-semibold leading-snug text-ink">
                  {r}
                </p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
};
const walkthroughScreens = [
  {
    id: "create",
    label: "Create a Bill",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading
          title="New Bill"
          sub={`${sampleBill.billNo} \xb7 Counter 1`}
        />
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[11px] text-sage">
          <IconSearch className="h-3.5 w-3.5" />
          {" Search items"}
        </div>
        <div className="mt-2 flex-1 space-y-1.5 px-3">
          {sampleBill.items.map((e) => (
            <div
              className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-sm"
              key={e.name}
            >
              <div>
                <p className="text-[12px] font-bold">{e.name}</p>
                <p className="font-mono text-[10.5px] text-sage">
                  {formatINR(e.price)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-md border border-line">
                  <IconMinus className="h-3 w-3" />
                </span>
                <span className="w-3 text-center text-[12px] font-bold">
                  {e.qty}
                </span>
                <span className="grid h-5 w-5 place-items-center rounded-md bg-brand text-white">
                  <IconPlus className="h-3 w-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="m-3 rounded-xl bg-white p-3 shadow-sm">
          <div className="flex justify-between text-[11px] text-sage">
            <span>{"Subtotal"}</span>
            <span className="font-mono">{formatINR(sampleBill.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[11px] text-sage">
            <span>{"GST (5%)"}</span>
            <span className="font-mono">{formatINR(2 * sampleBill.cgst)}</span>
          </div>
          <div className="mt-1 flex justify-between text-[14px] font-extrabold">
            <span>{"Total"}</span>
            <span className="font-mono">{formatINR(sampleBill.total)}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-center text-[10.5px] font-bold">
            {["Cash", "UPI", "Card"].map((e) => (
              <span
                className={
                  "rounded-md py-1 " +
                  ("UPI" === e ? "bg-ink text-white" : "bg-mist text-sage")
                }
                key={e}
              >
                {e}
              </span>
            ))}
          </div>
          <div className="mt-2 rounded-lg bg-brand py-2 text-center text-[12px] font-bold text-white">
            {"Generate Bill"}
          </div>
        </div>
      </div>
    ),
    text: "Search or tap items, adjust quantities and let applicable taxes and totals calculate based on your settings.",
    points: [
      "Straightforward billing interface",
      "Applicable taxes shown before you confirm",
      "Record cash, UPI or card payment",
    ],
  },
  {
    id: "share",
    label: "Share on WhatsApp",
    Screen: WhatsAppBill,
    dark: !0,
    text: "Once the bill is generated, staff tap Share, choose WhatsApp and select the customer's chat to send the digital bill.",
    points: [
      "No paper receipt required",
      "Customers keep a digital copy",
      "A modern, professional checkout",
    ],
  },
  {
    id: "reports",
    label: "View Sales Reports",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading title="Sales Summary" sub="This week · sample" />
        <div className="grid grid-cols-2 gap-2 p-3">
          {[
            ["Today", "\u20b91,627.50"],
            ["Bills", "6"],
            ["Week", "\u20b99,842"],
            ["Avg bill", "\u20b9271"],
          ].map((e) => {
            let [t, n] = e;
            return (
              <div className="rounded-lg bg-white p-2 shadow-sm" key={t}>
                <p className="text-[10px] uppercase tracking-wider text-sage">
                  {t}
                </p>
                <p className="font-mono text-[13px] font-bold">{n}</p>
              </div>
            );
          })}
        </div>
        <div className="mx-3 rounded-lg bg-white p-3 shadow-sm">
          <p className="text-[11px] font-bold">{"Daily sales"}</p>
          <div className="mt-2 flex h-20 items-end gap-1.5">
            {[42, 58, 36, 70, 64, 88, 76].map((e, t) => (
              <span
                className={
                  "flex-1 rounded-t " + (5 === t ? "bg-brand" : "bg-mint")
                }
                style={{
                  height: `${e}%`,
                }}
                key={t}
              />
            ))}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[9.5px] text-sage">
            {"MTWTFSS".split("").map((e, t) => (
              <span key={t}>{e}</span>
            ))}
          </div>
        </div>
        <div className="m-3 rounded-lg bg-white p-3 shadow-sm">
          <p className="text-[11px] font-bold">{"Payment modes"}</p>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full">
            <span className="w-[55%] bg-brand" />
            <span className="w-[30%] bg-ink" />
            <span className="w-[15%] bg-[#B2D8C7]" />
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-sage">
            <span>{"UPI 55%"}</span>
            <span>{"Cash 30%"}</span>
            <span>{"Card 15%"}</span>
          </div>
        </div>
      </div>
    ),
    text: "Review sales summaries and payment-mode breakdowns using the available reporting features.",
    points: [
      "Daily and weekly views",
      "Payment mode split",
      "Bill counts and averages",
    ],
  },
  {
    id: "export",
    label: "Export Accounting Data",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading title="Export Reports" sub="For your accountant" />
        <div className="space-y-2 p-3">
          <div className="rounded-lg bg-white p-3 shadow-sm">
            <p className="text-[10px] uppercase tracking-wider text-sage">
              {"Date range"}
            </p>
            <p className="text-[12px] font-bold">
              {"01 Oct \u2013 20 Oct 2026"}
            </p>
          </div>
          {["Sales Register", "Tax Summary", "Payment Modes"].map((e, t) => (
            <div
              className="flex items-center justify-between rounded-lg bg-white p-3 shadow-sm"
              key={e}
            >
              <span className="flex items-center gap-2 text-[12px] font-bold">
                <IconFileSpreadsheet className="h-4 w-4 text-brand" />
                {e}
              </span>
              <span
                className={
                  "grid h-4 w-4 place-items-center rounded " +
                  (t < 2 ? "bg-brand text-white" : "border border-line")
                }
              >
                {t < 2 && <IconCheck className="h-3 w-3" />}
              </span>
            </div>
          ))}
          <div className="rounded-lg bg-white p-3 shadow-sm">
            <p className="text-[10px] uppercase tracking-wider text-sage">
              {"Format"}
            </p>
            <p className="text-[12px] font-bold">
              {"CSV \xb7 opens in Excel / Sheets"}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-[12px] font-bold text-white">
            <IconDownload className="h-3.5 w-3.5" />
            {" Export"}
          </div>
          <p className="rounded-lg bg-ink px-3 py-2 text-[11px] text-white">
            {"sales_register_oct.csv is ready to share"}
          </p>
        </div>
      </div>
    ),
    text: "Choose a date range and report type, then export a CSV that opens in Excel or Google Sheets.",
    points: [
      "Sales register and tax summary",
      "CSV format",
      "Easy handover to your accountant",
    ],
  },
  {
    id: "products",
    label: "Manage Products",
    Screen: () => (
      <div className="flex h-full flex-col bg-mist">
        <PhoneHeading title="Products" sub="24 items · sample" />
        <div className="flex-1 space-y-1.5 p-3">
          {[
            ["Masala Chai", 30, "5%"],
            ["Filter Coffee", 40, "5%"],
            ["Veg Sandwich", 90, "5%"],
            ["Chocolate Brownie", 80, "5%"],
            ["Paneer Puff", 35, "5%"],
            ["Cold Coffee", 110, "5%"],
          ].map((e) => {
            let [t, n, r] = e;
            return (
              <div
                className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-sm"
                key={t}
              >
                <div>
                  <p className="text-[12px] font-bold">{t}</p>
                  <p className="text-[10px] text-sage">
                    {"GST "}
                    {r}
                  </p>
                </div>
                <span className="flex items-center gap-2 font-mono text-[11.5px] font-bold">
                  {formatINR(n)}
                  <IconPencil className="h-3 w-3 text-sage" />
                </span>
              </div>
            );
          })}
        </div>
        <div className="m-3 flex items-center justify-center gap-1 rounded-lg border-2 border-dashed border-brand/40 py-2 text-[12px] font-bold text-brand">
          <IconPlus className="h-3.5 w-3.5" />
          {" Add product"}
        </div>
      </div>
    ),
    text: "Keep product names, prices and applicable tax rates organized for faster billing.",
    points: [
      "Add and edit items",
      "Set prices and tax rates",
      "Ready for quick search at the counter",
    ],
  },
];
const ProductWalkthrough = () => {
  const [e, t] = (0, React.useState)(0),
    n = walkthroughScreens[e];
  return (
    <section
      id="demo"
      data-testid="demo-section"
      className="bg-mist py-24 lg:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <SectionHeading
          eyebrow="Product walkthrough"
          title="See Pocket Billing AI at work."
        />
        <div
          role="tablist"
          className="no-scrollbar -mx-5 mt-12 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0"
        >
          {walkthroughScreens.map((n, r) => (
            <button
              role="tab"
              aria-selected={r === e}
              type="button"
              data-testid={`demo-tab-${n.id}`}
              onClick={() => t(r)}
              className={
                "relative shrink-0 rounded-full border px-5 py-3 text-sm font-bold transition-colors " +
                (r === e
                  ? "border-ink text-white"
                  : "border-line bg-white text-ink/70 hover:text-ink")
              }
              key={n.id}
            >
              {r === e && (
                <motion.span
                  layoutId="demo-pill"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{
                    duration: 0.5,
                    ease: motionEase,
                  }}
                />
              )}
              <span className="relative">{n.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-10 grid items-center gap-12 rounded-[2rem] border border-line bg-white p-6 sm:p-12 lg:grid-cols-[auto_1fr] lg:gap-20">
          <div className="flex flex-col items-center gap-4">
            <PhoneFrame dark={n.dark}>
              <AnimatePresence initial={!1}>
                <motion.div
                  className="absolute inset-0"
                  initial={{
                    opacity: 0,
                    scale: 0.96,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                  }}
                  transition={{
                    duration: 0.45,
                    ease: motionEase,
                  }}
                  key={n.id}
                >
                  <n.Screen />
                </motion.div>
              </AnimatePresence>
            </PhoneFrame>
            <IllustrativeLabel>
              {"Illustrative mockup \xb7 example data"}
            </IllustrativeLabel>
          </div>
          <motion.div
            initial={{
              opacity: 0,
              y: 16,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.5,
              ease: motionEase,
            }}
            data-testid="demo-tab-content"
            key={n.id}
          >
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand">
              {"0"}
              {e + 1}
              {" / 05"}
            </p>
            <h3 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {n.label}
            </h3>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-sage md:text-lg">
              {n.text}
            </p>
            <ul className="mt-8 space-y-3">
              {n.points.map((e) => (
                <li
                  className="flex items-center gap-3 text-[15px] font-semibold"
                  key={e}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-mint text-brand">
                    <IconCheck className="h-3.5 w-3.5" />
                  </span>
                  {e}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
const AccordionRoot = RadixRoot;
const AccordionItem = React.forwardRef((e, t) => {
  let { className: n, ...r } = e;
  return <RadixItem ref={t} className={cn("border-b", n)} {...r} />;
});
const AccordionTrigger = React.forwardRef((e, t) => {
  let { className: n, children: r, ...a } = e;
  return (
    <RadixHeader className="flex">
      <RadixTrigger
        ref={t}
        className={cn(
          "flex flex-1 items-center justify-between py-4 text-sm font-medium transition-all hover:underline text-left [&[data-state=open]>svg]:rotate-180",
          n,
        )}
        {...a}
      >
        {r}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
      </RadixTrigger>
    </RadixHeader>
  );
});
const AccordionContent = React.forwardRef((e, t) => {
  let { className: n, children: r, ...a } = e;
  return (
    <RadixContent
      ref={t}
      className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...a}
    >
      <div className={cn("pb-4 pt-0", n)}>{r}</div>
    </RadixContent>
  );
});
const FAQ = () => (
  <section
    id="faq"
    data-testid="faq-section"
    className="bg-white py-24 lg:py-36"
  >
    <div className="mx-auto grid max-w-[1400px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <SectionHeading
          eyebrow="FAQ"
          title="Questions, answered clearly."
          sub="Can't find what you need? Our team is happy to walk you through your workflow."
        />
        <Reveal className="mt-8">
          <SecondaryButton
            testId="faq-contact-btn"
            onClick={() => selectEnquiry("enquiry", "faq")}
          >
            {"Ask Our Team"}
          </SecondaryButton>
        </Reveal>
      </div>
      <Reveal>
        <AccordionRoot
          type="single"
          collapsible={!0}
          className="border-t border-line"
        >
          {frequentlyAskedQuestions.map((e, t) => (
            <AccordionItem value={`faq-${t}`} className="border-line" key={e.q}>
              <AccordionTrigger
                data-testid={`faq-trigger-${t + 1}`}
                className="py-6 text-left font-display text-lg font-bold hover:text-brand hover:no-underline"
              >
                {e.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-[15px] leading-relaxed text-sage">
                {e.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </AccordionRoot>
      </Reveal>
    </div>
  </section>
);
const IconCircleCheck = createLucideIcon("circle-check", [
  [
    "circle",
    {
      cx: "12",
      cy: "12",
      r: "10",
      key: "1mglay",
    },
  ],
  [
    "path",
    {
      d: "m9 12 2 2 4-4",
      key: "dzmm74",
    },
  ],
]);
const IconCircleAlert = createLucideIcon("circle-alert", [
  [
    "circle",
    {
      cx: "12",
      cy: "12",
      r: "10",
      key: "1mglay",
    },
  ],
  [
    "line",
    {
      x1: "12",
      x2: "12",
      y1: "8",
      y2: "12",
      key: "1pkeuh",
    },
  ],
  [
    "line",
    {
      x1: "12",
      x2: "12.01",
      y1: "16",
      y2: "16",
      key: "4dfq90",
    },
  ],
]);
const IconLoaderCircle = createLucideIcon("loader-circle", [
  [
    "path",
    {
      d: "M21 12a9 9 0 1 1-6.219-8.56",
      key: "13zald",
    },
  ],
]);
function formatError(e) {
  return null == e
    ? "Something went wrong. Please try again."
    : "string" === typeof e
      ? e
      : Array.isArray(e)
        ? e
            .map((e) =>
              e && "string" === typeof e.msg ? e.msg : JSON.stringify(e),
            )
            .join(" ")
        : "string" === typeof (null === e || void 0 === e ? void 0 : e.msg)
          ? e.msg
          : String(e);
}
const initialEnquiry = {
  name: "",
  business_name: "",
  mobile: "",
  country: "IN",
  phone_country: "IN",
  referral_code: new URLSearchParams(location.search).get("ref")||"",
  business_type: "",
  email: "",
  password: "",
  contact_method: "whatsapp",
  interest: "trial",
};
const enquiryInterests = [
  ["trial", "Start Free Trial"],
  ["demo", "Request a Personal Walkthrough"],
];
const contactMethods = [
  ["whatsapp", "WhatsApp"],
  ["phone", "Phone call"],
  ["email", "Email"],
];
const Field = (e) => {
  let { label: t, error: n, children: r, optional: a } = e;
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-ink">
        {t}
        {a && (
          <span className="ml-1 font-medium text-sage">{"(optional)"}</span>
        )}
      </span>
      {r}
      {n && (
        <span className="mt-1 block text-[13px] font-medium text-red-600">
          {n}
        </span>
      )}
    </label>
  );
};
const fieldClassName =
  "w-full rounded-xl border border-line bg-mist px-4 py-3 text-[15px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-sage/70 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";
const OptionButtons = (e) => {
  let { options: t, value: n, onChange: r, testPrefix: a } = e;
  return (
    <div className="flex flex-wrap gap-2">
      {t.map((e) => {
        let [t, i] = e;
        return (
          <button
            type="button"
            data-testid={`${a}-${t}`}
            onClick={() => r(t)}
            aria-pressed={n === t}
            className={
              "rounded-full border px-4 py-2 text-[13px] font-bold transition-colors " +
              (n === t
                ? "border-brand bg-brand text-white"
                : "border-line bg-white text-ink/75 hover:border-brand")
            }
            key={t}
          >
            {i}
          </button>
        );
      })}
    </div>
  );
};
const ContactSection = () => {
  var e;
  const [t, n] = (0, React.useState)(initialEnquiry),
    [r, i] = (0, React.useState)({}),
    [o, s] = (0, React.useState)("idle"),
    [l, c] = (0, React.useState)("");
  const [categories, setCategories] = React.useState([]);
  const [categoryState, setCategoryState] = React.useState("loading");
  const categoryRequest=React.useRef(0);
  const isTrial = t.interest === "trial";
  const selectedCategory = categories.find((category) => category.name === t.business_type);
  const trialDays = selectedCategory
    ? (Number.isInteger(selectedCategory.trialDays) && selectedCategory.trialDays >= 0 ? selectedCategory.trialDays : 15)
    : null;
  const loadCategories = async () => {
    const request=++categoryRequest.current;setCategoryState("loading");
    try {
      const response = await fetch("/api/categories?country="+encodeURIComponent(t.country), { credentials: "same-origin" });
      if (!response.ok) throw new Error("Could not load categories.");
      const body = await response.json();
      if (!Array.isArray(body.categories)) throw new Error("Invalid categories response.");
      const enabled = body.categories.filter((item) => item && typeof item.name === "string" && item.enabled);
      if(request!==categoryRequest.current)return;setCategories(enabled);
      setCategoryState("ready");
    } catch {
      if(request!==categoryRequest.current)return;setCategories([]);
      setCategoryState("error");
    }
  };
  React.useEffect(() => { loadCategories(); }, [t.country]);
  (0, React.useEffect)(() => {
    const e = (e) =>
      n((t) => ({
        ...t,
        interest: e.detail,
        password: e.detail === "trial" ? t.password : "",
      }));
    return (
      window.addEventListener("hynox:intent", e),
      () => window.removeEventListener("hynox:intent", e)
    );
  }, []);
  const u = (e) => (t) =>
    n((n) => ({
      ...n,
      [e]: null !== t && void 0 !== t && t.target ? t.target.value : t,
    }));
  return (
    <section
      id="contact"
      data-testid="contact-section"
      className="grain relative overflow-hidden bg-brand py-24 text-white lg:py-36"
    >
      <svg
        className="spin-slow absolute -left-40 -top-40 h-[640px] w-[640px] opacity-20"
        viewBox="0 0 200 200"
        aria-hidden="true"
      >
        <circle
          cx="100"
          cy="100"
          r="98"
          fill="none"
          stroke="white"
          strokeWidth="0.4"
          strokeDasharray="2 4"
        />
        <circle
          cx="100"
          cy="100"
          r="70"
          fill="none"
          stroke="white"
          strokeWidth="0.4"
        />
      </svg>
      <div className="relative mx-auto grid max-w-[1400px] gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: !0,
            amount: 0.15,
          }}
          transition={{
            duration: 0.9,
            ease: motionEase,
          }}
        >
          <Eyebrow light={!0}>{"Get started"}</Eyebrow>
          <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
            {"Your Business Deserves Smarter Billing."}
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/90 md:text-lg">
            {
              "Reduce unnecessary equipment costs, make digital billing convenient for customers and keep your business records organized."
            }
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            {enquiryInterests.map((e) => {
              let [r, a] = e;
              return (
                <button
                  type="button"
                  data-testid={`contact-cta-${r}`}
                  onClick={() => {
                    (n((e) => ({
                      ...e,
                      interest: r,
                      password: r === "trial" ? e.password : "",
                    })),
                      trackLocalEvent(
                        "demo" === r ? "demo_cta_click" : "trial_cta_click",
                        {
                          source: "contact",
                        },
                      ));
                  }}
                  className={
                    "rounded-full px-6 py-3.5 text-[15px] font-bold transition-colors " +
                    (t.interest === r
                      ? "bg-white text-brand-dark"
                      : "border border-white/40 text-white hover:bg-white/10")
                  }
                  key={r}
                >
                  {a}
                </button>
              );
            })}
          </div>
          <p className="mt-10 max-w-md text-sm text-white/80">
            {"Your details are used to create your account or respond to your request. See our "}
            <a href="/privacy" className="underline underline-offset-4">
              {"Privacy Policy"}
            </a>
            {"."}
          </p>
        </motion.div>
        <motion.div
          initial={{
            opacity: 0,
            y: 40,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: !0,
            amount: 0.1,
          }}
          transition={{
            duration: 0.9,
            delay: 0.1,
            ease: motionEase,
          }}
          className="rounded-[2rem] bg-white p-6 text-ink shadow-[0_40px_100px_-30px_rgba(0,0,0,0.5)] sm:p-10"
        >
          {"success" === o ? (
            <div
              data-testid="enquiry-success"
              className="flex min-h-[420px] flex-col items-start justify-center"
            >
              <IconCircleCheck className="h-12 w-12 text-brand" />
              <h3 className="mt-6 font-display text-3xl font-extrabold tracking-tight">
                {"Thank you, "}
                {t.name.split(" ")[0]}
                {"!"}
              </h3>
              <p className="mt-3 text-base text-sage">
                {"Your "}
                {"demo" === t.interest ? "walkthrough request" : "free trial request"}
                {" has been received. Our team will contact you on "}
                {null ===
                  (e = contactMethods.find((e) => e[0] === t.contact_method)) ||
                void 0 === e
                  ? void 0
                  : e[1]}
                {" shortly."}
              </p>
              <button
                type="button"
                data-testid="enquiry-reset-btn"
                onClick={() => {
                  (n(initialEnquiry), s("idle"));
                }}
                className="mt-8 text-sm font-bold text-brand underline underline-offset-4"
              >
                {"Send another enquiry"}
              </button>
            </div>
          ) : (
            <form
              data-testid="enquiry-form"
              onSubmit={async (event) => {
                event.preventDefault();
                if (o === "loading") return;
                const errors = {};
                if (t.name.trim().length < 2) errors.name = "Please enter your name.";
                if (t.business_name.trim().length < 2) errors.business_name = "Please enter your business name.";
                if (!normalizePhone(t.mobile,t.phone_country)) errors.mobile = "Enter a valid mobile number and country code.";
                if (!categories.some((category) => category.name === t.business_type)) errors.business_type = "Please select an available business type.";
                if (t.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.email)) errors.email = "Enter a valid email or leave it blank.";
                if (!isTrial && t.contact_method === "email" && !t.email) errors.email = "Add an email to be contacted by email.";
                if (isTrial && t.password.length < 10) errors.password = "Use at least 10 characters.";
                i(errors);
                if (Object.keys(errors).length) return;
                s("loading");
                c("");
                try {
                  const details = {
                    name: t.name.trim(),
                    business_name: t.business_name.trim(),
                    mobile: t.mobile.trim(),
                    country:t.country,phone_country:t.phone_country,referral_code:t.referral_code.trim(),
                    business_type: t.business_type,
                    email: t.email.trim() || null,
                  };
                  const response = await fetch(isTrial ? "/api/auth/register" : "/api/enquiries", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(isTrial ? { ...details, password: t.password } : { ...details, contact_method: t.contact_method }),
                  });
                  const result = await response.json().catch(() => ({}));
                  if (!response.ok) throw new Error(formatError(result.detail || result.error || result.message || (isTrial ? "Account creation failed. Please try again." : "Could not submit your request. Please try again.")));
                  if (isTrial) {
                    if (!["/app","/app?tour=1"].includes(result.redirect)) throw new Error("Account created, but no valid portal redirect was returned. Please sign in.");
                    n((previous) => ({ ...previous, password: "" }));
                    window.location.assign(result.redirect);
                  } else {
                    s("success");
                    trackLocalEvent("enquiry_submitted", { interest: t.interest, business_type: t.business_type });
                  }
                } catch (error) {
                  s("error");
                  c(error instanceof Error ? error.message : "Something went wrong. Please try again.");
                }
              }}
              noValidate={!0}
              className="space-y-5"
            >
              <Field label="I'd like to">
                <OptionButtons
                  options={enquiryInterests}
                  value={t.interest}
                  onChange={(interest) => {
                    n((previous) => ({ ...previous, interest, password: interest === "trial" ? previous.password : "" }));
                    i({}); s("idle"); c("");
                  }}
                  testPrefix="enquiry-interest"
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" error={r.name}>
                  <input
                    data-testid="enquiry-name-input"
                    className={fieldClassName}
                    value={t.name}
                    onChange={u("name")}
                    autoComplete="name"
                    placeholder="Your name"
                  />
                </Field>
                <Field label="Business name" error={r.business_name}>
                  <input
                    data-testid="enquiry-business-input"
                    className={fieldClassName}
                    value={t.business_name}
                    onChange={u("business_name")}
                    autoComplete="organization"
                    placeholder="Your shop or business"
                  />
                </Field>
                <Field label="Business country"><select aria-label="Business country" className={fieldClassName} value={t.country} onChange={e=>n(prev=>({...prev,country:e.target.value,phone_country:e.target.value,mobile:'',business_type:''}))}>{COUNTRIES.map(c=><option key={c.iso2} value={c.iso2}>{c.name}</option>)}</select></Field>
                <div className="block"><CountryPhoneInput label="Mobile number" value={t.mobile} country={t.phone_country} required id="enquiry-mobile-input" inputProps={{"data-testid":"enquiry-mobile-input"}} onCountryChange={value=>n(prev=>({...prev,phone_country:value}))} onChange={value=>n(prev=>({...prev,mobile:value}))}/>{r.mobile&&<span className="mt-1 block text-[13px] font-medium text-red-600">{r.mobile}</span>}</div>
                {isTrial&&<Field label="Affiliate referral code (optional)"><input data-testid="enquiry-referral-code" className={fieldClassName} value={t.referral_code} onChange={u("referral_code")} maxLength={40} placeholder="Enter referral code"/></Field>}
                <Field label="Business type" error={r.business_type}>
                  <select
                    data-testid="enquiry-type-select"
                    className={fieldClassName}
                    value={t.business_type}
                    disabled={categoryState !== "ready"}
                    onChange={u("business_type")}
                  >
                    <option value="">{"Select type"}</option>
                    {categories.map((e) => (
                      <option value={e.name} key={e.name}>{e.name}</option>
                    ))}
                  </select>
                  {categoryState === "loading" && <p className="mt-1 text-sm text-sage">Loading business categories…</p>}
                  {categoryState === "error" && <p className="mt-1 text-sm text-red-600">Could not load categories. <button type="button" onClick={loadCategories} className="font-bold underline">Retry</button></p>}
                  {categoryState === "ready" && categories.length === 0 && <p className="mt-1 text-sm text-sage">No categories are currently available. Please check back later.</p>}
                </Field>
              </div>
              {isTrial && (
                <div aria-live="polite" data-testid="selected-trial-duration" className="rounded-xl border border-line bg-mint p-4 text-sm text-ink">
                  {selectedCategory ? (
                    <>
                      <p className="font-bold">{trialDays === 0 ? "No free trial configured for this category" : trialDays + (trialDays === 1 ? "-day free trial" : "-day free trial")}</p>
                      <p className="mt-1 text-sage">{selectedCategory.name} · Your category's current trial duration is shown here before account creation.</p>{Number.isSafeInteger(selectedCategory.fee)&&<p className="mt-1 font-bold">Monthly subscription after trial: {new Intl.NumberFormat('en',{style:'currency',currency:selectedCategory.currency||'INR',currencyDisplay:'code'}).format(selectedCategory.fee/10**new Intl.NumberFormat('en',{style:'currency',currency:selectedCategory.currency||'INR'}).resolvedOptions().maximumFractionDigits)} / month {taxLabel(t.country)}</p>}{selectedCategory.quote?.seatFee>0&&<p>Staff or chef account: {formatPrice(selectedCategory.quote.seatFee,selectedCategory.currency)} each/month {taxLabel(t.country)}.</p>}{selectedCategory.quote?.total!=null&&<p>Total including GST: {formatPrice(selectedCategory.quote.total,selectedCategory.currency)}/month before any add-ons.</p>}
                    </>
                  ) : (
                    <p className="font-semibold">Standard 15-day free trial. Select your business category to confirm your actual trial duration.</p>
                  )}
                </div>
              )}
              <Field label="Email" optional={!0} error={r.email}>
                <input
                  data-testid="enquiry-email-input"
                  type="email"
                  className={fieldClassName}
                  value={t.email}
                  onChange={u("email")}
                  autoComplete="email"
                  placeholder="you@business.com"
                />
              </Field>
              {isTrial ? (
                <Field label="Create password" error={r.password}>
                  <input data-testid="enquiry-password-input" type="password" autoComplete="new-password" minLength={10} className={fieldClassName} value={t.password} onChange={u("password")} placeholder="At least 10 characters" />
                </Field>
              ) : (
                <Field label="Preferred contact method">
                  <OptionButtons options={contactMethods} value={t.contact_method} onChange={u("contact_method")} testPrefix="enquiry-method" />
                </Field>
              )}
              {isTrial && <p className="text-sm text-sage">Already registered? <a href="/login" className="font-bold text-brand underline">Sign in</a></p>}
              {"error" === o && (
                <p
                  data-testid="enquiry-error"
                  className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  <IconCircleAlert className="h-4 w-4" />
                  {l}
                </p>
              )}
              <button
                type="submit"
                data-testid="enquiry-submit-btn"
                disabled={"loading" === o || categoryState !== "ready" || categories.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-4 text-[15px] font-bold text-white transition-colors hover:bg-brand disabled:opacity-60"
              >
                {"loading" === o && (
                  <IconLoaderCircle className="h-4 w-4 animate-spin" />
                )}
                {"demo" === t.interest
                  ? "Request a Personal Walkthrough"
                  : trialDays === 0 ? "Create My Account" : "Start Free Trial"}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
};
const footerFeatures = [
  "Fast Bill Creation",
  "WhatsApp Bill Sharing",
  "Payment Recording",
  "Sales Dashboard",
  "Report Export (CSV)",
  "Rewards & Credits",
];
const FooterColumn = (e) => {
  let { title: t, children: n } = e;
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
        {t}
      </p>
      <ul className="mt-5 space-y-2.5 text-[14px] text-zinc-300">{n}</ul>
    </div>
  );
};
const FooterNavItem = (e) => {
  let { id: t, children: n } = e;
  return (
    <li>
      <button
        type="button"
        data-testid={`footer-link-${t}`}
        onClick={() => scrollToSection(t)}
        className="transition-colors hover:text-white"
      >
        {n}
      </button>
    </li>
  );
};
const Footer = () => (
  <footer data-testid="site-footer" className="bg-ink text-white">
    <div className="mx-auto max-w-[1400px] px-5 pb-10 pt-20 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <BrandLogo dark={!0} />
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-zinc-300">
            {
              "Pocket Billing AI by HYNOX is a mobile-first billing solution that helps businesses create bills, share digital receipts, manage sales and prepare organized reports."
            }
          </p>
          <a
            href="https://hynox.in"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="footer-website-link"
            className="mt-6 inline-block font-mono text-sm text-[#4FD1A5] underline-offset-4 hover:underline"
          >
            {"hynox.in"}
          </a>
        </div>
        <FooterColumn title="Product">
          {footerFeatures.map((e) => (
            <FooterNavItem id="features" key={e}>
              {e}
            </FooterNavItem>
          ))}
        </FooterColumn>
        <FooterColumn title="Businesses">
          {businessTypes.slice(0, 6).map((e) => (
            <FooterNavItem id="businesses" key={e.name}>
              {e.name}
            </FooterNavItem>
          ))}
        </FooterColumn>
        <FooterColumn title="Company">
          <FooterNavItem id="faq">{"FAQ"}</FooterNavItem>
          <FooterNavItem id="contact">{"Contact"}</FooterNavItem>
          <li>
            <Link
              to="/privacy"
              data-testid="footer-privacy-link"
              className="hover:text-white"
            >
              {"Privacy Policy"}
            </Link>
          </li>
          <li>
            <Link
              to="/terms"
              data-testid="footer-terms-link"
              className="hover:text-white"
            >
              {"Terms and Conditions"}
            </Link>
          </li>
          <li>
            <Link
              to="/trial-terms"
              data-testid="footer-trial-terms-link"
              className="hover:text-white"
            >
              {"Trial and subscription terms"}
            </Link>
          </li>
        </FooterColumn>
      </div>
      <p className="mt-20 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
        {"Pocket Billing AI \u2014 "}
        <span className="text-[#4FD1A5]">{"Save Costs. Bill Smarter."}</span>
        {" Build Better Relationships."}
      </p>
      <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-zinc-400 sm:flex-row">
        <p>
          {"\xa9 "}
          {new Date().getFullYear()}
          {" Hynox. All rights reserved."}
        </p>
        <div className="flex flex-wrap gap-4">
          <a href="/login" className="hover:text-white">Vendor sign in</a>
          <a href="/affiliate/join" data-testid="footer-affiliate-link" className="hover:text-white">Affiliates – Earn 15%</a><a href="/admin/login" data-testid="footer-admin-link" className="hover:text-white">Team login</a>
        </div>
      </div>
    </div>
  </footer>
);
const CookieBanner = () => {
  const [e, t] = (0, React.useState)(!1);
  (0, React.useEffect)(() => {
    const e = setTimeout(() => t(!localStorage.getItem(CONSENT_KEY)), 2500);
    return () => clearTimeout(e);
  }, []);
  const n = (e) => {
    (localStorage.setItem(CONSENT_KEY, e), t(!1));
  };
  return e ? (
    <div
      data-testid="cookie-banner"
      className="fixed bottom-4 left-4 right-4 z-[60] max-w-sm rounded-2xl border border-line bg-white/90 p-5 shadow-soft backdrop-blur-xl sm:right-auto"
    >
      <p className="text-sm text-ink">
        {
          "We use optional analytics to understand how visitors use this page. No data is collected unless you accept. "
        }
        <a
          href="/privacy"
          className="font-bold text-brand underline underline-offset-2"
        >
          {"Privacy"}
        </a>
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          data-testid="cookie-accept-btn"
          onClick={() => n("accepted")}
          className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark"
        >
          {"Accept"}
        </button>
        <button
          type="button"
          data-testid="cookie-decline-btn"
          onClick={() => n("declined")}
          className="rounded-full border border-line px-4 py-2 text-sm font-bold text-ink hover:border-ink"
        >
          {"Decline"}
        </button>
      </div>
    </div>
  ) : null;
};
function HomePage() {
  return (
    <jsxRuntime.Fragment>
      <SiteHeader />
      <main>
        <Hero />
        <EditorialMarquee />
        <CostComparison />
        <CustomerRelationship />
        <SalesReports />
        <BusinessCategories />
        <Features />
        <HowItWorks />
        <TrialOffer />
        <OwnerBenefits />
        <ProductWalkthrough />
        <FAQ />
        <ContactSection />
      </main>
      <Footer />
      <CookieBanner />
    </jsxRuntime.Fragment>
  );
}
const IconArrowLeft = createLucideIcon("arrow-left", [
  [
    "path",
    {
      d: "m12 19-7-7 7-7",
      key: "1l729n",
    },
  ],
  [
    "path",
    {
      d: "M19 12H5",
      key: "x3x0zl",
    },
  ],
]);
const legalTitles = {
  "/privacy": "Privacy Policy",
  "/terms": "Terms and Conditions",
  "/trial-terms": "Trial and Subscription Terms",
};
function LegalPage() {
  const { pathname: e } = useLocation(),
    t = legalTitles[e] || "Legal";
  return (
    <div className="min-h-screen bg-mist">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <Link to="/" data-testid="legal-home-link">
          <BrandLogo />
        </Link>
        <Link
          to="/"
          className="mt-12 inline-flex items-center gap-2 text-sm font-bold text-brand"
        >
          <IconArrowLeft className="h-4 w-4" />
          {" Back to home"}
        </Link>
        <h1
          data-testid="legal-title"
          className="mt-6 font-display text-4xl font-extrabold tracking-tight sm:text-5xl"
        >
          {t}
        </h1>
        <div className="mt-8 rounded-2xl border border-dashed border-brand/40 bg-white p-8 text-[15px] leading-relaxed text-sage">
          {"The complete "}{t}{" has not yet been approved for publication. Please contact HYNOX through the information form for the applicable terms before using live customer data or purchasing a subscription."}
        </div>
      </div>
    </div>
  );
}
export default function App() {
  React.useEffect(() => {
    const smoothScroll = new Lenis({ duration: 1.15, smoothWheel: true });
    let frame;
    window.__lenis = smoothScroll;
    const animate = (time) => {
      smoothScroll.raf(time);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      smoothScroll.destroy();
      window.__lenis = null;
    };
  }, []);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {["/privacy", "/terms", "/trial-terms"].map((path) => (
          <Route key={path} path={path} element={<LegalPage />} />
        ))}
      </Routes>
      <Toaster position="bottom-right" />
    </BrowserRouter>
  );
}
