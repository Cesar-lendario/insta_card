import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

/**
 * Chama a API de texto - usa xAI/Grok API (grok-4-1-fast-reasoning)
 */
const callGrokAPI = async (systemPrompt: string, userPrompt: string): Promise<string> => {
  // @ts-ignore - Vite define
  const apiKey = typeof process !== 'undefined' && process.env?.XAI_API_KEY;
  
  // Se temos a API key no cliente (dev mode), chamar diretamente
  if (apiKey) {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        model: "grok-4-1-fast-reasoning",
        stream: false,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`xAI API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || "";
  }
  
  // Fallback para serverless function (produção)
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
 * Chama a API de imagens - usa API direta em dev, serverless em produção
 * Usa xAI Grok Image API (grok-imagine-image)
 */
const callImageAPI = async (prompt: string, format: CardFormat = 'feed'): Promise<string> => {
  // @ts-ignore - Vite define
  const apiKey = typeof process !== 'undefined' && process.env?.XAI_API_KEY;
  
  // Feed Instagram: 4:5 ideal. Grok suporta 3:4 (mais próximo disponível na API).
  // O container do preview no frontend já exibe em 4:5 real (125% paddingBottom).
  const aspectRatio = format === 'story' ? '9:16' : '3:4';

  // Se temos a API key no cliente (dev mode), chamar diretamente
  if (apiKey) {
    const response = await fetch("https://api.x.ai/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "grok-imagine-image",
        prompt: prompt,
        n: 1,
        aspect_ratio: aspectRatio,
        response_format: "b64_json"
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Grok Image API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (data.data && data.data.length > 0 && data.data[0].b64_json) {
      return `data:image/png;base64,${data.data[0].b64_json}`;
    }
    throw new Error("No image data returned from API");
  }
  
  // Fallback para serverless function (produção)
  const response = await fetch("/api/generate-image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt, format })
  });

  if (!response.ok) {
    let errorMsg = `Image API Error: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData?.error) errorMsg = errorData.error;
    } catch {
      // Resposta não é JSON (ex: 404 do SPA)
      if (response.status === 404) {
        errorMsg = "API de imagens indisponível. Execute com 'vercel dev' ou configure XAI_API_KEY no .env para desenvolvimento.";
      }
    }
    throw new Error(errorMsg);
  }

  const data = await response.json();
  if (!data?.imageUrl) throw new Error("Resposta inválida da API de imagens");
  return data.imageUrl;
};

/**
 * Retorna guia de estilo da legenda conforme o tom de voz.
 * Baseado em exemplos reais de conteúdo viral para Instagram.
 */
const getCaptionToneGuide = (tone: string): string => {
  const t = tone.toLowerCase();
  if (t.includes('luxuoso')) {
    return `- Vocabulário sofisticado e exclusivo. Linguagem refinada, sem gírias.
- Foco em exclusividade, qualidade superior e experiência premium.
- Poucos ou nenhum emoji. Tom elegante e discreto.`;
  }
  if (t.includes('minimalista')) {
    return `- Texto enxuto e direto. Menos é mais. Frases curtas, sem rodeios.
- Emojis escassos ou nenhum. Visual clean.`;
  }
  if (t.includes('divertido')) {
    return `- Tom leve, descontraído e energético. Humor sutil, linguagem coloquial.
- Emojis bem-vindos (2-4) no gancho e no fechamento. Use expressões como "pra", "a gente", "voar".
- CTA: "Clique no link da bio" ou "Garanta já!" - específico, nunca genérico como "Saiba Mais".`;
  }
  if (t.includes('urgente') || t.includes('promoção')) {
    return `- Senso de urgência e escassez. Exclamações, números, prazos.
- Emojis de destaque (🔥⚡🎯). CTA forte: "Garanta já", "Última chance".`;
  }
  if (t.includes('amigável')) {
    return `- Tom de conversa com amigo. Use "você", "a gente", "pra", linguagem coloquial.
- Emoji no gancho (ex: 🚛💨) e 1-2 no texto. Metáforas criativas ("deixe no retrovisor", "só lucro no bolso").
- Estrutura: gancho com emoji → problema/solução → benefício → CTA específico ("Clique na bio", "Chama no direct").
- PROIBIDO: "Confira!", "Saiba Mais", "Entre em contato" - use CTAs criativos e específicos.`;
  }
  // Profissional (padrão)
  return `- Tom formal mas acessível. Credibilidade e clareza. Benefícios concretos.
- Emojis discretos. CTA direto e específico ao negócio.`;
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
): Promise<{ caption: string; hashtags: string[]; headline: string; subHeadline: string; cta: string; imagePrompt: string }> => {
  try {
    const businessName = profile.name || "Empresa";
    const businessIndustry = profile.industry || "Serviços Gerais";
    const contextParts: string[] = [];
    if (profile.description) contextParts.push(`Contexto/Negócio: ${profile.description}`);
    if (profile.website) contextParts.push(`Site (referência de identidade e serviços): ${profile.website}`);
    if (profile.slogan) contextParts.push(`Slogan: "${profile.slogan}"`);
    const businessContextBlock = contextParts.length > 0
      ? contextParts.join("\n") + "\n\nIMPORTANTE: A legenda, manchetes e hashtags DEVEM refletir o contexto do negócio, os serviços/produtos reais e a identidade da marca. Use o site como referência de tom e ofertas. Evite frases genéricas."
      : "";
    
    const variationInstruction = isVariation
      ? "IMPORTANTE: Este é um pedido de VARIAÇÃO. Gere manchetes e legendas com estilo, palavras e emojis completamente diferentes da versão anterior."
      : "";

    const captionToneGuide = getCaptionToneGuide(tone);

    const systemPrompt = `Você é um especialista em Marketing Digital e Social Media no idioma ${language}.
Seu objetivo é criar conteúdo viral e engajador para Instagram para a empresa: ${businessName} (${businessIndustry}).

${businessContextBlock ? `CONTEXTO DA EMPRESA (OBRIGATÓRIO - use em todo o conteúdo):\n${businessContextBlock}\n\n` : ""}

TOM DE VOZ (OBRIGATÓRIO para headline, subHeadline, cta e caption):
O tom selecionado é "${tone}". TODO o conteúdo DEVE seguir este estilo:
${captionToneGuide}

ESTRUTURA DA LEGENDA (exemplo para tom amigável/divertido):
- Linha 1: Gancho com emoji + pergunta ou afirmação (ex: "🚛💨 Tá cansado de dor de cabeça com inspeções?")
- Linha 2-3: Solução + benefício concreto (ex: "Na [Empresa], a gente faz X e Y. Nada de multas, só lucro no bolso! 😎")
- Linha 4: Reforço + metáfora criativa (ex: "Vem com a gente e deixe os transtornos no retrovisor!")
- Linha 5: CTA específico (ex: "👉 Clique no link da bio e garanta já!")

AS 3 FRASES NO CARD (criativas, nunca genéricas):
- headline: Impactante, pode ter emoji. NUNCA "Confira" ou "Inspeção em ônibus..." truncado.
- subHeadline: Subtítulo criativo, benefício ou provocação. NUNCA apenas "Confira!".
- cta: CTA específico (Garanta já, Clique na bio, Vem com a gente). NUNCA "Saiba Mais" genérico.

INSTRUÇÕES DE RESPOSTA:
Retorne APENAS um objeto JSON válido (sem markdown, sem \`\`\`):
{
  "headline": "Título CRIATIVO e impactante (max 5 palavras, pode ter emoji)",
  "subHeadline": "Subtítulo CRIATIVO com benefício ou provocação (max 8 palavras)",
  "cta": "CTA específico ao negócio (ex: Garanta já, Clique na bio, Vem com a gente)",
  "caption": "Legenda completa seguindo a estrutura acima. Gancho com emoji, quebras de linha, metáforas, CTA específico. 80-150 palavras.",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "imagePrompt": "Descrição ULTRA DETALHADA em inglês para gerar imagem fotorrealista. OBRIGATÓRIO incluir: 1) Cena principal com ação específica, 2) Pessoas (quantidade, idade, etnia, roupas, expressões), 3) Objetos/veículos com cores e detalhes específicos, 4) Ambiente/cenário com localização exata, 5) Iluminação (natural/artificial, hora do dia), 6) Atmosfera/emoção da cena, 7) Ângulo da câmera e composição. Estilo: fotografia profissional, ultra realista, alta resolução 8K, sem texto na imagem."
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

    const parsed = JSON.parse(jsonStr);
    return {
      ...parsed,
      cta: parsed.cta || ''
    };

  } catch (error) {
    console.error("Erro ao gerar texto com Grok:", error);
    throw error; // Propaga para o usuário ver a mensagem (ex: XAI_API_KEY não configurada)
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
    // Definir estilo de iluminação e atmosfera baseado no tom
    let atmosphere = "natural daylight, professional photography";
    const t = tone.toLowerCase();

    if (t.includes('luxuoso')) atmosphere = "golden hour lighting, cinematic, elegant, premium quality, sophisticated atmosphere";
    else if (t.includes('minimalista')) atmosphere = "soft diffused light, minimalist composition, clean background, simple elegance";
    else if (t.includes('divertido')) atmosphere = "vibrant natural colors, energetic mood, bright daylight, cheerful atmosphere";
    else if (t.includes('urgente')) atmosphere = "high contrast dramatic lighting, bold composition, attention-grabbing";

    // Sufixo de qualidade para todas as imagens
    const qualitySuffix = "photorealistic, ultra detailed, 8K resolution, sharp focus, professional DSLR photo, no text overlay, no watermarks, no logos";

    let finalPrompt = "";
    
    if (customPrompt && !customPrompt.startsWith('manual_upload:')) {
      // Modo Descrição: usuário forneceu prompt customizado
      finalPrompt = `${customPrompt}. Style: ${atmosphere}, ${qualitySuffix}`;
    } else if (aiOptimizedPrompt) {
      // Modo Auto: IA gerou o prompt otimizado
      finalPrompt = `${aiOptimizedPrompt}. Style: ${atmosphere}, ${qualitySuffix}`;
    } else {
      // Fallback genérico
      finalPrompt = `Professional photorealistic scene of ${topic}, ${profile.industry || 'business'} context, ${atmosphere}, ${qualitySuffix}`;
    }

    // Chamar a API de Imagens xAI via Vercel
    const imageUrl = await callImageAPI(finalPrompt, format);
    return imageUrl;

  } catch (error: any) {
    console.error("Erro ao gerar imagem (Grok):", error);
    throw error; // Propaga o erro para o usuário ver a mensagem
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
  
  const captionToneGuide = getCaptionToneGuide(tone);
  const contextParts: string[] = [];
  if (profile.description) contextParts.push(`Contexto/Negócio: ${profile.description}`);
  if (profile.website) contextParts.push(`Site (referência de identidade): ${profile.website}`);
  if (profile.slogan) contextParts.push(`Slogan: "${profile.slogan}"`);
  const contextBlock = contextParts.length > 0
    ? contextParts.join("\n") + "\n\nIMPORTANTE: A legenda e conteúdo DEVEM refletir o contexto real da empresa e identidade da marca."
    : profile.description ? `Contexto: ${profile.description}` : "";

  const systemPrompt = `Você é um roteirista de conteúdo especialista em Marketing Digital para o Instagram no idioma ${language}.
Sua tarefa é criar um roteiro de carrossel de ${slidesCount} slides para a empresa: ${profile.name} (${profile.industry}).

${contextBlock ? `CONTEXTO DA EMPRESA (OBRIGATÓRIO):\n${contextBlock}\n\n` : ""}

TOM DE VOZ (OBRIGATÓRIO para main_caption):
O tom selecionado é "${tone}". A legenda principal (main_caption) DEVE seguir este estilo:
${captionToneGuide}

INSTRUÇÕES DE RESPOSTA:
Retorne APENAS um objeto JSON válido (sem markdown, sem \`\`\`) seguindo este esquema:
{
  "main_caption": "Legenda completa SEGUINDO o tom de voz. Estrutura: gancho com emoji → solução/benefício → CTA específico. NUNCA use 'Confira!' ou 'Saiba Mais' genérico. Use metáforas criativas e CTAs como 'Clique na bio', 'Garanta já'.",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "slides": [
    {
      "headline": "Título do slide (Max 5 palavras)",
      "sub_headline": "Subtítulo do slide (Max 8 palavras)",
      "image_prompt": "Descrição detalhada em inglês para gerar uma imagem profissional para este slide."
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
        image_prompt: `Professional photo related to ${topic}, slide ${i + 1}`
      }))
    };
  }
};

/**
 * Mapeia tom de voz para estilo visual do texto no card.
 * Tom e estilo ficam alinhados para manter consistência visual.
 */
export const getDefaultTextStyle = (tone: string): TextStyleId => {
  const t = tone.toLowerCase();
  if (t.includes('luxuoso')) return 'luxury';      // Luxuoso → Luxo (elegante, sofisticado)
  if (t.includes('minimalista')) return 'minimal'; // Minimalista → Minimal (clean, enxuto)
  if (t.includes('divertido')) return 'handwritten'; // Divertido → Manual (casual, descontraído)
  if (t.includes('urgente') || t.includes('promoção')) return 'retail'; // Urgente → Varejo (ofertas, destaque)
  if (t.includes('amigável')) return 'viral';     // Amigável → Viral (engajador, destaque)
  return 'modern';                                 // Profissional → Moderno (limpo, corporativo)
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
    cta: textData.cta,
    caption: textData.caption,
    hashtags: textData.hashtags,
    timestamp: Date.now(),
    format,
    textColor: 'white',
    subHeadlineColor: 'white',
    ctaColor: 'white',
    textPosition: 'bottom',
    textStyle: getDefaultTextStyle(tone),
    logoPosition: 'top-left',
    logoDisplayMode: 'logo-name',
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
    cta: '',
    caption: script.main_caption,
    hashtags: script.hashtags,
    timestamp: Date.now(),
    format: format,
    textColor: 'white',
    subHeadlineColor: 'white',
    ctaColor: 'white',
    textPosition: 'bottom',
    textStyle: defaultTextStyle,
    logoPosition: 'top-left',
    logoDisplayMode: 'logo-name',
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
      cta: textData.cta,
      caption: textData.caption,
      hashtags: textData.hashtags,
      timestamp: Date.now(),
      format,
      textColor: 'white',
      subHeadlineColor: 'white',
      ctaColor: 'white',
      textPosition: 'bottom',
      textStyle: getDefaultTextStyle(tone),
      logoPosition: 'top-left',
      logoDisplayMode: 'logo-name',
    }];
  }

  return [await generateSingleCard(profile, topic, format, tone, language, customImagePrompt, isVariation)];
};

/**
 * Regenera apenas o texto dos cards (mantém imagens). Usado pelo botão "Regenerar Texto".
 */
export const regenerateTextOnly = async (
  profile: BusinessProfile,
  topic: string,
  format: CardFormat,
  tone: string,
  language: string,
  existingCards: GeneratedContent[]
): Promise<GeneratedContent[]> => {
  if (format === 'carousel' && existingCards.length > 1) {
    const script = await generateCarouselScript(profile, topic, tone, language, existingCards.length);
    const defaultTextStyle = getDefaultTextStyle(tone);
    return existingCards.map((card, index) => ({
      ...card,
      headline: script.slides[index]?.headline ?? card.headline,
      subHeadline: script.slides[index]?.sub_headline ?? card.subHeadline,
      caption: script.main_caption,
      hashtags: script.hashtags,
    }));
  }
  const textData = await generateCardText(profile, topic, tone, language, true);
  return existingCards.map(card => ({
    ...card,
    headline: textData.headline,
    subHeadline: textData.subHeadline,
    cta: textData.cta,
    caption: textData.caption,
    hashtags: textData.hashtags,
  }));
};
