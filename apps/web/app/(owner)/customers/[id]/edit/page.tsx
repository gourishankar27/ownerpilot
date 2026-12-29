import { CustomerForm } from "@/components/owner/customer-form";
import { requireCustomer, requireProfile } from "@/lib/owner/server";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const customer = await requireCustomer((await params).id);
  return <CustomerForm customer={customer} profile={profile} />;
}
