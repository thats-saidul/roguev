// client/src/components/TrustStrip.jsx
import { useTrustItems } from "./trustItems";

export default function TrustStrip() {
  const items = useTrustItems();

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ id, icon: Icon, title, text }) => (
        <div
          key={id}
          className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-ink">
            <Icon size={20} />
          </span>
          <div>
            <p className="text-sm font-bold">{title}</p>
            <p className="text-xs text-gray-500">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
