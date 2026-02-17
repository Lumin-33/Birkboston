/* eslint-disable @typescript-eslint/no-explicit-any */
// app/dashboard/settings/access/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle2, AlertTriangle } from "lucide-react";

type Role = "collaborateur" | "admin";
type UserRow = {
  id: string;
  email?: string | null;
  role: Role;
  enabled_tabs: string[];
};

type ShopRow = {
  id: string;
  name: string;
  custom_domain: string;
  owner_id?: string | null;
};

const ROLES: { value: Role; label: string }[] = [
  { value: "collaborateur", label: "Collaborateur" },
  { value: "admin", label: "Admin" },
];

const DASHBOARD_TABS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "products", label: "Produits" },
  { key: "orders", label: "Commandes" },
  { key: "stats", label: "Statistiques" },
  { key: "settings", label: "Paramètres" },
] as const;

export default function AccessManagerPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(false);

  // ✅ Boutique courante (pour gérer les tabs)
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopDomain, setShopDomain] = useState<string | null>(null);

  // Invitation
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("collaborateur");
  const [inviteLoading, setInviteLoading] = useState(false);

  // —— Changer mot de passe (self-service)
  const [pwdCurrent, setPwdCurrent] = useState("");
  const [pwdNew, setPwdNew] = useState("");
  const [pwdConfirm, setPwdConfirm] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);

  // ✅ Assign shops (owner) - global admin only
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [assignUserId, setAssignUserId] = useState<string | null>(null);
  const [selectedShopIds, setSelectedShopIds] = useState<string[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [grantAccess, setGrantAccess] = useState(true);

  // Modal premium (succès/erreur)
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSuccess, setModalSuccess] = useState(true);
  const [modalTitle, setModalTitle] = useState("");
  const [modalDesc, setModalDesc] = useState<React.ReactNode>("");

  const showModal = (opts: {
    title: string;
    desc: React.ReactNode;
    success?: boolean;
  }) => {
    setModalTitle(opts.title);
    setModalDesc(opts.desc);
    setModalSuccess(opts.success !== false);
    setModalOpen(true);
  };

  // 1) Qui suis-je ? (id + global admin)
  useEffect(() => {
    const run = async () => {
      try {
        const r = await fetch("/api/dashboard/me", { cache: "no-store" });
        const data = await r.json().catch(() => ({}));
        if (r.ok && data?.id) {
          setCurrentUserId(String(data.id));
          setIsGlobalAdmin(Boolean(data?.is_global_admin));
        }
      } catch {
        /* ignore */
      }
    };
    run();
  }, []);

  // 1bis) Boutique courante (pour gérer les tabs)
  useEffect(() => {
    const run = async () => {
      try {
        const r = await fetch("/api/admin/current-shop", { cache: "no-store" });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d?.id) {
          setShopId(String(d.id));
          setShopDomain(d.custom_domain ?? null);
        } else {
          setShopId(null);
          setShopDomain(null);
        }
      } catch {
        setShopId(null);
        setShopDomain(null);
      }
    };
    run();
  }, []);

  // ✅ charger shops (global admin only)
  useEffect(() => {
    if (!isGlobalAdmin) return;

    const run = async () => {
      setShopsLoading(true);
      try {
        const r = await fetch("/api/admin/shops", { cache: "no-store" });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || d?.success === false) {
          throw new Error(d?.error || "Impossible de charger les boutiques");
        }
        const normalized: ShopRow[] = (d.shops ?? []).map((s: any) => ({
          id: String(s.id),
          name: String(s.name || ""),
          custom_domain: String(s.custom_domain || ""),
          owner_id: s.owner_id ?? null,
        }));
        setShops(normalized);
      } catch (e: any) {
        showModal({
          title: "Erreur",
          desc: e?.message || "Erreur lors du chargement des boutiques",
          success: false,
        });
      } finally {
        setShopsLoading(false);
      }
    };

    run();
  }, [isGlobalAdmin]);

  // 2) Charger users + droits (par shop)
  const fetchUsers = async (sid: string) => {
    setLoading(true);
    try {
      const r = await fetch(
        `/api/dashboard/list-users-access?shop_id=${encodeURIComponent(sid)}`,
        { cache: "no-store" }
      );

      const data = await r.json().catch(() => ({}));
      if (r.ok) {
        const normalized: UserRow[] = (data.users ?? []).map((u: any) => ({
          id: String(u.id),
          email: u.email ?? null,
          role: (u.role === "admin" ? "admin" : "collaborateur") as Role,
          enabled_tabs: Array.isArray(u.enabled_tabs) ? u.enabled_tabs : [],
        }));
        setUsers(normalized);
      } else {
        showModal({
          title: "Accès refusé",
          desc: "Vous devez être administrateur pour voir cette page.",
          success: false,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (shopId) fetchUsers(shopId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  // 3) Toggle droits
  const toggleTab = (userId: string, tabKey: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id !== userId
          ? u
          : {
              ...u,
              enabled_tabs: u.enabled_tabs.includes(tabKey)
                ? u.enabled_tabs.filter((t) => t !== tabKey)
                : [...u.enabled_tabs, tabKey],
            }
      )
    );
  };

  // ✅ toggle shop selection
  const toggleShop = (sid: string) => {
    setSelectedShopIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]
    );
  };

  // ✅ assign shops
  const handleAssignShops = async () => {
    if (!assignUserId) {
      showModal({
        title: "Utilisateur requis",
        desc: "Sélectionne un utilisateur.",
        success: false,
      });
      return;
    }
    if (selectedShopIds.length === 0) {
      showModal({
        title: "Boutiques requises",
        desc: "Coche au moins une boutique.",
        success: false,
      });
      return;
    }

    setAssignLoading(true);
    try {
      const res = await fetch("/api/admin/assign-shops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: assignUserId,
          shop_ids: selectedShopIds,
          grant_access: grantAccess,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Assignation échouée");
      }

      showModal({
        title: "Assignation effectuée",
        desc: "Le collaborateur est maintenant owner des boutiques sélectionnées.",
      });

      // refresh shops list
      try {
        const r = await fetch("/api/admin/shops", { cache: "no-store" });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d?.success !== false) {
          setShops(
            (d.shops ?? []).map((s: any) => ({
              id: String(s.id),
              name: String(s.name || ""),
              custom_domain: String(s.custom_domain || ""),
              owner_id: s.owner_id ?? null,
            }))
          );
        }
      } catch {
        /* ignore */
      }

      setSelectedShopIds([]);
    } catch (e: any) {
      showModal({
        title: "Erreur",
        desc: e?.message || "Impossible d’assigner",
        success: false,
      });
    } finally {
      setAssignLoading(false);
    }
  };

  // 4) Sauvegarde (par shop)
  const saveAll = async () => {
    if (!shopId) {
      showModal({
        title: "Boutique introuvable",
        desc: "Impossible d’identifier la boutique courante.",
        success: false,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/update-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop_id: shopId, users }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Erreur de sauvegarde");
      }

      showModal({
        title: "Droits mis à jour",
        desc: "Les accès ont été sauvegardés avec succès.",
      });

      await fetchUsers(shopId);
    } catch (e: any) {
      showModal({
        title: "Erreur de sauvegarde",
        desc: e?.message || "Une erreur est survenue.",
        success: false,
      });
    } finally {
      setSaving(false);
    }
  };

  // 5) Invitation
  const handleInvite = async () => {
    if (!inviteEmail) {
      showModal({
        title: "Email requis",
        desc: "Merci de renseigner un email.",
        success: false,
      });
      return;
    }
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail);
    if (!ok) {
      showModal({
        title: "Email invalide",
        desc: "Vérifie le format de l’adresse email.",
        success: false,
      });
      return;
    }
    if (!shopId) {
      showModal({
        title: "Boutique introuvable",
        desc: "Impossible d’identifier la boutique courante.",
        success: false,
      });
      return;
    }

    setInviteLoading(true);
    try {
      const res = await fetch("/api/admin/invite-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
          shop_id: shopId,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Invitation non envoyée");
      }

      const txt = data?.already ? (
        <>L’utilisateur existait déjà. Les droits ont été mis à jour.</>
      ) : (
        <>
          L’invitation a été envoyée à <b>{inviteEmail}</b>. Demande-lui de
          vérifier ses spams.
        </>
      );

      setInviteEmail("");
      setInviteRole("collaborateur");
      await fetchUsers(shopId);
      showModal({ title: "Invitation envoyée", desc: txt });
    } catch (e: any) {
      showModal({
        title: "Échec de l’invitation",
        desc: e?.message || "Impossible d’envoyer l’invitation.",
        success: false,
      });
    } finally {
      setInviteLoading(false);
    }
  };

  // —— handler Changer mot de passe
  const handleChangePassword = async () => {
    if (!pwdNew || !pwdConfirm) {
      showModal({
        title: "Champs manquants",
        desc: "Merci de remplir tous les champs.",
        success: false,
      });
      return;
    }
    if (pwdNew !== pwdConfirm) {
      showModal({
        title: "Confirmation invalide",
        desc: "Les deux mots de passe ne correspondent pas.",
        success: false,
      });
      return;
    }
    if (pwdNew.length < 8 || !/[A-Za-z]/.test(pwdNew) || !/\d/.test(pwdNew)) {
      showModal({
        title: "Mot de passe trop faible",
        desc: "8+ caractères, au moins 1 lettre et 1 chiffre.",
        success: false,
      });
      return;
    }

    setPwdSaving(true);
    try {
      const res = await fetch("/api/dashboard/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          currentPassword: pwdCurrent || null,
          newPassword: pwdNew,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Échec de la mise à jour du mot de passe");
      }

      setPwdCurrent("");
      setPwdNew("");
      setPwdConfirm("");
      showModal({
        title: "Mot de passe mis à jour",
        desc: "Ton mot de passe a été changé avec succès.",
      });
    } catch (e: any) {
      showModal({
        title: "Erreur",
        desc: e?.message || "Impossible de changer le mot de passe.",
        success: false,
      });
    } finally {
      setPwdSaving(false);
    }
  };

  if (!shopId) return <div className="p-6">Chargement de la boutique…</div>;
  if (loading) return <div className="p-6">Chargement…</div>;

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-bold mb-2 text-[#00c292]">Gestion des accès</h1>

      {shopDomain && (
        <div className="text-sm text-gray-500 mb-2">
          Boutique : <span className="font-medium">{shopDomain}</span>
        </div>
      )}

      {isGlobalAdmin && (
        <div className="mb-6 inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs">
          Accès global (admin plateforme)
        </div>
      )}

      {/* ✅ Assign shops (owner) */}
      {isGlobalAdmin && (
        <div className="mb-8 bg-white rounded shadow p-4 border flex flex-col gap-4">
          <div className="font-semibold">Assignation boutiques (owner)</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <div className="text-xs text-gray-500 mb-1">Utilisateur</div>
              <Select
                value={assignUserId ?? ""}
                onValueChange={(v) => setAssignUserId(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.email || u.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 justify-between sm:justify-start">
              <div className="text-xs text-gray-500">
                Créer aussi dashboard_access
              </div>
              <Checkbox
                checked={grantAccess}
                onCheckedChange={(v) => setGrantAccess(Boolean(v))}
              />
            </div>
          </div>

          <div className="border rounded p-3 bg-gray-50">
            <div className="text-xs text-gray-500 mb-2">Boutiques</div>

            {shopsLoading ? (
              <div className="text-sm text-gray-500">Chargement boutiques…</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {shops.map((s) => {
                  const checked = selectedShopIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 bg-white border rounded px-3 py-2"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleShop(s.id)}
                        aria-label={`Assigner ${s.custom_domain}`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {s.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {s.custom_domain}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button onClick={handleAssignShops} disabled={assignLoading}>
              {assignLoading ? "Assignation..." : "Assigner"}
            </Button>
          </div>
        </div>
      )}

      {/* Invitation */}
      <div className="mb-8 bg-white rounded shadow p-4 border flex flex-col gap-3">
        <div className="font-semibold">Inviter un utilisateur</div>
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <Input
            placeholder="Email de l'utilisateur"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="sm:flex-1"
            type="email"
            required
          />

          <Select
            value={inviteRole}
            onValueChange={(v: Role) => setInviteRole(v)}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sélectionner un rôle" />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button onClick={handleInvite} disabled={inviteLoading}>
            {inviteLoading ? "Envoi..." : "Inviter"}
          </Button>
        </div>
      </div>

      {/* changer mon mot de passe */}
      <div className="mb-8 bg-white rounded shadow p-4 border flex flex-col gap-3">
        <div className="font-semibold">Changer mon mot de passe</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="col-span-1 sm:col-span-2">
            <Input
              type="password"
              placeholder="Mot de passe actuel"
              value={pwdCurrent}
              onChange={(e) => setPwdCurrent(e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">
              (Optionnel si tu es déjà connecté récemment)
            </p>
          </div>
          <div>
            <Input
              type="password"
              placeholder="Nouveau mot de passe"
              value={pwdNew}
              onChange={(e) => setPwdNew(e.target.value)}
            />
          </div>
          <div>
            <Input
              type="password"
              placeholder="Confirmer le nouveau mot de passe"
              value={pwdConfirm}
              onChange={(e) => setPwdConfirm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleChangePassword} disabled={pwdSaving}>
            {pwdSaving ? "Mise à jour..." : "Mettre à jour"}
          </Button>
        </div>
        <ul className="text-xs text-gray-500 list-disc ml-5">
          <li>8+ caractères</li>
          <li>Au moins 1 lettre et 1 chiffre</li>
          <li>Évite les mots de passe déjà utilisés</li>
        </ul>
      </div>

      {/* Table des users */}
      <div className="overflow-x-auto rounded border bg-white shadow">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-2 px-3 text-left">Utilisateur</th>
              <th className="py-2 px-3 text-left">Rôle</th>
              {DASHBOARD_TABS.map((tab) => (
                <th key={tab.key} className="py-2 px-2 text-center">
                  {tab.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              const isSelfProtected = isSelf && (isGlobalAdmin || u.role === "admin");

              return (
                <tr key={u.id} className="border-t">
                  <td className="py-2 px-3">{u.email || u.id}</td>
                  <td className="py-2 px-3 font-semibold">
                    {u.role === "admin" ? "Admin" : "Collaborateur"}
                  </td>

                  {DASHBOARD_TABS.map((tab) => {
                    const checked = u.enabled_tabs.includes(tab.key);
                    const disabled = isSelfProtected && tab.key === "dashboard";

                    return (
                      <td key={tab.key} className="text-center">
                        <Checkbox
                          checked={checked}
                          disabled={disabled}
                          onCheckedChange={() => toggleTab(u.id, tab.key)}
                          aria-label={`${tab.label} pour ${u.email || u.id}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Button
        className="mt-6 w-full bg-[#00c292] hover:bg-[#009e7a] text-white"
        onClick={saveAll}
        disabled={saving}
      >
        {saving ? "Sauvegarde..." : "Sauvegarder"}
      </Button>

      {/* Modal premium */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              {modalSuccess ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              )}
              <DialogTitle>{modalTitle}</DialogTitle>
            </div>
            <DialogDescription asChild>
              <div className="mt-2 text-muted-foreground">{modalDesc}</div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setModalOpen(false)}>OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
