import "@nobush/server-only";

import { redirect } from "next/navigation";

import { CreateApiTokenForm } from "./create-api-token-form.client";
import { Heading } from "@/components/heading";
import { Fieldset } from "@/components/fieldset";
import { SubmitButton } from "@/components/submit-button";
import { getAllApiTokensForUser } from "@/lib/auth/api-token/get-all-api-tokens-for-user";
import { isAdminUsername } from "@/lib/auth/is-admin-username";
import { revokeApiTokenAction } from "./actions/revoke-api-token.action";
import { getUser } from "@/lib/auth/get-user";

export const dynamic = "force-dynamic";

const ApiTokensPage: React.FC = async () => {
  const userMaybe = await getUser({});

  if (!userMaybe.isJust()) {
    redirect("/login");
  }

  const user = userMaybe.extract();

  if (!isAdminUsername(user.username)) {
    return (
      <section className="space-y-2">
        <Heading level={1}>API tokens</Heading>
        <p className="text-sm text-zinc-600">Not authorized.</p>
      </section>
    );
  }

  const tokens = (await getAllApiTokensForUser({ user }).run()).orDefault([]);

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <header className="space-y-1">
        <Heading level={1}>API tokens</Heading>
        <p className="text-sm text-muted-foreground">Manage personal access credentials for shortcuts and integrations.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <CreateApiTokenForm />

      <Fieldset legend={`Existing tokens (${tokens.length})`} className="min-w-0 p-4 md:p-5">
        {tokens.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No API tokens yet.
          </p>
        ) : (
          <ul className="space-y-5">
            {tokens.map((token) => (
              <li
                key={token.id}
                className="min-w-0 space-y-2 rounded-lg bg-muted/40 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold">{token.name}</p>
                    <p className="break-all font-mono text-xs text-muted-foreground">
                      {token.id}
                    </p>
                  </div>

                  {!token.revokedAtIso && (
                    <form action={revokeApiTokenAction}>
                      <input type="hidden" name="id" value={token.id} />
                      <SubmitButton variant="outline">Revoke</SubmitButton>
                    </form>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  Expires: {token.expiresAtIso.toISOString()}
                </p>

                {token.revokedAtIso && (
                  <p className="text-xs text-red-700 dark:text-red-300">
                    Revoked: {token.revokedAtIso.toISOString()}
                  </p>
                )}

                <div className="flex flex-wrap gap-1">
                  {token.scopes.map((scope) => (
                    <span
                      key={scope}
                      className="rounded-md bg-background/80 px-2 py-1 text-xs text-muted-foreground"
                    >
                      {scope}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Fieldset>
      </div>
    </section>
  );
};

export default ApiTokensPage;
