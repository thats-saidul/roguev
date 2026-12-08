// client/src/components/TrustTicker.jsx
import { useEffect, useState } from "react";
import { useTrustItems } from "./trustItems";

const INTERVAL_MS = 4000;

// Shows one trust message at a time and moves to the next every few seconds
export default function TrustTicker() {
  const items = useTrustItems();
  const [index, setIndex] = useState(0);

  // Timer is an external system; state changes only inside its callback
  useEffect(() => {
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [items.length]);

  const { icon: Icon, title, text } = items[index];

  return (
    <div
      key={index}
      className="flex min-w-0 items-center gap-2 motion-safe:animate-fade-in"
    >
      <Icon size={16} className="shrink-0 text-accent" />
      <p className="truncate">
        <span className="font-semibold text-ink">{title}</span>
        <span className="text-gray-500"> - {text}</span>
      </p>
    </div>
  );
}
