import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Field } from "@/components/members/fields";
import { login } from "@/lib/members/auth-actions";

export const metadata: Metadata = { title: "Member Sign In", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/members" } = await searchParams;
  return (
    <Container width="narrow" className="py-16 sm:py-24">
      <div className="mx-auto max-w-md">
        <p className="text-eyebrow font-bold uppercase tracking-[0.2em] text-blue">Members</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">Sign in</h1>
        <p className="mt-3 text-navy/70">Your chapter, your materials, your referrals.</p>
        <ActionForm action={login} className="mt-8 space-y-4">
          <input type="hidden" name="next" value={next} />
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
          <Submit className="w-full">Sign in</Submit>
        </ActionForm>
        <p className="mt-6 text-sm text-navy/70">
          New member?{" "}
          <Link href="/signup" className="font-bold text-blue underline-offset-4 hover:underline">
            Create your account
          </Link>
        </p>
        <p className="mt-2 text-sm text-navy/60">Forgot your password? Ask your Chapter Lead to reset it.</p>
      </div>
    </Container>
  );
}
