export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { title, body } = req.body || {};
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

  if (!restApiKey) {
    return res.status(500).json({ error: 'ONESIGNAL_REST_API_KEY is missing in Vercel' });
  }

  try {
    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Authorization': `Key ${restApiKey}`
      },
      body: JSON.stringify({
        app_id: '57d6a691-ebf9-479a-a99d-870c6086dd7d',
        included_segments: ['Total Users'],
        headings: { en: title || 'Language Classroom নোটিশ' },
        contents: { en: body || 'নতুন আপডেট এসেছে!' },
        url: 'https://edunexus-ai-khup.vercel.app',
        priority: 10
      })
    });

    const data = await response.json();
    return res.status(response.ok ? 200 : 400).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
