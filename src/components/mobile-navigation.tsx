"use client";

import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

const subscribeToHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

export function MobileNavigation({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );

  return (
    <div
      className="mobile-navigation"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        disabled={!hydrated}
        className="mobile-navigation__toggle"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={28} strokeWidth={1.7} /> : <Menu size={28} strokeWidth={1.7} />}
      </button>
      <nav
        id={menuId}
        hidden={!open}
        className="mobile-navigation__links"
        aria-label="Mobile navigation"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a, button")) {
            setOpen(false);
          }
        }}
      >
        {children}
      </nav>
    </div>
  );
}
