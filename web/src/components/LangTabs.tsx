import clsx from "clsx";
import { LANGUAGE_NAMES, type Lang } from "../../../shared/constants";

export function LangTabs({
  languages,
  value,
  onChange,
}: {
  languages: Lang[];
  value: Lang;
  onChange: (l: Lang) => void;
}) {
  if (languages.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1 text-sm">
      {languages.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(l)}
          className={clsx(
            "rounded-md px-3 py-1",
            l === value ? "bg-white font-medium shadow-sm" : "text-gray-600",
          )}
        >
          {LANGUAGE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
