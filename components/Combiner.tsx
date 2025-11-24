import React, { useState, useRef } from 'react';
import { Asset, AssetType, AspectRatio, ArtStyle } from '../types';
import { AssetCard } from './AssetCard';
import { Button } from './Button';
import { generateCompositeImage } from '../services/geminiService';
import { logger } from '../services/logger';
import { Layers, Sparkles, RefreshCw, Upload, Trash2, X } from 'lucide-react';

interface CombinerProps {
  assets: Asset[];
  onAddAsset: (asset: Omit<Asset, 'id' | 'createdAt'>) => void;
  onDeleteAsset?: (id: string) => void;
  onUpdateAsset?: (asset: Asset) => void;
  onBulkDelete?: (ids: string[]) => void;
}

export const Combiner: React.FC<CombinerProps> = ({ assets, onAddAsset, onDeleteAsset, onUpdateAsset, onBulkDelete }) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("4:3");
  const [artStyle, setArtStyle] = useState<ArtStyle>(ArtStyle.WESTERN);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  
  // Edit Modal State
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [editTags, setEditTags] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (asset: Asset) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(asset.id)) {
      newSet.delete(asset.id);
    } else {
      newSet.add(asset.id);
    }
    setSelectedIds(newSet);
  };

  const getMimeTypeFromBase64 = (base64: string): string => {
    if (base64.startsWith('/9j/')) return 'image/jpeg';
    if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
    if (base64.startsWith('R0lG')) return 'image/gif';
    if (base64.startsWith('UklG')) return 'image/webp';
    return 'image/png'; // Default fallback
  };

  const handleCombine = async () => {
    if (selectedIds.size === 0) return;
    setIsGenerating(true);

    const selectedAssets = assets.filter(a => selectedIds.has(a.id));
    
    // Prepare data for service
    const referenceImages = selectedAssets.map(a => ({
      data: a.base64Data,
      mimeType: a.mimeType,
      type: a.type,
      name: a.name
    }));

    try {
      const base64Data = await generateCompositeImage(
        prompt || "Combine these elements naturally.", 
        referenceImages,
        aspectRatio,
        artStyle
      );
      
      const mimeType = getMimeTypeFromBase64(base64Data);
      setResultImage(`data:${mimeType};base64,${base64Data}`);
      logger.success("Composite image generated successfully");

    } catch (error: any) {
      logger.error("Combination failed", { error: error.message, details: error });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      
      // Add directly to library with default metadata
      onAddAsset({
        url: result,
        base64Data: base64,
        mimeType: file.type,
        type: AssetType.OTHER,
        name: file.name.split('.')[0],
        tags: ['imported'],
        promptUsed: 'Imported manually'
      });
      logger.info("Asset imported manually", { fileName: file.name });
    };
    reader.readAsDataURL(file);
    
    // Reset input
    e.target.value = '';
  };

  const handleBatchDelete = () => {
    if (onBulkDelete && selectedIds.size > 0) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set()); 
    }
  };

  const openEditModal = (asset: Asset) => {
    setEditingAsset(asset);
    setEditTags(asset.tags.join(', '));
  };

  const saveEdit = () => {
    if (editingAsset && onUpdateAsset) {
      onUpdateAsset({
        ...editingAsset,
        tags: editTags.split(',').map(t => t.trim()).filter(t => t)
      });
      logger.info("Asset tags updated", { assetId: editingAsset.id });
      setEditingAsset(null);
    }
  };

  // Group assets for easier browsing
  const assetsByType = assets.reduce((acc, asset) => {
    if (!acc[asset.type]) acc[asset.type] = [];
    acc[asset.type].push(asset);
    return acc;
  }, {} as Record<AssetType, Asset[]>);

  const ratios: AspectRatio[] = ["1:1", "3:4", "4:3", "9:16", "16:9"];

  return (
    <div className="h-full flex flex-col animate-fade-in overflow-hidden relative">
      <div className="p-6 pb-0">
         <h2 className="text-xl font-bold text-slate-100 mb-1">Combiner</h2>
         <p className="text-sm text-slate-400">Select standard assets from your library and fuse them.</p>
      </div>

      <div className="flex flex-1 overflow-hidden p-6 gap-6">
        {/* Left: Asset Library Browser */}
        <div className="flex-1 flex flex-col min-w-[300px] bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4" /> Asset Library
            </h3>
            <div>
              <input type="file" ref={fileInputRef} onChange={handleFileImport} className="hidden" accept="image/*" />
              <button 
                onClick={handleImportClick}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-blue-400 transition-colors flex items-center gap-1 text-xs font-medium"
                title="Import Image from Computer"
              >
                <Upload className="w-3.5 h-3.5" /> Import
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
            {assets.length === 0 && (
               <div className="text-center py-10 text-slate-500">
                 No assets found. Go to Designer to create some, or click Import to add files.
               </div>
            )}

            {(Object.entries(assetsByType) as [string, Asset[]][]).map(([type, typeAssets]) => (
              <div key={type}>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 ml-1 sticky top-0 bg-slate-900/90 p-2 z-10 backdrop-blur">
                  {type}
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {typeAssets.map(asset => (
                    <AssetCard 
                      key={asset.id} 
                      asset={asset} 
                      selected={selectedIds.has(asset.id)}
                      onSelect={handleSelect}
                      onDelete={onDeleteAsset}
                      onEdit={openEditModal}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          <div className="p-4 border-t border-slate-800 bg-slate-900">
             <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{selectedIds.size} assets selected</span>
                <div className="flex gap-2">
                  {selectedIds.size > 0 && onBulkDelete && (
                    <button 
                      onClick={handleBatchDelete}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete Selected
                    </button>
                  )}
                  {selectedIds.size > 0 && (
                     <button 
                       onClick={() => setSelectedIds(new Set())}
                       className="text-xs text-blue-400 hover:text-blue-300"
                     >
                       Clear Selection
                     </button>
                  )}
                </div>
             </div>
          </div>
        </div>

        {/* Middle/Right: Composition Controls & Output */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Control Bar */}
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 space-y-4">
             <div className="flex flex-col gap-4">
               {/* Top Row: Art Style & Ratio */}
               <div className="flex justify-between items-start gap-4">
                 <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Art Style</label>
                    <div className="flex bg-slate-900 rounded-md p-0.5 gap-0.5">
                      {Object.values(ArtStyle).map((style) => (
                        <button
                          key={style}
                          onClick={() => setArtStyle(style)}
                          className={`px-2 py-1 text-[10px] rounded transition-colors ${
                            artStyle === style 
                              ? 'bg-purple-600 text-white' 
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                 </div>

                 <div className="flex flex-col gap-1.5 items-end">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ratio</label>
                    <div className="flex bg-slate-900 rounded-md p-0.5">
                      {ratios.map((r) => (
                        <button
                          key={r}
                          onClick={() => setAspectRatio(r)}
                          className={`px-2 py-1 text-[10px] rounded transition-colors ${
                            aspectRatio === r 
                              ? 'bg-blue-600 text-white' 
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                 </div>
               </div>
             </div>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe how to combine them (e.g., 'Lina holding the rusty sword in a victory pose')..."
              className="w-full h-20 bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none resize-none"
            />
            <Button 
              onClick={handleCombine} 
              disabled={selectedIds.size === 0} 
              isLoading={isGenerating}
              loadingText="Fusing Elements..."
              className="w-full"
              icon={<Sparkles />}
            >
              Fuse Assets
            </Button>
          </div>

          {/* Output Area */}
          <div className="flex-1 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center relative overflow-hidden min-h-0 min-w-0">
             {resultImage ? (
               <div className="absolute inset-0 p-4 flex flex-col items-center justify-center">
                 <img src={resultImage} alt="Composite Result" className="absolute inset-0 w-full h-full object-contain mx-auto shadow-2xl rounded-lg" />
                 <div className="absolute top-4 right-4 z-10">
                   <Button variant="secondary" onClick={() => setResultImage(null)} icon={<RefreshCw />}>New</Button>
                 </div>
               </div>
             ) : (
               <div className="text-center text-slate-600 max-w-xs">
                 <Layers className="w-12 h-12 mx-auto mb-3 opacity-30" />
                 <p className="text-sm">Select assets from the left and describe the composition to generate a scene.</p>
               </div>
             )}
          </div>
        </div>
      </div>

      {/* Edit Tags Modal */}
      {editingAsset && (
        <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-2xl p-6 max-w-md w-full animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-100">Edit Asset</h3>
              <button onClick={() => setEditingAsset(null)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex gap-4 mb-4">
              <div className="w-20 h-20 bg-slate-900 rounded border border-slate-700 overflow-hidden shrink-0">
                <img src={editingAsset.url} alt={editingAsset.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-200">{editingAsset.name}</p>
                <p className="text-xs text-slate-500 uppercase">{editingAsset.type}</p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{editingAsset.promptUsed}</p>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Tags</label>
              <input 
                type="text" 
                value={editTags} 
                onChange={(e) => setEditTags(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
                placeholder="Comma separated tags..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditingAsset(null)}>Cancel</Button>
              <Button onClick={saveEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};