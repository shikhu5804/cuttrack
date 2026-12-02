import { AppGate } from '@/components/layout/AppGate';
import { AIAssistantView } from '@/components/assistant/AIAssistantView';

export default function AssistantPage() {
  return (
    <AppGate>
      <AIAssistantView />
    </AppGate>
  );
}

