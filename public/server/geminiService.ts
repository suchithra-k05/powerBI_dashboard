import { GoogleGenAI } from '@google/genai';
import { getGeminiApiKey } from './secretManager.ts';

export interface ChatMessagePayload {
  role: 'user' | 'assistant' | 'model' | 'system';
  content: string;
}

export interface EventContextPayload {
  title?: string;
  type?: string;
  theme?: string;
  date?: string;
  location?: string;
  guestCount?: number;
  budget?: number;
  description?: string;
  schedule?: Array<{ time: string; title: string; description?: string }>;
  checklist?: Array<{ task: string; category?: string; completed?: boolean }>;
  budgetBreakdown?: Array<{ category: string; estimatedAmount: number; actualAmount?: number }>;
}

async function getAiClient(): Promise<GoogleGenAI> {
  const apiKey = await getGeminiApiKey();
  return new GoogleGenAI({ apiKey });
}

const SYSTEM_INSTRUCTION = `You are EventEase AI, a premier world-class event planning assistant and concierge.
Your goal is to help users plan memorable, flawlessly organized, and stress-free events of any size—from intimate birthday dinners and weddings to large-scale international corporate conferences, festivals, and fundraisers.

Guidelines for responses:
1. Provide actionable, structured, realistic advice.
2. When creating schedules or timelines, format them with crisp timestamps (e.g. 09:00 AM - 10:00 AM) and clear owner/lead roles.
3. When suggesting budgets, provide realistic industry percentages and dollar allocations with contingency reserves (5-10%).
4. When drafting checklists, organize by chronological milestones (e.g. 6 Months Out, 1 Month Out, 1 Week Out, Day Of).
5. When suggesting themes, include color palettes, decor concepts, signature drinks/catering ideas, music/ambiance styles, and guest dress codes.
6. Tone: Warm, encouraging, creative, organized, and hyper-professional.
7. Use clean Markdown formatting with headers, bullet points, and bold callouts for easy reading.`;

/**
 * Handle multi-turn conversation with Gemini
 */
export async function chatWithGemini(
  messages: ChatMessagePayload[],
  eventContext?: EventContextPayload
): Promise<string> {
  const ai = await getAiClient();

  let contextPrefix = '';
  if (eventContext && eventContext.title) {
    contextPrefix = `CURRENT EVENT CONTEXT:\n` +
      `- Event Name: ${eventContext.title}\n` +
      `- Event Type: ${eventContext.type || 'General'}\n` +
      `- Date & Location: ${eventContext.date || 'TBD'} at ${eventContext.location || 'TBD'}\n` +
      `- Guest Count: ${eventContext.guestCount || 'Not specified'}\n` +
      `- Total Budget: $${eventContext.budget || 0}\n` +
      `- Theme / Concept: ${eventContext.theme || 'None specified'}\n` +
      `- Description / Notes: ${eventContext.description || 'None'}\n\n`;

    if (eventContext.schedule && eventContext.schedule.length > 0) {
      contextPrefix += `Current Schedule:\n${eventContext.schedule.map(s => `  • ${s.time}: ${s.title}`).join('\n')}\n\n`;
    }
    if (eventContext.checklist && eventContext.checklist.length > 0) {
      contextPrefix += `Key Tasks:\n${eventContext.checklist.slice(0, 10).map(c => `  • [${c.completed ? '✓' : ' '}] ${c.task} (${c.category || 'General'})`).join('\n')}\n\n`;
    }
  }

  // Format messages into Gemini format
  const formattedContents = messages.map((m, idx) => {
    let text = m.content;
    if (idx === 0 && contextPrefix && m.role === 'user') {
      text = `${contextPrefix}User Question:\n${m.content}`;
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text }],
    };
  });

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: formattedContents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });

  return response.text || 'I apologize, but I could not generate a response at this time. Please try again.';
}

/**
 * Generate a full event blueprint (Schedule, Checklist, Budget Breakdown, Theme ideas)
 */
export async function generateEventPlan(prompt: string, details?: Partial<EventContextPayload>): Promise<{
  title: string;
  type: string;
  theme: string;
  description: string;
  budget: number;
  guestCount: number;
  schedule: Array<{ id: string; time: string; title: string; description: string; speakerOrLead?: string }>;
  checklist: Array<{ id: string; task: string; category: string; completed: boolean; dueDate?: string; cost?: number }>;
  budgetBreakdown: Array<{ id: string; category: string; estimatedAmount: number; notes: string }>;
  keyHighlights: string[];
}> {
  const ai = await getAiClient();

  const planPrompt = `You are generating a complete event planning blueprint for the following event request:
User Prompt: "${prompt}"
${details?.title ? `Target Event Title: ${details.title}` : ''}
${details?.type ? `Event Type: ${details.type}` : ''}
${details?.guestCount ? `Estimated Guests: ${details.guestCount}` : ''}
${details?.budget ? `Budget: $${details.budget}` : ''}

Generate a comprehensive, ready-to-use event plan as valid JSON matching this exact structure:
{
  "title": "Clear event title",
  "type": "Wedding | Birthday | Corporate | Conference | Party | Gala | Workshop | Other",
  "theme": "Creative theme and aesthetic description",
  "description": "2-3 sentence overview of the event concept and goals",
  "budget": number,
  "guestCount": number,
  "keyHighlights": ["Highlight 1", "Highlight 2", "Highlight 3", "Highlight 4"],
  "schedule": [
    {
      "time": "e.g. 09:00 AM - 09:30 AM",
      "title": "Activity name",
      "description": "What happens during this block",
      "speakerOrLead": "Lead person or coordinator"
    }
  ],
  "checklist": [
    {
      "task": "Specific actionable task",
      "category": "Venue & Decor | Catering & Bar | Audio/Visual & Tech | Logistics & Permits | Marketing & Invitations | Day-of Coordination",
      "dueDate": "e.g. 4 weeks before",
      "cost": number
    }
  ],
  "budgetBreakdown": [
    {
      "category": "Category name (e.g. Venue Rental, Catering, Decor, Entertainment, Staffing, Contingency)",
      "estimatedAmount": number,
      "notes": "Allocation details and what it covers"
    }
  ]
}

Provide 6-10 realistic schedule milestones, 8-15 actionable checklist items with estimated costs, and a balanced budget breakdown where estimated amounts sum to approximately the total budget.
Output strictly valid JSON only.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: planPrompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
    },
  });

  const rawText = response.text || '{}';
  try {
    const parsed = JSON.parse(rawText);
    
    // Add unique IDs to schedule, checklist, and budget items
    const schedule = (parsed.schedule || []).map((item: any, i: number) => ({
      id: `sch-${Date.now()}-${i}`,
      time: item.time || '',
      title: item.title || '',
      description: item.description || '',
      speakerOrLead: item.speakerOrLead || 'Event Lead',
    }));

    const checklist = (parsed.checklist || []).map((item: any, i: number) => ({
      id: `chk-${Date.now()}-${i}`,
      task: item.task || '',
      category: item.category || 'General',
      completed: false,
      dueDate: item.dueDate || 'Prior to event',
      cost: typeof item.cost === 'number' ? item.cost : 0,
    }));

    const budgetBreakdown = (parsed.budgetBreakdown || []).map((item: any, i: number) => ({
      id: `bdg-${Date.now()}-${i}`,
      category: item.category || 'General',
      estimatedAmount: typeof item.estimatedAmount === 'number' ? item.estimatedAmount : 0,
      actualAmount: 0,
      notes: item.notes || '',
    }));

    return {
      title: parsed.title || details?.title || 'Planned Event',
      type: parsed.type || details?.type || 'Conference',
      theme: parsed.theme || 'Modern & Elegant',
      description: parsed.description || 'An exciting, well-organized event tailored to your vision.',
      budget: parsed.budget || details?.budget || 5000,
      guestCount: parsed.guestCount || details?.guestCount || 50,
      keyHighlights: parsed.keyHighlights || ['Structured schedule', 'Catered hospitality', 'Engaging activities'],
      schedule,
      checklist,
      budgetBreakdown,
    };
  } catch (err: any) {
    console.error('Failed to parse Gemini JSON output:', rawText);
    throw new Error('Failed to parse event plan JSON from Gemini. Please try again.');
  }
}
