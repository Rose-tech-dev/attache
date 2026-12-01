"use client";

import { useActionState, useMemo, useState } from "react";
import { registerStudentAction, type ActionState } from "@/lib/actions/auth";
import { Field, TextInput, Select, SubmitButton, FormError } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
import { KENYAN_COUNTIES } from "@/lib/constants";

type Institution = { id: string; name: string; type: string };
type Course = { id: string; name: string; level: string; institutionId: string | null };

export function StudentRegisterForm({
  institutions,
  courses,
}: {
  institutions: Institution[];
  courses: Course[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(registerStudentAction, undefined);
  const [institutionId, setInstitutionId] = useState("");
  const [detected, setDetected] = useState<{ name: string; verified: boolean } | null>(null);
  const [checkingDomain, setCheckingDomain] = useState(false);

  const availableCourses = useMemo(
    () => courses.filter((c) => c.institutionId === null || c.institutionId === institutionId),
    [courses, institutionId]
  );

  async function handleEmailBlur(email: string) {
    if (!email || !email.includes("@")) return;
    setCheckingDomain(true);
    try {
      const res = await fetch(`/api/domain-lookup?kind=institution&email=${encodeURIComponent(email)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.matched && data.institution) {
        setInstitutionId(data.institution.id);
        setDetected({ name: data.institution.name, verified: data.institution.verified });
      } else {
        setDetected(null);
      }
    } catch {
      // Best-effort UX enhancement — form still works without it.
    } finally {
      setCheckingDomain(false);
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormError message={state?.error} />

      <Field label="Email" htmlFor="email" errors={state?.fieldErrors?.email}>
        <TextInput
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          onBlur={(e) => handleEmailBlur(e.target.value)}
        />
      </Field>
      {checkingDomain && (
        <p className="-mt-2 text-xs text-gray-500 dark:text-gray-400">Checking institution…</p>
      )}
      {detected && (
        <p className="-mt-2 text-xs text-green-700 dark:text-green-400">
          Detected {detected.name}{detected.verified ? "" : " (pending verification)"} — pre-selected below.
        </p>
      )}

      <Field label="Password" htmlFor="password" errors={state?.fieldErrors?.password} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" required autoComplete="new-password" />
      </Field>

      <Field label="Full name" htmlFor="fullName" errors={state?.fieldErrors?.fullName}>
        <TextInput id="fullName" name="fullName" type="text" required autoComplete="name" />
      </Field>

      <Field label="Institution" htmlFor="institutionId" errors={state?.fieldErrors?.institutionId}>
        <Select
          id="institutionId"
          name="institutionId"
          required
          value={institutionId}
          onChange={(e) => setInstitutionId(e.target.value)}
        >
          <option value="" disabled>
            Select your institution
          </option>
          {institutions.map((institution) => (
            <option key={institution.id} value={institution.id}>
              {institution.name} ({institution.type})
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Course" htmlFor="courseId" errors={state?.fieldErrors?.courseId}>
        <Select id="courseId" name="courseId" required defaultValue="">
          <option value="" disabled>
            Select your course
          </option>
          {availableCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name} ({course.level})
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Year of study" htmlFor="yearOfStudy" errors={state?.fieldErrors?.yearOfStudy}>
        <TextInput id="yearOfStudy" name="yearOfStudy" type="number" min={1} max={8} required defaultValue={1} />
      </Field>

      <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
        <Select id="county" name="county" required defaultValue="">
          <option value="" disabled>
            Select your county
          </option>
          {KENYAN_COUNTIES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Phone (optional)" htmlFor="phone" errors={state?.fieldErrors?.phone}>
        <TextInput id="phone" name="phone" type="tel" placeholder="07XXXXXXXX" autoComplete="tel" />
      </Field>

      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}
