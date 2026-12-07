import Link from "next/link";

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
      <nav className="py-2 px-5 flex space-x-1 items-center w-full">
        <Link href="/" className="font-bold text-inherit">
          App
        </Link>

        {userMaybe.isJust() && (
          <MenuButton
            aria-label="App navigation"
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
      {userMaybe.map<React.ReactNode>((user) => <JournalAudioOutboxPreview key={user.username} username={user.username} />).orDefault(null)}
    </>
  );
};

export default TopNavigation;
