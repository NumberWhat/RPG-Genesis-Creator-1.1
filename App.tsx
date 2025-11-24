import React, { useState, useEffect } from 'react';
import { Designer } from './components/Designer';
import { Combiner } from './components/Combiner';
import { Asset } from './types';
import { loadAssets, saveAsset, deleteAsset } from './services/db';
import { PenTool, Layers, Database, Settings, X, Key, Save, Trash2 } from 'lucide-react';
import { Button } from './components/Button';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'designer' | 'combiner'>('designer');
  const [assets, setAssets] = useState<Asset[]>([]);
  
  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasCustomKey, setHasCustomKey] = useState(false);

  // Initialize and load assets & settings
  useEffect(() => {
    const init = async () => {
      // Migration: Check if there are assets in localStorage from previous version
      const localData = localStorage.getItem('rpg_assets');
      if (localData) {
        try {
          console.log("Migrating assets from localStorage to IndexedDB...");
          const parsed = JSON.parse(localData) as Asset[];
          for (const a of parsed) {
            await saveAsset(a);
          }
          localStorage.removeItem('rpg_assets'); // Clear localStorage after migration
          console.log("Migration complete.");
        } catch (e) {
          console.error("Migration failed", e);
        }
      }

      // Load all assets from IndexedDB
      const dbAssets = await loadAssets();
      setAssets(dbAssets);

      // Check for custom API key
      const storedKey = localStorage.getItem('rpg_genesis_api_key');
      if (storedKey) {
        setApiKeyInput(storedKey);
        setHasCustomKey(true);
      }
    };

    init();
  }, []);

  const handleSaveAsset = async (newAssetData: Omit<Asset, 'id' | 'createdAt'>) => {
    const newAsset: Asset = {
      ...newAssetData,
      id: Date.now().toString(),
      createdAt: Date.now()
    };
    
    // Save to DB first
    try {
      await saveAsset(newAsset);
      // Then update UI state
      setAssets(prev => [newAsset, ...prev]);
    } catch (e) {
      console.error("Failed to save asset to DB", e);
      alert("Failed to save asset. Database might be full or unavailable.");
    }
  };

  const handleUpdateAsset = async (updatedAsset: Asset) => {
    try {
      await saveAsset(updatedAsset); // upsert in DB
      setAssets(prev => prev.map(a => a.id === updatedAsset.id ? updatedAsset : a));
    } catch (e) {
      console.error("Failed to update asset", e);
      alert("Failed to update asset.");
    }
  };

  const handleDeleteAsset = async (id: string) => {
    if (confirm('Are you sure you want to delete this asset?')) {
      try {
        await deleteAsset(id);
        setAssets(prev => prev.filter(a => a.id !== id));
      } catch (e) {
        console.error("Failed to delete asset", e);
      }
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    if (ids.length === 0) return;
    
    if (confirm(`Are you sure you want to permanently delete these ${ids.length} assets?`)) {
      try {
        for (const id of ids) {
          await deleteAsset(id);
        }
        setAssets(prev => prev.filter(a => !ids.includes(a.id)));
      } catch (e) {
        console.error("Failed to delete assets", e);
        alert("An error occurred while deleting assets.");
      }
    }
  };

  // Settings Handlers
  const handleSaveSettings = () => {
    if (apiKeyInput.trim()) {
      localStorage.setItem('rpg_genesis_api_key', apiKeyInput.trim());
      setHasCustomKey(true);
      alert("API Key saved securely to local storage.");
      setIsSettingsOpen(false);
    }
  };

  const handleClearSettings = () => {
    localStorage.removeItem('rpg_genesis_api_key');
    setApiKeyInput('');
    setHasCustomKey(false);
    alert("Custom API Key removed. Reverting to default key.");
  };

  return (
    <div className="h-screen w-screen bg-slate-900 text-slate-100 flex overflow-hidden font-sans">
      {/* Sidebar / Navigation */}
      <aside className="w-16 md:w-20 bg-slate-950 border-r border-slate-800 flex flex-col items-center py-6 z-20 shrink-0">
        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.5)] mb-8">
           <Database className="text-white w-6 h-6" />
        </div>

        <nav className="flex flex-col gap-4 w-full items-center flex-1">
          <button 
            onClick={() => setActiveTab('designer')}
            className={`p-3 rounded-xl transition-all duration-200 group relative ${
              activeTab === 'designer' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
            title="Designer"
          >
            <PenTool className="w-6 h-6" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-black text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none transition-opacity">
              Designer
            </span>
          </button>

          <button 
            onClick={() => setActiveTab('combiner')}
            className={`p-3 rounded-xl transition-all duration-200 group relative ${
              activeTab === 'combiner' 
                ? 'bg-slate-800 text-blue-400 shadow-inner' 
                : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
            title="Combiner"
          >
            <Layers className="w-6 h-6" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-black text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none transition-opacity">
              Combiner
            </span>
            {assets.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-blue-500 rounded-full"></span>
            )}
          </button>
        </nav>

        {/* Bottom Sidebar Actions */}
        <div className="mt-auto">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className={`p-3 rounded-xl transition-all duration-200 group relative ${
              isSettingsOpen 
                ? 'bg-slate-800 text-blue-400' 
                : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
            title="Settings"
          >
            <Settings className="w-6 h-6" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-black text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none transition-opacity">
              Settings
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden bg-grid-pattern min-w-0">
        {/* Background Pattern CSS inline for simplicity */}
        <style>{`
          .bg-grid-pattern {
            background-image: radial-gradient(#1e293b 1px, transparent 1px);
            background-size: 20px 20px;
          }
        `}</style>

        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-900/0 via-slate-900/0 to-slate-900/50" />
        
        {/* We keep both components mounted to preserve their internal state (inputs, selections) */}
        {/* Designer Tab */}
        <div className={`h-full w-full relative z-10 ${activeTab === 'designer' ? 'block' : 'hidden'}`}>
           <Designer onSaveAsset={handleSaveAsset} />
        </div>

        {/* Combiner Tab */}
        <div className={`h-full w-full relative z-10 ${activeTab === 'combiner' ? 'block' : 'hidden'}`}>
           <Combiner 
            assets={assets} 
            onAddAsset={handleSaveAsset} 
            onDeleteAsset={handleDeleteAsset}
            onUpdateAsset={handleUpdateAsset}
            onBulkDelete={handleBulkDelete}
           />
        </div>
      </main>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-6 max-w-md w-full animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-slate-800 rounded-lg">
                  <Settings className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-100">Settings</h3>
              </div>
              <button 
                onClick={() => setIsSettingsOpen(false)} 
                className="text-slate-500 hover:text-slate-200 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                  <Key className="w-4 h-4 text-yellow-500" />
                  Custom Gemini API Key
                </label>
                <input 
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste your Google Gemini API Key here"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Your key is stored locally in your browser and used directly to communicate with Google's API.
                </p>
                {hasCustomKey && (
                  <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
                    ✓ Custom key is currently active
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-2 border-t border-slate-800">
                <Button 
                  variant="ghost" 
                  onClick={handleClearSettings}
                  className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                  icon={<Trash2 className="w-4 h-4" />}
                >
                  Clear Key
                </Button>
                <div className="flex-1"></div>
                <Button 
                  variant="secondary" 
                  onClick={() => setIsSettingsOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleSaveSettings}
                  icon={<Save className="w-4 h-4" />}
                >
                  Save Settings
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;