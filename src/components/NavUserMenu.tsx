import { getSession } from '@/lib/auth-utils'
import { UserMenu } from './UserMenu'

export async function NavUserMenu() {
  const session = await getSession()
  return <UserMenu user={session?.user} />
}
