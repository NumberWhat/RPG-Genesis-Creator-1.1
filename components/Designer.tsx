import React, { useState, useRef } from 'react';
import { Asset, AssetType, AspectRatio, ArtStyle } from '../types';
import { generateAssetImage } from '../services/geminiService';
import { Button } from './Button';
import { logger } from '../services/logger';
import { Upload, Wand2, Check, Trash2, Image as ImageIcon, Plus } from 'lucide-react';

interface DesignerProps {
  onSaveAsset: (asset: Omit<Asset, 'id' | 'createdAt'>) => void;
}

export const Designer: React.FC<DesignerProps> = ({ onSaveAsset }) => {
  const [prompt, setPrompt] = useState('');
  const [name, setName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>(AssetType.CHARACTER);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [artStyle, setArtStyle] = useState<ArtStyle>(ArtStyle.WESTERN);
  const [tags, setTags] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Unified Image State: Acts as both the base for generation and the result display
  const [activeImage, setActiveImage] = useState<{
    url: string;
    data: string; // Base64 raw
    mimeType: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getMimeTypeFromBase64 = (base64: string): string => {
    if (base64.startsWith('/9j/')) return 'image/jpeg';
    if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
    if (base64.startsWith('R0lG')) return 'image/gif';
    if (base64.startsWith('UklG')) return 'image/webp';
    return 'image/png'; // Default fallback
  };

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    try {
      // Use activeImage as base if available (Image-to-Image), otherwise Text-to-Image
      const base64Data = await generateAssetImage(
        getFullPrompt(), 
        aspectRatio,
        artStyle,
        activeImage ? { data: activeImage.data, mimeType: activeImage.mimeType } : null
      );
      
      const mimeType = getMimeTypeFromBase64(base64Data);

      const newImageData = {
        url: `data:${mimeType};base64,${base64Data}`,
        data: base64Data,
        mimeType: mimeType
      };

      // Update the workspace with the result
      setActiveImage(newImageData);
      
    } catch (error: any) {
      logger.error("Generation failed", { error: error.message, details: error });
    } finally {
      setIsGenerating(false);
    }
  };

  const getFullPrompt = () => {
    let typeContext = "";
    switch (assetType) {
      case AssetType.CHARACTER: typeContext = "Full body character concept art, neutral background."; break;
      case AssetType.ITEM: typeContext = "Game item icon asset, isolated, solid background."; break;
      case AssetType.POSE: typeContext = "Reference mannequin pose, neutral humanoid figure, clear silhouette."; break;
      case AssetType.EXPRESSION: typeContext = "Facial expression close-up sheet."; break;
    }
    return `${typeContext} ${prompt}`;
  };

  const handleAccept = () => {
    if (!activeImage) return;
    
    const saveName = name || `${assetType} - ${new Date().toLocaleTimeString()}`;

    onSaveAsset({
      url: activeImage.url,
      base64Data: activeImage.data,
      mimeType: activeImage.mimeType,
      type: assetType,
      name: saveName,
      tags: tags.split(',').map(t => t.trim()).filter(t => t),
      promptUsed: prompt
    });
    
    logger.success("Asset accepted and saved to library", { name: saveName, type: assetType });
    
    // Optional: Clear name after save, but keep image for further iteration
    if (!name) setName(''); 
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      setActiveImage({
        data: base64,
        mimeType: file.type,
        url: result
      });
      logger.info("Image uploaded to workspace", { fileName: file.name, type: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleDiscard = () => {
    if (confirm("Are you sure you want to discard this image?")) {
        setActiveImage(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        logger.info("Workspace image discarded");
    }
  };

  const handleNew = () => {
    if (confirm("Clear workspace to start new?")) {
      setActiveImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      logger.info("Workspace cleared for new project");
    }
  };

  const ratios: AspectRatio[] = ["1:1", "3:4", "4:3", "9:16", "16:9"];

  return (
    <div className="h-full flex flex-col lg:flex-row gap-4 p-4 animate-fade-in overflow-hidden">
      {/* Left Control Panel */}
      <div className="flex-1 flex flex-col gap-4 max-w-md h-full overflow-y-auto pr-2 custom-scrollbar min-h-0 min-w-0">
        <div>
          <h2 className="text-xl font-bold text-slate-100 mb-1">Designer</h2>
          <p className="text-xs text-slate-400">Create standard assets. Upload an image to the canvas to modify it.</p>
        </div>

        <div className="space-y-4 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
           {/* Asset Type Selector */}
           <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Asset Type</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(AssetType).map((type) => (
                <button
                  key={type}
                  onClick={() => setAssetType(type)}
                  className={`px-2 py-1.5 text-xs rounded-md border transition-colors ${
                    assetType === type 
                      ? 'bg-blue-600/20 border-blue-500 text-blue-400' 
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Art Style Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Art Style</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(ArtStyle).map((style) => (
                <button
                  key={style}
                  onClick={() => setArtStyle(style)}
                  className={`px-2 py-1.5 text-xs rounded-md border transition-colors ${
                    artStyle === style 
                      ? 'bg-purple-600/20 border-purple-500 text-purple-400' 
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Aspect Ratio</label>
            <div className="grid grid-cols-5 gap-2">
              {ratios.map((r) => (
                <button
                  key={r}
                  onClick={() => setAspectRatio(r)}
                  className={`px-1 py-1.5 text-xs rounded-md border transition-colors ${
                    aspectRatio === r 
                      ? 'bg-blue-600/20 border-blue-500 text-blue-400' 
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-3">
             <div>
               <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Asset Name (Optional)</label>
               <input 
                 type="text" 
                 value={name}
                 onChange={(e) => setName(e.target.value)}
                 placeholder="e.g., Rusty Iron Sword"
                 className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
               />
             </div>
 
             <div>
               <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Tags</label>
               <input 
                 type="text" 
                 value={tags}
                 onChange={(e) => setTags(e.target.value)}
                 placeholder="fantasy, old, damaged... (comma separated)"
                 className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
               />
             </div>
 
             <div>
               <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Prompt</label>
               <textarea 
                 value={prompt}
                 onChange={(e) => setPrompt(e.target.value)}
                 placeholder={`Describe the ${assetType.toLowerCase()}...`}
                 className="w-full h-28 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none resize-none"
               />
             </div>
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={!prompt} 
            isLoading={isGenerating}
            className="w-full"
            icon={<Wand2 />}
          >
            {activeImage ? 'Generate Variation' : 'Generate Asset'}
          </Button>
          
          {activeImage && (
             <p className="text-[10px] text-center text-slate-500 mt-1">
               Generating will modify the current workspace image.
             </p>
          )}
        </div>
      </div>

      {/* Right Unified Workspace Panel */}
      {/* min-w-0 ensures flex children don't overflow parent */}
      <div className="flex-[2] flex flex-col h-full bg-slate-950 rounded-xl border border-slate-800 overflow-hidden relative group min-h-0 min-w-0">
        
        {/* Floating Toolbar */}
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
          
          <Button 
             variant="secondary" 
             onClick={() => fileInputRef.current?.click()}
             title="Upload/Replace Image"
             icon={<Upload />}
             className="shadow-lg bg-slate-800/80 backdrop-blur border border-slate-700 text-xs py-1.5 h-8"
          >
            Upload
          </Button>

          {activeImage && (
             <Button 
                variant="secondary" 
                onClick={handleNew}
                title="Start New"
                icon={<Plus className="w-4 h-4" />}
                className="shadow-lg bg-slate-800/80 backdrop-blur border border-slate-700 text-xs py-1.5 h-8"
             >
               New
             </Button>
          )}

          {activeImage && (
            <>
              <Button 
                variant="danger" 
                onClick={handleDiscard}
                title="Discard Image"
                icon={<Trash2 className="w-4 h-4" />}
                className="shadow-lg bg-slate-800/80 backdrop-blur border border-slate-700 text-xs py-1.5 h-8"
              >
                Discard
              </Button>
              <Button 
                onClick={handleAccept} 
                title="Accept and Save to Library"
                icon={<Check />}
                className="shadow-lg bg-green-600 hover:bg-green-500 text-xs py-1.5 h-8"
              >
                Accept
              </Button>
            </>
          )}
        </div>

        {/* Canvas Area */}
        <div 
          className={`flex-1 relative w-full h-full min-h-0 bg-slate-900/50 ${!activeImage ? 'cursor-pointer hover:bg-slate-900/30' : ''}`}
          onClick={() => !activeImage && fileInputRef.current?.click()}
        >
          {activeImage ? (
             // Strictly contained image with absolute positioning
             <img 
               key={activeImage.url} // Force re-render on url change
               src={activeImage.url} 
               alt="Workspace" 
               className="absolute inset-0 w-full h-full object-contain mx-auto" 
             />
          ) : (
             <div className="absolute inset-0 flex items-center justify-center">
               <div className="text-center text-slate-500 space-y-4">
                  <div className="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center mx-auto border-2 border-dashed border-slate-700 group-hover:border-blue-500/50 transition-colors">
                     <ImageIcon className="w-8 h-8 opacity-50" />
                  </div>
                  <div>
                     <h3 className="text-lg font-medium text-slate-300">Empty Workspace</h3>
                     <p className="text-sm">Click to upload a base image, or generate from scratch.</p>
                  </div>
               </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};