import { BusinessProfile, GeneratedContent, CardFormat, TextStyleId } from "../types";

/**
 * Chama a API de texto - usa API direta em dev, serverless em produção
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
        model: "grok-3",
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
 * Usa OpenAI Images API (GPT-Image / gpt-image-1)
 */
const callImageAPI = async (prompt: string): Promise<string> => {
  // @ts-ignore - Vite define
  const apiKey = typeof process !== 'undefined' && process.env?.OPENAI_API_KEY;
  
  // Se temos a API key no cliente (dev mode), chamar diretamente
  if (apiKey) {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-image-1",
        prompt: prompt,
        n: 1,
        size: "1024x1024"
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI Image API Error: ${response.status} - ${errorText}`);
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
    body: JSON.stringify({ prompt })
  });

  if (!response.ok) {
    let errorMsg = `Image API Error: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData?.error) errorMsg = errorData.error;
    } catch {
      // Resposta não é JSON (ex: 404 do SPA)
      if (response.status === 404) {
        errorMsg = "API de imagens indisponível. Execute com 'vercel dev' ou configure OPENAI_API_KEY no .env para desenvolvimento.";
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
 */
const getCaptionToneGuide = (tone: string): string => {
  const t = tone.toLowerCase();
  if (t.includes('luxuoso')) {
    return `- Vocabulário sofisticado e exclusivo. Linguagem refinada, sem gírias.
- Foco em exclusividade, qualidade superior e experiência premium.
- Poucos ou nenhum emoji. Tom elegante e discreto.
- Ex.: "Cada detalhe conta. Uma escolha que define quem você é."`;
  }
  if (t.includes('minimalista')) {
    return `- Texto enxuto e direto. Menos é mais.
- Frases curtas, sem rodeios. Máximo impacto com mínimo de palavras.
- Emojis escassos ou nenhum. Visual clean.
- Ex.: "Simplicidade. Qualidade. Essência."`;
  }
  if (t.includes('divertido')) {
    return `- Tom leve, descontraído e energético. Use humor sutil quando fizer sentido.
- Emojis bem-vindos (2-4), adequados ao tema.
- Linguagem casual, proximidade, "você" e interação.
- Ex.: "Por que complicar? Aqui é assim: direto ao ponto! 😉✨"`;
  }
  if (t.includes('urgente') || t.includes('promoção')) {
    return `- Senso de urgência e escassez. Oportunidade imperdível.
- Exclamações, números, percentuais ou prazos quando relevante.
- Emojis de destaque (🔥⚡🎯). CTA forte e imediato.
- Ex.: "Última chance! Não deixe para depois 🔥"`;
  }
  if (t.includes('amigável')) {
    return `- Tom acolhedor, caloroso e próximo. Como conversa com um amigo.
- Use "você", "nosso", "aqui". Convide para a conversa.
- Emojis moderados (1-3), amigáveis.
- Ex.: "Que bom ter você aqui! Vamos juntos nessa 💙"`;
  }
  // Profissional (padrão)
  return `- Tom formal mas acessível. Credibilidade e clareza.
- Linguagem objetiva, benefícios concretos. Sem exageros.
- Emojis discretos ou nenhum.
- Ex.: "Soluções que fazem a diferença no seu dia a dia."`;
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

TOM DE VOZ E LEGENDA (OBRIGATÓRIO):
O tom selecionado é "${tone}". A legenda (caption) DEVE seguir EXATAMENTE este estilo:
${captionToneGuide}

INSTRUÇÕES DE RESPOSTA:
Você DEVE retornar APENAS um objeto JSON válido (sem markdown, sem \`\`\`) seguindo este esquema:
{
  "headline": "Título curto e impactante para a imagem (Max 5 palavras)",
  "subHeadline": "Subtítulo ou Chamada para Ação curta (Max 8 palavras)",
  "cta": "Botão de ação curto e direto (Ex: Saiba Mais, Compre Agora, Confira, Garanta o Seu)",
  "caption": "Legenda completa que SIGA O TOM DE VOZ acima. Use gancho na primeira linha, quebras de linha, e feche com CTA. 80-150 palavras.",
  "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3", "#hashtag4", "#hashtag5"],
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
    // Fallback estático
    return {
      headline: topic.length > 20 ? `${topic.substring(0, 18)}...` : topic,
      subHeadline: "Confira!",
      cta: "Saiba Mais",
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
    const imageUrl = await callImageAPI(finalPrompt);
    return imageUrl;

  } catch (error: any) {
    console.error("Erro ao gerar imagem (OpenAI):", error);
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
  "main_caption": "Legenda completa para o carrossel, SIGA O TOM DE VOZ acima. 80-150 palavras com gancho e CTA.",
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
