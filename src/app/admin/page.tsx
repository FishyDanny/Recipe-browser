import prisma from '@/lib/prisma';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAdminUser } from '@/lib/auth-utils';
import { BarChart3, Eye, MousePointerClick, Building2 } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

async function getSponsorStats() {
  const [totalImpressions, totalClicks, activeSponsors, sponsoredRecipes] =
    await Promise.all([
      prisma.sponsorImpression.count({ where: { type: 'view' } }),
      prisma.sponsorImpression.count({ where: { type: 'click' } }),
      prisma.sponsor.count(),
      prisma.recipe.count({ where: { isSponsored: true } }),
    ]);

  const recentImpressions = await prisma.sponsorImpression.findMany({
    take: 20,
    orderBy: { createdAt: 'desc' },
    include: {
      recipe: { select: { title: true, slug: true } },
      sponsor: { select: { name: true } },
    },
  });

  const sponsors = await prisma.sponsor.findMany({
    include: {
      _count: { select: { recipes: true, impressions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return {
    totalImpressions,
    totalClicks,
    activeSponsors,
    sponsoredRecipes,
    recentImpressions,
    sponsors,
  };
}

export default async function AdminDashboardPage() {
  // Anyone who is not an admin gets a plain 404, so the page's existence is not revealed.
  const admin = await getAdminUser();
  if (!admin) notFound();

  const stats = await getSponsorStats();
  const ctr = stats.totalImpressions > 0
    ? ((stats.totalClicks / stats.totalImpressions) * 100).toFixed(2)
    : '0.00';

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-stone-800">Admin Dashboard</h1>
            <p className="text-stone-500 text-sm">Sponsored recipe analytics and management</p>
          </div>
          <Link
            href="/"
            className="text-sm text-emerald-600 hover:underline"
          >
            Back to Home
          </Link>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <Eye size={20} className="text-stone-400 mb-2" />
            <div className="text-2xl font-black text-stone-800">{stats.totalImpressions.toLocaleString()}</div>
            <div className="text-xs text-stone-500">Total Impressions</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <MousePointerClick size={20} className="text-stone-400 mb-2" />
            <div className="text-2xl font-black text-stone-800">{stats.totalClicks.toLocaleString()}</div>
            <div className="text-xs text-stone-500">Total Clicks</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <BarChart3 size={20} className="text-stone-400 mb-2" />
            <div className="text-2xl font-black text-stone-800">{ctr}%</div>
            <div className="text-xs text-stone-500">CTR</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <Building2 size={20} className="text-stone-400 mb-2" />
            <div className="text-2xl font-black text-stone-800">{stats.activeSponsors}</div>
            <div className="text-xs text-stone-500">Active Sponsors</div>
          </div>
        </div>

        {/* Sponsors table */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 mb-8">
          <h2 className="text-lg font-bold text-stone-800 mb-4">Sponsors</h2>
          {stats.sponsors.length === 0 ? (
            <p className="text-stone-400 text-sm text-center py-8">No sponsors yet. Add sponsors via the database or API.</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100">
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Name</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Recipes</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Impressions</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Website</th>
                </tr>
              </thead>
              <tbody>
                {stats.sponsors.map((sponsor) => (
                  <tr key={sponsor.id} className="border-b border-stone-50">
                    <td className="py-3 text-sm font-medium text-stone-800">{sponsor.name}</td>
                    <td className="py-3 text-sm text-stone-600">{sponsor._count.recipes}</td>
                    <td className="py-3 text-sm text-stone-600">{sponsor._count.impressions}</td>
                    <td className="py-3 text-sm">
                      {sponsor.websiteUrl ? (
                        <a href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline">
                          Visit
                        </a>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent impressions */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6">
          <h2 className="text-lg font-bold text-stone-800 mb-4">Recent Impressions</h2>
          {stats.recentImpressions.length === 0 ? (
            <p className="text-stone-400 text-sm text-center py-8">No impressions tracked yet.</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100">
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Type</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Recipe</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Sponsor</th>
                  <th className="text-left py-2 text-xs font-semibold text-stone-500 uppercase">Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentImpressions.map((imp) => (
                  <tr key={imp.id} className="border-b border-stone-50">
                    <td className="py-3 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${imp.type === 'click' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                        {imp.type}
                      </span>
                    </td>
                    <td className="py-3 text-sm text-stone-700">{imp.recipe.title}</td>
                    <td className="py-3 text-sm text-stone-600">{imp.sponsor.name}</td>
                    <td className="py-3 text-sm text-stone-400">{new Date(imp.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}