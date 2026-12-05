import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { RecaptchaForm, RecaptchaSubmit } from "@/components/members/RecaptchaForm";
import { Field, Select } from "@/components/members/fields";
import { signup } from "@/lib/members/auth-actions";
import { chapters } from "@/data/chapters";

export const metadata: Metadata = { title: "Create Your Member Account", robots: { index: false } };

export default function SignupPage() {
  return (
    <Container width="narrow" className="py-16 sm:py-24">
      <div className="mx-auto max-w-md">
        <p className="text-eyebrow font-bold uppercase tracking-[0.2em] text-blue">Members</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">Create your account</h1>
        <p className="mt-3 text-navy/70">
          For BusinessGPS members. BusinessGPS is by approval. Create your login here; a chapter leader reviews every new account before it opens.
        </p>
        <RecaptchaForm action={signup} className="mt-8 space-y-4" resetOnSuccess>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="first_name" autoComplete="given-name" required />
            <Field label="Last name" name="last_name" autoComplete="family-name" required />
          </div>
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Business" hint="(optional)" name="business" autoComplete="organization" />
          <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
          <Select label="Your chapter" name="chapter" required defaultValue="">
            <option value="" disabled>Pick your chapter</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <Field label="Create a password" hint="(8+ characters)" name="password" type="password" autoComplete="new-password" minLength={8} required />
          <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
          <RecaptchaSubmit className="w-full">Create account</RecaptchaSubmit>
        </RecaptchaForm>
        <p className="mt-6 text-sm text-navy/70">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-blue underline-offset-4 hover:underline">Sign in</Link>
        </p>
      </div>
    </Container>
  );
}
