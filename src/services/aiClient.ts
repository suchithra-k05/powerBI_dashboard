import { ChatMessage, EventItem } from '../types.ts';

export interface ChatResponse {
  success: boolean;
  message: string;
  error?: string;
}

export interface GeneratePlanResponse {
  success: boolean;
  plan: {
    title: string;
    type: string;
    theme: string;
    description: string;
    budget: number;
    guestCount: number;
    keyHighlights: string[];
    schedule: Array<{ id: string; time: string; title: string; description: string; speakerOrLead?: string }>;
    checklist: Array<{ id: string; task: string; category: string; completed: boolean; dueDate?: string; cost?: number }>;
    budgetBreakdown: Array<{ id: string; category: string; estimatedAmount: number; notes: string }>;
  };
  error?: string;
}

/**
 * Call backend to chat with Gemini (multi-turn)
 */
export async function sendChatMessage(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  eventContext?: Partial<EventItem>
): Promise<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      eventContext: eventContext
        ? {
            title: eventContext.title,
            type: eventContext.type,
            theme: eventContext.theme,
            date: eventContext.date,
            location: eventContext.location,
            guestCount: eventContext.guestCount,
            budget: eventContext.budget,
            description: eventContext.description,
            schedule: eventContext.schedule,
            checklist: eventContext.checklist,
            budgetBreakdown: eventContext.budgetBreakdown,
          }
        : undefined,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Server responded with status ${response.status}`);
  }

  const data: ChatResponse = await response.json();
  if (!data.success || !data.message) {
    throw new Error(data.error || 'Failed to get a response from Gemini AI.');
  }

  return data.message;
}

/**
 * Call backend to generate complete event plan blueprint
 */
export async function generateFullEventPlan(
  prompt: string,
  details?: {
    title?: string;
    type?: string;
    guestCount?: number;
    budget?: number;
  }
): Promise<GeneratePlanResponse['plan']> {
  const response = await fetch('/api/ai/generate-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, details }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Server responded with status ${response.status}`);
  }

  const data: GeneratePlanResponse = await response.json();
  if (!data.success || !data.plan) {
    throw new Error(data.error || 'Failed to generate event plan.');
  }

  return data.plan;
}

/**
 * Call backend for quick assist (theme, checklist, schedule, budget)
 */
export async function getQuickAssist(
  type: 'theme' | 'schedule' | 'checklist' | 'budget',
  query: string,
  eventContext?: Partial<EventItem>
): Promise<string> {
  const response = await fetch('/api/ai/quick-assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, query, eventContext }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Server responded with status ${response.status}`);
  }

  const data = await response.json();
  return data.message;
}
