"use client";

import { useActionState } from "react";
import { updateStudentProfileAction, uploadCvAction, type ActionState } from "@/lib/actions/profile";
import { Field, TextInput, TextArea, Select, SubmitButton, FormError } from "@/components/form";
import { KENYAN_COUNTIES } from "@/lib/constants";

type Course = { id: string; name: string; level: string; institutionId: string | null };
type StudentProfile = {
  fullName: string;
  courseId: string;
  yearOfStudy: number;
  county: string;
  skills: string[];
  bio: string | null;
  phone: string | null;
  cvFileUrl: string | null;
};

export function StudentProfileForm({ profile, courses, maxUploadSizeMb = 5 }: { profile: StudentProfile; courses: Course[]; maxUploadSizeMb?: number }) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateStudentProfileAction, undefined);
  const [cvState, cvFormAction] = useActionState<ActionState, FormData>(uploadCvAction, undefined);

  return (
    <div className="flex flex-col gap-8">
      <form action={formAction} className="flex flex-col gap-4" noValidate>
        <FormError message={state?.error} />
        {state?.success && (
          <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
            {state.success}
          </p>
        )}

        <Field label="Full name" htmlFor="fullName" errors={state?.fieldErrors?.fullName}>
          <TextInput id="fullName" name="fullName" type="text" required defaultValue={profile.fullName} />
        </Field>

        <Field label="Course" htmlFor="courseId" errors={state?.fieldErrors?.courseId}>
          <Select id="courseId" name="courseId" required defaultValue={profile.courseId}>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name} ({course.level})
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Year of study" htmlFor="yearOfStudy" errors={state?.fieldErrors?.yearOfStudy}>
          <TextInput
            id="yearOfStudy"
            name="yearOfStudy"
            type="number"
            min={1}
            max={8}
            required
            defaultValue={profile.yearOfStudy}
          />
        </Field>

        <Field label="County" htmlFor="county" errors={state?.fieldErrors?.county}>
          <Select id="county" name="county" required defaultValue={profile.county}>
            {KENYAN_COUNTIES.map((county) => (
              <option key={county} value={county}>
                {county}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Skills"
          htmlFor="skills"
          errors={state?.fieldErrors?.skills}
          hint="Comma-separated, e.g. JavaScript, Excel, Customer service"
        >
          <TextInput id="skills" name="skills" type="text" defaultValue={profile.skills.join(", ")} />
        </Field>

        <Field label="Bio" htmlFor="bio" errors={state?.fieldErrors?.bio}>
          <TextArea id="bio" name="bio" rows={3} defaultValue={profile.bio ?? ""} />
        </Field>

        <Field label="Phone (optional)" htmlFor="phone" errors={state?.fieldErrors?.phone}>
          <TextInput id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} placeholder="07XXXXXXXX" />
        </Field>

        <SubmitButton>Save profile</SubmitButton>
      </form>

      <div className="border-t border-gray-200 pt-6 dark:border-gray-800">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">CV / resume</h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          PDF, JPEG, or PNG, up to {maxUploadSizeMb}MB. Visible to your institution and companies you apply to.
        </p>
        {profile.cvFileUrl && (
          <a
            href={`/api/files/${profile.cvFileUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-medium text-emerald-600 dark:text-emerald-400"
          >
            View current CV
          </a>
        )}
        <form action={cvFormAction} className="mt-3 flex flex-col gap-3" noValidate>
          <FormError message={cvState?.error} />
          {cvState?.success && (
            <p className="text-sm text-green-700 dark:text-green-400">{cvState.success}</p>
          )}
          <input
            type="file"
            name="cv"
            accept="application/pdf,image/jpeg,image/png"
            required
            className="text-sm text-gray-700 dark:text-gray-300"
          />
          <SubmitButton pendingText="Uploading…">Upload</SubmitButton>
        </form>
      </div>
    </div>
  );
}
