import OrchestrationBrain from '@/components/OrchestrationBrain';
import { SectionTitle } from '@/components/ui';

export default function OrchestrationPage() {
  return (
    <div>
      <SectionTitle kicker="Agentic Orchestration" title="One case memory. Four specialists. Firing synapses.">
        The brain at the centre is the frozen 155-video evidence store. Each agent lights up only when the
        replay reaches it — watch evidence packets travel from planning, through retrieval and correlation,
        to a verified report.
      </SectionTitle>
      <OrchestrationBrain />
    </div>
  );
}
