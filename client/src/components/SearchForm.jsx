// client/src/components/SearchForm.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Button, Input } from "./ui";

// Text box + button. Calls onSearch(text) on submit.
// Give it key={currentSearch} so it resets when the URL changes.
export default function SearchForm({ initial = "", placeholder, onSearch }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initial);

  return (
    <form
      className="flex flex-1 gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(value.trim());
      }}
    >
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
      />
      <Button type="submit">
        <Search size={16} />
        <span className="hidden sm:inline">{t("common.search")}</span>
      </Button>
    </form>
  );
}
