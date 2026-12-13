"use client";

import { useActionState, useState } from "react";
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
  const [institutionName, setInstitutionName] = useState("");
  const [detected, setDetected] = useState<{ name: string; verified: boolean } | null>(null);
  const [checkingDomain, setCheckingDomain] = useState(false);

  const selectedInstitution = institutions.find(
    (institution) => institution.name.toLowerCase() === institutionName.trim().toLowerCase()
  );
  const availableCourses = courses.filter(
    (course) => course.institutionId === null || course.institutionId === selectedInstitution?.id
  );

  async function handleEmailBlur(email: string) {
    if (!email || !email.includes("@")) return;
    setCheckingDomain(true);
    try {
      const res = await fetch(`/api/domain-lookup?kind=institution&email=${encodeURIComponent(email)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.matched && data.institution) {
        setInstitutionName(data.institution.name);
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
          Detected {detected.name}{detected.verified ? "" : " (pending verification)"} — added below.
        </p>
      )}

      <Field label="Password" htmlFor="password" errors={state?.fieldErrors?.password} hint="At least 8 characters, with a letter and a number.">
        <PasswordInput id="password" name="password" required autoComplete="new-password" />
      </Field>

      <Field label="Full name" htmlFor="fullName" errors={state?.fieldErrors?.fullName}>
        <TextInput id="fullName" name="fullName" type="text" required autoComplete="name" />
      </Field>

      <Field
        label="Institution"
        htmlFor="institutionName"
        errors={state?.fieldErrors?.institutionName}
        hint="Choose a suggestion or type your institution's full name."
      >
        <TextInput
          id="institutionName"
          name="institutionName"
          type="text"
          list="institution-options"
          required
          autoComplete="organization"
          value={institutionName}
          onChange={(event) => {
            setInstitutionName(event.target.value);
            if (detected && event.target.value.trim() !== detected.name) setDetected(null);
          }}
        />
        <datalist id="institution-options">
          {institutions.map((institution) => (
            <option key={institution.id} value={institution.name} />
          ))}
        </datalist>
      </Field>

      {institutionName.trim() && !selectedInstitution && (
        <>
          <p className="-mt-2 text-xs text-gray-500 dark:text-gray-400">
            This institution will be added for review. Provide the details you know.
          </p>

          <Field label="Institution type" htmlFor="institutionType" errors={state?.fieldErrors?.institutionType}>
            <Select id="institutionType" name="institutionType" required defaultValue="">
              <option value="" disabled>Select type</option>
              <option value="UNIVERSITY">University</option>
              <option value="TVET">TVET college</option>
              <option value="COLLEGE">College</option>
            </Select>
          </Field>

          <Field label="Institution county" htmlFor="institutionCounty" errors={state?.fieldErrors?.institutionCounty}>
            <Select id="institutionCounty" name="institutionCounty" required defaultValue="">
              <option value="" disabled>Select county</option>
              {KENYAN_COUNTIES.map((county) => (
                <option key={county} value={county}>{county}</option>
              ))}
            </Select>
          </Field>

          <Field
            label="Institution contact person (optional)"
            htmlFor="institutionContactPerson"
            errors={state?.fieldErrors?.institutionContactPerson}
          >
            <TextInput id="institutionContactPerson" name="institutionContactPerson" type="text" autoComplete="off" />
          </Field>

          <Field
            label="Institution contact email (optional)"
            htmlFor="institutionContactEmail"
            errors={state?.fieldErrors?.institutionContactEmail}
          >
            <TextInput id="institutionContactEmail" name="institutionContactEmail" type="email" autoComplete="off" />
          </Field>
        </>
      )}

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
