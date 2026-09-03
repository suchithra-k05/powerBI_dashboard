export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  description: string;
  speakerOrLead?: string;
}

export interface ChecklistItem {
  id: string;
  task: string;
  category: string;
  completed: boolean;
  dueDate?: string;
  cost?: number;
}

export interface BudgetItem {
  id: string;
  category: string;
  estimatedAmount: number;
  actualAmount?: number;
  notes?: string;
}

export interface EventItem {
  id: string;
  userId: string;
  title: string;
  type: string;
  date: string;
  time?: string;
  location: string;
  description: string;
  budget: number;
  guestCount: number;
  status: 'planning' | 'in-progress' | 'completed' | 'cancelled';
  theme?: string;
  schedule: ScheduleItem[];
  checklist: ChecklistItem[];
  budgetBreakdown: BudgetItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedActions?: string[];
}

export interface ConversationItem {
  id: string;
  userId: string;
  title: string;
  eventId?: string;
  eventTitle?: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  createdAt?: string;
}
