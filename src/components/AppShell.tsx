"use client";
import { createContext, useContext, useEffect, useRef, useState, type MouseEvent } from "react";
import { NAV_ITEMS, Sidebar, MobileTopBar } from "./Sidebar";
import { WorkspaceBar } from "./WorkspaceBar";
import { StudentHelp } from "./StudentHelp";
import { useAppTheme } from "@/lib/theme";
const ThemeContext = createContext({ dark: false, toggleDark: () => {} });
export function useTheme() { return useContext(ThemeContext); }
export function AppShell({ userName, isAdmin = false, avatarData, guest = false, anonymous = false, children }: {
  userName?: string | null; isAdmin?: boolean; avatarData?: string | null; guest?: boolean; anonymous?: boolean; children: React.ReactNode;
}) {
  const theme = useAppTheme();
  const [collapsed, setCollapsed] = useState(false);
  const openingGuestPath = useRef(false);
  const [opening, setOpening] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem("bluemind-sidebar-choice-v2") === "1"); } catch {}
  }, []);
  function toggleCollapsed() { const next = !collapsed; setCollapsed(next); try { localStorage.setItem("bluemind-sidebar-choice-v2", next ? "1" : "0"); } catch {} }
  const profile = { userName, isAdmin, avatarData, guest };

  async function signOut() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed");
      try {
        localStorage.removeItem("bluemind-vocabulary-cache-v1");
        localStorage.removeItem("bluemind-vocabulary-review-queue-v1");
      } catch {}
      window.location.replace("/login");
    } catch {
      setSignOutError(true);
      setSigningOut(false);
    }
  }

  const signOutAction = anonymous ? undefined : signOut;

  async function openAsGuest(href: string) {
    if (openingGuestPath.current) return;
    openingGuestPath.current = true;
    setOpening(true);
    try {
      const response = await fetch("/api/auth/guest", {
        method: "POST",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Could not start a guest session");
      window.location.assign(href);
    } catch {
      window.location.assign(`/login?next=${encodeURIComponent(href)}`);
    }
  }

  function handleGuestLink(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as Element).closest("a[href]");
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.origin !== window.location.origin) return;
    const requiresSession = NAV_ITEMS.some(({ href }) =>
      href !== "/today" && (anchor.pathname === href || anchor.pathname.startsWith(href + "/"))
    );
    if (!requiresSession) return;
    event.preventDefault();
    void openAsGuest(anchor.pathname + anchor.search + anchor.hash);
  }
  return <ThemeContext.Provider value={theme}>
    <div onClickCapture={anonymous ? handleGuestLink : undefined} data-guest={guest ? "true" : "false"} className={`app-shell min-h-screen ${theme.dark ? "app-dark dark" : ""}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="flex"><Sidebar {...profile} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        <div className="flex-1 min-w-0"><MobileTopBar {...profile} onSignOut={signOutAction} signingOut={signingOut} />
          <WorkspaceBar guest={guest} onSignOut={signOutAction} signingOut={signingOut} openGuestPath={anonymous ? openAsGuest : undefined} />
          {signOutError && <p className="px-4 pt-3 text-sm text-brand-red" role="alert">Could not sign out. Try again.</p>}
          {opening && <p className="sr-only" role="status">Opening your practice page…</p>}
          <main id="main-content" className="app-content max-w-7xl mx-auto px-4 sm:px-7 lg:px-10 py-7 sm:py-10" tabIndex={-1}>{children}</main>
        </div>
      </div>
      <StudentHelp />
    </div>
  </ThemeContext.Provider>;
}
