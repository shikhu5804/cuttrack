import { connection, NextResponse } from 'next/server';
import { getActiveUsersCount } from '@/lib/server-stats';

export async function GET() {
  await connection();
  const count = getActiveUsersCount();

  return NextResponse.json(
    { count },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
