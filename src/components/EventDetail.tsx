import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  DollarSign,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  CheckSquare,
  BarChart3,
  MessageSquare,
  AlertTriangle,
  FileText,
  Send,
  HelpCircle,
  ListOrdered,
  Tag,
  Save,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { EventItem, ScheduleItem, ChecklistItem, BudgetItem, ChatMessage } from '../types.ts';
import { updateEvent } from '../services/eventService.ts';
import { sendChatMessage, getQuickAssist } from '../services/aiClient.ts';

interface EventDetailProps {
  event: EventItem;
  onBack: () => void;
  onEdit: (event: EventItem) => void;
  onDelete: (eventId: string, title: string) => void;
  onOpenGlobalAIWithEvent: (event: EventItem) => void;
}

export const EventDetail: React.FC<EventDetailProps> = ({
  event,
  onBack,
  onEdit,
  onDelete,
  onOpenGlobalAIWithEvent,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'checklist' | 'budget' | 'ai-assistant'>('overview');

  // Schedule local state
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>(event.schedule || []);
  const [newScheduleTime, setNewScheduleTime] = useState('');
  const [newScheduleTitle, setNewScheduleTitle] = useState('');
  const [newScheduleDesc, setNewScheduleDesc] = useState('');
  const [newScheduleLead, setNewScheduleLead] = useState('');
  const [isAddingSchedule, setIsAddingSchedule] = useState(false);

  // Checklist local state
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>(event.checklist || []);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Venue & Decor');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskCost, setNewTaskCost] = useState<number | ''>('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [checklistFilter, setChecklistFilter] = useState<string>('all');

  // Budget local state
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>(event.budgetBreakdown || []);
  const [newBudCategory, setNewBudCategory] = useState('');
  const [newBudEst, setNewBudEst] = useState<number | ''>('');
  const [newBudActual, setNewBudActual] = useState<number | ''>('');
  const [newBudNotes, setNewBudNotes] = useState('');
  const [isAddingBudget, setIsAddingBudget] = useState(false);

  // Embedded AI assistant state
  const [aiChatMessages, setAiChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-event-ai',
      role: 'assistant',
      content: `Hello! I am your AI Event Concierge for **${event.title}**. I have full context of your date, $${event.budget.toLocaleString()} budget, ${event.guestCount} guests, and current tasks. What would you like to brainstorm or optimize?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [aiInputPrompt, setAiInputPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSavingChanges, setIsSavingChanges] = useState(false);

  // Synchronize status updates
  const handleStatusChange = async (newStatus: EventItem['status']) => {
    try {
      await updateEvent(event.id, { status: newStatus });
    } catch (err) {
      console.error('Failed to update event status:', err);
    }
  };

  // Toggle checklist item
  const handleToggleChecklist = async (itemId: string) => {
    const updated = checklistItems.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setChecklistItems(updated);
    await updateEvent(event.id, { checklist: updated });
  };

  // Add new schedule item
  const handleAddScheduleItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScheduleTitle || !newScheduleTime) return;

    const newItem: ScheduleItem = {
      id: `sch-${Date.now()}`,
      time: newScheduleTime,
      title: newScheduleTitle,
      description: newScheduleDesc,
      speakerOrLead: newScheduleLead || 'Event Host',
    };

    const updated = [...scheduleItems, newItem];
    setScheduleItems(updated);
    setNewScheduleTime('');
    setNewScheduleTitle('');
    setNewScheduleDesc('');
    setNewScheduleLead('');
    setIsAddingSchedule(false);

    await updateEvent(event.id, { schedule: updated });
  };

  // Delete schedule item
  const handleDeleteScheduleItem = async (itemId: string) => {
    const updated = scheduleItems.filter((i) => i.id !== itemId);
    setScheduleItems(updated);
    await updateEvent(event.id, { schedule: updated });
  };

  // Add checklist item
  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle) return;

    const newItem: ChecklistItem = {
      id: `chk-${Date.now()}`,
      task: newTaskTitle,
      category: newTaskCategory,
      completed: false,
      dueDate: newTaskDueDate || 'Prior to event',
      cost: typeof newTaskCost === 'number' ? newTaskCost : 0,
    };

    const updated = [...checklistItems, newItem];
    setChecklistItems(updated);
    setNewTaskTitle('');
    setNewTaskDueDate('');
    setNewTaskCost('');
    setIsAddingTask(false);

    await updateEvent(event.id, { checklist: updated });
  };

  // Delete checklist item
  const handleDeleteChecklistItem = async (itemId: string) => {
    const updated = checklistItems.filter((i) => i.id !== itemId);
    setChecklistItems(updated);
    await updateEvent(event.id, { checklist: updated });
  };

  // Add budget item
  const handleAddBudgetItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudCategory || typeof newBudEst !== 'number') return;

    const newItem: BudgetItem = {
      id: `bud-${Date.now()}`,
      category: newBudCategory,
      estimatedAmount: Number(newBudEst),
      actualAmount: typeof newBudActual === 'number' ? Number(newBudActual) : 0,
      notes: newBudNotes,
    };

    const updated = [...budgetItems, newItem];
    setBudgetItems(updated);
    setNewBudCategory('');
    setNewBudEst('');
    setNewBudActual('');
    setNewBudNotes('');
    setIsAddingBudget(false);

    await updateEvent(event.id, { budgetBreakdown: updated });
  };

  // Delete budget item
  const handleDeleteBudgetItem = async (itemId: string) => {
    const updated = budgetItems.filter((i) => i.id !== itemId);
    setBudgetItems(updated);
    await updateEvent(event.id, { budgetBreakdown: updated });
  };

  // Update actual spend on budget item
  const handleUpdateActualSpend = async (itemId: string, actual: number) => {
    const updated = budgetItems.map((b) => (b.id === itemId ? { ...b, actualAmount: actual } : b));
    setBudgetItems(updated);
    await updateEvent(event.id, { budgetBreakdown: updated });
  };

  // Send message in Event AI Assistant tab
  const handleSendEventAiMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || aiInputPrompt;
    if (!textToSend.trim() || isAiLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedThread = [...aiChatMessages, userMsg];
    setAiChatMessages(updatedThread);
    setAiInputPrompt('');
    setIsAiLoading(true);

    try {
      const replyText = await sendChatMessage(
        updatedThread.map((m) => ({ role: m.role, content: m.content })),
        {
          ...event,
          schedule: scheduleItems,
          checklist: checklistItems,
          budgetBreakdown: budgetItems,
        }
      );

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setAiChatMessages([...updatedThread, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Error communicating with Gemini AI: ${err.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setAiChatMessages([...updatedThread, errorMsg]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Calculations for budget
  const totalEstimated = budgetItems.reduce((acc, curr) => acc + (curr.estimatedAmount || 0), 0);
  const totalActual = budgetItems.reduce((acc, curr) => acc + (curr.actualAmount || 0), 0);
  const budgetVariance = (event.budget || 0) - totalActual;
  const isOverBudget = totalActual > (event.budget || 0);

  // Calculations for checklist
  const totalTasks = checklistItems.length;
  const completedTasks = checklistItems.filter((c) => c.completed).length;
  const taskProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6 pb-16">
      
      {/* Top Bar with Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button
          id="event-detail-back-btn"
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Status selector */}
          <select
            id="event-status-select"
            value={event.status}
            onChange={(e) => handleStatusChange(e.target.value as EventItem['status'])}
            className="text-xs font-semibold px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 shadow-xs focus:ring-2 focus:ring-indigo-500"
          >
            <option value="planning">Status: Planning</option>
            <option value="in-progress">Status: In Progress</option>
            <option value="completed">Status: Completed</option>
            <option value="cancelled">Status: Cancelled</option>
          </select>

          <button
            id="event-detail-edit-btn"
            onClick={() => onEdit(event)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-xs transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          <button
            id="event-detail-delete-btn"
            onClick={() => onDelete(event.id, event.title)}
            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold transition"
            title="Delete this event"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Event Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-md text-xs font-bold bg-indigo-600 text-white uppercase tracking-wider">
                {event.type}
              </span>
              {event.theme && (
                <span className="px-3 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                  <Tag className="w-3 h-3" /> Theme: {event.theme}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-serif">
              {event.title}
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              {event.description || 'No detailed description provided for this event.'}
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0 lg:w-72">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                <span>Date & Time</span>
              </div>
              <p className="text-xs font-bold text-slate-900 truncate">{event.date || 'TBD'}</p>
              {event.time && <p className="text-[11px] text-slate-500">{event.time}</p>}
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                <span>Location</span>
              </div>
              <p className="text-xs font-bold text-slate-900 truncate">{event.location || 'TBD'}</p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span>Guests</span>
              </div>
              <p className="text-base font-extrabold text-slate-900">{event.guestCount || 0}</p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>Budget</span>
              </div>
              <p className="text-base font-extrabold text-emerald-700">
                ${(event.budget || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Tab Switcher */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Overview', icon: FileText },
          { id: 'schedule', label: `Schedule (${scheduleItems.length})`, icon: ListOrdered },
          { id: 'checklist', label: `Checklist (${completedTasks}/${totalTasks})`, icon: CheckSquare },
          { id: 'budget', label: `Budget & Expenses`, icon: BarChart3 },
          { id: 'ai-assistant', label: 'AI Event Concierge', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}-btn`}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-3.5 border-b-2 font-semibold text-sm whitespace-nowrap transition ${
                isActive
                  ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 space-y-6">
            
            {/* Progress summary banner */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900">Event Readiness</h3>
              
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600">Task Completion ({completedTasks}/{totalTasks})</span>
                  <span className="text-indigo-600">{taskProgress}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${taskProgress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-600">Budget Spent ($ {totalActual.toLocaleString()} of ${event.budget.toLocaleString()})</span>
                  <span className={isOverBudget ? 'text-rose-600 font-bold' : 'text-emerald-600'}>
                    {event.budget > 0 ? Math.round((totalActual / event.budget) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      isOverBudget ? 'bg-rose-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, (totalActual / (event.budget || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Next Schedule Milestones */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-indigo-600" />
                  <span>Next Schedule Blocks</span>
                </h3>
                <button
                  onClick={() => setActiveTab('schedule')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View full schedule →
                </button>
              </div>

              {scheduleItems.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs border border-dashed rounded-xl">
                  No schedule blocks created yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {scheduleItems.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-indigo-600 block">{item.time}</span>
                        <span className="font-semibold text-slate-900 text-sm mt-0.5 block">{item.title}</span>
                        {item.description && <p className="text-slate-500 mt-1">{item.description}</p>}
                      </div>
                      {item.speakerOrLead && (
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-medium shrink-0">
                          {item.speakerOrLead}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Sidebar recommendations */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-6 rounded-2xl shadow-md space-y-4">
              <div className="flex items-center gap-2 text-amber-300">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-bold text-sm">Gemini AI Quick Assist</h3>
              </div>
              <p className="text-xs text-indigo-200 leading-relaxed">
                Need tailored advice for {event.title}? Click any topic to consult Gemini with full context:
              </p>

              <div className="space-y-2">
                <button
                  onClick={() => {
                    setActiveTab('ai-assistant');
                    handleSendEventAiMessage('Check my current schedule and checklist for potential time bottlenecks or missing tasks.');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
                >
                  ⚡ Check for timeline bottlenecks
                </button>
                <button
                  onClick={() => {
                    setActiveTab('ai-assistant');
                    handleSendEventAiMessage('Suggest 4 interactive games or icebreakers suited for our guest count.');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
                >
                  🎉 Suggest icebreaker activities
                </button>
                <button
                  onClick={() => {
                    setActiveTab('ai-assistant');
                    handleSendEventAiMessage('Draft a professional vendor inquiry template for catering and sound equipment.');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
                >
                  📝 Draft vendor inquiry email
                </button>
                <button
                  onClick={() => {
                    setActiveTab('ai-assistant');
                    handleSendEventAiMessage('Create an emergency contingency checklist for weather and unexpected delays.');
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition"
                >
                  🛡️ Weather & emergency contingency
                </button>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Top Priority Tasks</h4>
              {checklistItems.filter((c) => !c.completed).length === 0 ? (
                <p className="text-xs text-emerald-600 font-medium">All checklist tasks completed! 🎉</p>
              ) : (
                <div className="space-y-2">
                  {checklistItems
                    .filter((c) => !c.completed)
                    .slice(0, 4)
                    .map((task) => (
                      <div
                        key={task.id}
                        onClick={() => handleToggleChecklist(task.id)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-800 font-medium line-clamp-1">{task.task}</span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: SCHEDULE */}
      {activeTab === 'schedule' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Event Run of Show & Schedule</h2>
              <p className="text-xs text-slate-500">Order of activities, transitions, and responsible leads.</p>
            </div>

            <button
              id="add-schedule-block-btn"
              onClick={() => setIsAddingSchedule(!isAddingSchedule)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Schedule Block</span>
            </button>
          </div>

          {/* Add schedule form */}
          {isAddingSchedule && (
            <form onSubmit={handleAddScheduleItem} className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-4">
              <h4 className="text-xs font-bold uppercase text-indigo-900">New Schedule Block</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot *</label>
                  <input
                    id="schedule-time-input"
                    type="text"
                    required
                    placeholder="e.g. 10:00 AM - 11:00 AM"
                    value={newScheduleTime}
                    onChange={(e) => setNewScheduleTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Activity Title *</label>
                  <input
                    id="schedule-title-input"
                    type="text"
                    required
                    placeholder="e.g. Keynote Speech: Future of AI"
                    value={newScheduleTitle}
                    onChange={(e) => setNewScheduleTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Notes</label>
                  <input
                    id="schedule-desc-input"
                    type="text"
                    placeholder="What happens during this time..."
                    value={newScheduleDesc}
                    onChange={(e) => setNewScheduleDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Speaker / Lead</label>
                  <input
                    id="schedule-lead-input"
                    type="text"
                    placeholder="e.g. Dr. Sarah Chen"
                    value={newScheduleLead}
                    onChange={(e) => setNewScheduleLead(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingSchedule(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  id="save-schedule-item-btn"
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold shadow-xs"
                >
                  Save Block
                </button>
              </div>
            </form>
          )}

          {/* Timeline List */}
          {scheduleItems.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-300 rounded-2xl space-y-3">
              <ListOrdered className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No schedule blocks added yet.</p>
              <p className="text-xs text-slate-500">
                Click "Add Schedule Block" or ask Gemini in the AI tab to suggest a full schedule.
              </p>
            </div>
          ) : (
            <div className="relative border-l-2 border-indigo-200 ml-4 pl-6 space-y-6">
              {scheduleItems.map((item, idx) => (
                <div key={item.id} className="relative group">
                  {/* Timeline dot */}
                  <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full bg-indigo-600 border-2 border-white shadow-xs" />
                  
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 hover:border-indigo-300 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                          {item.time}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                      )}
                      {item.speakerOrLead && (
                        <p className="text-[11px] text-slate-500 font-medium mt-1">
                          Lead / Host: <span className="text-slate-800 font-semibold">{item.speakerOrLead}</span>
                        </p>
                      )}
                    </div>

                    <button
                      id={`delete-schedule-${item.id}`}
                      onClick={() => handleDeleteScheduleItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition self-end sm:self-center"
                      title="Delete block"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Task Checklist & Vendor Milestones</h2>
              <p className="text-xs text-slate-500">Track deadlines, costs, and completed action items.</p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                id="add-checklist-task-btn"
                onClick={() => setIsAddingTask(!isAddingTask)}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </div>
          </div>

          {/* Add task form */}
          {isAddingTask && (
            <form onSubmit={handleAddChecklistItem} className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-4">
              <h4 className="text-xs font-bold uppercase text-indigo-900">New Action Item</h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
                  <input
                    id="task-title-input"
                    type="text"
                    required
                    placeholder="e.g. Book DJ & Sound system"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    id="task-category-select"
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  >
                    <option value="Venue & Decor">Venue & Decor</option>
                    <option value="Catering & Bar">Catering & Bar</option>
                    <option value="AV & Production">AV & Production</option>
                    <option value="Logistics & Permits">Logistics & Permits</option>
                    <option value="Invitations & PR">Invitations & PR</option>
                    <option value="Staffing">Staffing</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Due Date</label>
                  <input
                    id="task-due-date-input"
                    type="text"
                    placeholder="e.g. 2 weeks prior"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingTask(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  id="save-task-btn"
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold shadow-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          )}

          {/* Checklist items */}
          {checklistItems.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-300 rounded-2xl space-y-3">
              <CheckSquare className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No tasks created yet.</p>
              <p className="text-xs text-slate-500">Create a task above or use AI auto-plan to populate one.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {checklistItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                    item.completed
                      ? 'bg-slate-50/70 border-slate-200 opacity-75'
                      : 'bg-white border-slate-200 hover:border-indigo-300 shadow-2xs'
                  }`}
                >
                  <div
                    onClick={() => handleToggleChecklist(item.id)}
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 hover:text-indigo-600 shrink-0" />
                    )}
                    <div>
                      <p
                        className={`text-xs font-semibold ${
                          item.completed ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {item.task}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                          {item.category}
                        </span>
                        {item.dueDate && (
                          <span className="text-[10px] text-slate-400">Due: {item.dueDate}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    id={`delete-task-${item.id}`}
                    onClick={() => handleDeleteChecklistItem(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BUDGET */}
      {activeTab === 'budget' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Budget Allocation & Expenses</h2>
              <p className="text-xs text-slate-500">Track estimated budgets vs real vendor invoices.</p>
            </div>

            <button
              id="add-budget-category-btn"
              onClick={() => setIsAddingBudget(!isAddingBudget)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-semibold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Budget Category</span>
            </button>
          </div>

          {/* Budget Financial Summary Card */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Budget Target</span>
              <p className="text-2xl font-extrabold text-slate-900">${(event.budget || 0).toLocaleString()}</p>
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Actual Spend</span>
              <p className={`text-2xl font-extrabold ${isOverBudget ? 'text-rose-600' : 'text-slate-900'}`}>
                ${totalActual.toLocaleString()}
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500">Remaining Variance</span>
              <p
                className={`text-2xl font-extrabold ${
                  budgetVariance < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                ${budgetVariance.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Add budget item form */}
          {isAddingBudget && (
            <form onSubmit={handleAddBudgetItem} className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-4">
              <h4 className="text-xs font-bold uppercase text-indigo-900">New Budget Category</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
                  <input
                    id="budget-category-input"
                    type="text"
                    required
                    placeholder="e.g. Venue Rental / Catering"
                    value={newBudCategory}
                    onChange={(e) => setNewBudCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Amount ($) *</label>
                  <input
                    id="budget-est-input"
                    type="number"
                    required
                    placeholder="e.g. 2500"
                    value={newBudEst}
                    onChange={(e) => setNewBudEst(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Actual Invoiced ($)</label>
                  <input
                    id="budget-actual-input"
                    type="number"
                    placeholder="e.g. 2350"
                    value={newBudActual}
                    onChange={(e) => setNewBudActual(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Coverage</label>
                <input
                  id="budget-notes-input"
                  type="text"
                  placeholder="Includes deposit, sound tech, cleanup..."
                  value={newBudNotes}
                  onChange={(e) => setNewBudNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingBudget(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  id="save-budget-item-btn"
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold shadow-xs"
                >
                  Save Category
                </button>
              </div>
            </form>
          )}

          {/* Budget items table */}
          {budgetItems.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-slate-300 rounded-2xl space-y-3">
              <BarChart3 className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No budget breakdown defined yet.</p>
              <p className="text-xs text-slate-500">Add categories manually or ask AI to suggest cost allocations.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 uppercase font-bold text-[11px]">
                  <tr>
                    <th className="p-3">Category</th>
                    <th className="p-3">Estimated</th>
                    <th className="p-3">Actual Spent</th>
                    <th className="p-3">Notes</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {budgetItems.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{b.category}</td>
                      <td className="p-3 font-semibold text-slate-700">${b.estimatedAmount.toLocaleString()}</td>
                      <td className="p-3 font-semibold">
                        <input
                          type="number"
                          value={b.actualAmount || 0}
                          onChange={(e) => handleUpdateActualSpend(b.id, Number(e.target.value))}
                          className="w-24 px-2 py-1 bg-white border border-slate-300 rounded text-xs focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="p-3 text-slate-500">{b.notes || '—'}</td>
                      <td className="p-3 text-right">
                        <button
                          id={`delete-budget-${b.id}`}
                          onClick={() => handleDeleteBudgetItem(b.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AI CONCIERGE CHAT */}
      {activeTab === 'ai-assistant' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col h-[650px] overflow-hidden">
          
          {/* Chat header */}
          <div className="p-4 bg-gradient-to-r from-indigo-900 to-indigo-800 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Event Concierge: {event.title}</h3>
                <p className="text-[11px] text-indigo-200">Gemini 2.5 Flash with active event memory</p>
              </div>
            </div>

            <button
              onClick={() => onOpenGlobalAIWithEvent(event)}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold transition"
            >
              Open Full AI Studio →
            </button>
          </div>

          {/* Chat messages */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50">
            {aiChatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-1">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-xs shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs shadow-xs prose prose-sm'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  )}
                  <span
                    className={`block text-[10px] mt-2 ${
                      msg.role === 'user' ? 'text-indigo-200 text-right' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isAiLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 rounded-tl-xs shadow-xs flex items-center gap-2 text-xs text-slate-500">
                  <div className="w-4 h-4 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
                  <span>Gemini is generating tailored event guidance...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Box */}
          <div className="p-3 sm:p-4 bg-white border-t border-slate-200 space-y-2">
            <div className="flex items-center gap-2">
              <input
                id="event-ai-input"
                type="text"
                value={aiInputPrompt}
                onChange={(e) => setAiInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendEventAiMessage();
                  }
                }}
                placeholder={`Ask anything about ${event.title} (schedule, budget, menu ideas)...`}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 transition"
              />
              <button
                id="event-ai-send-btn"
                onClick={() => handleSendEventAiMessage()}
                disabled={isAiLoading || !aiInputPrompt.trim()}
                className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
