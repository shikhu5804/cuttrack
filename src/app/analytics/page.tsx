import { AppGate } from '@/components/layout/AppGate';
import { AnalyticsView } from '@/components/analytics/AnalyticsView';

export default function AnalyticsPage() {
  return (
    <AppGate>
      <AnalyticsView />
    </AppGate>
  );
}

