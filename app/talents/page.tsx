import PageHeader from "@/components/PageHeader";
import TalentExplorer from "@/components/TalentExplorer";
import { CATEGORY_NAMES, CITIES, TALENTS } from "@/lib/data";

export const metadata = { title: "Talents | Talent Pool" };

export default function TalentsPage({
  searchParams,
}: {
  searchParams: { status?: string; category?: string; city?: string; q?: string };
}) {
  return (
    <>
      <PageHeader title="Talents" intro="Search the whole pool, then filter by status, category, location, quality or skill status." />
      <TalentExplorer
        talents={TALENTS}
        categories={CATEGORY_NAMES}
        cities={CITIES}
        initial={{ status: searchParams.status, category: searchParams.category, city: searchParams.city, q: searchParams.q }}
      />
    </>
  );
}
