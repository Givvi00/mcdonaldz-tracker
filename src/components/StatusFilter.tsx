import { useEffect, useRef, useState } from "react";
import type { McDonald } from "@shared/types";
import { Icon } from "@/components/ui/Icon";
import { isNewlyAdded } from "@/utils/catalog";

/** null: all. true: visited (verified or not). false: still to visit. 'verified': visited and verified. 'new': opened recently (isNewlyAdded) */
export type StatusValue = boolean | "verified" | "new" | null;

/** Whether a restaurant (through its visit, if any, and itself for 'new') passes the filter */
export function matchesStatus(
  value: StatusValue,
  visit: { verified?: boolean } | undefined,
  mc?: McDonald,
): boolean {
  if (value === null) return true;
  if (value === "verified") return !!visit?.verified;
  if (value === "new") return !!mc && isNewlyAdded(mc);
  return value === !!visit;
}

const OPTIONS: Array<{
  value: StatusValue;
  label: string;
  dot: string;
  active: string;
}> = [
  {
    value: null,
    label: "Tutti",
    dot: "bg-gray-400",
    active: "bg-gray-800 dark:bg-gray-600 text-white",
  },
  {
    value: false,
    label: "Da visitare",
    dot: "bg-mc-red",
    active: "bg-mc-red text-white",
  },
  {
    value: true,
    label: "Visitati",
    dot: "bg-green-500",
    active: "bg-green-600 text-white",
  },
  {
    value: "verified",
    label: "Verificati",
    dot: "bg-blue-500",
    active: "bg-blue-600 text-white",
  },
  {
    value: "new",
    label: "Nuovi",
    dot: "bg-mc-yellow",
    active: "bg-mc-yellow text-gray-900",
  },
];

interface Props {
  value: StatusValue;
  onChange: (value: StatusValue) => void;
  className?: string;
  /** Adds the "Nuovi" option (only where it is meaningful: the Lista for now) */
  includeNew?: boolean;
}

/** Tutti / Da visitare / Visitati / Verificati(/ Nuovi), each with its own colour (grey / red / green / blue / yellow).
 * With 5 options (includeNew) they no longer fit stretched on a narrow phone: scroll sideways instead, as in Lista.html. */
export function StatusFilter({
  value,
  onChange,
  className = "",
  includeNew = false,
}: Props) {
  const shown = includeNew ? OPTIONS : OPTIONS.filter((o) => o.value !== "new");
  const scroller = useRef<HTMLDivElement>(null);
  /** Whether there is more to scroll to on each side: the edge fades (and shows an arrow) only where there is */
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const el = scroller.current;
    if (!includeNew || !el) return;
    const update = () =>
      setMore({
        left: el.scrollLeft > 4,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [includeNew]);

  const fade = `linear-gradient(to right, ${more.left ? "transparent, #000 56px" : "#000, #000"}, ${more.right ? "#000 calc(100% - 56px), transparent" : "#000, #000"})`;
  return (
    <div
      className={`relative rounded-2xl bg-gray-100 dark:bg-gray-800 ${className}`}
    >
      <div
        ref={scroller}
        className={`flex gap-0.5 p-1 ${includeNew ? "overflow-x-auto [scrollbar-width:none]" : ""}`}
        style={
          includeNew ? { maskImage: fade, WebkitMaskImage: fade } : undefined
        }
      >
        {shown.map(({ value: optionValue, label, dot, active }) => {
          const selected = value === optionValue;
          return (
            <button
              key={label}
              onClick={() => onChange(optionValue)}
              className={`${includeNew ? "flex-none" : "flex-1 min-w-0"} flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[0.8rem] font-semibold whitespace-nowrap transition-all ${
                selected
                  ? `${active} shadow-sm`
                  : "text-gray-500 dark:text-gray-400"
              }`}
            >
              <span
                className={`w-2 h-2 flex-shrink-0 rounded-full ${selected ? "bg-white" : dot}`}
              />
              {label}
            </button>
          );
        })}
      </div>
      {more.left && (
        <Icon
          name="chevronLeft"
          size={18}
          className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-700 dark:text-gray-100"
        />
      )}
      {more.right && (
        <Icon
          name="chevronRight"
          size={18}
          className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-700 dark:text-gray-100"
        />
      )}
    </div>
  );
}
