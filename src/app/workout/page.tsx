import { AppGate } from '@/components/layout/AppGate';
import { WorkoutTrackerView } from '@/components/workout/WorkoutTrackerView';

export default function WorkoutPage() {
  return (
    <AppGate>
      <WorkoutTrackerView />
    </AppGate>
  );
}

