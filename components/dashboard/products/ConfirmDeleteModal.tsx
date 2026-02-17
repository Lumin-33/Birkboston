"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";




export default function ConfirmDeleteModal({ open, onConfirm, onCancel, loading }: {
  open: boolean, onConfirm: () => void, onCancel: () => void, loading?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={(v: any) => { if (!v) onCancel(); }}>
      <DialogContent className="rounded-xl max-w-md text-center flex flex-col gap-6 p-8">
        <Trash2 className="mx-auto text-[#d0001f] w-10 h-10 mb-1" />
        <DialogTitle className="font-bold text-lg text-[#d0001f]">
          Supprimer ce produit ?
        </DialogTitle>
        <DialogDescription className="text-zinc-700 mb-4">
          Cette action est irréversible. Toutes les images associées seront aussi supprimées du stockage.
        </DialogDescription>
        <div className="flex gap-4 justify-center">
          <Button
            onClick={onCancel}
            variant="outline"
            className="rounded-full px-6 font-bold border-[#c2eedb] text-[#008060]"
            disabled={loading}
          >
            Annuler
          </Button>
          <Button
            onClick={onConfirm}
            className="rounded-full px-6 bg-[#d0001f] text-white font-bold hover:bg-[#a90016] transition"
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
            Supprimer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}