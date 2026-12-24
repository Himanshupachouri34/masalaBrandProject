import type { ContentPage } from "@/generated/prisma/client";
import { saveContentPage } from "../actions";
import { Fieldset, SelectField, SubmitButton, TextArea, TextField } from "./fields";

export function ContentForm({ page }: { page?: ContentPage }) {
  return (
    <form action={saveContentPage} className="flex flex-col gap-6">
      {page ? <input type="hidden" name="id" value={page.id} /> : null}
      <Fieldset legend="Page">
        <TextField name="titleEn" label="Title (English)" defaultValue={page?.titleEn} required lang="en" />
        <TextField name="titleHi" label="Title (Hindi)" defaultValue={page?.titleHi} required lang="hi" />
        <TextField
          name="slug"
          label="Web address name"
          defaultValue={page?.slug}
          required
          hint="Lowercase letters, numbers and dashes, like our-story"
        />
        <SelectField
          name="status"
          label="Status"
          defaultValue={page?.status ?? "DRAFT"}
          options={[
            { value: "DRAFT", label: "Draft" },
            { value: "PUBLISHED", label: "Published" },
          ]}
        />
        <TextArea name="bodyEn" label="Text (English)" defaultValue={page?.bodyEn} rows={10} lang="en" />
        <TextArea name="bodyHi" label="Text (Hindi)" defaultValue={page?.bodyHi} rows={10} lang="hi" />
      </Fieldset>
      <SubmitButton>{page ? "Save page" : "Add page"}</SubmitButton>
    </form>
  );
}
