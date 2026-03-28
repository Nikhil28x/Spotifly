const express = require('express');
const crypto = require('crypto');
const https = require('https');

const REDIRECT_URI = 'http://127.0.0.1:8888/callback';
const SCOPES = 'user-read-currently-playing user-read-playback-state user-read-private';

let codeVerifier = null;
let authServer = null;

function generateCodeVerifier() {
  return crypto.randomBytes(32).toString('base64url');
}

function generateCodeChallenge(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

function getAuthURL(clientId) {
  codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge
  });

  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

function exchangeCodeForTokens(clientId, code) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: codeVerifier
    }).toString();

    const req = https.request({
      hostname: 'accounts.spotify.com',
      path: '/api/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body)
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) return reject(new Error(json.error_description || json.error));
          resolve({
            accessToken: json.access_token,
            refreshToken: json.refresh_token,
            expiresAt: Date.now() + json.expires_in * 1000
          });
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function refreshAccessToken(clientId, refreshToken) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    }).toString();

    const req = https.request({
      hostname: 'accounts.spotify.com',
      path: '/api/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body)
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) return reject(new Error(json.error_description || json.error));
          resolve({
            accessToken: json.access_token,
            refreshToken: json.refresh_token || refreshToken,
            expiresAt: Date.now() + json.expires_in * 1000
          });
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function startAuthServer(clientId, callback) {
  const app = express();

  app.get('/callback', async (req, res) => {
    const code = req.query.code;
    if (!code) {
      res.status(400).send('No authorization code received.');
      return callback(new Error('No code received'));
    }

    try {
      const tokens = await exchangeCodeForTokens(clientId, code);
      res.send(`
        <html>
          <body style="background:#0a0a0a;color:#00ff41;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
            <div style="text-align:center">
              <h1>&#x2713; Authenticated</h1>
              <p>You can close this tab and return to the visualizer.</p>
            </div>
          </body>
        </html>
      `);
      callback(null, tokens);
    } catch (err) {
      res.status(500).send('Authentication failed: ' + err.message);
      callback(err);
    } finally {
      // Shut down the server after the callback
      setTimeout(() => {
        if (authServer) {
          authServer.close();
          authServer = null;
        }
      }, 1000);
    }
  });

  authServer = app.listen(8888, () => {
    console.log('Auth callback server listening on http://127.0.0.1:8888');
  });
}

module.exports = { startAuthServer, getAuthURL, refreshAccessToken };
