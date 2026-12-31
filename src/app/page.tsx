import { TodayJournalCard } from "@/app/journals/components/today-journal-card";
import { LinkButton } from "@/components/link-button";
import { getUser } from "@/lib/auth/get-user";
import { redirect } from "next/navigation";

const Home: React.FC = async () => {
  const userMaybe = await getUser({});

  if (userMaybe.isNothing()) {
    redirect("/login");
  }

  return (
    <main className="space-y-4">
      <TodayJournalCard />
      <div className="flex flex-wrap">
        <LinkButton
          href="/checklists"
          variant="outline"
          className="mr-2 mb-2"
          prefetch={true}
        >
          Checklists
        </LinkButton>

        <LinkButton
          href="/journals"
          variant="outline"
          className="mr-2 mb-2"
          prefetch={true}
        >
          Journals
        </LinkButton>

        <LinkButton href="/goals" variant="outline" className="mr-2 mb-2">Goals</LinkButton>

        <LinkButton
          href="/notes"
          variant="outline"
          className="mr-2 mb-2"
          prefetch={true}
        >
          Notes
        </LinkButton>

        <LinkButton
          href="/logs"
          variant="outline"
          className="mr-2 mb-2"
          prefetch={true}
        >
          Logs
        </LinkButton>

        <LinkButton
          href="/files"
          variant="outline"
          className="mr-2 mb-2"
          prefetch={true}
        >
          Files
        </LinkButton>
      </div>
    </main>
  );
};

export default Home;
