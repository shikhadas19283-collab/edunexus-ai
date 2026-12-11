const crypto = require('crypto');

// Firebase Service Account দিয়ে Google OAuth2 Access Token তৈরি
async function getAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  })).toString('base64url');

  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${header}.${payload}`);
  const signature = sign.sign(serviceAccount.private_key, 'base64url');
  const jwt = `${header}.${payload}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  });
  const data = await res.json();
  return data.access_token;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { tokens, title, body } = JSON.parse(event.body || '{}');
    if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
      return { statusCode: 200, body: JSON.stringify({ sent: 0, message: 'No tokens' }) };
    }

    const saJson = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!saJson) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Missing FIREBASE_SERVICE_ACCOUNT env var' }) };
    }

    const serviceAccount = JSON.parse(saJson);
    const accessToken = await getAccessToken(serviceAccount);
    const fcmUrl = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;

    const uniqueTokens = [...new Set(tokens.filter(Boolean))];
    let successCount = 0;

    await Promise.all(
      uniqueTokens.map(async (token) => {
        const messagePayload = {
          message: {
            token,
            notification: { title, body },
            android: {
              priority: 'high',
              notification: {
                sound: 'default',
                channel_id: 'high_importance_channel',
                notification_priority: 'PRIORITY_MAX',
                visibility: 'PUBLIC'
              }
            },
            webpush: {
              headers: { Urgency: 'high' },
              notification: {
                title,
                body,
                icon: '/logo.png',
                badge: '/logo.png',
                vibrate: [350, 120, 450],
                requireInteraction: true
              }
            }
          }
        };

        const r = await fetch(fcmUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(messagePayload)
        });
        if (r.ok) successCount++;
      })
    );

    return {
      statusCode: 200,
      body: JSON.stringify({ sent: successCount, total: uniqueTokens.length })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
