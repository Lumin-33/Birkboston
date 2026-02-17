// app/dashboard/meta-ads/page.tsx
import { MetaCampaigns } from '@/components/dashboard/meta-campaigns';

export const metadata = {
  title: 'Annonces Meta | Dashboard',
};

export default function MetaAdsPage() {
  return (
    <div className="p-6 max-w-6xl mx-auto">
      <MetaCampaigns />
    </div>
  );
}