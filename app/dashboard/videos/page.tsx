//app/dashboard/videos/page.tsx
'use client';

import { useState, useEffect, useLayoutEffect, useRef, Fragment } from 'react';
import { useSupabaseClient, useSession } from '@supabase/auth-helpers-react';
import { Dialog, Transition } from '@headlessui/react';
import gsap from 'gsap';
import { VideoUploader } from '@/components/dashboard/VideoUploader';
import type { Video } from '@/types/video';

type Shop = {
  id: string;
  name: string;
};

export default function DashboardVideosPage() {
  const supabase = useSupabaseClient();
  const session = useSession();

  // === boutiques & sélection ===
  const [shops, setShops] = useState<Shop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>('');

  // === vidéos & chargement ===
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  // === drawer upload ===
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 1) fetch boutiques
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('shops')
        .select('id,name')
        .eq('is_active', true);
      if (error) {
        console.error('Erreur récupération boutiques', error);
      } else if (data && data.length) {
        setShops(data as Shop[]);
        setSelectedShopId(data[0].id); // première boutique par défaut
      }
    })();
  }, [supabase]);

  // 2) fetch vidéos quand selectedShopId change
  useEffect(() => {
    if (!selectedShopId) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('videos')
        .select('id,title,slug,storage_path,created_at')
        .eq('shop_id', selectedShopId)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Erreur récupération vidéos', error);
        setVideos([]);
      } else {
        setVideos(data as Video[]);
      }
      setLoading(false);
    })();
  }, [selectedShopId, supabase]);

  // 3) animation d’entrée GSAP avec fromTo + autoAlpha et useLayoutEffect
  useLayoutEffect(() => {
    if (!loading && containerRef.current) {
      gsap.fromTo(
        Array.from(containerRef.current.children),
        { autoAlpha: 0, y: 20 },
        { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08, ease: 'power3.out' }
      );
    }
  }, [loading, videos]);

  return (
    <>
      {/* Entête + sélecteur de shop */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6">
        <h1 className="text-2xl font-bold">Gestion des vidéos</h1>

        <div className="flex items-center gap-2">
          <label htmlFor="shop-select" className="font-medium">Boutique :</label>
          <select
            id="shop-select"
            value={selectedShopId}
            onChange={e => setSelectedShopId(e.target.value)}
            className="border rounded p-2"
          >
            {shops.map(shop => (
              <option key={shop.id} value={shop.id}>{shop.name}</option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setIsDrawerOpen(true)}
          className="ml-auto px-4 py-2 bg-green-600 text-white rounded hover:bg-green-500 transition"
        >
          + Ajouter une vidéo
        </button>
      </div>

      {/* Grille ou skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-200 animate-pulse rounded-lg" />
          ))}
        </div>
      ) : (
        <div ref={containerRef} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {videos.map(v => (
            <div
              key={v.id}
              className="video-card bg-white rounded-lg shadow p-4 flex flex-col"
            >
              <h3 className="font-semibold text-lg mb-2">{v.title}</h3>
              <p className="text-xs text-gray-500 mb-4">
                {new Date(v.created_at).toLocaleDateString()}
              </p>
              <button
                onClick={() =>
                  window.open(
                    supabase
                      .storage
                      .from('videos')
                      .getPublicUrl(v.storage_path)
                      .data.publicUrl,
                    '_blank'
                  )
                }
                className="mt-auto w-full px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-500 transition"
              >
                Voir la vidéo
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Drawer d’upload */}
      <Transition.Root show={isDrawerOpen} as={Fragment}>
        <Dialog as="div" className="fixed inset-0 z-50" onClose={setIsDrawerOpen}>
          <div className="absolute inset-0 overflow-hidden">
            {/* fond semi-transparent */}
            <Transition.Child
              as={Fragment}
              enter="ease-in-out duration-300"
              enterFrom="opacity-0" enterTo="opacity-50"
              leave="ease-in-out duration-200"
              leaveFrom="opacity-50" leaveTo="opacity-0"
            >
              <div className="fixed inset-0 bg-black/50" />
            </Transition.Child>

            {/* panneau */}
            <div className="fixed inset-y-0 right-0 flex max-w-full">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-300"
                enterFrom="translate-x-full" enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-200"
                leaveFrom="translate-x-0" leaveTo="translate-x-full"
              >
                <Dialog.Panel className="w-screen max-w-md bg-white shadow-xl p-6 overflow-y-auto">
                  <div className="flex items-center justify-between mb-6">
                    <Dialog.Title className="text-xl font-bold">
                      Uploader une vidéo
                    </Dialog.Title>
                    <button
                      onClick={() => setIsDrawerOpen(false)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      ✕
                    </button>
                  </div>

                  {/* on passe le shopId à VideoUploader */}
                  <VideoUploader
                    shops={shops}
                    onUploadSuccess={() => {
                      setIsDrawerOpen(false);
                      // re-fetch
                      setLoading(true);
                      supabase
                        .from('videos')
                        .select('id,title,slug,storage_path,created_at')
                        .eq('shop_id', selectedShopId)
                        .order('created_at', { ascending: false })
                        .then(({ data, error }) => {
                          if (error) console.error(error);
                          else setVideos(data as Video[]);
                          setLoading(false);
                        });
                    }}
                  />
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition.Root>
    </>
  );
}
