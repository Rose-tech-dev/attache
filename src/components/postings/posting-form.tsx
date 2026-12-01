"use client";

import { useActionState } from "react";
import { createPostingAction, updatePostingAction, type ActionState } from "@/lib/actions/posting";
import { Field, TextInput, TextArea, Select, SubmitButton, FormError } from "@/components/form";
import { KENYAN_COUNTIES } from "@/lib/constants";

type Posting = {
  id: string;
  title: string;
  description: string;
  type: string;
  county: string;
  durationWeeks: number;
  stipend: number | null;
  slots: number;
  relevantFields: string[];
  applicationDeadline: Date;
};

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function PostingForm({ posting }: { posting?: Posting }) {
  const action = posting ? updatePostingAction : createPostingAction;
  const [state, formAction] = useActionState<ActionState, FormData>(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />
      {posting && <input type="hidden" name="postingId" value={posting.id} />}

      <Field label="Title" htmlFor="title" errors={state?.fieldErrors?.title}>
        <TextInput id="title" name="title" type="text" required defaultValue={posting?.title} />
      </Field>

      <Field label="Description" htmlFor="description" errors={state?.fieldErrors?.description}>
        <TextArea id="description" name="description" required rows={5} defaultValue={posting?.description} />
      </Field>

      <Field label="Type" htmlFor="type" errors={state?.fieldErrors?.type}>
        <Select id="type" name="type" required defaultValue={posting?.type ?? "INTERNSHIP"}>
          <option value="INTERNSHIP">Internship</option>
          <option value="ATTACHMENT">Attachment</option>
        </Select>
      </Field>

      <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
        <Select id="county" name="county" required defaultValue={posting?.county ?? ""}>
          <option value="" disabled>
            Select county
          </option>
          {KENYAN_COUNTIES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Duration (weeks)" htmlFor="durationWeeks" errors={state?.fieldErrors?.durationWeeks}>
        <TextInput
          id="durationWeeks"
          name="durationWeeks"
          type="number"
          min={1}
          max={52}
          required
          defaultValue={posting?.durationWeeks ?? 8}
        />
      </Field>

      <Field
        label="Monthly stipend (KES, optional)"
        htmlFor="stipend"
        errors={state?.fieldErrors?.stipend}
      >
        <TextInput id="stipend" name="stipend" type="number" min={0} defaultValue={posting?.stipend ?? undefined} />
      </Field>

      <Field label="Slots" htmlFor="slots" errors={state?.fieldErrors?.slots}>
        <TextInput id="slots" name="slots" type="number" min={1} required defaultValue={posting?.slots ?? 1} />
      </Field>

      <Field
        label="Relevant fields"
        htmlFor="relevantFields"
        errors={state?.fieldErrors?.relevantFields}
        hint="Comma-separated, e.g. Computer Science, ICT"
      >
        <TextInput
          id="relevantFields"
          name="relevantFields"
          type="text"
          required
          defaultValue={posting?.relevantFields.join(", ")}
        />
      </Field>

      <Field label="Application deadline" htmlFor="applicationDeadline" errors={state?.fieldErrors?.applicationDeadline}>
        <TextInput
          id="applicationDeadline"
          name="applicationDeadline"
          type="date"
          required
          defaultValue={posting ? toDateInputValue(posting.applicationDeadline) : undefined}
        />
      </Field>

      <SubmitButton>{posting ? "Save changes" : "Publish posting"}</SubmitButton>
    </form>
  );
}
