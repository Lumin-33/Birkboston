//app/[locale]/formulaire/page.tsx
import FormulaireWrapper from '@/components/formulaire/FormulaireWrapper'

export const dynamic = 'force-dynamic'

export default function FormulairePage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <FormulaireWrapper />
    </div>
  )
}
