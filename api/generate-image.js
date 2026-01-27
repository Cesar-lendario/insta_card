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
    const { prompt } = req.body;

    // Modelo correto: grok-2-image-1212 (baseado em FLUX.1, 2025)
    // Nota: xAI API não suporta size, quality ou style
    const response = await fetch("https://api.x.ai/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "grok-2-image-1212",
        prompt: prompt,
        n: 1,
        response_format: "url"
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("xAI Image API Error:", errorText);
      throw new Error(`xAI Image API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    // Verificar se há imagem na resposta
    if (data.data && data.data.length > 0) {
      // A resposta pode conter url ou b64_json
      const imageData = data.data[0];
      if (imageData.url) {
        res.status(200).json({ imageUrl: imageData.url });
      } else if (imageData.b64_json) {
        res.status(200).json({ imageUrl: `data:image/png;base64,${imageData.b64_json}` });
      } else {
        throw new Error("No image URL or base64 in response");
      }
    } else {
      throw new Error("No image data returned from API");
    }
  } catch (error) {
    console.error("Serverless Function Error:", error);
    res.status(500).json({ error: error.message });
  }
}
