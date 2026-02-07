import { getSession } from '@/lib/auth-utils';
import { redirect } from 'next/navigation';
import CreateRecipeForm from './CreateRecipeForm';

export default async function CreateRecipePage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return <CreateRecipeForm />;
}
