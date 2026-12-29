export const config = { maxDuration: 60 };

const prompts = {
  cartoon: 'Turn this photo into a cute, soft pastel cartoon illustration. Keep the people, their poses and the setting recognisable. Clean shapes, gentle colours.',
  sketch: 'Turn this image into a black and white colouring book page. Clean, thick, even outlines only, pure white background, no shading, no grey, no filled areas, easy to colour with pencils.'
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' });
  }
  try {
    const { image, mode } = req.body;
    if (!image || !prompts[mode]) {
      return res.status(400).json({ error: 'Bad request' });
    }
    const match = image.match(/^data:(.*?);base64,(.*)$/);
    const mime = match[1];
    const buf = Buffer.from(match[2], 'base64');
    const ext = mime.includes('png') ? 'png' : 'jpg';

    const form = new FormData();
    form.append('model', 'gpt-image-1');
    form.append('prompt', prompts[mode]);
    form.append('size', '1024x1024');
    form.append('image', new Blob([buf], { type: mime }), 'image.' + ext);

    const r = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
      body: form
    });
    const data = await r.json();
    if (!r.ok) {
      return res.status(500).json({ error: (data.error && data.error.message) || 'Image service failed' });
    }
    res.status(200).json({ image: 'data:image/png;base64,' + data.data[0].b64_json });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
