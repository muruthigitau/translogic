import {
  faCartShopping,
  faCommentDots,
  faFileInvoice,
  faMoneyBillTransfer,
  faPerson,
  faQuoteLeft,
  faSailboat,
  faTruckLoading,
  faTruckPickup,
} from "@fortawesome/free-solid-svg-icons";

/**
 * Single navigation model shared by the mobile drawer, the quick create sheet
 * and the bottom tab bar. `createTo` is only set for routes that genuinely
 * support the `.../new` suffix.
 */
export const MODULE_SECTIONS = [
  {
    label: "Master Data",
    items: [
      {
        label: "Customer",
        to: "/customer",
        createTo: "/customer/new",
        icon: faPerson,
      },
      {
        label: "Item",
        to: "/crossborder-item",
        createTo: "/crossborder-item/new",
        icon: faCartShopping,
      },
      {
        label: "Supplier",
        to: "/crossborder-supplier",
        createTo: "/crossborder-supplier/new",
        icon: faSailboat,
      },
      {
        label: "Crossborder",
        to: "/crossborder",
        createTo: "/crossborder/new",
        icon: faTruckLoading,
      },
    ],
  },
  {
    label: "Sales",
    items: [
      {
        label: "Quotation",
        to: "/quotation",
        createTo: "/quotation/new",
        icon: faQuoteLeft,
      },
      {
        label: "Sales Order",
        to: "/sales-order",
        createTo: "/sales-order/new",
        icon: faFileInvoice,
      },
      {
        label: "Sales Invoice",
        to: "/sales-invoice",
        createTo: "/sales-invoice/new",
        icon: faFileInvoice,
      },
      {
        label: "Delivery Note",
        to: "/delivery-note",
        createTo: "/delivery-note/new",
        icon: faTruckPickup,
      },
      {
        label: "Payment Entry",
        to: "/payment-entry",
        createTo: "/payment-entry/new",
        icon: faMoneyBillTransfer,
      },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        label: "Message centre",
        to: "/comm-center",
        icon: faCommentDots,
      },
    ],
  },
];

export const ALL_MODULES = MODULE_SECTIONS.flatMap((section) => section.items);

export const CREATABLE_MODULES = ALL_MODULES.filter((item) => item.createTo);

const LIST_ROOTS = [
  "/crossborder",
  "/crossborder-item",
  "/customer",
  "/crossborder-supplier",
  "/supplier",
  "/item",
  "/quotation",
  "/sales-order",
  "/sales-invoice",
  "/payment-entry",
  "/delivery-note",
  "/comm-center",
];

/** `/app/<doctype>` or one of the module list routes (no document selected). */
export const isRootRoute = (pathname = "") => {
  if (!pathname || pathname === "/" || pathname === "/home") return true;
  if (/^\/app\/[^/]+\/?$/.test(pathname)) return true;
  return LIST_ROOTS.some(
    (root) => pathname === root || pathname === `${root}/`,
  );
};

/** Parent route used by the app bar back button. */
export const getParentRoute = (pathname = "") => {
  const clean = pathname.replace(/\/+$/, "");
  if (!clean || clean === "/") return "/";
  const segments = clean.split("/").filter(Boolean);
  if (segments[0] === "app") {
    return segments.length > 2 ? `/app/${segments[1]}` : "/";
  }
  return `/${segments[0]}`;
};
