import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  DollarSign,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
  ArrowRight,
  Trash2,
  Edit3,
  Filter,
  CheckSquare,
  AlertCircle,
} from 'lucide-react';
import { EventItem } from '../types.ts';

interface DashboardProps {
  events: EventItem[];
  loading: boolean;
  onSelectEvent: (event: EventItem) => void;
  onOpenCreateModal: () => void;
  onEditEvent: (event: EventItem) => void;
  onDeleteEvent: (eventId: string, title: string) => void;
  onOpenAIChatWithContext: (event: EventItem) => void;
  onCreateSampleEvent: (sampleType: 'tech' | 'wedding' | 'birthday') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  events,
  loading,
  onSelectEvent,
  onOpenCreateModal,
  onEditEvent,
  onDeleteEvent,
  onOpenAIChatWithContext,
  onCreateSampleEvent,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const eventTypes = ['All', 'Conference', 'Wedding', 'Birthday', 'Corporate', 'Gala', 'Workshop', 'Other'];

  // Filter events
  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ev.theme && ev.theme.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === 'All' || ev.type.toLowerCase() === selectedType.toLowerCase();
    const matchesStatus = selectedStatus === 'all' || ev.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  // Calculate high-level stats
  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => e.status !== 'completed' && e.status !== 'cancelled').length;
  const totalBudget = events.reduce((acc, curr) => acc + (curr.budget || 0), 0);
  
  let totalTasks = 0;
  let completedTasks = 0;
  events.forEach((ev) => {
    if (ev.checklist) {
      totalTasks += ev.checklist.length;
      completedTasks += ev.checklist.filter((c) => c.completed).length;
    }
  });
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-8 pb-16">
      
      {/* Top Banner / Hero Metric Strip */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 rounded-2xl shadow-xl border border-indigo-700/50">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Powered by Gemini 2.5 Flash
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-serif text-white">
            Plan extraordinary events effortlessly.
          </h1>
          <p className="text-indigo-200 text-sm leading-relaxed">
            Generate schedules, budget allocations, vendor checklists, and collaborate with your AI Event Concierge in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            id="dashboard-new-event-btn"
            onClick={onOpenCreateModal}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-sm shadow-md transition active:scale-98 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4 text-slate-950 stroke-[3]" />
            <span>Create New Event</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Events</span>
            <Calendar className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{totalEvents}</p>
          <p className="text-xs text-slate-500 mt-1">{upcomingEvents} active / upcoming</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Budget</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            ${totalBudget.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">Across all planned events</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Tasks Progress</span>
            <CheckSquare className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">{taskCompletionRate}%</p>
          <p className="text-xs text-slate-500 mt-1">{completedTasks} of {totalTasks} checklist items done</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Cloud Firestore</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900">Synchronized</p>
          <p className="text-xs text-emerald-700 mt-1 font-medium">Real-time security active</p>
        </div>
      </div>

      {/* Filters & Search Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              id="event-search-input"
              type="text"
              placeholder="Search by event title, location, theme, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white text-slate-900 transition"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-1.5 self-end sm:self-center">
            {['all', 'planning', 'in-progress', 'completed'].map((status) => (
              <button
                key={status}
                id={`status-filter-${status}`}
                onClick={() => setSelectedStatus(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                  selectedStatus === status
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Type Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
          <span className="text-slate-400 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Type:
          </span>
          {eventTypes.map((type) => (
            <button
              key={type}
              id={`type-filter-${type.toLowerCase()}`}
              onClick={() => setSelectedType(type)}
              className={`px-3 py-1 rounded-full whitespace-nowrap font-medium transition ${
                selectedType === type
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid / Content */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <div className="w-10 h-10 border-3 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm font-medium">Loading events from Cloud Firestore...</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calendar className="w-8 h-8" />
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">
              {events.length === 0 ? 'No events planned yet' : 'No matching events found'}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {events.length === 0
                ? 'Create your first event from scratch, use the AI Auto-Planner, or pick a starter template below.'
                : 'Try adjusting your search query or filter tags to find what you are looking for.'}
            </p>
          </div>

          {events.length === 0 && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-3">
                Or Quick-Start With a Curated AI Template:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  id="sample-tech-btn"
                  onClick={() => onCreateSampleEvent('tech')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 text-left transition group"
                >
                  <span className="text-xs font-bold text-indigo-600 uppercase">Corporate</span>
                  <h4 className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 mt-1">
                    AI Tech Summit 2026
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">2-day keynote & workshop event</p>
                </button>

                <button
                  id="sample-wedding-btn"
                  onClick={() => onCreateSampleEvent('wedding')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-rose-500 hover:bg-rose-50/50 text-left transition group"
                >
                  <span className="text-xs font-bold text-rose-600 uppercase">Wedding</span>
                  <h4 className="font-semibold text-sm text-slate-900 group-hover:text-rose-600 mt-1">
                    Botanical Garden Wedding
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">120 guests, catering & florals</p>
                </button>

                <button
                  id="sample-birthday-btn"
                  onClick={() => onCreateSampleEvent('birthday')}
                  className="p-4 rounded-xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 text-left transition group"
                >
                  <span className="text-xs font-bold text-amber-600 uppercase">Celebration</span>
                  <h4 className="font-semibold text-sm text-slate-900 group-hover:text-amber-600 mt-1">
                    Retro 30th Birthday Gala
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">DJ, cocktail bar & photo lounge</p>
                </button>
              </div>
            </div>
          )}

          <div>
            <button
              id="empty-create-event-btn"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Event from Scratch</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const completedCount = event.checklist?.filter((c) => c.completed).length || 0;
            const totalCount = event.checklist?.length || 0;
            const percentTasks = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
            const scheduleCount = event.schedule?.length || 0;

            return (
              <div
                key={event.id}
                id={`event-card-${event.id}`}
                className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Header & Badges */}
                <div className="p-5 pb-3">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 uppercase tracking-wide">
                        {event.type}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          event.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : event.status === 'in-progress'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {event.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        id={`edit-event-btn-${event.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditEvent(event);
                        }}
                        title="Edit event settings"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        id={`delete-event-btn-${event.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteEvent(event.id, event.title);
                        }}
                        title="Delete event"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3
                    onClick={() => onSelectEvent(event)}
                    className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition cursor-pointer line-clamp-1"
                  >
                    {event.title}
                  </h3>

                  {event.theme && (
                    <p className="text-xs font-medium text-indigo-600/90 mt-0.5 line-clamp-1">
                      Theme: {event.theme}
                    </p>
                  )}

                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                    {event.description || 'No description provided.'}
                  </p>
                </div>

                {/* Event Logistics Info */}
                <div className="px-5 py-3 bg-slate-50/70 border-y border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="font-medium">{event.date || 'Date TBD'}</span>
                      {event.time && <span className="text-slate-400">({event.time})</span>}
                    </div>
                    {event.guestCount > 0 && (
                      <div className="flex items-center gap-1 text-slate-700 font-semibold shrink-0">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{event.guestCount} guests</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 truncate text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{event.location || 'Location TBD'}</span>
                    </div>
                    {event.budget > 0 && (
                      <span className="font-bold text-emerald-700 shrink-0">
                        ${event.budget.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Checklist & Schedule Indicators */}
                <div className="px-5 py-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Checklist Tasks</span>
                    <span className="font-semibold text-slate-700">
                      {completedCount}/{totalCount} ({percentTasks}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${percentTasks}%` }}
                    />
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-4 bg-white border-t border-slate-100 flex items-center gap-2">
                  <button
                    id={`open-event-btn-${event.id}`}
                    onClick={() => onSelectEvent(event)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <span>Manage Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    id={`ai-consult-btn-${event.id}`}
                    onClick={() => onOpenAIChatWithContext(event)}
                    title="Consult Gemini AI with this event's context"
                    className="p-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition flex items-center gap-1 text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="hidden sm:inline">Ask AI</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
