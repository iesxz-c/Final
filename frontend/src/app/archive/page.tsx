import ArchiveClient from '@/components/ArchiveClient';
import { SectionTitle } from '@/components/ui';

export default function ArchivePage() {
  return (
    <div>
      <SectionTitle kicker="Archive" title="Preprocessed video records.">
        Browse the frozen inventory metadata. Upload controls catalogue files locally for demonstration —
        they never trigger inference or send media anywhere.
      </SectionTitle>
      <ArchiveClient />
    </div>
  );
}
