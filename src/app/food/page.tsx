import { AppGate } from '@/components/layout/AppGate';
import { FoodDiaryView } from '@/components/food/FoodDiaryView';

export default function FoodPage() {
  return (
    <AppGate>
      <FoodDiaryView />
    </AppGate>
  );
}

