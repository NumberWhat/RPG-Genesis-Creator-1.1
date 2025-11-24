
import { GoogleGenAI } from "@google/genai";
import { ArtStyle } from "../types";
import { logger } from "./logger";

const getAiClient = () => {
  // Priority 1: User Custom Key (localStorage)
  const customKey = localStorage.getItem('rpg_genesis_api_key');
  if (customKey) {
    return new GoogleGenAI({ apiKey: customKey });
  }

  // Priority 2: Vite Environment Variable (Standard for Vercel/Vite)
  if (import.meta.env.VITE_API_KEY) {
    return new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY });
  }

  // Priority 3: Process Env (Safe Access fallback)
  try {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      // @ts-ignore
      return new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
  } catch (e) {
    // Ignore process access errors
  }

  const errorMsg = "API Key not found. Please set a custom API Key in Settings.";
  logger.error(errorMsg);
  throw new Error(errorMsg);
};

const getStylePrompt = (style: ArtStyle): string => {
  switch (style) {
    case ArtStyle.ANIME:
      return "Japanese Anime style, cel shaded, vibrant colors, clear lines, 2D aesthetic.";
    case ArtStyle.WESTERN:
      return "Western Fantasy RPG style, D&D handbook art style, oil painting texture, detailed, semi-realistic, dramatic lighting.";
    case ArtStyle.REALISTIC:
      return "Photorealistic, 8k resolution, highly detailed textures, cinematic lighting, unreal engine 5 render style.";
    default:
      return "";
  }
};

/**
 * Generates a single asset image. 
 * If a baseImage is provided, it performs image editing/variation.
 */
export const generateAssetImage = async (
  prompt: string,
  aspectRatio: string = "1:1",
  style: ArtStyle = ArtStyle.WESTERN,
  baseImage?: { data: string; mimeType: string } | null
): Promise<string> => {
  try {
    logger.info("Starting Asset Generation", { prompt, aspectRatio, style, hasBaseImage: !!baseImage });
    
    const ai = getAiClient();
    const model = 'gemini-2.5-flash-image';
    const styleContext = getStylePrompt(style);
    const fullPrompt = `${styleContext} ${prompt}`;

    let contents: any = {};

    if (baseImage) {
      // Image-to-Image or Editing context
      contents = {
        parts: [
          { text: fullPrompt },
          {
            inlineData: {
              mimeType: baseImage.mimeType,
              data: baseImage.data
            }
          }
        ]
      };
    } else {
      // Text-to-Image
      contents = {
        parts: [{ text: fullPrompt }]
      };
    }

    logger.info("Sending request to Gemini", { model });

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        }
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        logger.success("Asset Generation Successful");
        return part.inlineData.data;
      }
    }

    const noDataError = "No image data received from Gemini.";
    logger.error(noDataError, { response });
    throw new Error(noDataError);

  } catch (error: any) {
    // Log the full error structure for debugging
    logger.error("Gemini Generation Error", { 
      message: error.message, 
      status: error.status, 
      details: error 
    });
    throw error;
  }
};

/**
 * Combines multiple assets into a new scene.
 */
export const generateCompositeImage = async (
  prompt: string,
  referenceImages: { data: string; mimeType: string; type: string; name: string }[],
  aspectRatio: string = "4:3",
  style: ArtStyle = ArtStyle.WESTERN
): Promise<string> => {
  try {
    logger.info("Starting Composition Generation", { 
      prompt, 
      assetCount: referenceImages.length, 
      aspectRatio, 
      style 
    });

    const ai = getAiClient();
    const model = 'gemini-2.5-flash-image';
    const styleContext = getStylePrompt(style);

    let systemContext = `You are an expert RPG concept artist. Create an image in ${styleContext}. Combine the following reference images into a single cohesive illustration.\n`;
    
    referenceImages.forEach((img, index) => {
      systemContext += `[Reference Image ${index + 1}]: Type: ${img.type}, Name: ${img.name}.\n`;
    });

    systemContext += `\nUser Instruction: ${prompt}\n`;
    systemContext += "Ensure visual consistency with the provided character/item designs and the chosen art style. Apply the provided pose if applicable.";

    const parts: any[] = [{ text: systemContext }];

    referenceImages.forEach((img) => {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data
        }
      });
    });

    logger.info("Sending composition request to Gemini", { model });

    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio, 
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        logger.success("Composition Generation Successful");
        return part.inlineData.data;
      }
    }

    const noDataError = "No composite image data received from Gemini.";
    logger.error(noDataError, { response });
    throw new Error(noDataError);

  } catch (error: any) {
    logger.error("Gemini Composition Error", { 
      message: error.message, 
      status: error.status, 
      details: error 
    });
    throw error;
  }
};
