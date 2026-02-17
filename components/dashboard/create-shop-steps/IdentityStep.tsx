"use client";
import { Button } from "@/components/ui/button";

type FormState = {
  name: string;
  slug: string;
  template: string;
  colors: Record<string, string>;
  components: string[];
  payment_provider: string;
  templateObj: any;
};

export function IdentityStep({
  values,
  onChange,
  onNext,
}: {
  values: FormState;
  onChange: (v: Partial<FormState>) => void;
  onNext: () => void;
}) {
  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value;
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/--+/g, "-")
      .replace(/^-|-$/g, "");
    onChange({ name, slug });
  }
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (values.name && values.slug) onNext();
      }}
    >
      <div>
        <label className="block font-semibold mb-1">Nom de la boutique</label>
        <input
          className="border rounded px-3 py-2 w-full"
          value={values.name}
          onChange={handleNameChange}
          placeholder="ex: MyGoose France"
          required
        />
      </div>
      <div>
        <label className="block font-semibold mb-1">Slug (automatique)</label>
        <input
          className="border rounded px-3 py-2 w-full bg-gray-100"
          value={values.slug}
          readOnly
        />
      </div>
      <Button type="submit" className="w-full mt-4">
        Suivant
      </Button>
    </form>
  );
}
