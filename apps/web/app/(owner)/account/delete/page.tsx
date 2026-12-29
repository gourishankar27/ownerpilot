import { Screen } from "@/components/owner/screen";
import { DeleteAccountForm } from "@/components/password-forms";
import { requireProfile } from "@/lib/owner/server";

export default async function DeleteAccountPage() {
  const profile = await requireProfile();
  return (
    <Screen
      back="/more"
      label={profile.businessName}
      text="This cannot be undone."
      title="Delete your account"
      trade={profile.trade}
    >
      <div className="op-card flex flex-col gap-2">
        <p className="font-bold">All of this is deleted right away:</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>your sign-in and your business details</li>
          <li>every job, product, quote and invoice</li>
          <li>your customers’ names, emails and phone numbers</li>
          <li>payments and profit you marked</li>
        </ul>
        <p>
          Need your invoices for taxes? Share or download them first. Quotes and
          invoices you already sent stay with your customers.
        </p>
      </div>
      <DeleteAccountForm />
    </Screen>
  );
}
