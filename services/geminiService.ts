import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

// Declaration for TypeScript to recognize process.env
declare const process: {
  env: {
    XAI_API_KEY: string;
  };
};

const XAI_API_URL = "https://api.x.ai/v1/chat/completions";

/**
 * Chama a API do Grok (xAI) para gerar texto
 */
const callGrokAPI = async (systemPrompt: string, userPrompt: string): Promise<string> => {
  const response = await fetch(XAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.XAI_API_KEY}`
    },
    body: JSON.stringify({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      model: "grok-2-latest",
      stream: false,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Grok API Error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "";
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

    const systemPrompt = `Você é um especialista em Marketing Digital e Social Media no idioma ${language}.
Seu objetivo é criar conteúdo viral e engajador para Instagram para a empresa: ${businessName} (${businessIndustry}).
${businessContext}

INSTRUÇÕES DE RESPOSTA:
Você DEVE retornar APENAS um objeto JSON válido (sem markdown, sem \`\`\`) seguindo este esquema:
{
  "headline": "Título curto e impactante para a imagem (Max 5 palavras)",
  "subHeadline": "Subtítulo ou Chamada para Ação curta (Max 8 palavras)",
  "caption": "Legenda completa para o post, engajadora e bem formatada com quebras de linha.",
  "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5"],
  "imagePrompt": "Uma ou duas palavras-chave em inglês para buscar uma imagem relacionada (ex: 'coffee shop', 'business meeting', 'technology')"
}`;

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
      imagePrompt: topic.split(' ').slice(0, 2).join(' ')
    };
  }
};

/**
 * Busca uma imagem no Unsplash baseada no prompt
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
    // Usar o prompt da IA ou criar um baseado no tópico
    const searchQuery = aiOptimizedPrompt || customPrompt || topic;
    
    // Dimensões baseadas no formato
    const width = format === 'story' ? 1080 : 1080;
    const height = format === 'story' ? 1920 : 1080;

    // Usar Unsplash Source para imagens gratuitas (sem API key)
    const encodedQuery = encodeURIComponent(searchQuery);
    const randomSeed = isVariation ? Date.now() : Math.floor(Math.random() * 1000);
    
    // URL do Unsplash Source com query de busca
    const imageUrl = `https://source.unsplash.com/${width}x${height}/?${encodedQuery}&sig=${randomSeed}`;
    
    return imageUrl;

  } catch (error: any) {
    console.error("Erro ao buscar imagem:", error);
    
    // Fallback: usar imagem placeholder com cor da marca
    const bgColor = profile.primaryColor.replace('#', '');
    const text = encodeURIComponent(headline || 'Imagem');
    const dimensions = format === 'story' ? '1080x1920' : '1080x1080';
    return `https://placehold.co/${dimensions}/${bgColor}/FFFFFF?text=${text}`;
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
  
  const systemPrompt = `Você é um roteirista de conteúdo especialista em Marketing Digital para o Instagram no idioma ${language}.
Sua tarefa é criar um roteiro de carrossel de ${slidesCount} slides para a empresa: ${profile.name} (${profile.industry}).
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
      "image_prompt": "Uma ou duas palavras-chave em inglês para buscar imagem"
    }
  ]
}
O array "slides" deve ter exatamente ${slidesCount} itens.`;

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
        image_prompt: topic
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
