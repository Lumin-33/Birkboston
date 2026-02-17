/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
//app/dashboard/leads/pageClient.tsx
"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { EventAlertModal } from "@/components/dashboard/EventAlertModal";
import { Bell } from "lucide-react";

type Lead = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  order_id: string;
  lead_human_order_id: string | null;
  amount: number | null;
  status: string | null;
  created_at: string;
  shop_id: string | null;
  confirmation_sent_at: string | null;
  payment_intent: string | null;
  charge_id: string | null;
  refunded_at: string | null;
};

const STATUS_OPTIONS = [
  "initiated",
  "paid",
  "paid_needs_review",
  "complete",
  "refunded",
  "canceled",
];
const ALL = "__all__";

const SORT_OPTIONS = [
  { value: "created_at_desc", label: "Plus récents" },
  { value: "amount_desc", label: "Montant ↓" },
  { value: "amount_asc", label: "Montant ↑" },
];

function formatEuro(v?: number | null) {
  if (typeof v !== "number") return "—";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(v);
}

export default function LeadsPageClient() {
  const toast = useToast(); // ✅ correct

  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<string>(""); // "" = tous
  const [sort, setSort] = React.useState<string>("created_at_desc");

  const [rows, setRows] = React.useState<Lead[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [sendingMap, setSendingMap] = React.useState<Record<string, boolean>>({});
  
  // Event alert modal state
  const [showEventModal, setShowEventModal] = React.useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = React.useState<string[]>([]);

  const buildQueryString = (cursor?: string | null) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (sort) params.set("sort", sort);
    params.set("limit", "50");
    if (cursor) params.set("cursor", cursor);
    return params.toString();
  };

  const fetchLeads = async (reset = true, cursor?: string | null) => {
    setLoading(true);
    try {
      const qs = buildQueryString(cursor);
      const res = await fetch(`/api/admin/leads?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(await res.text());
      const data: { items: Lead[]; nextCursor: string | null } =
        await res.json();
      setRows((prev) =>
        reset ? data.items || [] : [...prev, ...(data.items || [])]
      );
      setNextCursor(data.nextCursor || null);
    } catch (e: any) {
      toast({
        title: "Erreur de chargement",
        description: e?.message || "Impossible de récupérer les leads.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLeads(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefund = async (lead: Lead) => {
    if (
      !confirm(
        `Rembourser la commande ${lead.lead_human_order_id || lead.order_id} ?`
      )
    )
      return;
    try {
      const res = await fetch("/api/admin/refund-lead", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-send-email-secret":
            process.env.SEND_EMAIL_SECRET || "",
        },
        body: JSON.stringify({ order_id: lead.order_id, mode: "stripe" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Refund failed");
      toast({
        title: "Remboursement lancé",
        description: data?.refund_id ? `Refund #${data.refund_id}` : "OK",
      });
      fetchLeads(true);
    } catch (e: any) {
      toast({
        title: "Erreur remboursement",
        description: e?.message || "Impossible d'initier le remboursement.",
        variant: "destructive",
      });
    }
  };

  // ✅ Renvoi manuel de l'email (sans webhook)
  const resendEmail = async (order_id: string) => {
    setSendingMap((m) => ({ ...m, [order_id]: true }));
    try {
      const res = await fetch("/api/resend-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-send-email-secret":
            process.env.SEND_EMAIL_SECRET || "",
        },
        body: JSON.stringify({ order_id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Envoi impossible");
      toast({
        title: "Email renvoyé",
        description: `Confirmation envoyée à ${data.to}`,
      });
      // refresh pour voir confirmation_sent_at
      fetchLeads(true);
    } catch (e: any) {
      toast({
        title: "Erreur d'envoi",
        description: e?.message || "Le renvoi a échoué.",
        variant: "destructive",
      });
    } finally {
      setSendingMap((m) => ({ ...m, [order_id]: false }));
    }
  };

  // ✅ Marquer email envoyé / non envoyé
  const toggleConfirm = async (
    order_id: string,
    mode: "cancel" | "restore"
  ) => {
    try {
      const res = await fetch("/api/admin/leads/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id, action: mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Action impossible");
      toast({
        title:
          mode === "cancel"
            ? "Email marqué non envoyé"
            : "Email marqué envoyé",
        description: `Commande ${order_id}`,
      });
      fetchLeads(true);
    } catch (e: any) {
      toast({
        title: "Erreur",
        description: e?.message || "Impossible d'appliquer l'action.",
        variant: "destructive",
      });
    }
  };

  const exportHref = React.useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    return `/api/admin/leads/export?${params.toString()}`;
  }, [q, status]);

  const handleSelectLead = (leadId: string, checked: boolean) => {
    setSelectedLeadIds((prev) =>
      checked ? [...prev, leadId] : prev.filter((id) => id !== leadId)
    );
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedLeadIds(checked ? rows.map((r) => r.id) : []);
  };

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Leads</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filtres */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input
              placeholder="Rechercher (email / order / human id)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Select
              value={status ? status : ALL}
              onValueChange={(v) => setStatus(v === ALL ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Tous statuts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Tous</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
                <SelectItem value="paid,complete">paid + complete</SelectItem>
                <SelectItem value="paid,paid_needs_review,complete">
                  paid + review + complete
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger>
                <SelectValue placeholder="Trier" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button
                onClick={() => fetchLeads(true)}
                disabled={loading}
                className="w-full md:w-auto"
              >
                Filtrer
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setQ("");
                  setStatus("");
                  setSort("created_at_desc");
                  fetchLeads(true);
                }}
                className="w-full md:w-auto"
              >
                Réinitialiser
              </Button>
            </div>
          </div>

          {/* Header table + export + event alert */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="text-sm text-muted-foreground">
              {rows.length} éléments
              {selectedLeadIds.length > 0 && (
                <span className="ml-2 text-[#13C49B] font-semibold">
                  ({selectedLeadIds.length} sélectionné{selectedLeadIds.length > 1 ? "s" : ""})
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setShowEventModal(true)}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              >
                <Bell className="w-4 h-4 mr-2" />
                {selectedLeadIds.length > 0
                  ? `Alerte événement (${selectedLeadIds.length})`
                  : "Alerte événement (tous)"}
              </Button>
              <a
                href={exportHref}
                className="px-3 py-2 rounded bg-[#13C49B] text-white hover:bg-[#14A08B] flex items-center"
              >
                Export CSV
              </a>
            </div>
          </div>

          {/* Table */}
          <div className="rounded-lg border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-2 w-10">
                    <input
                      type="checkbox"
                      checked={selectedLeadIds.length === rows.length && rows.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="text-left p-2">Date</th>
                  <th className="text-left p-2">Client</th>
                  <th className="text-left p-2">Email</th>
                  <th className="text-left p-2">Order</th>
                  <th className="text-left p-2">Montant</th>
                  <th className="text-left p-2">Statut</th>
                  <th className="text-right p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const fullName =
                    [r.first_name, r.last_name].filter(Boolean).join(" ") ||
                    "—";
                  const sent = !!r.confirmation_sent_at;
                  const sending = !!sendingMap[r.order_id];

                  return (
                    <tr key={r.id} className="border-t">
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.includes(r.id)}
                          onChange={(e) => handleSelectLead(r.id, e.target.checked)}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        {new Date(r.created_at).toLocaleString("fr-FR")}
                      </td>
                      <td className="p-2">{fullName}</td>
                      <td className="p-2">{r.email}</td>
                      <td className="p-2">
                        <div className="flex flex-col">
                          <span className="font-mono">
                            {r.lead_human_order_id || "—"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {r.order_id}
                          </span>
                        </div>
                      </td>
                      <td className="p-2">{formatEuro(r.amount)}</td>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              r.status === "paid"
                                ? "default"
                                : r.status === "refunded"
                                ? "destructive"
                                : r.status === "paid_needs_review"
                                ? "secondary"
                                : "outline"
                            }
                          >
                            {r.status || "—"}
                          </Badge>
                          {sent ? (
                            <span className="text-[11px] text-muted-foreground">
                              email envoyé
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="p-2 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              window.open(
                                `/orders?order=${encodeURIComponent(
                                  r.order_id
                                )}`,
                                "_blank"
                              )
                            }
                          >
                            Voir
                          </Button>

                          {/* ✅ Renvoi direct sans webhook */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => resendEmail(r.order_id)}
                            disabled={sending}
                          >
                            {sending ? "Envoi..." : "Renvoyer email"}
                          </Button>

                          {sent ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => toggleConfirm(r.order_id, "cancel")}
                              title="Marquer l'email comme non envoyé"
                            >
                              Annuler email
                            </Button>
                          ) : (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => toggleConfirm(r.order_id, "restore")}
                              title="Marquer l'email comme envoyé"
                            >
                              Restaurer email
                            </Button>
                          )}
                          <Button
                            size="sm"
                            disabled={r.status === "refunded" || !!r.refunded_at}
                            onClick={() => onRefund(r)}
                          >
                            Rembourser
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-6 text-center text-muted-foreground"
                    >
                      Aucun lead
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center">
            <div />
            {nextCursor ? (
              <Button
                onClick={() => fetchLeads(false, nextCursor)}
                disabled={loading}
              >
                Charger plus
              </Button>
            ) : (
              <span className="text-sm text-muted-foreground">Fin de liste</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Event Alert Modal */}
      <EventAlertModal
        open={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          setSelectedLeadIds([]);
        }}
        selectedLeads={selectedLeadIds}
        totalLeads={rows.length}
      />
    </div>
  );
}