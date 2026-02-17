/* FAQ (centrée) */ 

export default function FaqSection() {
    return (
        < section className = "reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14 bg-white" >
          <h3 className="text-2xl sm:text-3xl font-black mb-6 text-center">Questions fréquentes</h3>

          <div className="grid grid-cols-1 gap-6 place-items-center">
            <div className="space-y-3 w-full max-w-[720px]">
              {[
                { q: 'Qu’est-ce qui rend vos produits différents ?', a: 'Matériaux choisis, confort anatomique, design intemporel. Le trio gagnant.' },
                { q: 'Proposez-vous une garantie ?', a: 'Oui, satisfait ou remboursé sous 30 jours.' },
                { q: 'Délais de livraison ?', a: 'Expédition sous 24/48h, livraison standard 2–4 jours ouvrés.' },
                { q: 'Si je ne suis pas satisfait(e) ?', a: 'Retour simple et gratuit sous 30 jours.' },
              ].map(({ q, a }) => (
                <details key={q} className="w-full group rounded-xl bg-white border border-neutral-100 p-4">
                  <summary className="cursor-pointer list-none flex items-center justify-between">
                    <span className="font-medium">{q}</span>
                    <span className="text-neutral-400 group-open:rotate-45 transition">+</span>
                  </summary>
                  <p className="text-neutral-600 mt-2">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section >

  )
}
