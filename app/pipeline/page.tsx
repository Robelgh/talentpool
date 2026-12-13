import Kanban from "@/components/Kanban";
import PageHeader from "@/components/PageHeader";
import { TALENTS } from "@/lib/data";

export const metadata = { title: "Pipeline | Talent Pool" };

export default function PipelinePage() {
  return (
    <>
      <PageHeader
        title="Pipeline"
        intro="Drag a talent to the next stage. Ready to Hire needs a quality score of 70 or more and at least one verified skill. Moves backward, on hold or rejected need a reason."
      />
      <Kanban initial={TALENTS} />
    </>
  );
}
