import React from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Header({ activeTab, onTabChange, onAddNew }) {
  const navigate = useNavigate();

  const handleAdd = () => {
    if (onAddNew) {
      onAddNew();
    } else {
      navigate('/add-company');
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'portfolio', label: 'Portfolio' },
    { id: 'issues', label: 'Issues' },
  ];

  return (
    <header className="px-6 py-4">
      <div className="flex items-center justify-between">
        <nav className="flex items-center gap-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => onTabChange && onTabChange(t.id)}
              className={`text-sm font-medium px-3 py-2 rounded ${activeTab === t.id ? 'text-guardian-navy' : 'text-gray-600 hover:text-gray-800'}`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button onClick={handleAdd} className="inline-flex items-center gap-2 bg-[#22C55E] text-white px-4 py-2 rounded-full text-sm">
            <Plus size={14} /> Add New
          </button>
        </div>
      </div>
    </header>
  );
}