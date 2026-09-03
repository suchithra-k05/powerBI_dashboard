import React, { useState } from 'react';
import { X, Sparkles, Calendar, Clock, MapPin, Users, DollarSign, Tag, CheckSquare, Wand2, AlertCircle } from 'lucide-react';
import { EventItem } from '../types.ts';
import { generateFullEventPlan } from '../services/aiClient.ts';

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (eventData: Omit<EventItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  initialData?: EventItem | null;
}

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
}) => {
  const [activeMode, setActiveMode] = useState<'ai' | 'manual'>(initialData ? 'manual' : 'ai');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState(initialData?.title || '');
  const [type, setType] = useState(initialData?.type || 'Conference');
  const [date, setDate] = useState(initialData?.date || '');
  const [time, setTime] = useState(initialData?.time || '');
  const [location, setLocation] = useState(initialData?.location || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [theme, setTheme] = useState(initialData?.theme || '');
  const [budget, setBudget] = useState<number | ''>(initialData?.budget ?? 5000);
  const [guestCount, setGuestCount] = useState<number | ''>(initialData?.guestCount ?? 50);
  const [status, setStatus] = useState<EventItem['status']>(initialData?.status || 'planning');

  // Generated Plan Storage
  const [schedule, setSchedule] = useState(initialData?.schedule || []);
  const [checklist, setChecklist] = useState(initialData?.checklist || []);
  const [budgetBreakdown, setBudgetBreakdown] = useState(initialData?.budgetBreakdown || []);

  if (!isOpen) return null;

  const handleGenerateWithAi = async () => {
    if (!aiPrompt.trim()) return;
    setErrorMsg(null);
    setIsGeneratingAi(true);

    try {
      const plan = await generateFullEventPlan(aiPrompt, {
        title,
        type,
        guestCount: typeof guestCount === 'number' ? guestCount : 50,
        budget: typeof budget === 'number' ? budget : 5000,
      });

      setTitle(plan.title || title);
      setType(plan.type || type);
      setTheme(plan.theme || theme);
      setDescription(plan.description || description);
      setBudget(plan.budget || budget);
      setGuestCount(plan.guestCount || guestCount);
      setSchedule(plan.schedule || []);
      setChecklist(plan.checklist || []);
      setBudgetBreakdown(plan.budgetBreakdown || []);

      setActiveMode('manual');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate event plan with AI.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      setErrorMsg('Please enter an event title and date.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await onSave({
        title,
        type,
        date,
        time,
        location,
        description,
        theme,
        budget: typeof budget === 'number' ? budget : 0,
        guestCount: typeof guestCount === 'number' ? guestCount : 0,
        status,
        schedule,
        checklist,
        budgetBreakdown,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save event to Firestore.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        
        {/* Modal Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif">
                {initialData ? 'Edit Event Details' : 'Create New Event'}
              </h2>
              <p className="text-xs text-slate-400">
                {initialData ? 'Update event parameters and tasks' : 'AI-assisted blueprint or custom builder'}
              </p>
            </div>
          </div>

          <button
            id="close-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs (only if new event) */}
        {!initialData && (
          <div className="flex border-b border-slate-200 bg-slate-50">
            <button
              id="mode-ai-btn"
              type="button"
              onClick={() => setActiveMode('ai')}
              className={`flex-1 py-3 text-xs font-bold transition flex items-center justify-center gap-2 ${
                activeMode === 'ai'
                  ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>✨ Generate Full Blueprint with AI</span>
            </button>
            <button
              id="mode-manual-btn"
              type="button"
              onClick={() => setActiveMode('manual')}
              className={`flex-1 py-3 text-xs font-bold transition flex items-center justify-center gap-2 ${
                activeMode === 'manual'
                  ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>Custom Form Entry</span>
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* AI Generator Panel */}
          {activeMode === 'ai' && (
            <div className="space-y-4">
              <div className="bg-indigo-50/70 p-4 rounded-xl border border-indigo-100 space-y-2">
                <h4 className="text-xs font-bold text-indigo-900 uppercase">How it works:</h4>
                <p className="text-xs text-indigo-800 leading-relaxed">
                  Describe your event in plain English. Gemini 2.5 will automatically generate a tailored run-of-show schedule, categorized vendor checklist, theme concept, and budget breakdown.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Event Vision / Prompt *
                </label>
                <textarea
                  id="ai-prompt-textarea"
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., A 2-day developer summit in Austin for 150 people with keynote speakers, hackathon workshops, taco catering, and $20,000 budget."
                  className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 transition"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-slate-400 font-medium">Sample ideas:</span>
                <button
                  type="button"
                  onClick={() => setAiPrompt('Gala fundraiser dinner for 200 guests with silent auction, jazz band, 3-course dinner, and $35,000 budget.')}
                  className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Charity Gala
                </button>
                <button
                  type="button"
                  onClick={() => setAiPrompt('Summer outdoor botanical garden wedding for 100 guests with champagne toast, acoustic trio, and $18,000 budget.')}
                  className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Garden Wedding
                </button>
                <button
                  type="button"
                  onClick={() => setAiPrompt('Corporate product launch party in San Francisco for 80 attendees with demo stations, cocktail bar, and $12,000 budget.')}
                  className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Product Launch
                </button>
              </div>

              <button
                id="generate-ai-plan-btn"
                type="button"
                onClick={handleGenerateWithAi}
                disabled={isGeneratingAi || !aiPrompt.trim()}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isGeneratingAi ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Gemini is synthesizing event blueprint...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Generate AI Plan & Review</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Form Fields */}
          {(activeMode === 'manual' || initialData) && (
            <form id="event-form" onSubmit={handleSubmit} className="space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Event Title *
                </label>
                <input
                  id="form-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. AI Tech Summit 2026"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 font-semibold transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Event Type
                  </label>
                  <select
                    id="form-type-select"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Conference">Conference</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Birthday">Birthday Party</option>
                    <option value="Corporate">Corporate Meeting</option>
                    <option value="Gala">Charity Gala</option>
                    <option value="Workshop">Workshop / Bootcamp</option>
                    <option value="Dinner Party">Dinner Party</option>
                    <option value="Festival">Festival</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Status
                  </label>
                  <select
                    id="form-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="planning">Planning</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Date *
                  </label>
                  <input
                    id="form-date-input"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Time / Duration
                  </label>
                  <input
                    id="form-time-input"
                    type="text"
                    placeholder="e.g. 09:00 AM - 05:00 PM"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Location / Venue
                  </label>
                  <input
                    id="form-location-input"
                    type="text"
                    placeholder="e.g. Grand Ballroom, Austin Convention Center"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Theme / Aesthetic
                  </label>
                  <input
                    id="form-theme-input"
                    type="text"
                    placeholder="e.g. Cyberpunk Minimalist"
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Total Budget ($ USD)
                  </label>
                  <input
                    id="form-budget-input"
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 15000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Estimated Guests
                  </label>
                  <input
                    id="form-guestcount-input"
                    type="number"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 120"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Event Description & Goals
                </label>
                <textarea
                  id="form-desc-textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summary of what the event is about..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Pre-populated sub-items indicator */}
              {(schedule.length > 0 || checklist.length > 0 || budgetBreakdown.length > 0) && (
                <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                  <span>
                    ✓ Includes <strong>{schedule.length} schedule blocks</strong>,{' '}
                    <strong>{checklist.length} checklist tasks</strong>, and{' '}
                    <strong>{budgetBreakdown.length} budget items</strong>.
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  id="save-event-submit-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-md transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : null}
                  <span>{initialData ? 'Update Event' : 'Save Event to Firestore'}</span>
                </button>
              </div>

            </form>
          )}

        </div>

      </div>
    </div>
  );
};
