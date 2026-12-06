import { requireMember } from "@/lib/members/dal";
import { updateProfile } from "@/lib/members/actions";
import { changePassword } from "@/lib/members/auth-actions";
import { MembershipBilling } from "@/components/members/MembershipBilling";
import { ActionForm, Submit } from "@/components/members/ActionForm";
import { Card, Field, TextArea } from "@/components/members/fields";
import { PhotoUpload } from "@/components/members/PhotoUpload";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const me = await requireMember();
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card eyebrow="Your business" title="How the room sees you" className="lg:col-span-2">
        <div className="mb-6 flex items-center gap-6">
          <PhotoUpload currentUrl={me.photo_url ?? null} />
          <div>
            <p className="font-bold text-navy">{me.name}</p>
            {me.business && <p className="text-sm text-navy/60">{me.business}</p>}
            <p className="mt-1 text-xs text-navy/40">Click the circle to upload a photo (max 5 MB)</p>
          </div>
        </div>
        <ActionForm action={updateProfile} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" name="name" defaultValue={me.name} required />
          <Field label="Business" name="business" defaultValue={me.business ?? ""} />
          <Field label="Industry" name="industry" defaultValue={me.industry ?? ""} placeholder="e.g. Commercial insurance" />
          <Field label="Phone" name="phone" type="tel" defaultValue={me.phone ?? ""} />
          <div className="sm:col-span-2"><Field label="Website" name="website" defaultValue={me.website ?? ""} placeholder="yourbusiness.com" /></div>
          <div className="sm:col-span-2"><TextArea label="About you" hint="(who you are first, what you do second)" name="bio" defaultValue={me.bio ?? ""} /></div>
          <div className="sm:col-span-2"><TextArea label="A great referral for me is…" name="ideal_referral" defaultValue={me.ideal_referral ?? ""} /></div>
          <div className="sm:col-span-2"><Submit>Save profile</Submit></div>
        </ActionForm>
      </Card>

      <div className="space-y-6">
        <MembershipBilling me={me} />
        <Card eyebrow="Security" title="Change password">
          <ActionForm action={changePassword} className="space-y-4" resetOnSuccess>
            <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
            <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required />
            <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
            <Submit variant="navy">Change password</Submit>
          </ActionForm>
          <p className="mt-4 text-sm text-navy/55">Signed in as {me.email}</p>
        </Card>
      </div>
    </div>
  );
}
