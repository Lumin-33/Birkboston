"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/components/ui/use-toast";
import type { EventRow } from "./EditEventModal";

export default function ConfirmDeleteEventModal({
  open,
  onOpenChange,
  event,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  event: EventRow | null;
  onDeleted: (id: string) => void;
}) {
  const addToast = useToast();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) console.log("[DeleteModal] open for id:", event?.id);
  }, [open, event?.id]);

  const close = useCallback(() => {
    if (!loading) onOpenChange(false);
  }, [loading, onOpenChange]);

  const remove = useCallback(async () => {
    const id = event?.id;
    console.log("[DeleteModal] click Supprimer, id=", id);
    if (!id) {
      // @ts-ignore
      addToast({ title: "Suppression impossible", description: "ID manquant.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "cache-control": "no-store" },
      });
      console.log("[DeleteModal] DELETE status:", res.status);
      if (!res.ok) throw new Error(String(res.status));

      onDeleted(id);
      addToast({ title: "Supprimé", description: "L’événement a été supprimé." });
      onOpenChange(false); // fermeture après succès
    } catch (e) {
      console.error("[DeleteModal] DELETE failed:", e);
      // @ts-ignore
      addToast({ title: "Suppression impossible", description: "Réessaie dans un instant.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [event?.id, addToast, onDeleted, onOpenChange]);

  return (
    <AlertDialog
      key={event?.id ?? "no-id"}
      open={open}
      onOpenChange={(v) => {
        // Bloque la fermeture pendant le spin
        if (!loading) onOpenChange(v);
      }}
    >
      <AlertDialogContent className="sm:max-w-md z-[1000]">
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer cet événement ?</AlertDialogTitle>
          <AlertDialogDescription>
            Cette action est définitive. {event?.artist ? `(${event.artist})` : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button type="button" variant="secondary" onClick={close} disabled={loading}>
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={remove}
            disabled={loading || !event?.id}
            aria-busy={loading || undefined}
            data-testid="confirm-delete"
          >
            {loading ? "Suppression…" : "Supprimer"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
