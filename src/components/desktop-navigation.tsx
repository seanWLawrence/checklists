"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileText, Folder, ListChecks, NotebookPen, Target } from "lucide-react";
import { cn } from "@/lib/cn";

const links = [
  { href: "/checklists", label: "Checklists", Icon: ListChecks },
  { href: "/journals", label: "Journal", Icon: BookOpen },
  { href: "/goals", label: "Goals", Icon: Target },
  { href: "/notes", label: "Notes", Icon: FileText },
  { href: "/logs", label: "Logs", Icon: NotebookPen, Target },
  { href: "/files", label: "Files", Icon: Folder },
] as const;

export function DesktopNavigation() {
  const pathname = usePathname();
  return (
    <div className="hidden min-w-0 flex-1 items-center gap-1 md:flex" data-desktop-navigation>
      {links.map(({ href, label, Icon }) => {
        const current = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-1.5 rounded-md px-2 py-2 lg:px-3 text-sm font-medium outline-offset-2 transition-colors",
              current ? "bg-[var(--mobile-accent-bg)] text-[var(--mobile-accent-fg)]" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="hidden size-4 shrink-0 lg:block" />
            {label}
          </Link>
        );
      })}
    </div>
  );
}
