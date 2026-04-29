import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import * as cheerio from 'cheerio';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Proxy endpoint
  app.get('/api/proxy', async (req, res) => {
    const targetUrl = req.query.url as string;

    if (!targetUrl) {
      return res.status(400).send('URL is required');
    }

    try {
      // Ensure URL has protocol
      let formattedUrl = targetUrl;
      if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
        formattedUrl = 'https://' + formattedUrl;
      }

      console.log(`Proxying: ${formattedUrl}`);

      // Proxy headers from client
      const proxyHeaders: Record<string, string> = {
        'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': req.headers['accept'] || '*/*',
        'Accept-Language': req.headers['accept-language'] || 'en-US,en;q=0.9',
      };

      // Forward referer if it's from the same target
      if (req.headers['referer'] && req.headers['referer'].includes(new URL(formattedUrl).host)) {
        proxyHeaders['Referer'] = req.headers['referer'] as string;
      }

      const response = await axios.get(formattedUrl, {
        headers: proxyHeaders,
        timeout: 20000,
        validateStatus: () => true, // Don't throw on error status codes
        responseType: 'arraybuffer', // Handle binary and different encodings
        maxRedirects: 10,
      });

      const finalUrl = response.request.res.responseUrl || formattedUrl;
      const contentTypeHeader = response.headers['content-type'];
      const contentType = typeof contentTypeHeader === 'string' ? contentTypeHeader : '';

      // Strip security headers that prevent framing or certain loads
      const headersToStrip = [
        'content-security-policy',
        'x-frame-options',
        'x-content-type-options',
        'x-xss-protection',
        'strict-transport-security',
        'content-security-policy-report-only'
      ];

      Object.keys(response.headers).forEach(key => {
        if (!headersToStrip.includes(key.toLowerCase())) {
          try {
            res.setHeader(key, response.headers[key] as any);
          } catch (e) {
            // Some headers might be invalid to set
          }
        }
      });

      // Explicitly allow framing
      res.setHeader('X-Frame-Options', 'ALLOWALL');
      res.setHeader('Access-Control-Allow-Origin', '*');

      if (contentType.includes('text/html')) {
        const html = Buffer.from(response.data).toString('utf-8');
        const $ = cheerio.load(html);
        
        // Inject <base> tag to handle relative URLs
        $('head').prepend(`<base href="${finalUrl}">`);

        // Remove known annoying common scripts or frame breakers
        $('script').each((i, el) => {
          const src = $(el).attr('src');
          if (src && (src.includes('analytics') || src.includes('adsbygoogle') || src.includes('googletagmanager'))) {
            $(el).remove();
          }
        });

        // Small script to prevent the page from breaking out of the iframe
        $('head').append(`
          <script>
            // Prevent frame-busting
            try {
              if (window.top !== window.self) {
                window.top = window.self;
              }
            } catch (e) {}
            
            window.onbeforeunload = function() { return null; };
            
            document.addEventListener('click', function(e) {
              const target = e.target.closest('a');
              if (target && target.target === '_top') {
                target.target = '_self';
              }
            }, true);
          </script>
        `);
        
        return res.send($.html());
      } else {
        res.setHeader('Content-Type', contentType || 'application/octet-stream');
        return res.send(response.data);
      }
    } catch (error: any) {
      console.error('Proxy Error:', error.message);
      res.status(500).send(`Failed to fetch the URL: ${error.message}`);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mango Proxy running at http://localhost:${PORT}`);
  });
}

startServer();
