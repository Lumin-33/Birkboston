// components/dashboard/visits-chart.tsx
'use client';

import { useEffect, useState } from 'react';
import { useVercelDashboardData } from '@/hooks/use-vercel-dashboard-data';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Loader2, Calendar, X } from 'lucide-react';

interface VisitsChartProps {
  projectId?: string;
}

interface DateRange {
  from?: Date;
  to?: Date;
}

export function VisitsChart({ projectId }: VisitsChartProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(projectId);
  const [dateRange, setDateRange] = useState<DateRange>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const { visits, totalVisits, onlineUsers, loading, error } = useVercelDashboardData(selectedProjectId, dateRange);

  useEffect(() => {
    if (projectId && projectId !== selectedProjectId) {
      setSelectedProjectId(projectId);
    }
  }, [projectId, selectedProjectId]);

  const handleDateChange = (field: 'from' | 'to', date: string) => {
    if (!date) {
      setDateRange((prev) => ({
        ...prev,
        [field]: undefined,
      }));
      return;
    }
    
    const selectedDate = new Date(date);
    setDateRange((prev) => ({
      ...prev,
      [field]: selectedDate,
    }));
  };

  const resetDateRange = () => {
    setDateRange({});
  };

  const formatDateForInput = (date?: Date): string => {
    if (!date) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  if (loading) {
    return (
      <div className="bg-white mt-6 p-4 rounded-2xl shadow-md flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <p className="text-sm text-gray-600">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white mt-6 p-4 rounded-2xl shadow-md">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-md font-semibold text-gray-700">Visites par jour</h3>
          <button
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition"
          >
            <Calendar size={16} />
            Filtrer par dates
          </button>
        </div>

        {showDatePicker && (
          <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-gray-200">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Date de début
                  </label>
                  <input
                    type="date"
                    title="Date de début"
                    value={formatDateForInput(dateRange.from)}
                    onChange={(e) => handleDateChange('from', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    title="Date de fin"
                    value={formatDateForInput(dateRange.to)}
                    onChange={(e) => handleDateChange('to', e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              {(dateRange.from || dateRange.to) && (
                <button
                  onClick={resetDateRange}
                  className="flex items-center justify-center gap-2 px-3 py-2 text-sm bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition"
                >
                  <X size={16} />
                  Réinitialiser les dates
                </button>
              )}
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded mb-3">{error}</p>
        )}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Total visites:</span>
            <span className="font-semibold text-blue-600">{totalVisits.toLocaleString()}</span>
          </div>
          {onlineUsers > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-gray-600">En ligne:</span>
              <span className="font-semibold text-green-600">{onlineUsers}</span>
            </div>
          )}
          {(dateRange.from || dateRange.to) && (
            <div className="text-xs text-gray-500 ml-auto">
              Filtre appliqué: {formatDateForInput(dateRange.from)} à {formatDateForInput(dateRange.to)}
            </div>
          )}
        </div>
      </div>

      {visits && visits.length > 0 ? (
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={visits}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              stroke="#9ca3af"
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
              formatter={(value: any) => [value.toLocaleString(), 'Visites']}
            />
            <Line 
              type="monotone" 
              dataKey="count" 
              stroke="#3b82f6" 
              strokeWidth={2}
              dot={{ fill: '#3b82f6', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center min-h-[250px] text-gray-400">
          <p className="text-sm">Aucune donnée de visite disponible</p>
        </div>
      )}
    </div>
  );
}