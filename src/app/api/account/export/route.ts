import { getSession } from '@/lib/auth-utils';
import { buildAccountExport, exportFileName } from '@/lib/server/account';
import { NextResponse } from 'next/server';

/** Downloads everything the signed-in cook has put into RecipeBrowser, as JSON. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Log in to download your data.' }, { status: 401 });

  try {
    const data = await buildAccountExport(session.user.id);
    if (!data) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${exportFileName()}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Account export failed:', error);
    return NextResponse.json({ error: 'Something went wrong preparing your data. Try again.' }, { status: 500 });
  }
}
