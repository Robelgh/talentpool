import NewTalentForm from "@/components/NewTalentForm";
import PageHeader from "@/components/PageHeader";
import { CATEGORIES, CITIES } from "@/lib/data";

export const metadata = { title: "Add talent | Talent Pool" };

export default function NewTalentPage() {
  const cats = Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [k, v.subs]));
  return (
    <>
      <PageHeader title="Add talent" intro="New talents start as Sourced. Skills start as Claimed until someone verifies them." />
      <div className="max-w-3xl">
        <NewTalentForm categories={cats} cities={CITIES} />
      </div>
    </>
  );
}
