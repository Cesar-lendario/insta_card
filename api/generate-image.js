export default async function handler(req, res) {
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.XAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'XAI_API_KEY not configured on server' });
  }

  try {
    const { prompt, format = 'feed' } = req.body;

    // Mapear formato para aspect_ratio do Grok
    // Grok suporta: 1:1, 3:4, 4:3, 9:16, 16:9, 2:3, 3:2, etc.
    // Instagram: 4:5 ≈ usar 3:4 (mais próximo), 9:16 ✅
    const aspectRatio = format === 'story' ? '9:16' : '3:4';

    // xAI Grok Image API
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
      console.error("Grok Image API Error:", errorText);
      throw new Error(`Grok Image API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    // Verificar se há imagem na resposta (base64)
    if (data.data && data.data.length > 0) {
      const imageData = data.data[0];
      if (imageData.b64_json) {
        // Retornar como data URL (evita CORS)
        res.status(200).json({ imageUrl: `data:image/png;base64,${imageData.b64_json}` });
      } else {
        throw new Error("No base64 image in response");
      }
    } else {
      throw new Error("No image data returned from API");
    }
  } catch (error) {
    console.error("Serverless Function Error:", error);
    res.status(500).json({ error: error.message });
  }
}

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'OPENAI_API_KEY not configured on server' });
  }

  try {
    const { prompt, format = 'feed' } = req.body;

    // API gpt-image-1 supports: 1024x1024, 1024x1536, 1536x1024
    // Instagram: 4:5 (1080x1350) = portrait 2:3 → use 1024x1536
    // Instagram: 9:16 (1080x1920) = 9:16 → API doesn't support, use 1024x1024 (square)
    const imageSize = format === 'story' ? '1024x1024' : '1024x1536';

    // OpenAI Images API - GPT-Image (gpt-image-1)
    // Usando b64_json para evitar CORS com URLs externas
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
        size: imageSize
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI Image API Error:", errorText);
      throw new Error(`OpenAI Image API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    // Verificar se há imagem na resposta (base64)
    if (data.data && data.data.length > 0) {
      const imageData = data.data[0];
      if (imageData.b64_json) {
        // Retornar como data URL (evita CORS)
        res.status(200).json({ imageUrl: `data:image/png;base64,${imageData.b64_json}` });
      } else {
        throw new Error("No base64 image in response");
      }
    } else {
      throw new Error("No image data returned from API");
    }
  } catch (error) {
    console.error("Serverless Function Error:", error);
    res.status(500).json({ error: error.message });
  }
}
