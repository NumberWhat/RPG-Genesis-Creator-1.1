import React from 'react';
import { Asset } from '../types';
import { Trash2, CheckCircle, Pencil } from 'lucide-react';

interface AssetCardProps {
  asset: Asset;
  selected?: boolean;
  onSelect?: (asset: Asset) => void;
  onDelete?: (id: string) => void;
  onEdit?: (asset: Asset) => void;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset, selected, onSelect, onDelete, onEdit }) => {
  return (
    <div 
      className={`group relative rounded-lg overflow-hidden border transition-all cursor-pointer ${
        selected 
          ? 'border-blue-500 ring-2 ring-blue-500/50 bg-slate-800' 
          : 'border-slate-700 bg-slate-800 hover:border-slate-500'
      }`}
      onClick={() => onSelect && onSelect(asset)}
    >
      <div className="aspect-square w-full overflow-hidden bg-slate-900">
        <img 
          src={asset.url} 
          alt={asset.name} 
          className="w-full h-full object-cover transition-transform group-hover:scale-105"
        />
      </div>
      
      {/* Overlay Info */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2">
        <div className="flex justify-between items-end">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-200 truncate">{asset.name}</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">{asset.type}</p>
          </div>
          {selected && <CheckCircle className="w-5 h-5 text-blue-400 shrink-0 ml-2" />}
        </div>
      </div>

      {/* Hover Actions */}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {onEdit && (
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onEdit(asset);
            }}
            className="p-1.5 rounded-full bg-black/50 hover:bg-blue-600 text-white transition-colors"
            title="Edit Tags"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        {onDelete && (
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onDelete(asset.id);
            }}
            className="p-1.5 rounded-full bg-black/50 hover:bg-red-600 text-white transition-colors"
            title="Delete Asset"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      
      {/* Tags */}
      <div className="absolute top-2 left-2 flex flex-wrap gap-1 opacity-0 group-hover:opacity-100 transition-opacity max-w-[70%]">
        {asset.tags.slice(0, 2).map(tag => (
          <span key={tag} className="px-1.5 py-0.5 rounded bg-black/50 backdrop-blur-sm text-[9px] text-slate-200 truncate max-w-full">
            #{tag}
          </span>
        ))}
        {asset.tags.length > 2 && (
          <span className="px-1.5 py-0.5 rounded bg-black/50 backdrop-blur-sm text-[9px] text-slate-200">
            +{asset.tags.length - 2}
          </span>
        )}
      </div>
    </div>
  );
};