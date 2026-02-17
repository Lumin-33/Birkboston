export const revalidate = 0;        // SSR sans cache
export const dynamic = 'force-dynamic';


export default function LoadingProductPage() {
  return (
    <div className="max-w-7xl mx-auto w-full px-3 sm:px-4 lg:px-6 py-6">
      <div className="animate-pulse">
        <div className="h-6 w-1/3 mb-4 bg-neutral-200 rounded" />
        <div className="h-[320px] w-full bg-neutral-200 rounded-2xl" />
        <div className="mt-4 h-4 w-2/3 bg-neutral-200 rounded" />
        <div className="mt-2 h-4 w-1/2 bg-neutral-200 rounded" />
      </div>
    </div>
  );
}
