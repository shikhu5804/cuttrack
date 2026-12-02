import { AppGate } from '@/components/layout/AppGate';
import { DashboardView } from '@/components/dashboard/DashboardView';

export default function HomePage() {
  return (
    <AppGate>
      <DashboardView />
    </AppGate>
  );
}
