"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Roteiro", emoji: "🗺️" },
  { href: "/mala", label: "Mala", emoji: "🧳" },
  { href: "/ajustes", label: "Ajustes", emoji: "⚙️" }
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 border-t border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur pb-[env(safe-area-inset-bottom)] z-40"
    >
      <ul className="max-w-2xl mx-auto grid grid-cols-3">
        {tabs.map((t) => {
          const active = t.href === "/"
            ? path === "/" || path.startsWith("/dia")
            : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center py-2 text-xs font-medium min-h-[56px] ${
                  active ? "text-brand-600" : "text-neutral-500"
                }`}
              >
                <span className="text-xl leading-none" aria-hidden>{t.emoji}</span>
                <span className="mt-1">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
