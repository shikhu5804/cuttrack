import { AppGate } from '@/components/layout/AppGate';
import { SettingsView } from '@/components/settings/SettingsView';

export default function SettingsPage() {
  return (
    <AppGate>
      <SettingsView />
    </AppGate>
  );
}

