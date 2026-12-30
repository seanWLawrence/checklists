"use client";

import { useActionState } from "react";

import { Card } from "@/components/ui/card";
import { Heading } from "@/components/heading";
import { Sparkles } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import {
  summarizeJournalAnalyticsPeriodAction,
  type SummarizeJournalAnalyticsPeriodActionResult,
} from "./actions";

const initialState: SummarizeJournalAnalyticsPeriodActionResult = {
  ok: false,
  error: "",
};

export const AnalyticsAssistant: React.FC<{ since: string }> = ({ since }) => {
  const [state, formAction] = useActionState(
    summarizeJournalAnalyticsPeriodAction,
    initialState,
  );

  return (
    <Card className="min-w-0 gap-4 px-4">
      <div className="flex items-center gap-2"><Sparkles aria-hidden="true" className="size-4 text-primary" /><Heading level={2} className="text-base">AI assistant</Heading></div>
      <form action={formAction} className="space-y-3">
        <input type="hidden" name="since" value={since} />
        <input type="hidden" name="preset" value="summarize-period" />

        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton variant="primary">Summarize this period</SubmitButton>
          <p className="text-xs text-muted-foreground">
            Uses only compact analytics slices for this range.
          </p>
        </div>
      </form>

      {state.ok && (
        <div className="space-y-3 rounded-lg bg-muted/40 p-3 text-sm">
          <div className="space-y-1">
            <p className="font-medium">Summary</p>
            <p className="whitespace-pre-wrap">{state.answer.answer}</p>
          </div>

          {state.answer.observations.length > 0 && (
            <div className="space-y-1">
              <p className="font-medium">Observations</p>
              <ul className="list-disc ml-4 space-y-1">
                {state.answer.observations.map((observation) => (
                  <li key={observation}>{observation}</li>
                ))}
              </ul>
            </div>
          )}

          {state.answer.caveats.length > 0 && (
            <div className="space-y-1">
              <p className="font-medium">Caveats</p>
              <ul className="list-disc ml-4 space-y-1 text-muted-foreground">
                {state.answer.caveats.map((caveat) => (
                  <li key={caveat}>{caveat}</li>
                ))}
              </ul>
            </div>
          )}

          {state.answer.followUps && state.answer.followUps.length > 0 && (
            <div className="space-y-1">
              <p className="font-medium">Follow-ups</p>
              <ul className="list-disc ml-4 space-y-1">
                {state.answer.followUps.map((followUp) => (
                  <li key={followUp}>{followUp}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!state.ok && state.error !== "" && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.error}</p>
      )}
    </Card>
  );
};
