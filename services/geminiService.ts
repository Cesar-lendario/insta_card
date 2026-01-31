import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

/**
 * Chama a API de texto via Vercel Serverless Function (evita CORS)
 */
const callGrokAPI = async (systemPrompt: string, userPrompt: string): Promise<string> => {
  const response = await fetch("/api/generate-text", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ systemPrompt, userPrompt })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `API Error: ${response.status}`);
  }

  const data = await response.json();
  return data.content || "";
};

/**
 * Chama a API de imagens via Vercel Serverless Function (evita CORS)
 * Usa o modelo grok-2-image-1212 da xAI
 */
const callImageAPI = async (prompt: string): Promise<string> => {
  const response = await fetch("/api/generate-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || `Image API Error: ${response.status}`);
  }

  const data = await response.json();
  return data.imageUrl;
};

/**
 * Fallback: Gera URL de imagem usando Picsum
 */
const getImageFromPicsum = (width: number, height: number): string => {
  const seed = Date.now() + Math.floor(Math.random() * 10000);
  return `https://picsum.photos/seed/${seed}/${width}/${height}`;
};

/**
 * Gera o texto do card (Legenda, Hashtags, Títulos) usando a API do Grok.
 */
export const generateCardText = async (
  profile: BusinessProfile,
  topic: string,
  tone: string,
  language: string,
  isVariation: boolean = false
): Promise<{ caption: string; hashtags: string[]; headline: string; subHeadline: string; imagePrompt: string }> => {
  try {
    const businessName = profile.name || "Empresa";
    const businessIndustry = profile.industry || "Serviços Gerais";
    const businessContext = profile.description ? `Contexto da Empresa: ${profile.description}` : "";
    
    const variationInstruction = isVariation
      ? "IMPORTANTE: Este é um pedido de VARIAÇÃO. Gere manchetes e legendas com estilo, palavras e emojis completamente diferentes da versão anterior."
      : "";

    const systemPrompt = `Você é um especialista em Marketing Digital, Social Media e Direção de Arte para Instagram no idioma ${language}.
Seu objetivo é criar conteúdo VIRAL, IMPACTANTE e VISUALMENTE MARCANTE para a empresa: ${businessName} (${businessIndustry}).
${businessContext}

INSTRUÇÕES DE RESPOSTA:
Você DEVE retornar APENAS um objeto JSON válido (sem markdown, sem \`\`\`) seguindo este esquema:
{
  "headline": "Título curto e impactante para a imagem (Max 5 palavras)",
  "subHeadline": "Subtítulo ou Chamada para Ação curta (Max 8 palavras)",
  "caption": "Legenda completa para o post, engajadora e bem formatada com quebras de linha.",
  "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5"],
  "imagePrompt": "PROMPT DETALHADO EM INGLÊS - MUITO IMPORTANTE"
}

REGRAS PARA O imagePrompt (CRÍTICO - SIGA À RISCA):
O imagePrompt deve ser uma descrição ULTRA-DETALHADA em inglês para gerar uma imagem de ALTO IMPACTO VISUAL estilo publicidade profissional.

INCLUA OBRIGATORIAMENTE:
1. CORES VIBRANTES: Especifique uma paleta de cores marcante (ex: "vibrant yellow and electric blue gradient background", "bold red and orange tones", "neon green accents")
2. ILUMINAÇÃO DRAMÁTICA: Use termos como "dramatic studio lighting", "golden hour glow", "cinematic lighting with rim light", "high contrast lighting"
3. COMPOSIÇÃO PROFISSIONAL: "rule of thirds composition", "dynamic diagonal lines", "centered subject with bokeh background"
4. ESTILO VISUAL: "advertising photography style", "commercial product shot", "editorial magazine quality", "social media marketing aesthetic"
5. ATMOSFERA: "energetic and dynamic mood", "premium luxury feel", "urgent promotional vibe", "modern and bold atmosphere"
6. DETALHES TÉCNICOS: "8K ultra HD quality", "sharp focus", "professional color grading", "depth of field"

EVITE: Imagens genéricas, fundos brancos simples, fotos de banco de imagens comuns.
BUSQUE: Visuais que PARAM O SCROLL, cores que CHAMAM ATENÇÃO, composições MEMORÁVEIS.`;

    const userPrompt = `Tópico do Post: ${topic}
Tom de Voz: ${tone}
${variationInstruction}

Gere o conteúdo em JSON agora.`;

    const responseText = await callGrokAPI(systemPrompt, userPrompt);
    
    // Limpar a resposta de possíveis marcadores markdown
    let jsonStr = responseText.trim();
    if (jsonStr.startsWith("```json")) {
      jsonStr = jsonStr.slice(7);
    }
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith("```")) {
      jsonStr = jsonStr.slice(0, -3);
    }
    jsonStr = jsonStr.trim();

    return JSON.parse(jsonStr);

  } catch (error) {
    console.error("Erro ao gerar texto com Grok:", error);
    // Fallback estático
    return {
      headline: topic.length > 20 ? `${topic.substring(0, 18)}...` : topic,
      subHeadline: "Confira!",
      caption: `Confira as novidades sobre ${topic} na ${profile.name}! Entre em contato para saber mais.`,
      hashtags: ["#novidade", "#instagram", "#business", "#empreendedorismo", "#sucesso"],
      imagePrompt: `Professional photo of ${topic}, high quality, business style`
    };
  }
};

/**
 * Gera uma imagem usando a API de Imagens da xAI (grok-2-image-1212)
 */
export const generateCardImage = async (
  profile: BusinessProfile,
  topic: string,
  headline: string,
  format: CardFormat,
  tone: string,
  customPrompt?: string,
  isVariation: boolean = false,
  aiOptimizedPrompt?: string
): Promise<string> => {
  try {
    const t = tone.toLowerCase();
    
    // Paletas de cores vibrantes por tom
    const colorPalettes: Record<string, string> = {
      luxuoso: "rich gold and deep black color scheme, champagne tones, metallic accents, warm amber highlights",
      minimalista: "clean white with bold accent color pop, monochromatic with single vibrant highlight, elegant contrast",
      divertido: "vibrant rainbow colors, electric blue and hot pink, neon yellow and orange gradient, playful color explosion",
      urgente: "bold red and yellow warning colors, high contrast black and gold, urgent orange and white, attention-grabbing crimson",
      amigável: "warm sunset orange and teal, friendly blue and coral, inviting green and cream tones",
      profissional: "corporate blue gradient with gold accents, sleek silver and navy, modern teal and charcoal"
    };

    // Atmosferas cinematográficas por tom
    const atmospheres: Record<string, string> = {
      luxuoso: "cinematic golden hour lighting, elegant bokeh background, premium studio setup, luxury magazine editorial style, sophisticated rim lighting",
      minimalista: "soft diffused natural light, clean negative space, subtle shadows, Scandinavian aesthetic, zen-like calm atmosphere",
      divertido: "energetic colorful lighting, dynamic motion blur effects, party atmosphere, vibrant neon glow, festival energy",
      urgente: "dramatic high contrast lighting, bold spotlight effect, dynamic action freeze frame, intense promotional energy, flash sale atmosphere",
      amigável: "warm inviting natural light, cozy lifestyle setting, approachable and welcoming mood, authentic candid feel",
      profissional: "corporate studio lighting, sharp professional focus, business magazine quality, confident executive atmosphere"
    };

    // Determinar paleta e atmosfera baseado no tom
    let colorPalette = colorPalettes.profissional;
    let atmosphere = atmospheres.profissional;
    
    for (const [key, value] of Object.entries(colorPalettes)) {
      if (t.includes(key)) {
        colorPalette = value;
        atmosphere = atmospheres[key];
        break;
      }
    }

    // Usar a cor da marca como referência se disponível
    const brandColorHint = profile.primaryColor 
      ? `incorporating brand color similar to ${profile.primaryColor} as accent` 
      : "";

    // Estilo visual base para todas as imagens
    const visualStyle = `
      advertising photography masterpiece,
      social media marketing visual,
      scroll-stopping composition,
      ${colorPalette},
      ${atmosphere},
      ${brandColorHint},
      dynamic diagonal composition,
      professional color grading,
      8K ultra high definition,
      sharp focus with cinematic depth of field,
      dramatic visual impact,
      modern bold aesthetic,
      absolutely no text or watermarks
    `.replace(/\s+/g, ' ').trim();

    let finalPrompt = "";
    
    if (customPrompt && !customPrompt.startsWith('manual_upload:')) {
      // Prompt customizado do usuário + melhorias visuais
      finalPrompt = `${customPrompt}. Style: ${visualStyle}`;
    } else if (aiOptimizedPrompt) {
      // Prompt otimizado pela IA + melhorias visuais
      finalPrompt = `${aiOptimizedPrompt}. Enhanced with: ${visualStyle}`;
    } else {
      // Prompt gerado automaticamente
      finalPrompt = `
        Stunning professional photo for ${profile.industry || 'business'} advertising campaign.
        Subject: ${topic}.
        ${visualStyle}
      `.replace(/\s+/g, ' ').trim();
    }

    // Chamar a API de Imagens xAI via Vercel
    const imageUrl = await callImageAPI(finalPrompt);
    return imageUrl;

  } catch (error: any) {
    console.error("Erro ao gerar imagem com xAI:", error);
    
    // Fallback: usar Picsum
    const width = format === 'story' ? 1080 : 1080;
    const height = format === 'story' ? 1920 : 1080;
    return getImageFromPicsum(width, height);
  }
};


/**
 * Gera um roteiro para carrossel usando a API do Grok.
 */
const generateCarouselScript = async (
  profile: BusinessProfile,
  topic: string,
  tone: string,
  language: string,
  slidesCount: number
): Promise<{ main_caption: string; hashtags: string[]; slides: { headline: string; sub_headline: string; image_prompt: string }[] }> => {
  
  const systemPrompt = `Você é um Diretor de Arte e roteirista de conteúdo especialista em Marketing Digital para Instagram no idioma ${language}.
Sua tarefa é criar um roteiro de carrossel VISUALMENTE IMPACTANTE de ${slidesCount} slides para a empresa: ${profile.name} (${profile.industry}).
Contexto: ${profile.description}

INSTRUÇÕES DE RESPOSTA:
Retorne APENAS um objeto JSON válido (sem markdown, sem \`\`\`) seguindo este esquema:
{
  "main_caption": "A legenda principal e completa para todo o post.",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "slides": [
    {
      "headline": "Título do slide (Max 5 palavras)",
      "sub_headline": "Subtítulo do slide (Max 8 palavras)",
      "image_prompt": "PROMPT VISUAL DETALHADO EM INGLÊS"
    }
  ]
}
O array "slides" deve ter exatamente ${slidesCount} itens.

REGRAS CRÍTICAS PARA CADA image_prompt:
Cada slide deve ter um prompt ULTRA-DETALHADO em inglês que gere imagens de ALTO IMPACTO VISUAL.

INCLUA EM CADA PROMPT:
1. CORES VIBRANTES: Paleta específica (ex: "electric blue and golden yellow", "vibrant orange gradient", "neon accents on dark background")
2. ILUMINAÇÃO DRAMÁTICA: "cinematic rim lighting", "dramatic studio flash", "golden hour backlight", "high contrast spotlight"
3. ESTILO PUBLICITÁRIO: "advertising campaign quality", "commercial product photography", "editorial magazine style"
4. COMPOSIÇÃO DINÂMICA: "dynamic angle", "rule of thirds", "leading lines", "dramatic perspective"
5. ATMOSFERA: "energetic mood", "premium feel", "urgent promotional vibe"
6. QUALIDADE: "8K ultra HD", "professional color grading", "sharp focus"

IMPORTANTE: Mantenha COERÊNCIA VISUAL entre os slides (mesma paleta de cores e estilo), mas varie os ângulos e composições para criar dinamismo.
EVITE: Imagens genéricas ou sem personalidade.
BUSQUE: Visuais que PARAM O SCROLL e contam uma história visual progressiva.`;

  const userPrompt = `Tópico Principal: "${topic}"
Tom de Voz: ${tone}
Número de Slides: ${slidesCount}

Gere o roteiro JSON agora.`;

  try {
    const responseText = await callGrokAPI(systemPrompt, userPrompt);

    // Limpar a resposta de possíveis marcadores markdown
    let jsonStr = responseText.trim();
    if (jsonStr.startsWith("```json")) {
      jsonStr = jsonStr.slice(7);
    }
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith("```")) {
      jsonStr = jsonStr.slice(0, -3);
    }
    jsonStr = jsonStr.trim();

    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Erro ao gerar roteiro com Grok:", error);
    return {
      main_caption: "Confira este carrossel incrível!",
      hashtags: ["#conteudo", "#dicas", "#instagram", "#marketing", "#negocios"],
      slides: Array(slidesCount).fill(null).map((_, i) => ({
        headline: `Slide ${i + 1}`,
        sub_headline: "Conteúdo incrível",
        image_prompt: `Professional photo related to ${topic}, slide ${i + 1}`
      }))
    };
  }
};

const getDefaultTextStyle = (tone: string): TextStyleId => {
  const t = tone.toLowerCase();
  if (t.includes('urgente') || t.includes('promoção')) return 'retail';
  if (t.includes('luxuoso')) return 'luxury';
  if (t.includes('divertido')) return 'handwritten';
  if (t.includes('minimalista')) return 'minimal';
  return 'modern';
};

/**
 * Orchestrator for a single card
 */
const generateSingleCard = async (
  profile: BusinessProfile,
  topic: string,
  format: CardFormat,
  tone: string,
  language: string,
  customImagePrompt?: string,
  isVariation: boolean = false
): Promise<GeneratedContent> => {
  const textData = await generateCardText(profile, topic, tone, language, isVariation);
  const imageUrl = await generateCardImage(profile, topic, textData.headline, format, tone, customImagePrompt, isVariation, textData.imagePrompt);

  return {
    id: crypto.randomUUID(),
    imageUrl,
    headline: textData.headline,
    subHeadline: textData.subHeadline,
    caption: textData.caption,
    hashtags: textData.hashtags,
    timestamp: Date.now(),
    format,
    textColor: 'white',
    textPosition: 'bottom',
    textStyle: getDefaultTextStyle(tone),
    logoPosition: 'top-left',
  };
};

/**
 * Orchestrator for a carousel
 */
const generateInstaCardCarousel = async (
  profile: BusinessProfile,
  topic: string,
  format: 'carousel',
  tone: string,
  language: string,
  slidesCount: number
): Promise<GeneratedContent[]> => {
  const script = await generateCarouselScript(profile, topic, tone, language, slidesCount);

  const imagePromises = script.slides.map((slide, index) => 
    generateCardImage(profile, topic, slide.headline, format, tone, undefined, index > 0, slide.image_prompt)
  );

  const imageUrls = await Promise.all(imagePromises);
  const defaultTextStyle = getDefaultTextStyle(tone);

  return script.slides.map((slide, index) => ({
    id: crypto.randomUUID(),
    imageUrl: imageUrls[index],
    headline: slide.headline,
    subHeadline: slide.sub_headline,
    caption: script.main_caption,
    hashtags: script.hashtags,
    timestamp: Date.now(),
    format: format,
    textColor: 'white',
    textPosition: 'bottom',
    textStyle: defaultTextStyle,
    logoPosition: 'top-left',
  }));
};


/**
 * Main Orchestrator
 */
export const generateCards = async (
  profile: BusinessProfile,
  topic: string,
  format: CardFormat,
  tone: string,
  language: string,
  carouselSlidesCount: number,
  customImagePrompt?: string,
  isVariation: boolean = false
): Promise<GeneratedContent[]> => {

  if (format === 'carousel') {
    return generateInstaCardCarousel(profile, topic, format, tone, language, carouselSlidesCount);
  }

  // Handle manual photo mode
  if (customImagePrompt && customImagePrompt.startsWith('manual_upload:')) {
    const imageUrl = customImagePrompt.replace('manual_upload:', '');
    const textData = await generateCardText(profile, topic, tone, language, isVariation);
    return [{
      id: crypto.randomUUID(),
      imageUrl: imageUrl,
      headline: textData.headline,
      subHeadline: textData.subHeadline,
      caption: textData.caption,
      hashtags: textData.hashtags,
      timestamp: Date.now(),
      format,
      textColor: 'white',
      textPosition: 'bottom',
      textStyle: getDefaultTextStyle(tone),
      logoPosition: 'top-left',
    }];
  }

  return [await generateSingleCard(profile, topic, format, tone, language, customImagePrompt, isVariation)];
};
