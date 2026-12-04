import { connection } from 'next/server';
import { AppGate } from '@/components/layout/AppGate';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { getActiveUsersCount } from '@/lib/server-stats';

export const instant = false;

export default async function HomePage() {
  await connection();
  const initialActiveUsers = getActiveUsersCount();

  return (
    <AppGate initialActiveUsers={initialActiveUsers}>
      <DashboardView />
    </AppGate>
  );
}
