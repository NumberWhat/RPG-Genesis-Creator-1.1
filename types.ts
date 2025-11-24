export enum AssetType {
  CHARACTER = 'Character',
  ITEM = 'Item',
  POSE = 'Pose',
  BACKGROUND = 'Background',
  EXPRESSION = 'Expression',
  OTHER = 'Other'
}

export enum ArtStyle {
  ANIME = 'Anime',
  WESTERN = 'Western Fantasy',
  REALISTIC = 'Realistic'
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "16:9" | "9:16";

export interface Asset {
  id: string;
  url: string; // Blob URL for display
  base64Data: string; // Raw data for API
  mimeType: string;
  type: AssetType;
  name: string;
  tags: string[];
  createdAt: number;
  promptUsed: string;
}

export interface GenerationConfig {
  prompt: string;
  negativePrompt?: string;
  assetType: AssetType;
  tags: string[];
  name: string;
  baseImage?: {
    data: string;
    mimeType: string;
  } | null;
}

export interface CompositionConfig {
  selectedAssetIds: string[];
  prompt: string;
}