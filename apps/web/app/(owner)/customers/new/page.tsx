import { CustomerForm } from "@/components/owner/customer-form";
import { requireProfile } from "@/lib/owner/server";

export default async function NewCustomerPage() {
  return <CustomerForm profile={await requireProfile()} />;
}
