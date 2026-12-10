import ReplayRoom from '@/components/ReplayRoom';
import { SectionTitle } from '@/components/ui';

export default function InvestigationPage() {
  return (
    <div>
      <SectionTitle kicker="Agentic Investigation Room" title="Four agents, one evidence trail.">
        This room replays frozen execution traces from the paired experiment. Watch each stage hand
        evidence to the next — then notice what a valid-looking plan still needs to be useful.
      </SectionTitle>
      <ReplayRoom />
    </div>
  );
}
