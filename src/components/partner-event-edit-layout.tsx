import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, CalendarDays, Camera, ChartNoAxesCombined, ClipboardList, ExternalLink, Menu, QrCode, Settings2, Store, Ticket, X } from "lucide-react";
import { HeaderAuth } from "@/components/header-auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSession } from "@/store/session";

export function PartnerEventEditLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = useSession((state) => state.user);
  const isAdministrator = user?.roles?.includes("administrator") === true || user?.email?.toLowerCase() === "paranjothi2004@gmail.com";
  const closeMenu = () => setMobileMenuOpen(false);

  const navigation = [
    { label: "Overview", icon: ClipboardList, to: "/dashboard" as const, search: {} },
    ...(isAdministrator ? [{ label: "Admin: All Listings", icon: Settings2, to: "/dashboard" as const, search: { view: "admin-listings" as const } }] : []),
    { label: "Listings", icon: Store, to: "/dashboard" as const, search: { view: "listings" as const } },
    { label: "Statistics", icon: ChartNoAxesCombined, to: "/dashboard" as const, search: { view: "statistics" as const } },
    { label: "My Status", icon: Camera, to: "/dashboard" as const, search: { view: "status" as const } },
    { label: "Events", icon: CalendarDays, to: "/dashboard" as const, search: { view: "events" as const } },
    { label: "Manage events", icon: CalendarDays, to: "/my-events" as const, search: {}, child: true },
    { label: "Experiences", icon: Ticket, to: "/dashboard" as const, search: { view: "experiences" as const } },
    { label: "Bookings", icon: ClipboardList, to: "/dashboard" as const, search: { view: "bookings" as const } },
    { label: "Notifications", icon: Bell, to: "/dashboard" as const, search: { view: "notifications" as const } },
  ];

  const navLinks = (mobile = false) => navigation.map((item) => (
    <Link
      key={item.label}
      to={item.to}
      search={item.search}
      aria-current={item.label === "Manage events" ? "page" : undefined}
      onClick={mobile ? closeMenu : undefined}
      className={"xp-partner-nav-link " + (item.child ? "ml-3 !min-h-10 !border-transparent !bg-transparent !pl-7 !text-sm hover:!bg-muted " : "") + (mobile ? "w-full" : "")}
    >
      <item.icon className="size-4 shrink-0" /><span>{item.label}</span>
    </Link>
  ));

  return (
    <div className="xp-partner-shell">
      <header className="xp-partner-header">
        <Link to="/dashboard" search={{}} className="xp-partner-brand"><Logo /><span className="xp-partner-brand-label">PARTNER</span></Link>
        <div className="xp-partner-header-right">
          <a href="https://xplorepondy.com" target="_blank" rel="noreferrer" className="xp-partner-site-link"><ExternalLink className="size-4" /> View website</a>
          <Link to="/dashboard" search={{ view: "notifications" }} aria-label="View notifications" className="xp-partner-icon-button"><Bell className="size-5" /></Link>
          <ThemeToggle />
          <HeaderAuth showSignOut={false} />
          <button type="button" className="xp-partner-icon-button md:hidden" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="xp-event-edit-mobile-menu" onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
      </header>

      {mobileMenuOpen && <>
        <button type="button" className="xp-partner-mobile-menu-backdrop md:hidden" aria-label="Close navigation menu" onClick={closeMenu} />
        <nav id="xp-event-edit-mobile-menu" aria-label="Partner portal navigation" className="border-b border-border bg-card px-3 py-3 shadow-sm md:hidden">
          <div className="grid gap-1">{navLinks(true)}
            <Link to="/qr-scan" onClick={closeMenu} className="xp-partner-nav-link"><QrCode className="size-4" /><span>Scan QR tickets</span></Link>
            <Link to="/reservation-setup" search={{ listingId: undefined, listingTitle: undefined, listingSlug: undefined }} onClick={closeMenu} className="xp-partner-nav-link"><Settings2 className="size-4" /><span>Reservation setup</span></Link>
          </div>
        </nav>
      </>}

      <div className="xp-partner-app-layout">
        <aside className="xp-partner-sidebar">
          <div className="xp-partner-sidebar-label">WORKSPACE</div>
          <nav aria-label="Partner portal navigation">
            {navLinks()}
            <Link to="/qr-scan" className="xp-partner-nav-link"><QrCode className="size-4" /><span>Scan QR tickets</span></Link>
            <Link to="/reservation-setup" search={{ listingId: undefined, listingTitle: undefined, listingSlug: undefined }} className="xp-partner-nav-link"><Settings2 className="size-4" /><span>Reservation setup</span></Link>
          </nav>
          <div className="xp-partner-sidebar-footer"><div className="xp-partner-online-dot" /> Connected to Xplore Pondy</div>
        </aside>
        <main className="xp-partner-main min-w-0">{children}</main>
      </div>
    </div>
  );
}
