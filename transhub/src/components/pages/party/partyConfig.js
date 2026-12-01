export const PARTY_CONFIGS = {
  customer: {
    key: "customer",
    partyType: "Customer",
    basePath: "/customer",
    title: "Customer",
    typeOptionsKey: "customer_types",
    groupOptionsKey: "customer_groups",
    groupLabel: "Customer Group",
    showTerritory: true,
  },
  "crossborder-supplier": {
    key: "crossborder-supplier",
    partyType: "Crossborder Supplier",
    basePath: "/crossborder-supplier",
    title: "Crossborder Supplier",
    typeOptionsKey: "customer_types",
    groupOptionsKey: "supplier_groups",
    groupLabel: "Supplier Group",
    showTerritory: false,
  },
};

export const getPartyConfig = (key) =>
  PARTY_CONFIGS[key] || PARTY_CONFIGS.customer;
