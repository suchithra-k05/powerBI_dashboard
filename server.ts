import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { chatWithGemini, generateEventPlan } from './server/geminiService.ts';

// Load environment variables in development
dotenv.config();

const app = express();
const PORT = 3000;

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint for Cloud Run and monitoring
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'EventEase AI',
    timestamp: new Date().toISOString(),
    cloudRunReady: true,
    hasGeminiKey: !!process.env.GEMINI_API_KEY,
    environment: process.env.NODE_ENV || 'development',
  });
});

// System / Architecture info endpoint
app.get('/api/system-info', (req, res) => {
  res.json({
    appName: 'EventEase AI',
    version: '1.0.0',
    deploymentTarget: 'Google Cloud Run',
    authProvider: 'Firebase Authentication',
    database: 'Google Cloud Firestore',
    aiEngine: 'Google Gemini 2.5 Flash (@google/genai)',
    secretManagement: 'Google Cloud Secret Manager / Injected Env',
    containerStatus: 'Active',
    port: PORT,
  });
});

// Multi-turn AI Chat endpoint
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { messages, eventContext } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Valid messages array is required.' });
      return;
    }

    const reply = await chatWithGemini(messages, eventContext);
    res.json({ success: true, message: reply });
  } catch (error: any) {
    console.error('Error in /api/ai/chat:', error);
    res.status(500).json({
      error: error.message || 'Internal server error while processing AI chat request.',
    });
  }
});

// Generate Full Event Plan Blueprint
app.post('/api/ai/generate-plan', async (req, res) => {
  try {
    const { prompt, details } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'Prompt is required for event plan generation.' });
      return;
    }

    const plan = await generateEventPlan(prompt, details);
    res.json({ success: true, plan });
  } catch (error: any) {
    console.error('Error in /api/ai/generate-plan:', error);
    res.status(500).json({
      error: error.message || 'Failed to generate event plan.',
    });
  }
});

// Fast AI helper for quick theme/budget/checklist prompts
app.post('/api/ai/quick-assist', async (req, res) => {
  try {
    const { type, query, eventContext } = req.body;
    let customPrompt = query;

    if (type === 'theme') {
      customPrompt = `Brainstorm 4 creative, cohesive theme concepts for: "${query}". For each theme provide: 1. Theme Name, 2. Color Palette & Aesthetics, 3. Signature Food/Drink Ideas, 4. Ambiance & Music Style.`;
    } else if (type === 'schedule') {
      customPrompt = `Design a minute-by-minute run of show / schedule for: "${query}". Include precise time stamps, transitions, speaker/organizer cues, and buffer times.`;
    } else if (type === 'checklist') {
      customPrompt = `Generate a master countdown checklist for: "${query}". Group by 3 Months Out, 1 Month Out, 1 Week Out, Day Before, and Day Of.`;
    } else if (type === 'budget') {
      customPrompt = `Provide a smart budget breakdown and cost-saving tips for: "${query}". List category percentages, estimated costs, and where to avoid overspending.`;
    }

    const reply = await chatWithGemini([{ role: 'user', content: customPrompt }], eventContext);
    res.json({ success: true, message: reply });
  } catch (error: any) {
    console.error('Error in /api/ai/quick-assist:', error);
    res.status(500).json({
      error: error.message || 'Failed to process AI quick assist.',
    });
  }
});

// Start server with Vite middleware in development or static serving in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EventEase AI] Server running on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer();
