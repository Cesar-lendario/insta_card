import { GoogleGenAI, Type } from "@google/genai";
import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

// Declaration for TypeScript to recognize process.env as configured in vite.config.ts
declare const process: {
  env: {
    API_KEY: string;
  };
};

// Initialize the GoogleGenAI client as per the guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates card text (Caption, Hashtags, Titles) using the Gemini API.
 * This function requests a structured JSON response.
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
    const businessWebsite = profile.website ? `Site da Empresa (para referência de estilo e informações): ${profile.website}` : "";

    const variationInstruction = isVariation
      ? "IMPORTANTE: Este é um pedido de VARIAÇÃO. Gere manchetes e legendas com estilo, palavras e emojis completamente diferentes da versão anterior."
      : "";

    const systemInstruction = `
      Você é um especialista em Marketing Digital e Social Media no idioma ${language}.
      Seu objetivo é criar conteúdo viral e engajador para Instagram.
      
      Empresa: ${businessName} (${businessIndustry})
      ${businessContext}
      ${businessWebsite}
      
      IMPORTANTE SOBRE A IMAGEM:
      Você deve gerar um "imagePrompt" em INGLÊS para um gerador de imagens IA.
      1. Se o tópico for um objeto/veículo/produto (ex: "Caminhão", "Carro", "Peça"), descreva APENAS o objeto em alta qualidade. NÃO inclua pessoas a menos que explicitamente solicitado.
      2. Traduza o objeto principal para inglês (ex: "Dump Truck" em vez de Caminhão Basculante).
      3. Se o tópico for abstrato, crie uma cena visual concreta.
      4. Adicione "NO PEOPLE" na descrição se não houver necessidade humana.
    `;

    const userPrompt = `
      Tópico do Post: ${topic}
      Tom de Voz: ${tone}
      Idioma: ${language}
      ${variationInstruction}
    `;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING, description: 'Título curto e impactante para a imagem (Max 5 palavras)' },
        subHeadline: { type: Type.STRING, description: 'Subtítulo ou Chamada para Ação curta (Max 8 palavras)' },
        caption: { type: Type.STRING, description: 'Legenda completa para o post, engajadora e bem formatada.' },
        hashtags: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        imagePrompt: { type: Type.STRING, description: "Descrição visual técnica da cena em INGLÊS, focada no objeto principal. Ex: 'A heavy duty yellow dump truck on a construction site dirt road, cinematic lighting, realistic, 8k. NO PEOPLE.'" }
      },
      required: ['headline', 'subHeadline', 'caption', 'hashtags', 'imagePrompt']
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.7,
      }
    });

    const jsonText = response.text?.trim();
    if (!jsonText) {
      throw new Error("Resposta JSON vazia da API Gemini.");
    }
    return JSON.parse(jsonText);

  } catch (error) {
    console.error("Erro ao gerar texto com Gemini:", error);
    // Static fallback in case of API error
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
 * Generates the card image using the Gemini API.
 * Returns a base64 data URL for the generated image.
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
    // For the 'feed' format, use '3:4' as it's the closest portrait aspect ratio supported by the Gemini API to the desired 4:5.
    const aspectRatio = format === 'story' ? '9:16' : '3:4';

    let atmosphere = "studio lighting, clean background, sharp focus";
    const t = tone.toLowerCase();

    if (t.includes('luxuoso')) atmosphere = "golden hour lighting, elegant, dark aesthetic, premium textures, bokeh background";
    else if (t.includes('minimalista')) atmosphere = "soft diffused lighting, white space, clean composition, bright airy";
    else if (t.includes('divertido')) atmosphere = "vibrant colors, high saturation, energetic lighting, dynamic angle";
    else if (t.includes('urgente')) atmosphere = "high contrast, dramatic lighting, red accents, bold composition";

    const technicalSpecs = "8k uhd, dslr quality, f/1.8, 85mm lens, global illumination, ray tracing, award winning photography, highly detailed texture, no text, no watermark";

    let finalPrompt = "";
    if (customPrompt) {
      finalPrompt = `${customPrompt}, ${atmosphere}, ${technicalSpecs}`;
    } else if (aiOptimizedPrompt) {
      finalPrompt = `${aiOptimizedPrompt}, ${atmosphere}, ${technicalSpecs}`;
    } else {
      finalPrompt = `Professional photography of ${topic}, context: ${profile.industry || 'business'} environment. ${atmosphere}. ${technicalSpecs}`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: finalPrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        },
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64EncodeString: string = part.inlineData.data;
        return `data:image/png;base64,${base64EncodeString}`;
      }
    }

    throw new Error("Nenhuma imagem foi gerada pela API Gemini.");

  } catch (error: any) {
    console.error("Erro ao gerar imagem com Gemini:", error);
    const bgColor = profile.primaryColor.replace('#', '');
    const text = encodeURIComponent(headline || 'Imagem');
    const dimensions = format === 'story' ? '1080x1920' : '1080x1080';
    return `https://placehold.co/${dimensions}/${bgColor}/FFFFFF?text=${text}`;
  }
};


/**
 * Generates a script for a multi-slide carousel post.
 */
const generateCarouselScript = async (
  profile: BusinessProfile,
  topic: string,
  tone: string,
  language: string,
  slidesCount: number
): Promise<{ main_caption: string; hashtags: string[]; slides: { headline: string; sub_headline: string; image_prompt: string }[] }> => {
  
  const systemInstruction = `
    Você é um roteirista de conteúdo especialista em Marketing Digital para o Instagram no idioma ${language}.
    Sua tarefa é pegar um tópico principal e desdobrá-lo em uma narrativa coesa para um post em carrossel de ${slidesCount} slides.
    Crie uma jornada para o usuário, onde o primeiro slide chama a atenção, os slides do meio desenvolvem o tópico, e o último conclui com uma chamada para ação.

    Empresa: ${profile.name} (${profile.industry})
    Contexto: ${profile.description}

    IMPORTANTE SOBRE AS IMAGENS:
    Para cada slide, você DEVE gerar um 'image_prompt' em INGLÊS para um gerador de imagens IA.
    1. O prompt deve descrever uma cena visual única e atraente que corresponda ao texto do slide.
    2. Adicione "NO PEOPLE" se não houver necessidade de pessoas na cena.
    3. Mantenha os prompts consistentes com a identidade da empresa, mas visualmente variados entre si.
  `;

  const userPrompt = `
    Tópico Principal: "${topic}"
    Tom de Voz: ${tone}
    Idioma: ${language}
    Número de Slides: ${slidesCount}
    
    Por favor, gere o roteiro completo no formato JSON.
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      main_caption: { type: Type.STRING, description: 'A legenda principal e completa para todo o post do carrossel.' },
      hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
      slides: {
        type: Type.ARRAY,
        minItems: slidesCount,
        maxItems: slidesCount,
        items: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING, description: 'Título curto e impactante para este slide específico (Max 5 palavras).' },
            sub_headline: { type: Type.STRING, description: 'Subtítulo ou texto de apoio para este slide (Max 8 palavras).' },
            image_prompt: { type: Type.STRING, description: 'Descrição visual detalhada em INGLÊS para a imagem deste slide.' }
          },
          required: ['headline', 'sub_headline', 'image_prompt']
        }
      }
    },
    required: ['main_caption', 'hashtags', 'slides']
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: userPrompt,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.8,
    }
  });

  const jsonText = response.text?.trim();
  if (!jsonText) {
    throw new Error("Resposta JSON vazia da API Gemini para o roteiro do carrossel.");
  }
  return JSON.parse(jsonText);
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
    // Default design settings for a new card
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
    // Default design settings for each new card in the carousel
    textColor: 'white',
    textPosition: 'bottom',
    textStyle: defaultTextStyle,
    logoPosition: 'top-left',
  }));
};


/**
 * Main Orchestrator - Dispatches to single or carousel generation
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

  // Handle manual photo mode (always single)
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

  // Default to single card generation
  const singleCard = await generateSingleCard(profile, topic, format, tone, language, customImagePrompt, isVariation);
  return [singleCard];
};