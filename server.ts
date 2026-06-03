import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import 'dotenv/config';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Simple auth middleware for external REST API endpoints
  const requireApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: "Missing or invalid Authorization header" });
      return;
    }
    const token = authHeader.split(' ')[1];
    
    // In production, we'd check against a DB of valid api keys. here we use the env one
    if (process.env.SERVICE_API_KEY && token !== process.env.SERVICE_API_KEY) {
      res.status(403).json({ error: "Invalid API key" });
      return;
    }
    next();
  };

  // 1. Start a crawl job
  app.post("/api/v1/crawl", requireApiKey, async (req, res) => {
    try {
      const { url, limit = 10, depth = 10, render = false } = req.body;

      if (!url) {
        res.status(400).json({ error: "URL is required" });
        return;
      }

      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
      const apiToken = process.env.CLOUDFLARE_API_TOKEN;

      if (!accountId || !apiToken) {
        res.status(500).json({ error: "Cloudflare credentials not configured on the server." });
        return;
      }

      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/browser-rendering/crawl`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            url,
            limit: Math.min(Number(limit), 100), // Max limit enforced
            depth: Number(depth),
            formats: ["markdown"],
            render: Boolean(render),
            crawlPurposes: ["ai-input", "ai-train", "search"]
          })
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(JSON.stringify(data.errors || data));
      }

      res.status(202).json({
        jobId: data.result,
        statusUrl: `/api/v1/crawl/${data.result}`
      });

    } catch (error: any) {
      console.error("Initiate Crawl Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to start crawl job" });
    }
  });

  // 2. Request results of the job
  app.get("/api/v1/crawl/:jobId", requireApiKey, async (req, res) => {
    try {
      const { jobId } = req.params;
      const { cursor, limit = 100 } = req.query;
      
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
      const apiToken = process.env.CLOUDFLARE_API_TOKEN;

      let cfUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/browser-rendering/crawl/${jobId}?limit=${limit}`;
      if (cursor) {
        cfUrl += `&cursor=${cursor}`;
      }

      const response = await fetch(cfUrl, {
        headers: {
          'Authorization': `Bearer ${apiToken}`,
        }
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(JSON.stringify(data.errors || data));
      }

      res.json(data.result);
    } catch (error: any) {
      console.error("Crawl Status Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to fetch crawl job status" });
    }
  });

  // Endpoints for the Interactive Demo on the frontend (bypasses api key check using frontend cookies/sessions, but here we just mock that behaviour for simplicity)
  // These just forward to the v1 api, assuming it's called by our own SPA
  app.post("/api/demo/crawl", async (req, res) => {
    req.headers.authorization = `Bearer ${process.env.SERVICE_API_KEY || 'sk_test_123456789'}`;
    // Re-route to the protected handler
    app._router.handle(
      { ...req, url: "/api/v1/crawl", method: "POST" }, 
      res, 
      (err: any) => { if(err) res.status(500).json({error: err.message}) }
    );
  });

  app.get("/api/demo/crawl/:jobId", async (req, res) => {
    req.headers.authorization = `Bearer ${process.env.SERVICE_API_KEY || 'sk_test_123456789'}`;
    app._router.handle(
      { ...req, url: `/api/v1/crawl/${req.params.jobId}`, method: "GET" }, 
      res, 
      (err: any) => { if(err) res.status(500).json({error: err.message}) }
    );
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
