"use client";

import { useState } from "react";
import Link from "next/link";
import { AVAILABILITY } from "@/lib/types";

interface Props {
  categories: Record<string, string[]>;
  cities: string[];
}

const SOURCES = ["External applicant", "Referral", "Former employee", "University", "Agency", "Diaspora"];

export default function NewTalentForm({ categories, cities }: Props) {
  const cats = Object.keys(categories);
  const [category, setCategory] = useState(cats[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next: Record<string, string> = {};
    if (!String(f.get("name") ?? "").trim()) next.name = "Enter the full name.";
    if (!/^\S+@\S+\.\S+$/.test(String(f.get("email") ?? ""))) next.email = "Enter a valid email address.";
    if (!String(f.get("phone") ?? "").trim()) next.phone = "Enter a phone number.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaved(String(f.get("name")));
    e.currentTarget.reset();
  }

  if (saved)
    return (
      <div role="status" className="rounded-lg border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold">{saved} added with status Sourced</h2>
        <p className="mt-1 text-sm text-muted">This form is not connected to a backend yet, so nothing is stored. Connect it to your API in components/NewTalentForm.tsx.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn btn-primary" onClick={() => setSaved(null)}>
            Add another talent
          </button>
          <Link href="/talents" className="btn btn-quiet">
            Back to talents
          </Link>
        </div>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Personal</legend>
        <Field label="Full name" name="name" error={errors.name} />
        <Field label="Email" name="email" type="email" error={errors.email} />
        <Field label="Phone" name="phone" error={errors.phone} />
        <Field label="Current job title" name="title" />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Category and location</legend>
        <label>
          <span className="mb-1 block text-sm">Category</span>
          <select className="field" name="category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm">Sub-category</span>
          <select className="field" name="sub">
            {categories[category].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm">City</span>
          <select className="field" name="city">
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" name="relocate" className="h-4 w-4 accent-[#0E6B5B]" /> Willing to relocate
        </label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Background</legend>
        <Field label="Years of experience" name="years" type="number" />
        <label>
          <span className="mb-1 block text-sm">Highest education</span>
          <select className="field" name="education">
            {["Diploma", "BSc", "MSc", "PhD"].map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm">Availability</span>
          <select className="field" name="availability">
            {AVAILABILITY.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-sm">Source</span>
          <select className="field" name="source">
            {SOURCES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm">Skills (comma separated, they start as Claimed)</span>
          <input className="field" name="skills" placeholder="SQL, Power BI, Python" />
        </label>
      </fieldset>

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary">
          Add talent
        </button>
        <Link href="/talents" className="btn btn-quiet">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", error }: { label: string; name: string; type?: string; error?: string }) {
  return (
    <label>
      <span className="mb-1 block text-sm">{label}</span>
      <input className="field" name={name} type={type} aria-invalid={!!error} aria-describedby={error ? `${name}-err` : undefined} />
      {error && (
        <span id={`${name}-err`} className="mt-1 block text-xs text-[#8A2A2A]">
          {error}
        </span>
      )}
    </label>
  );
}
