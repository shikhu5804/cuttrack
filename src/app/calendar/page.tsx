import { AppGate } from '@/components/layout/AppGate';
import { CalendarView } from '@/components/calendar/CalendarView';

export default function CalendarPage() {
  return (
    <AppGate>
      <CalendarView />
    </AppGate>
  );
}

