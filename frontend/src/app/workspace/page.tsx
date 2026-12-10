import Workspace from '@/components/Workspace';
import { SectionTitle } from '@/components/ui';

export default function WorkspacePage() {
  return (
    <div>
      <SectionTitle kicker="Investigation Workspace" title="Ask, retrieve, cite.">
        Questions are answered only from retrieved evidence records. The browser never sees an API key;
        live generation, when enabled on the server, must cite IDs supplied by retrieval or it is rejected.
      </SectionTitle>
      <Workspace />
    </div>
  );
}
