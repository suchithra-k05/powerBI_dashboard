import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  MessageSquare,
  Copy,
  Check,
  Calendar,
  Clock,
  DollarSign,
  CheckSquare,
  Search,
  ChevronRight,
  Shield,
  HelpCircle,
  FolderPlus,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ConversationItem, ChatMessage, EventItem } from '../types.ts';
import { sendChatMessage } from '../services/aiClient.ts';
import { saveConversation, deleteConversation } from '../services/conversationService.ts';

interface AIChatViewProps {
  userId: string;
  conversations: ConversationItem[];
  events: EventItem[];
  initialEventContext?: EventItem | null;
  onApplyPlanToEvent?: (event: EventItem, textContent: string) => void;
}

export const AIChatView: React.FC<AIChatViewProps> = ({
  userId,
  conversations,
  events,
  initialEventContext,
}) => {
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventContext?.id || '');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [searchConvQuery, setSearchConvQuery] = useState('');
  const [conversationTitle, setConversationTitle] = useState('New Event Consultation');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Load conversation when selected
  useEffect(() => {
    if (activeConversationId) {
      const found = conversations.find((c) => c.id === activeConversationId);
      if (found) {
        setMessages(found.messages);
        setConversationTitle(found.title);
        if (found.eventId) setSelectedEventId(found.eventId);
      }
    } else {
      // New conversation template
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `👋 **Welcome to EventEase AI!**\n\nI am your intelligent event planning concierge powered by Google Gemini 2.5 Flash.\n\nHere are some of the things we can plan together:\n- ⏱️ **Run of Show Timelines** — minute-by-minute event schedules.\n- 🎨 **Creative Themes** — palettes, decor styles, ambiance, and food/cocktail pairings.\n- 📋 **Vendor Checklists** — categorized countdown milestones with lead times.\n- 💰 **Budget Allocations** — realistic cost distributions and smart cost savings.\n- 📝 **Scripts & Run Sheets** — keynote intros, toast outlines, and host cues.\n\nChoose an event from the dropdown above to give me live context, or pick a starter prompt below!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setConversationTitle('New Event Consultation');
    }
  }, [activeConversationId, conversations]);

  // Start new conversation
  const handleStartNewChat = () => {
    setActiveConversationId(null);
    setSelectedEventId(initialEventContext?.id || '');
    setInputPrompt('');
    setConversationTitle('New Event Consultation');
  };

  // Find linked event object
  const activeEvent = events.find((e) => e.id === selectedEventId);

  // Send message
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputPrompt;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputPrompt('');
    setIsLoading(true);

    try {
      // Determine conversation title from first user prompt if new
      let title = conversationTitle;
      if (!activeConversationId && title === 'New Event Consultation') {
        title = textToSend.slice(0, 36) + (textToSend.length > 36 ? '...' : '');
        setConversationTitle(title);
      }

      // Call backend Gemini AI endpoint
      const assistantReply = await sendChatMessage(
        newMessages.map((m) => ({ role: m.role, content: m.content })),
        activeEvent
      );

      const assistantMessage: ChatMessage = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: assistantReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const finalMessages = [...newMessages, assistantMessage];
      setMessages(finalMessages);

      // Save to Cloud Firestore
      const savedId = await saveConversation(
        userId,
        activeConversationId,
        title,
        finalMessages,
        activeEvent?.id,
        activeEvent?.title
      );

      if (!activeConversationId) {
        setActiveConversationId(savedId);
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error Processing Request**: ${err.message || 'Could not communicate with Gemini API. Please check server logs.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Copy message text to clipboard
  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  // Filter conversations
  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchConvQuery.toLowerCase()) ||
    (c.eventTitle && c.eventTitle.toLowerCase().includes(searchConvQuery.toLowerCase()))
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row h-[calc(100vh-140px)] min-h-[600px]">
      
      {/* LEFT SIDEBAR: Previous Conversations */}
      <div className="w-full md:w-80 border-r border-slate-200 bg-slate-50 flex flex-col shrink-0">
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          <button
            id="new-chat-btn"
            onClick={handleStartNewChat}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition shadow-xs flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Start New Consultation</span>
          </button>

          {/* Search conversations */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              id="search-conversations-input"
              type="text"
              placeholder="Search previous chats..."
              value={searchConvQuery}
              onChange={(e) => setSearchConvQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 text-slate-900"
            />
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Previous Conversations</span>
            <span>{conversations.length}</span>
          </div>

          {conversations.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs space-y-2">
              <MessageSquare className="w-6 h-6 mx-auto text-slate-300" />
              <p>No saved conversations yet.</p>
              <p className="text-[11px] text-slate-400">Your chat history is automatically stored in Cloud Firestore.</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No matching chats</p>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = activeConversationId === conv.id;
              return (
                <div
                  key={conv.id}
                  id={`conversation-item-${conv.id}`}
                  onClick={() => setActiveConversationId(conv.id)}
                  className={`p-3 rounded-xl cursor-pointer transition flex items-center justify-between group ${
                    isSelected
                      ? 'bg-indigo-100/70 border border-indigo-300 text-indigo-950 font-semibold'
                      : 'hover:bg-white border border-transparent hover:border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="space-y-0.5 overflow-hidden flex-1 mr-2">
                    <p className="text-xs truncate font-medium">{conv.title}</p>
                    {conv.eventTitle && (
                      <span className="inline-block text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded font-semibold truncate max-w-full">
                        📌 {conv.eventTitle}
                      </span>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {new Date(conv.updatedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  <button
                    id={`delete-conv-btn-${conv.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConversation(conv.id);
                      if (activeConversationId === conv.id) {
                        handleStartNewChat();
                      }
                    }}
                    title="Delete conversation"
                    className="p-1 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Security badge */}
        <div className="p-3 bg-slate-100/80 border-t border-slate-200 text-[11px] text-slate-500 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Multi-turn memory synced to Firestore</span>
        </div>

      </div>

      {/* RIGHT MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col bg-white overflow-hidden">
        
        {/* Chat Top Header */}
        <div className="p-4 border-b border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-amber-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 truncate max-w-sm">
                {conversationTitle}
              </h2>
              <p className="text-[11px] text-slate-500">Google Gemini 2.5 Flash Server-Side</p>
            </div>
          </div>

          {/* Context Event Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Event Context:</span>
            <select
              id="chat-event-context-select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 focus:ring-1 focus:ring-indigo-500 max-w-[200px] truncate"
            >
              <option value="">None (General Advice)</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Context Banner if an event is linked */}
        {activeEvent && (
          <div className="px-4 py-2 bg-indigo-50/70 border-b border-indigo-100 text-xs text-indigo-900 flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              <span className="font-bold">Active Event:</span>
              <span className="truncate">{activeEvent.title}</span>
              <span className="text-slate-400">•</span>
              <span>{activeEvent.guestCount} guests</span>
              <span className="text-slate-400">•</span>
              <span className="font-semibold text-emerald-700">${activeEvent.budget.toLocaleString()} budget</span>
            </div>
            <span className="text-[10px] bg-indigo-200/80 px-2 py-0.5 rounded font-bold text-indigo-900 shrink-0">
              Live Injected Context
            </span>
          </div>
        )}

        {/* Chat Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/40">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-1 shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[90%] sm:max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-xs shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs shadow-xs'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                ) : (
                  <div className="prose prose-sm max-w-none text-slate-800">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                )}

                {/* Assistant message action bar */}
                {msg.role === 'assistant' && msg.id !== 'welcome' && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                    <span>{msg.timestamp}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition"
                        title="Copy markdown text"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600 font-semibold">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4 rounded-tl-xs shadow-xs flex items-center gap-3 text-xs text-slate-600">
                <div className="w-4 h-4 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
                <span>Gemini 2.5 Flash is formulating event recommendations...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Prompt Suggestions Bar */}
        {messages.length <= 1 && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Suggestions:
              </span>
              {[
                'Create a 1-day tech conference schedule with 4 keynote tracks',
                'Brainstorm 4 creative theme concepts for a 30th birthday gala',
                'Suggest realistic budget breakdown for $25,000 wedding with 120 guests',
                'Generate an eco-friendly vendor checklist with due dates',
                'Draft a risk management and weather contingency plan',
              ].map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(suggestion)}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-700 text-xs font-medium rounded-xl whitespace-nowrap transition shadow-2xs shrink-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              id="ai-chat-main-input"
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder={
                activeEvent
                  ? `Ask Gemini anything about "${activeEvent.title}"...`
                  : 'Ask Gemini for schedules, checklists, theme concepts, budgets...'
              }
              className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 transition"
            />

            <button
              id="ai-chat-send-btn"
              type="submit"
              disabled={isLoading || !inputPrompt.trim()}
              className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-md transition disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
