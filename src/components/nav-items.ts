import {
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Cpu,
  FileText,
  LayoutDashboard,
  MapPinned,
  Settings,
  Ticket,
  Users,
  Wrench,
} from "lucide-react";
import type { UserRole } from "@/types/service";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: "Work" | "Equipment" | "Team";
  roles?: UserRole[];
};

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Work" },
  { href: "/tickets", label: "Tickets", icon: Ticket, group: "Work" },
  { href: "/planner", label: "Planner", icon: CalendarDays, group: "Work", roles: ["Admin", "Manager", "Engineer"] },
  { href: "/pms", label: "PMS", icon: CalendarCheck, group: "Work", roles: ["Admin"] },
  { href: "/machines", label: "Machines", icon: Cpu, group: "Equipment" },
  { href: "/service-center", label: "Service Center", icon: Wrench, group: "Equipment" },
  { href: "/contracts", label: "Contracts", icon: FileText, group: "Equipment", roles: ["Admin"] },
  { href: "/engineers", label: "Engineers", icon: Users, group: "Team", roles: ["Admin"] },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck, group: "Team" },
  { href: "/maps", label: "Live Map", icon: MapPinned, group: "Team" },
  { href: "/settings", label: "Settings", icon: Settings, group: "Team", roles: ["Admin"] },
];

export function visibleNavItems(role?: UserRole | null): NavItem[] {
  return navItems.filter((item) => !item.roles || (role && item.roles.includes(role)));
}

// The four destinations in the mobile bottom bar (same for every role); everything else goes under "More".
const mobileTabs = ["/dashboard", "/tickets", "/maps", "/service-center"];

export function mobileNav(role?: UserRole | null) {
  const items = visibleNavItems(role);
  return {
    tabs: mobileTabs.map((href) => items.find((item) => item.href === href)).filter((item): item is NavItem => Boolean(item)),
    more: items.filter((item) => !mobileTabs.includes(item.href)),
  };
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
