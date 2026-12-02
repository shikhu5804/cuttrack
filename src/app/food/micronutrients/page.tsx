import { AppGate } from '@/components/layout/AppGate';
import { MicronutrientView } from '@/components/food/MicronutrientView';

export default function MicronutrientsPage() {
  return (
    <AppGate>
      <MicronutrientView />
    </AppGate>
  );
}

