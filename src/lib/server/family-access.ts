import prisma from '@/lib/prisma';
import { canUseFamilyFeature, planForSubscription, type FamilyFeature } from '@/lib/plans';
import { NextResponse } from 'next/server';

/** Whether a signed-in cook may use a Family feature, through the one plan gate in plans.ts. */
export async function canUseFeature(userId: string, feature: FamilyFeature): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { subscriptionStatus: true } });
  if (!user) return false;
  return canUseFamilyFeature(planForSubscription(user.subscriptionStatus), feature);
}

export function familyPlanRequiredResponse(): NextResponse {
  return NextResponse.json({ error: 'The meal plan and shopping list are part of the Family plan.' }, { status: 403 });
}
