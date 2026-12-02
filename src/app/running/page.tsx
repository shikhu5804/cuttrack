import { AppGate } from '@/components/layout/AppGate';
import { RunningTrackerView } from '@/components/running/RunningTrackerView';

export default function RunningPage() {
  return (
    <AppGate>
      <RunningTrackerView />
    </AppGate>
  );
}

