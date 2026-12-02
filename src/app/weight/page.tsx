import { AppGate } from '@/components/layout/AppGate';
import { WeightTrackerView } from '@/components/weight/WeightTrackerView';

export default function WeightPage() {
  return (
    <AppGate>
      <WeightTrackerView />
    </AppGate>
  );
}

