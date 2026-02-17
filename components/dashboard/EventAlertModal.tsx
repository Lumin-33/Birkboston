/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { Upload, Calendar, User, MapPin, Link, Image as ImageIcon } from "lucide-react";

interface EventAlertModalProps {
  open: boolean;
  onClose: () => void;
  selectedLeads: string[]; // array of lead IDs
  totalLeads: number;
}

export function EventAlertModal({ open, onClose, selectedLeads, totalLeads }: EventAlertModalProps) {
  const toast = useToast();
  const [loading, setLoading] = React.useState(false);
  const DEFAULT_ARTIST_IMAGE = "https://www.acces-concert.fr/uploads/events/artist-1768401508180-Bruno-mars.jpeg";
  const DEFAULT_BANNER_IMAGE = "https://www.acces-concert.fr/uploads/events/banner-1768398240834-banner-bruno.png";
  const adminHeader = React.useMemo(
    () => ({
      "x-admin-secret": process.env.NEXT_PUBLIC_ADMIN_ACTION_SECRET || "",
    }),
    []
  );

  // Form state
  const [artistName, setArtistName] = React.useState("");
  const [artistBio, setArtistBio] = React.useState("");
  const [eventDate, setEventDate] = React.useState("");
  const [eventTime, setEventTime] = React.useState("20:00");
  const [ticketLaunchDate, setTicketLaunchDate] = React.useState("");
  const [ticketLaunchTime, setTicketLaunchTime] = React.useState("10:00");
  const [eventLocation, setEventLocation] = React.useState("Stade de France, Paris");
  const [ticketUrl, setTicketUrl] = React.useState("");
  const [bannerFile, setBannerFile] = React.useState<File | null>(null);
  const [artistImageFile, setArtistImageFile] = React.useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = React.useState("");
  const [artistPreview, setArtistPreview] = React.useState("");
  const [scheduleRecurring, setScheduleRecurring] = React.useState(false);

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setBannerPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleArtistImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArtistImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setArtistPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (file: File, type: "banner" | "artist"): Promise<string> => {
    const fallbackUrl = type === "artist" ? DEFAULT_ARTIST_IMAGE : DEFAULT_BANNER_IMAGE;

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch("/api/admin/upload-event-image", {
        method: "POST",
        headers: adminHeader,
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || "Échec de l'upload d'image");
      }

      const data = await res.json();
      return data.url || fallbackUrl;
    } catch (error: any) {
      console.error("Upload image failed, using fallback", error?.message);
      toast({
        title: "Upload impossible",
        description: "Utilisation de l'image par défaut",
        variant: "destructive",
      });
      return fallbackUrl;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!artistName || !artistBio || !eventDate || !ticketLaunchDate) {
      toast({
        title: "Champs requis",
        description: "Veuillez remplir tous les champs obligatoires",
        variant: "destructive",
      });
      return;
    }

    // Les images sont facultatives: si non fournies, utiliser des valeurs par défaut

    setLoading(true);

    try {
      // Préparer les URLs d'images (upload si fourni, sinon défaut)
      let bannerUrl = DEFAULT_BANNER_IMAGE;
      let artistImageUrl = DEFAULT_ARTIST_IMAGE;

      if (bannerFile || artistImageFile) {
        toast({ title: "Upload des images..." });
      }

      if (bannerFile) {
        bannerUrl = await uploadImage(bannerFile, "banner");
      }
      if (artistImageFile) {
        artistImageUrl = await uploadImage(artistImageFile, "artist");
      }

      // Combine date + time
      const fullEventDate = new Date(`${eventDate}T${eventTime}`).toISOString();
      const fullTicketDate = new Date(`${ticketLaunchDate}T${ticketLaunchTime}`).toISOString();

      // Send event alert
      const res = await fetch("/api/admin/send-event-alert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeader,
        },
        body: JSON.stringify({
          artistName,
          artistBio,
          eventDate: fullEventDate,
          ticketLaunchDate: fullTicketDate,
          eventLocation,
          ticketUrl: ticketUrl || "https://www.goarenapass.fr",
          bannerUrl,
          artistImageUrl,
          leadIds: selectedLeads.length > 0 ? selectedLeads : "all",
          scheduleRecurring,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Échec de l'envoi");

      toast({
        title: "✅ Alertes envoyées",
        description: `${data.sent || 0} email(s) envoyé(s) avec succès`,
      });

      onClose();
      resetForm();
    } catch (e: any) {
      toast({
        title: "Erreur d'envoi",
        description: e?.message || "Impossible d'envoyer les alertes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setArtistName("");
    setArtistBio("");
    setEventDate("");
    setEventTime("20:00");
    setTicketLaunchDate("");
    setTicketLaunchTime("10:00");
    setEventLocation("Stade de France, Paris");
    setTicketUrl("");
    setBannerFile(null);
    setArtistImageFile(null);
    setBannerPreview("");
    setArtistPreview("");
    setScheduleRecurring(false);
  };

  const recipientCount = selectedLeads.length > 0 ? selectedLeads.length : totalLeads;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">🎸 Créer une alerte événement</DialogTitle>
          <DialogDescription>
            Envoyez un email d&apos;alerte à {recipientCount} lead(s) avec un compte à rebours dynamique
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Artist Info */}
          <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold flex items-center gap-2">
              <User className="w-5 h-5" />
              Informations de l&apos;artiste
            </h3>

            <div>
              <Label htmlFor="artistName">Nom de l&apos;artiste *</Label>
              <Input
                id="artistName"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="Bruno Mars"
                required
              />
            </div>

            <div>
              <Label htmlFor="artistBio">Biographie de l&apos;artiste *</Label>
              <Textarea
                id="artistBio"
                value={artistBio}
                onChange={(e) => setArtistBio(e.target.value)}
                placeholder="Décrivez l'artiste, son style musical, ses récompenses..."
                rows={4}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                Cette description sera affichée dans l&apos;email
              </p>
            </div>

            <div>
              <Label htmlFor="artistImage">Photo de l&apos;artiste *</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="artistImage"
                  type="file"
                  accept="image/*"
                  onChange={handleArtistImageChange}
                  className="flex-1"
                  required
                />
                <Upload className="w-5 h-5 text-muted-foreground" />
              </div>
              {artistPreview && (
                <img
                  src={artistPreview}
                  alt="Preview"
                  className="mt-2 w-24 h-24 object-cover rounded-full border-2 border-primary"
                />
              )}
            </div>
          </div>

          {/* Event Details */}
          <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Détails de l&apos;événement
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="eventDate">Date de l&apos;événement *</Label>
                <Input
                  id="eventDate"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="eventTime">Heure</Label>
                <Input
                  id="eventTime"
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="ticketDate">Mise en vente billets *</Label>
                <Input
                  id="ticketDate"
                  type="date"
                  value={ticketLaunchDate}
                  onChange={(e) => setTicketLaunchDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="ticketTime">Heure</Label>
                <Input
                  id="ticketTime"
                  type="time"
                  value={ticketLaunchTime}
                  onChange={(e) => setTicketLaunchTime(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="location">Lieu de l&apos;événement</Label>
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-muted-foreground" />
                <Input
                  id="location"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Stade de France, Paris"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ticketUrl">URL de réservation</Label>
              <div className="flex items-center gap-2">
                <Link className="w-5 h-5 text-muted-foreground" />
                <Input
                  id="ticketUrl"
                  type="url"
                  value={ticketUrl}
                  onChange={(e) => setTicketUrl(e.target.value)}
                  placeholder="https://www.ticketmaster.fr"
                />
              </div>
            </div>
          </div>

          {/* Banner */}
          <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Bannière de l&apos;événement
            </h3>

            <div>
              <Label htmlFor="banner">Image bannière *</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="banner"
                  type="file"
                  accept="image/*"
                  onChange={handleBannerChange}
                  className="flex-1"
                  required
                />
                <Upload className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Format recommandé : 1200x400px (ratio 3:1)
              </p>
              {bannerPreview && (
                <img
                  src={bannerPreview}
                  alt="Preview"
                  className="mt-3 w-full max-h-40 object-cover rounded-lg border"
                />
              )}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            <h3 className="font-semibold">Options d&apos;envoi</h3>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleRecurring}
                onChange={(e) => setScheduleRecurring(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">
                Planifier des rappels automatiques (24h avant l&apos;événement)
              </span>
            </label>

            <div className="text-sm text-muted-foreground">
              {selectedLeads.length > 0 ? (
                <p>📧 Envoi à {selectedLeads.length} lead(s) sélectionné(s)</p>
              ) : (
                <p>📧 Envoi à TOUS les leads ({totalLeads})</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading} className="bg-[#13C49B] hover:bg-[#14A08B]">
              {loading ? "Envoi en cours..." : `🚀 Envoyer à ${recipientCount} lead(s)`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
