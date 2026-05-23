"use client";

import { EAST_AFRICAN_COUNTRIES, COUNTRY_LABEL, COUNTRY_CURRENCY } from "@/lib/countries";

interface CountrySelectProps {
  value: string;
  onChange: (value: string) => void;
  name?: string;
  id?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
}

export function CountrySelect({ value, onChange, name, id, required, placeholder = "Select country", className }: CountrySelectProps) {
  return (
    <select
      name={name}
      id={id}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={
        className ??
        "h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-ring"
      }
    >
      <option value="">{placeholder}</option>
      {EAST_AFRICAN_COUNTRIES.map((country) => (
        <option key={country} value={country}>
          {COUNTRY_LABEL[country]} ({COUNTRY_CURRENCY[country]})
        </option>
      ))}
    </select>
  );
}
