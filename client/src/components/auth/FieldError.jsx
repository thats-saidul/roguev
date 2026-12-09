// client/src/components/auth/FieldError.jsx
// Red message under a form field
export default function FieldError({ text }) {
  if (!text) return null;
  return <p className="mt-1 text-sm text-red-600">{text}</p>;
}
