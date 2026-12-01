/** RK Bhabhor brand constants (tenant). Platform credit: Dyzen. */
export const BRAND = {
  name: "RK Bhabhor",
  shortName: "RK Bhabhor",
  tagline: "CRM & Field Operations",
  productLine: "Lead to maintenance — solar operations platform",
  marketingTagline: "Harness the Sun. Power Your Future.",
  /** Discreet platform credit — keep RK Bhabhor as the primary customer-facing brand. */
  poweredBy: "Powered by Dyzen Solar Technologies",
  poweredByName: "Dyzen Solar Technologies",
  logo: {
    primary: "/brand/logo-full.png",
    horizontal: "/brand/logo-horizontal.png",
    mark: "/brand/logo-mark.png",
  },
} as const;

export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  sales_manager: "Sales Manager",
  tele_caller: "Tele-caller",
  surveyor: "Field Surveyor",
  sales_executive: "Sales Executive",
  feasibility: "Feasibility",
  accounts: "Accounts",
  ops_coordinator: "Installation Supervisor",
  installation_crew: "Installation Crew",
  liaison: "Discom Liaison",
  service_engineer: "Service Engineer",
  service_supervisor: "Service Supervisor",
  dealer: "Dealer",
  customer: "Customer",
  "ad-campaign": "Ad Campaign",
};
