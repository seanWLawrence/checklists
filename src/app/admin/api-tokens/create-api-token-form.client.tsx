"use client";

import { useActionState, useMemo, useState } from "react";

import { Button } from "@/components/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Fieldset } from "@/components/fieldset";
import { Input } from "@/components/input";
import { Label } from "@/components/label";
import { SubmitButton } from "@/components/submit-button";
import {
  API_TOKEN_SCOPES,
  type ApiTokenScope,
} from "@/lib/auth/api-token/api-token-scopes";
import {
  createApiTokenAction,
  type CreateApiTokenActionResult,
} from "./actions/create-api-token.action";

const initialState: CreateApiTokenActionResult = { ok: false, error: "" };
const scopeLabel = (scope: ApiTokenScope): string =>
  scope.replace(":", " / ");

export const CreateApiTokenForm: React.FC = () => {
  const [selectedScopes, setSelectedScopes] = useState<Set<ApiTokenScope>>(
    new Set(),
  );
  const [state, formAction] = useActionState(
    createApiTokenAction,
    initialState,
  );

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const selectedScopeCount = useMemo(
    () => selectedScopes.size,
    [selectedScopes],
  );

  return (
    <form action={formAction} className="min-w-0 w-full space-y-4">
      <Fieldset legend="Create token" className="p-4 md:p-5">
        <div className="space-y-2">
          <Label label="Token name">
            <Input
              name="name"
              required
              placeholder="e.g. Codex note writer"
              className="w-full max-w-none"
              autoComplete="off"
            />
          </Label>

          <p className="text-xs text-muted-foreground">
            Tokens currently expire in 1 year.
          </p>
        </div>
      </Fieldset>

      <Fieldset legend="Scopes" className="p-4 md:p-5">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Choose only the permissions your integration needs.</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSelectedScopes(new Set(API_TOKEN_SCOPES))}
            >
              Enable all
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setSelectedScopes(new Set())}
            >
              Disable all
            </Button>

            <span className="text-xs text-muted-foreground">
              {selectedScopeCount} selected
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {API_TOKEN_SCOPES.map((scope) => {
              const checked = selectedScopes.has(scope);

              return (
                <label
                  key={scope}
                  className={`flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm ${checked ? "bg-[var(--mobile-accent-bg)] text-foreground" : "hover:bg-muted"}`}
                >
                  <Checkbox
                    name="scopes"
                    value={scope}
                    checked={checked}
                    onCheckedChange={(isChecked) => {
                      const next = new Set(selectedScopes);

                      if (isChecked === true) {
                        next.add(scope);
                      } else {
                        next.delete(scope);
                      }

                      setSelectedScopes(next);
                    }}
                  />
                  <span className="min-w-0 break-words">{scopeLabel(scope)}</span>
                </label>
              );
            })}
          </div>
        </div>
      </Fieldset>

      <div className="flex justify-end">
        <SubmitButton variant="primary" disabled={selectedScopeCount === 0}>
          Create token
        </SubmitButton>
      </div>

      {state.ok && (
        <Fieldset legend="New token" className="p-4 md:p-5">
          <div className="space-y-2">
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Copy this token now. You will not be able to see it again.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Input readOnly aria-label="New API token" value={state.token} className="min-w-0 flex-1 max-w-none font-mono text-xs" />
              <Button type="button" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(state.token);
                  setCopiedToken(state.token);
                  setCopyFailed(false);
                } catch {
                  setCopyFailed(true);
                }
              }}>{copiedToken === state.token ? "Copied" : "Copy token"}</Button>
            </div>
            {copyFailed && <p role="status" className="text-xs text-muted-foreground">Select and copy the token from the field.</p>}
          </div>
        </Fieldset>
      )}

      {!state.ok && state.error !== "" && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>
      )}
    </form>
  );
};
