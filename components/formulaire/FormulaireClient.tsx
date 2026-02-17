'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import SogecommerceAutoSubmit from '@/components/checkout/SogecommerceAutoSubmit'

export default function FormulaireClient() {
  // On indique à TS que useSearchParams() ne renverra jamais null
  const searchParams = useSearchParams()!

  const [formData, setFormData] = useState<Record<string, string> | null>(null)

  useEffect(() => {
    if (!searchParams) return

    const email = searchParams.get('email')
    const amount = parseInt(searchParams.get('amount') || '0', 10)
    const orderId = searchParams.get('orderId') || `glowrich-${Date.now()}`

    if (!email || !amount) return

    const customer = {
      email,
      firstName: searchParams.get('firstName') || '',
      lastName:  searchParams.get('lastName')  || '',
      address:   searchParams.get('address')   || '',
      zip:       searchParams.get('zip')       || '',
      city:      searchParams.get('city')      || '',
      country:   searchParams.get('country')   || 'FR',
      shopDomain: 'glowrich.fr',
      locale:    searchParams.get('locale')    || 'fr',
    }

    fetch('/api/sogecommerce/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, amount, customer }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.formData) {
          setFormData(data.formData)
        }
      })
  }, [searchParams])

  if (!formData) {
    return <p className="text-center mt-20">Préparation du paiement sécurisé Glowrich…</p>
  }

  return <SogecommerceAutoSubmit formData={formData} />
}
