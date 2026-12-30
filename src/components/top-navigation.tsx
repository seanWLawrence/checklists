import Link from "next/link";
import { Ellipsis } from "lucide-react";

import { LinkButton } from "./link-button";
import { MenuButton } from "./menu-button";
import { SubmitButton } from "./submit-button";
import { getUser } from "@/lib/auth/get-user";
import { logoutAction } from "./actions/logout.action";
import { JournalAnalyticsLink } from "./journal-analytics-link";
import { JournalAssetsLink } from "./journal-assets-link";
import { TodayJournalLink } from "./today-journal-link";
import { isAdminUsername } from "@/lib/auth/is-admin-username";
import { JournalAudioOutboxPreview } from "@/app/journals/components/journal-audio-outbox.client";
import { DesktopNavigation } from "./desktop-navigation";
import { MobileNavigation } from "./mobile-navigation";
import { ThemeToggleButton } from "./theme-toggle-button.client";

const TopNavigation: React.FC<{ getUserFn?: typeof getUser }> = async ({
  getUserFn = getUser,
}) => {
  const userMaybe = await getUserFn({});
  const canAccessAdmin = userMaybe
    .map((user) => isAdminUsername(user.username))
    .orDefault(false);

  return (
    <>
      <header className="md:sticky md:top-0 md:z-20 md:border-b md:border-border md:bg-background/95 md:backdrop-blur-md">
      <nav aria-label="Main navigation" className="mx-auto flex w-full max-w-[90rem] items-center gap-1 px-5 py-2 md:gap-4 md:px-8 lg:px-12">
        <Link href="/" aria-label="Home" className="font-bold text-inherit md:mr-4 md:text-lg">
          SL
        </Link>

        {userMaybe.isJust() && <DesktopNavigation />}
        {userMaybe.isJust() && (
          <MenuButton
            aria-label="Quick actions and settings"
            icon={<Ellipsis aria-hidden="true" />}
            variant="outline"
            className="hidden md:ml-auto md:inline-flex"
            menu={
              <div
                className="flex flex-col space-y-2"
                data-testid="top-navigation-links"
              >
                <div className="flex flex-wrap items-center gap-1">
                  <LinkButton href="/checklists" variant="ghost" prefetch={true}>
                    Checklists
                  </LinkButton>

                  <span>/</span>

                  <LinkButton
                    href="/checklists/new"
                    variant="ghost"
                    prefetch={true}
                  >
                    New checklist
                  </LinkButton>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <LinkButton href="/journals" variant="ghost" prefetch={true}>
                    Journals
                  </LinkButton>

                  <span>/</span>

                  <TodayJournalLink />

                  <span>/</span>

                  <JournalAnalyticsLink />

                  <span>/</span>

                  <JournalAssetsLink />
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <LinkButton href="/notes" variant="ghost" prefetch={true}>
                    Notes
                  </LinkButton>

                  <span>/</span>

                  <LinkButton href="/notes/new" variant="ghost" prefetch={true}>
                    New note
                  </LinkButton>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <LinkButton href="/logs" variant="ghost" prefetch={true}>
                    Logs
                  </LinkButton>

                  <span>/</span>

                  <LinkButton href="/logs/new" variant="ghost" prefetch={true}>
                    New log
                  </LinkButton>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <LinkButton href="/files" variant="ghost" prefetch={true}>
                    Files
                  </LinkButton>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {canAccessAdmin && (
                    <>
                      <LinkButton href="/admin" variant="ghost" prefetch={true}>
                        Admin
                      </LinkButton>

                      <span>/</span>
                    </>
                  )}

                  <form action={logoutAction}>
                    <SubmitButton variant="ghost">Sign out</SubmitButton>
                  </form>
                </div>

                <ThemeToggleButton />
              </div>
            }
          ></MenuButton>
        )}
      </nav>
      </header>
      {userMaybe.isJust() && (
        <MobileNavigation canAccessAdmin={canAccessAdmin}>
          <div className="flex min-h-11 items-center justify-between gap-3 px-3">
            <span className="text-sm">Appearance</span>
            <ThemeToggleButton />
          </div>
          <form action={logoutAction} className="px-3">
            <SubmitButton variant="ghost" size="lg">Sign out</SubmitButton>
          </form>
        </MobileNavigation>
      )}
      {userMaybe.map<React.ReactNode>((user) => (
        <div key={user.username} className="mx-auto w-full max-w-[90rem] md:px-3 lg:px-7">
          <JournalAudioOutboxPreview username={user.username} />
        </div>
      )).orDefault(null)}
    </>
  );
};

export default TopNavigation;
