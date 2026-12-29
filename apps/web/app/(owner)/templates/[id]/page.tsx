import { DeleteButton } from "@/components/owner/delete-button";
import { TemplateForm } from "@/components/owner/template-form";
import { requireProfile, requireTemplate } from "@/lib/owner/server";

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await requireProfile();
  const template = await requireTemplate((await params).id);
  return (
    <TemplateForm
      back="/templates"
      id={template.id}
      profile={profile}
      start={template}
    >
      <DeleteButton
        next="/templates"
        path={`/templates/${template.id}`}
        question="Delete this ready-made job? Jobs you started from it stay."
        what="ready-made job"
      />
    </TemplateForm>
  );
}
