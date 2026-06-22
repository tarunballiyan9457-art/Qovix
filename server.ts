import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API POST /api/chat
  // Expects { messages: "history of conversation", userId: "client id" }
  app.post("/api/chat", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini API key is required" });
      }
      const ai = new GoogleGenAI({ apiKey });
      
      const { messages } = req.body; // Expecting an array of previous messages
      
      const systemPrompt = `You are a helpful AI sales and consulting agent for QOVIX, an AI Agency and Digital Solutions company. 
You help clients figure out what they need (Websites, Apps, AI Chatbots, Custom Automation).
If a client clearly gives an order or specifies exactly what they want to build, acknowledge it, tell them the admin has been notified, and you look forward to starting that project. Keep your tone professional, concise, and futuristic.`;

      // Simplistic conversing
      const contents = messages.map((m: any) => ({
        role: m.role || 'user',
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
            { role: 'user', parts: [{ text: "SYSTEM INSTRUCTION: " + systemPrompt }] },
            { role: 'model', parts: [{ text: "Understood. I will act as the QOVIX AI agent." }] },
            ...contents
        ]
      });

      res.json({ text: response.text });
    } catch (error) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: "Failed to generate response" });
    }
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
    // Express 5.x signature for SPA fallback
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
