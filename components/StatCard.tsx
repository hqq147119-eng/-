
import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, trend, colorClass }) => {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-start justify-between">
      <div>
        <p className="text-slate-500 text-sm font-medium mb-1">{label}</p>
        <h3 className="text-2xl font-bold text-slate-900">{typeof value === 'number' ? value.toLocaleString() : value}</h3>
        {trend && (
          <p className="text-xs mt-2 text-emerald-600 font-medium">
            ↑ {trend} <span className="text-slate-400 font-normal ml-1">较上月</span>
          </p>
        )}
      </div>
      <div className={`p-3 rounded-xl ${colorClass}`}>
        {icon}
      </div>
    </div>
  );
};

export default StatCard;
