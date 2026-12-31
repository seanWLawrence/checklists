"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen, Ellipsis, FileText, Folder, ListChecks, NotebookPen, Settings2, Target, X,
} from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/cn";
import {
  Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle,
  DrawerTrigger,
} from "./ui/drawer";

const mainLinks = [
  { href: "/checklists", label: "Checklists", Icon: ListChecks },
  { href: "/journals", label: "Journal", Icon: BookOpen },
  { href: "/goals", label: "Goals", Icon: Target },
] as const;

const extraLinks = [
  { href: "/notes", label: "Notes", Icon: FileText },
  { href: "/logs", label: "Logs", Icon: NotebookPen },
  { href: "/files", label: "Files", Icon: Folder },
  { href: "/admin", label: "Admin", Icon: Settings2 },
] as const;

const matches = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
const tabClass = "flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium leading-none outline-offset-2";
const activeClass = "bg-[var(--mobile-accent-bg)] text-[var(--mobile-accent-fg)]";

export function MobileNavigation({
  canAccessAdmin,
  children,
}: { canAccessAdmin: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeAtDesktop = ({ matches }: MediaQueryListEvent) => {
      if (matches) setOpen(false);
    };
    desktop.addEventListener("change", closeAtDesktop);
    return () => desktop.removeEventListener("change", closeAtDesktop);
  }, []);
  const links = extraLinks.filter(({ href }) => href !== "/admin" || canAccessAdmin);

  return (
    <nav aria-label="Mobile navigation" data-mobile-navigation
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-3 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-prose grid-cols-4 gap-1">
        {mainLinks.map(({ href, label, Icon }) => {
          const current = matches(pathname, href);
          return (
            <Link key={href} href={href} aria-current={current ? "page" : undefined}
              className={cn(tabClass, current ? activeClass : "text-muted-foreground")}>
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Link>
          );
        })}
        {/* Keep the sheet outside the fixed, blurred bar’s containing block. */}
        <Drawer container={typeof document === "undefined" ? undefined : document.body} open={open} onOpenChange={setOpen}>
          <DrawerTrigger
            className={cn(tabClass, (open || links.some(({ href }) => matches(pathname, href))) ? activeClass : "text-muted-foreground")}>
            <Ellipsis aria-hidden="true" className="size-5" />
            More
          </DrawerTrigger>
          <DrawerContent className="md:hidden">
            <DrawerHeader className="text-left">
              <div className="flex items-center justify-between gap-2">
                <DrawerTitle className="text-base font-semibold">More</DrawerTitle>
                <DrawerClose aria-label="Close more" render={<Button variant="ghost" size="icon" />}><X aria-hidden="true" /></DrawerClose>
              </div>
              <DrawerDescription>Other sections and settings.</DrawerDescription>
            </DrawerHeader>
            <div className="min-h-0 space-y-2 overflow-y-auto px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
              <div className="space-y-1">
                {links.map(({ href, label, Icon }) => (
                  <Link key={href} href={href}
                    aria-current={matches(pathname, href) ? "page" : undefined}
                    onNavigate={() => setOpen(false)}
                    className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm hover:bg-muted">
                    <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                    {label}
                  </Link>
                ))}
              </div>
              {children}
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </nav>
  );
}
