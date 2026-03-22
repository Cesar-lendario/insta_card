export default async function handler(req, res) {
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

    // Feed Instagram: 4:5 ideal. Grok suporta 3:4 (mais próximo disponível).
    // Story/Reel: 9:16 nativo.
    const aspectRatio = format === 'story' ? '9:16' : '3:4';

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
    
    if (data.data && data.data.length > 0) {
      const imageData = data.data[0];
      if (imageData.b64_json) {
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
