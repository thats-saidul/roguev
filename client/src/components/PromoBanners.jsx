// client/src/components/PromoBanners.jsx
import { Link } from "react-router-dom";

// Two big clickable images side by side on every screen size
export default function PromoBanners({ banners }) {
  if (banners.length === 0) return null;

  return (
    <section className="grid grid-cols-2 gap-2">
      {banners.map((b) => (
        <Link
          key={b.id}
          to={b.link}
          className="group block aspect-4/5 overflow-hidden bg-gray-100"
        >
          <img
            src={b.image}
            alt={b.alt}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>
      ))}
    </section>
  );
}
