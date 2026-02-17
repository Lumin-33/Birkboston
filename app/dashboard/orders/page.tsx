'use client';


import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
dayjs.extend(utc);
dayjs.extend(timezone);


const header = [
  'Numéro de commande',
  'Date',
  'Statut',
  'Total',
  'Boutique',
  'Nom',
  'Email',
  'Téléphone', 
  'Adresse',
  'Code postal',
  'Ville',
  'Pays',
  'Produits'
];

const keyMapping: Record<string, string> = {
  'Numéro de commande': 'order_id',
  'Date': 'created_at',
  'Statut': 'status',
  'Total': 'total',
  'Boutique': 'custom_domain',
  'Nom': 'customer_name',
  'Email': 'customer_email',
  'Téléphone': 'customer_phone',
  'Adresse': 'customer_address',
  'Code postal': 'customer_zip',
  'Ville': 'customer_city',
  'Pays': 'customer_country',
  'Produits': 'produits'
};

function formatDate(date: string) {
  try {
    return dayjs(date).tz("Europe/Paris").format("DD/MM/YYYY à HH:mm");
  } catch {
    return date;
  }
}


function formatDateForInput(date: string) {
  // YYYY-MM-DD (pour value du <input type="date">)
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

function formatPrice(total: number | string) {
  if (typeof total === 'string') total = Number(total);
  if (total > 1000) total = total / 100;
  return `${Number(total).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
}

function mapStatus(status: string) {
  if (status === "paid") return "payé";
  if (status === "pending") return "en attente";
  return status;
}

function renderProductsCell(produitsString: string) {
  try {
    const produits = JSON.parse(produitsString);
    return (
      <div className="flex flex-col gap-1">
        {Array.isArray(produits) && produits.map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-2">
            {p.image && (
              <img
                src={p.image}
                alt={p.name}
                style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 4, border: '1px solid #eee' }}
              />
            )}
            <span>
              {p.name} • taille: {p.size} • quantité: {p.quantity}
            </span>
          </div>
        ))}
      </div>
    );
  } catch {
    return produitsString;
  }
}

function isBetweenDates(dateISO: string, start?: string, end?: string) {
  if (!dateISO) return false;
  const d = dayjs(dateISO).tz("Europe/Paris");
  if (start && d.isBefore(dayjs(start))) return false;
  if (end && d.isAfter(dayjs(end).endOf("day"))) return false;
  return true;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateStart, setDateStart] = useState<string>("");
  const [dateEnd, setDateEnd] = useState<string>("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/orders', { cache: 'no-store' });
        if (!res.ok) {
          console.error('Failed to fetch orders:', res.status);
          setLoading(false);
          return;
        }
        const data = await res.json();
        setOrders(data || []);
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  // Filtrage selon la plage de dates (YYYY-MM-DD)
  const filteredOrders = orders.filter((order) => {
    if (!dateStart && !dateEnd) return true;
    return isBetweenDates(order.created_at, dateStart, dateEnd);
  });

  // Export CSV
  const downloadCSV = () => {
    const rows: string[] = [header.join(',')];
    filteredOrders.forEach(order => {
      const cells = header.map(col => {
        const key = keyMapping[col] || col;
        let value = order[key];

        if (col === 'Date') {
          value = formatDate(value);
        } else if (col === 'Statut') {
          value = mapStatus(value);
        } else if (col === 'Total') {
          value = formatPrice(value);
        } else if (col === 'Produits') {
          try {
            const produits = JSON.parse(value);
            const list = produits.map((p: any) => {
              const parts = [
                `nom: ${p.name}`,
                p.size && `taille: ${p.size}`,
                p.color && `couleur: ${p.color}`,
                p.quantity && `qté: ${p.quantity}`,
                p.image && `url_image: ${p.image}`,
                p.product_id && `id: ${p.product_id}`,
              ].filter(Boolean);
              return parts.join(' | ');
            });
            const joined = list.join(' || ');
            const escaped = joined.replace(/"/g, '""');
            return escaped.includes(',') ? `"${escaped}"` : escaped;
          } catch {
            const raw = value || '';
            const esc = String(raw).replace(/"/g, '""');
            return esc.includes(',') ? `"${esc}"` : esc;
          }
        }
        const str = String(value ?? '').replace(/"/g, '""');
        return str.includes(',') ? `"${str}"` : str;
      });
      rows.push(cells.join(','));
    });
    const suffix = dateStart || dateEnd ? `_${dateStart || ''}_${dateEnd || ''}` : "";
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `commandes_export${suffix}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Toutes les commandes</h2>
      <div className="flex flex-col sm:flex-row items-center gap-4 mb-4">
        {/* Plage de dates */}
        <label className="flex items-center gap-2 text-sm font-medium text-black">
          Du&nbsp;
          <input
            type="date"
            value={dateStart}
            onChange={e => setDateStart(e.target.value)}
            className="border border-black rounded px-2 py-1"
            max={dateEnd || formatDateForInput(new Date().toISOString())}
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-black">
          au&nbsp;
          <input
            type="date"
            value={dateEnd}
            onChange={e => setDateEnd(e.target.value)}
            className="border border-black rounded px-2 py-1"
            min={dateStart || undefined}
            max={formatDateForInput(new Date().toISOString())}
          />
        </label>
        <Button
          variant="outline"
          className="border-black text-black hover:bg-black hover:text-white transition"
          onClick={() => { setDateStart(""); setDateEnd(""); }}
          type="button"
        >
          Réinitialiser
        </Button>
        <Button
          variant="outline"
          className="border-black text-black hover:bg-black hover:text-white transition"
          onClick={downloadCSV}
        >
          Exporter les commandes {dateStart || dateEnd ? `du ${dateStart || ''} au ${dateEnd || ''}` : ""}
        </Button>
      </div>
      <Card className="overflow-auto shadow-lg rounded-xl border border-black">
        <table className="min-w-full table-auto border-collapse text-sm">
          <thead className="bg-black text-white">
            <tr>
              {header.map(col => (
                <th
                  key={col}
                  className="sticky top-0 z-10 border-b border-neutral-900 px-4 py-3 text-left font-bold tracking-wider uppercase"
                  style={{ background: "#000", color: "#fff", fontWeight: 800, fontSize: 12, letterSpacing: 1 }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white">
            {loading ? (
              <tr>
                <td colSpan={header.length} className="text-center py-8 text-black">
                  Chargement...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={header.length} className="text-center py-8 text-black">
                  Aucune commande trouvée.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order, idx) => (
                <tr
                  key={order.order_id || order.id || idx}
                  className="hover:bg-neutral-100 transition-colors border-b border-neutral-200"
                  style={{ fontSize: 13 }}
                >
                  {header.map((col, i) => {
                    const key = keyMapping[col] || col;
                    let value = order[key];

                    if (col === 'Date') {
                      value = formatDate(value);
                    } else if (col === 'Statut') {
                      value = mapStatus(value);
                    } else if (col === 'Total') {
                      value = formatPrice(value);
                    } else if (col === 'Produits') {
                      return (
                        <td key={i} className="whitespace-nowrap px-4 py-3 align-middle">
                          {renderProductsCell(value)}
                        </td>
                      );
                    }
                    return (
                      <td key={i} className="whitespace-nowrap px-4 py-3 text-black align-middle font-medium">
                        {value}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}