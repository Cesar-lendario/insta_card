import { GoogleGenAI } from "@google/genai";
import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

// Declaration for TypeScript to recognize process.env
declare const process: {
  env: {
    API_KEY: string;
  };
};

// Inicializa o cliente Gemini
// A chave API deve vir de process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Gera o texto do card (Legenda, Hashtags, Títulos) usando a API do Gemini.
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

    const systemInstruction = `Você é um especialista em Marketing Digital e Social Media no idioma ${language}.
        Seu objetivo é criar conteúdo viral e engajador para Instagram para a empresa: ${businessName} (${businessIndustry}).
        ${businessContext}

        INSTRUÇÕES DE RESPOSTA:
        Você DEVE retornar APENAS um objeto JSON válido seguindo este esquema:
        {
          "headline": "Título curto e impactante para a imagem (Max 5 palavras)",
          "subHeadline": "Subtítulo ou Chamada para Ação curta (Max 8 palavras)",
          "caption": "Legenda completa para o post, engajadora e bem formatada com quebras de linha.",
          "hashtags": ["#hashtag1", "#hashtag2", ...],
          "imagePrompt": "Descrição visual técnica da cena em INGLÊS para um gerador de imagens IA (Stable Diffusion/Flux). Foco no objeto principal. Adicione 'NO PEOPLE' se não precisar de humanos."
        }`;

    const prompt = `Tópico do Post: ${topic}
        Tom de Voz: ${tone}
        ${variationInstruction}
        
        Gere o conteúdo em JSON agora.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    if (!response.text) throw new Error("Sem resposta de texto do Gemini.");

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr);

  } catch (error) {
    console.error("Erro ao gerar texto com Gemini:", error);
    // Fallback estático
    return {
      headline: topic.length > 20 ? `${topic.substring(0, 18)}...` : topic,
      subHeadline: "Confira!",
      caption: `Confira as novidades sobre ${topic} na ${profile.name}! Entre em contato para saber mais.`,
      hashtags: ["#novidade", "#instagram", "#business"],
      imagePrompt: `Professional photo of ${topic}, ${profile.industry}, high quality`
    };
  }
};

/**
 * Gera a imagem do card usando a API Imagen 3 do Google.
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
    const aspectRatio = format === 'story' ? '9:16' : '1:1';

    let atmosphere = "studio lighting, clean background, sharp focus";
    const t = tone.toLowerCase();

    if (t.includes('luxuoso')) atmosphere = "golden hour lighting, elegant, dark aesthetic, premium textures, bokeh background";
    else if (t.includes('minimalista')) atmosphere = "soft diffused lighting, white space, clean composition, bright airy";
    else if (t.includes('divertido')) atmosphere = "vibrant colors, high saturation, energetic lighting, dynamic angle";
    else if (t.includes('urgente')) atmosphere = "high contrast, dramatic lighting, red accents, bold composition";

    const technicalSpecs = "professional photography, high quality, detailed, no text, no watermark, no letters";

    let finalPrompt = "";
    if (customPrompt) {
      finalPrompt = `${customPrompt}, ${atmosphere}, ${technicalSpecs}`;
    } else if (aiOptimizedPrompt) {
      finalPrompt = `${aiOptimizedPrompt}, ${atmosphere}, ${technicalSpecs}`;
    } else {
      finalPrompt = `Professional photography of ${topic}, context: ${profile.industry || 'business'} environment. ${atmosphere}. ${technicalSpecs}`;
    }

    // Usar Imagen 3 para geração de imagens
    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: finalPrompt,
      config: {
        numberOfImages: 1,
        aspectRatio: aspectRatio,
        outputMimeType: 'image/png',
      },
    });

    // Verificar se há imagens geradas
    if (response.generatedImages && response.generatedImages.length > 0) {
      const image = response.generatedImages[0];
      if (image.image && image.image.imageBytes) {
        return `data:image/png;base64,${image.image.imageBytes}`;
      }
    }

    throw new Error("Nenhuma imagem foi gerada pela API Imagen.");

  } catch (error: any) {
    console.error("Erro ao gerar imagem com Imagen:", error);
    
    // Fallback: usar imagem placeholder
    const bgColor = profile.primaryColor.replace('#', '');
    const text = encodeURIComponent(headline || 'Imagem');
    const dimensions = format === 'story' ? '1080x1920' : '1080x1080';
    return `https://placehold.co/${dimensions}/${bgColor}/FFFFFF?text=${text}`;
  }
};


/**
 * Gera um roteiro para carrossel usando a API do Gemini.
 */
const generateCarouselScript = async (
  profile: BusinessProfile,
  topic: string,
  tone: string,
  language: string,
  slidesCount: number
): Promise<{ main_caption: string; hashtags: string[]; slides: { headline: string; sub_headline: string; image_prompt: string }[] }> => {
  
  const systemInstruction = `Você é um roteirista de conteúdo especialista em Marketing Digital para o Instagram no idioma ${language}.
      Sua tarefa é criar um roteiro de carrossel de ${slidesCount} slides para a empresa: ${profile.name} (${profile.industry}).
      Contexto: ${profile.description}

      INSTRUÇÕES DE RESPOSTA:
      Retorne APENAS um objeto JSON válido seguindo este esquema:
      {
        "main_caption": "A legenda principal e completa para todo o post.",
        "hashtags": ["#tag1", "#tag2"],
        "slides": [
          {
            "headline": "Título do slide (Max 5 palavras)",
            "sub_headline": "Subtítulo do slide (Max 8 palavras)",
            "image_prompt": "Descrição visual detalhada em INGLÊS para a imagem deste slide."
          }
        ] // O array deve ter exatamente ${slidesCount} itens
      }`;

  const prompt = `Tópico Principal: "${topic}"
      Tom de Voz: ${tone}
      Número de Slides: ${slidesCount}
      
      Gere o roteiro JSON agora.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    if (!response.text) throw new Error("Sem resposta de texto do Gemini.");

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Erro ao gerar roteiro com Gemini:", error);
     // Fallback for script
     return {
        main_caption: "Confira este carrossel incrível!",
        hashtags: ["#erro", "#tente_novamente"],
        slides: Array(slidesCount).fill({
            headline: "Conteúdo",
            sub_headline: "Slide Placeholder",
            image_prompt: "Placeholder image"
        })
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

  const imagePromises = script.slides.map(slide => 
    generateCardImage(profile, topic, slide.headline, format, tone, undefined, false, slide.image_prompt)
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