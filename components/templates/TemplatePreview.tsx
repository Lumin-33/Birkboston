// components/templates/TemplatePreview.tsx
import {
  forwardRef,
  useRef,
  useEffect,
  useState,
  useId,
  type Ref,
  type CSSProperties,
} from "react";
import gsap from "gsap";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

/** Merge plusieurs refs (callback ou objet) vers une seule cible DOM */
function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (value: T) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(value);
      } else {
        try {
          (ref as any).current = value;
        } catch {
          /* no-op */
        }
      }
    }
  };
}

type TemplatePreviewProps = {
  template: any;
  selected?: boolean;
  onSelect?: (slug: string) => void;
  editable?: boolean;
  onEdit?: (params: Partial<any>) => void;
  className?: string;
  style?: CSSProperties;
};

const TemplatePreview = forwardRef<HTMLDivElement, TemplatePreviewProps>(
  (
    { template, selected, onSelect, editable = false, onEdit, className, style },
    ref
  ) => {
    const cardRef = useRef<HTMLDivElement>(null);

    // Animation GSAP à l'apparition
    useEffect(() => {
      if (!cardRef.current) return;
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.96 },
        { opacity: 1, scale: 1, duration: 0.55, ease: "power2.out" }
      );
    }, []);

    // Mode édition
    const [editing, setEditing] = useState(false);
    const [localName, setLocalName] = useState(template?.name ?? "");
    const [localDesc, setLocalDesc] = useState(template?.description ?? "");
    const nameId = useId();
    const descId = useId();

    function handleSave() {
      setEditing(false);
      onEdit?.({ name: localName, description: localDesc });
    }

    const previewSrc: string =
      template?.preview || "/images/template-placeholder.png";

    // Couleurs par défaut (tolère string JSON ou objet)
    let defaultColors: Record<string, string> = {};
    const raw = template?.default_colors;
    if (raw) {
      if (typeof raw === "string") {
        try {
          defaultColors = JSON.parse(raw);
        } catch {
          defaultColors = {};
        }
      } else {
        defaultColors = raw as Record<string, string>;
      }
    }

    return (
      <div
        ref={mergeRefs(cardRef, ref)}
        className={cn(
          "relative group border rounded-2xl p-3 sm:p-4 shadow transition-all bg-white",
          selected
            ? "border-[#13C49B] ring-2 ring-[#13C49B] scale-[1.01]"
            : "border-gray-200 hover:shadow-lg hover:border-[#13C49B]/60",
          className
        )}
        style={style}
        tabIndex={0}
        onClick={() => onSelect?.(template.slug)}
        role="button"
        aria-pressed={!!selected}
        aria-label={`Sélectionner le template ${template?.name ?? ""}`}
      >
        {/* Media responsive */}
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-xl mb-3 bg-neutral-50",
            "aspect-[4/3] xs:aspect-[16/10] sm:aspect-video lg:aspect-[21/9]"
          )}
        >
          <img
            src={previewSrc}
            alt={template?.name ?? "Template"}
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
            loading="lazy"
          />
        </div>

        {editing ? (
          <div>
            <label htmlFor={nameId} className="sr-only">
              Nom du template
            </label>
            <input
              id={nameId}
              className="border rounded px-2 py-1 w-full mb-2 text-sm"
              value={localName}
              onChange={(e) => setLocalName(e.target.value)}
              placeholder="Nom du template"
              title="Nom du template"
            />

            <label htmlFor={descId} className="sr-only">
              Description du template
            </label>
            <textarea
              id={descId}
              className="border rounded px-2 py-1 w-full text-sm"
              value={localDesc}
              onChange={(e) => setLocalDesc(e.target.value)}
              rows={3}
              placeholder="Description du template"
              title="Description du template"
            />

            <div className="flex gap-2 mt-2">
              <button
                onClick={handleSave}
                className="bg-[#13C49B] text-white px-3 py-1 rounded text-sm"
              >
                Sauver
              </button>
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-1 border rounded text-sm"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="font-semibold text-sm sm:text-base flex items-center gap-1">
              {template?.name}
              {editable && (
                <button
                  type="button"
                  className="ml-2 text-gray-400 hover:text-[#13C49B] p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(true);
                  }}
                  aria-label="Éditer ce template"
                >
                  <Pencil size={16} />
                </button>
              )}
            </div>

            {template?.description && (
              <div className="text-[11px] sm:text-xs text-gray-500">
                {template.description}
              </div>
            )}

            {/* Pastilles couleurs */}
            {!!Object.keys(defaultColors).length && (
              <div className="flex flex-wrap gap-2 mt-2">
                {Object.entries(defaultColors).map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-block w-5 h-5 sm:w-6 sm:h-6 rounded-full border"
                    style={{ background: v }}
                    title={k}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {selected && (
          <div className="absolute top-2 right-2 bg-[#13C49B] text-white text-[10px] sm:text-xs px-2 py-1 rounded shadow">
            Sélectionné
          </div>
        )}
      </div>
    );
  }
);

TemplatePreview.displayName = "TemplatePreview";
export default TemplatePreview;
