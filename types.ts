import React from 'react';

// Exportado do Generator.tsx para ser usado globalmente
export type TextStyleId = 'modern' | 'retail' | 'luxury' | 'viral' | 'neon' | 'handwritten' | 'minimal' | 'badge' | 'sign' | 'signTransparent';

export interface BusinessProfile {
  name: string;
  industry: string;
  description?: string; // New context field
  website?: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  slogan?: string;
  /** Zoom do logo dentro do círculo (avatar). 1 = 100%, 0.5 = menor, 2 = maior */
  logoScale?: number;
}

export type CardFormat = 'feed' | 'story' | 'reel' | 'carousel';

export interface CardRequest {
  topic: string; // The core message or promotion
  format: CardFormat;
  tone: string;
}

export interface GeneratedContent {
  id: string;
  imageUrl: string;
  headline: string;
  subHeadline?: string; // New field for secondary text on image
  cta?: string; // Call to Action - chamada para ação
  caption: string;
  hashtags: string[];
  timestamp: number;
  format: CardFormat;
  // Per-card design settings
  textColor: 'white' | 'black' | 'brand' | string; // Aceita cores predefinidas ou hex personalizado
  subHeadlineColor: 'white' | 'black' | 'brand' | string; // Cor independente para o subtítulo
  ctaColor: 'white' | 'black' | 'brand' | string; // Cor independente para o CTA
  textPosition: 'top' | 'center' | 'bottom' | 'split';
  /** Offset horizontal do título no modo split (%). Negativo = esquerda, positivo = direita. */
  splitTitleOffsetX?: number;
  /** Offset vertical do título no modo split (%). Valores negativos = mais acima. */
  splitTitleOffsetY?: number;
  /** Offset horizontal do bloco subtítulo+CTA no modo split (%). */
  splitBottomOffsetX?: number;
  /** Offset vertical do bloco subtítulo+CTA no modo split (%). Valores positivos = mais abaixo. */
  splitBottomOffsetY?: number;
  textStyle: TextStyleId;
  logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  logoDisplayMode: 'logo-name' | 'logo-only'; // Exibir logo com nome ou apenas logo
  // Componentes visuais da skill
  slideType?: 'hero' | 'problem' | 'solution' | 'features' | 'details' | 'howto' | 'cta';
  pills?: string[];
  features?: { icon: string; label: string; description: string }[];
  steps?: { number: string; title: string; description: string }[];
}

export interface NavigationItem {
  name: string;
  icon: React.ReactNode;
  id: string;
}

// Estado para o componente Gerador, a ser persistido em App.tsx
export interface GeneratorState {
  mode: 'ai' | 'upload' | 'prompt';
  topic: string;
  customImagePrompt: string;
  format: CardFormat;
  carouselSlidesCount: number;
  tone: string;
  language: string;
  isGenerating: boolean;
  isTextGenerating: boolean;
  result: GeneratedContent[] | null;
  errorMsg: string | null;
  uploadedImage: string | null;
  editableHeadline: string;
  editableSubHeadline: string;
  editableCta: string;
  editableCaption: string;
  // These now represent the ACTIVE slide's settings in the UI
  textColor: 'white' | 'black' | 'brand' | string; // Aceita cores predefinidas ou hex personalizado
  subHeadlineColor: 'white' | 'black' | 'brand' | string; // Cor independente para o subtítulo
  ctaColor: 'white' | 'black' | 'brand' | string; // Cor independente para o CTA
  textPosition: 'top' | 'center' | 'bottom' | 'split';
  textStyle: TextStyleId;
  logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  logoDisplayMode: 'logo-name' | 'logo-only'; // Exibir logo com nome ou apenas logo
}