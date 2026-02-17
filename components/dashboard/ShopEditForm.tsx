'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import type { Shop } from '@/app/dashboard/shops/[slug]/edit/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Smartphone, Tablet, Monitor } from 'lucide-react';
import PreviewFrame from './PreviewFrame';

type Props = {
  shop: Shop;
  isOpen: boolean;
  onClose: () => void;
};

const PAYMENT_PROVIDERS = ['stripe', 'paypal', 'sogecommerce', 'manual'] as const;
const DEFAULT_LOCALE = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'fr';
type ScreenMode = 'mobile' | 'tablet' | 'desktop';

// Composants disponibles selon template
const AVAILABLE_COMPONENTS: Record<string, string[]> = {
  default: ['hero', 'grid', 'footer'],
  minimal: ['hero', 'grid', 'footer'],
  luxury: ['hero', 'carousel', 'grid', 'testimonials', 'footer'],
  editorial: ['hero', 'articles', 'footer'],
  birkboston: ['homepage', 'productPage', 'reviews', 'shippingTracker', 'billingPage', 'faQPage', 'termsShopPage', 'legalMentionPage', 'ContactPageSolena'],
  solena: ['homepage', 'productPage', 'reviews', 'shippingTracker', 'billingPage', 'faQPage', 'termsShopPage', 'legalMentionPage', 'ContactPageSolena'],
  ticketmaster: ['tmNavbar', 'tmFooter', 'eventList'],
};

export default function ShopEditForm({ shop, isOpen, onClose }: Props) {
  const [name, setName] = useState(shop.name);
  const [customDomain, setCustomDomain] = useState(shop.custom_domain ?? '');
  const [paymentProvider, setPaymentProvider] = useState<string>(shop.payment_provider ?? 'stripe');
  const [primaryColor, setPrimaryColor] = useState(shop.theme_config?.primaryColor ?? '#000000');
  const [secondaryColor, setSecondaryColor] = useState(shop.theme_config?.secondaryColor ?? '#ffffff');
  const [textColor, setTextColor] = useState(shop.theme_config?.textColor ?? '#ffffff');
  const [accentColor, setAccentColor] = useState(shop.theme_config?.accentColor ?? '#d4af37');
  const [components, setComponents] = useState<string[]>(
    Array.isArray(shop.theme_config?.components) ? shop.theme_config.components : []
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [screenMode, setScreenMode] = useState<ScreenMode>('mobile');

  const template = (shop.template ?? shop.theme_config?.template ?? 'default').toLowerCase();
  const availableComponents = AVAILABLE_COMPONENTS[template] || AVAILABLE_COMPONENTS.default;

  useEffect(() => {
    setName(shop.name);
    setCustomDomain(shop.custom_domain ?? '');
    setPaymentProvider(shop.payment_provider ?? 'stripe');
    setPrimaryColor(shop.theme_config?.primaryColor ?? '#000000');
    setSecondaryColor(shop.theme_config?.secondaryColor ?? '#ffffff');
    setTextColor(shop.theme_config?.textColor ?? '#ffffff');
    setAccentColor(shop.theme_config?.accentColor ?? '#d4af37');
    setComponents(Array.isArray(shop.theme_config?.components) ? shop.theme_config.components : []);
  }, [shop]);

  const previewGradient = useMemo(
    () => `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
    [primaryColor, secondaryColor]
  );

  const previewSrc = useMemo(
    () => `/dashboard/preview/${shop.slug}/?primary=${encodeURIComponent(primaryColor)}&secondary=${encodeURIComponent(secondaryColor)}&textColor=${encodeURIComponent(textColor)}&accentColor=${encodeURIComponent(accentColor)}`,
    [primaryColor, secondaryColor, textColor, accentColor, shop.slug]
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus(null);

    try {
      const payload = {
        name: name.trim(),
        custom_domain: customDomain.trim(),
        payment_provider: paymentProvider,
        theme_config: {
          ...shop.theme_config,
          primaryColor,
          secondaryColor,
          textColor,
          accentColor,
          components,
        },
        settings: shop.settings,
        // Notes are kept client-side only for now
      };

      await fetch(`/api/shops/${shop.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      setStatus('Modifications enregistrées.');
    } catch (error) {
      console.error('Failed to save shop', error);
      setStatus("Une erreur s'est produite lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  const toggleComponent = (component: string) => {
    setComponents((prev) =>
      prev.includes(component)
        ? prev.filter((c) => c !== component)
        : [...prev, component]
    );
  };

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-40" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30" />
        </Transition.Child>

        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-1 scale-95"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 translate-y-1 scale-95"
            >
              <Dialog.Panel className="w-full max-w-6xl h-screen max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-xl flex flex-col">
                <div className="flex items-center justify-between border-b px-6 py-4">
                  <div>
                    <Dialog.Title className="text-xl font-semibold text-gray-900">Éditer la boutique</Dialog.Title>
                    <p className="text-sm text-gray-600">{shop.slug}</p>
                  </div>
                  <Button variant="ghost" onClick={onClose}>
                    Fermer
                  </Button>
                </div>

                <form onSubmit={handleSubmit} className="grid gap-6 px-6 py-5 lg:grid-cols-[1fr,1fr] flex-1 overflow-y-auto">
                  <div className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nom</Label>
                        <Input
                          id="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Nom de la boutique"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="custom-domain">Domaine personnalisé</Label>
                        <Input
                          id="custom-domain"
                          value={customDomain}
                          onChange={(e) => setCustomDomain(e.target.value)}
                          placeholder="ex: boutique.exemple.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Fournisseur de paiement</Label>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {PAYMENT_PROVIDERS.map((provider) => (
                          <label
                            key={provider}
                            className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium ${
                              paymentProvider === provider ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200'
                            }`}
                          >
                            <span className="capitalize">{provider}</span>
                            <input
                              type="radio"
                              name="paymentProvider"
                              value={provider}
                              checked={paymentProvider === provider}
                              onChange={() => setPaymentProvider(provider)}
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Composants actifs (Template: {template})</Label>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {availableComponents.map((component) => (
                          <label
                            key={component}
                            className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium ${
                              components.includes(component) ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200'
                            }`}
                          >
                            <span className="capitalize">{component}</span>
                            <input
                              type="checkbox"
                              checked={components.includes(component)}
                              onChange={() => toggleComponent(component)}
                              className="rounded"
                              aria-label={`Activer/Désactiver ${component}`}
                            />
                          </label>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500">
                        {components.length} composant{components.length > 1 ? 's' : ''} activé{components.length > 1 ? 's' : ''}
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="primary-color">Couleur primaire</Label>
                        <div className="flex items-center gap-3">
                          <input
                            id="primary-color"
                            type="color"
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            className="h-10 w-14 cursor-pointer rounded border"
                          />
                          <Input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="secondary-color">Couleur secondaire</Label>
                        <div className="flex items-center gap-3">
                          <input
                            id="secondary-color"
                            type="color"
                            value={secondaryColor}
                            onChange={(e) => setSecondaryColor(e.target.value)}
                            className="h-10 w-14 cursor-pointer rounded border"
                          />
                          <Input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="text-color">Couleur du texte</Label>
                        <div className="flex items-center gap-3">
                          <input
                            id="text-color"
                            type="color"
                            value={textColor}
                            onChange={(e) => setTextColor(e.target.value)}
                            className="h-10 w-14 cursor-pointer rounded border"
                          />
                          <Input value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="accent-color">Couleur d'accent</Label>
                        <div className="flex items-center gap-3">
                          <input
                            id="accent-color"
                            type="color"
                            value={accentColor}
                            onChange={(e) => setAccentColor(e.target.value)}
                            className="h-10 w-14 cursor-pointer rounded border"
                          />
                          <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes (optionnel)</Label>
                      <Textarea
                        id="notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Notes internes (non sauvegardées côté serveur)."
                      />
                    </div>

                    <div className="rounded-xl border bg-gray-50 p-4">
                      <p className="text-sm text-gray-600 mb-3">Aperçu rapide du thème</p>
                      <div
                        className="h-32 w-full rounded-lg border p-4 flex flex-col justify-between"
                        style={{ backgroundImage: previewGradient }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold" style={{ color: textColor }}>Titre exemple</span>
                          <span className="text-sm" style={{ color: accentColor }}>★ Accent</span>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs" style={{ color: textColor }}>Texte principal du template</p>
                          <div className="h-1 w-20 rounded" style={{ backgroundColor: accentColor }} />
                        </div>
                      </div>
                    </div>

                    {status && <p className="text-sm text-emerald-600">{status}</p>}

                    <div className="flex items-center justify-end gap-3 border-t pt-4">
                      <Button variant="outline" type="button" onClick={onClose}>
                        Annuler
                      </Button>
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Enregistrement…' : 'Enregistrer'}
                      </Button>
                    </div>
                  </div>

                  <aside className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-800">Aperçu boutique</p>
                      <div className="flex gap-2">
                        {(['mobile', 'tablet', 'desktop'] as const).map((mode) => (
                          <Button
                            key={mode}
                            type="button"
                            size="sm"
                            variant={screenMode === mode ? 'default' : 'outline'}
                            onClick={() => setScreenMode(mode)}
                          >
                            {mode === 'mobile' ? (
                              <Smartphone className="h-4 w-4" />
                            ) : mode === 'tablet' ? (
                              <Tablet className="h-4 w-4" />
                            ) : (
                              <Monitor className="h-4 w-4" />
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <PreviewFrame src={previewSrc} mode={screenMode} className="mx-auto" />

                    <div className="flex items-center justify-between text-xs text-gray-600">
                      <span>Local : {`/dashboard/preview/${shop.slug}`}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => window.open(`/dashboard/preview/${shop.slug}`, '_blank', 'noopener')}
                      >
                        Ouvrir
                      </Button>
                    </div>
                  </aside>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
