import Link from 'next/link';
import { getSession } from '@/lib/auth-utils';
import { UserRound } from 'lucide-react';
import { Avatar } from './Avatar';

/** The "Me" tab in the mobile bottom bar: the signed-in cook's initials, or a log-in link. */
export async function MobileMeLink() {
  const session = await getSession();
  const user = session?.user;

  return (
    <Link
      href={user ? '/profile' : '/login'}
      className="flex flex-col items-center gap-1 text-stone-600 hover:text-tomato-700 transition-colors py-2 px-1 min-h-[44px] min-w-[44px] justify-center rounded-lg"
    >
      {user ? <Avatar name={user.name} image={user.image} size={24} /> : <UserRound size={24} aria-hidden="true" />}
      <span className="text-xs font-medium">{user ? 'Me' : 'Log in'}</span>
    </Link>
  );
}
