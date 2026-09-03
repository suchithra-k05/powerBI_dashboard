import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { EventDetail } from './components/EventDetail.tsx';
import { EventFormModal } from './components/EventFormModal.tsx';
import { AIChatView } from './components/AIChatView.tsx';
import { SystemStatusModal } from './components/SystemStatusModal.tsx';
import { EventItem, ConversationItem } from './types.ts';
import {
  subscribeUserEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from './services/eventService.ts';
import { subscribeUserConversations } from './services/conversationService.ts';

function MainAppContent() {
  const { user, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'dashboard' | 'chat' | 'event-detail'>('dashboard');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);

  // Selected event for detail view or context
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  // Form modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);

  // Status modal state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);

  // Delete confirmation state
  const [deletingEventInfo, setDeletingEventInfo] = useState<{ id: string; title: string } | null>(null);

  // Subscribe to real-time events & conversations from Cloud Firestore
  useEffect(() => {
    if (!user) {
      setEvents([]);
      setConversations([]);
      setEventsLoading(false);
      return;
    }

    setEventsLoading(true);

    const unsubscribeEvents = subscribeUserEvents(
      user.uid,
      (updatedEvents) => {
        setEvents(updatedEvents);
        setEventsLoading(false);

        // Keep selectedEvent in sync if updated
        if (selectedEvent) {
          const fresh = updatedEvents.find((e) => e.id === selectedEvent.id);
          if (fresh) setSelectedEvent(fresh);
        }
      },
      (err) => {
        console.error('Firestore events sync error:', err);
        setEventsLoading(false);
      }
    );

    const unsubscribeConversations = subscribeUserConversations(
      user.uid,
      (updatedConversations) => {
        setConversations(updatedConversations);
      }
    );

    return () => {
      unsubscribeEvents();
      unsubscribeConversations();
    };
  }, [user?.uid, selectedEvent?.id]);

  // If initial auth check is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white space-y-4">
        <div className="w-12 h-12 border-3 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-sm font-semibold tracking-wide font-sans text-indigo-200">
          Connecting to Firebase Authentication...
        </p>
      </div>
    );
  }

  // If unauthenticated, show Auth screen
  if (!user) {
    return <AuthModal />;
  }

  // Handle saving new or edited event
  const handleSaveEvent = async (
    eventData: Omit<EventItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (editingEvent) {
      await updateEvent(editingEvent.id, eventData);
      setEditingEvent(null);
    } else {
      const newId = await createEvent(user.uid, eventData);
      // Auto open detail view for created event
      const created = {
        ...eventData,
        id: newId,
        userId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as EventItem;
      setSelectedEvent(created);
      setActiveTab('event-detail');
    }
  };

  // Handle deleting event
  const confirmDeleteEvent = async () => {
    if (!deletingEventInfo) return;
    try {
      await deleteEvent(deletingEventInfo.id);
      if (selectedEvent?.id === deletingEventInfo.id) {
        setSelectedEvent(null);
        setActiveTab('dashboard');
      }
    } catch (err) {
      console.error('Error deleting event:', err);
    } finally {
      setDeletingEventInfo(null);
    }
  };

  // Create sample template event to give immediate rich experience
  const handleCreateSampleEvent = async (sampleType: 'tech' | 'wedding' | 'birthday') => {
    let sampleData: Omit<EventItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 45);
    const dateStr = futureDate.toISOString().split('T')[0];

    if (sampleType === 'tech') {
      sampleData = {
        title: 'Global AI Tech Summit 2026',
        type: 'Conference',
        date: dateStr,
        time: '09:00 AM - 05:30 PM',
        location: 'Metro Center Hall, San Francisco, CA',
        description: 'A 2-day premier technical conference covering generative AI, autonomous systems, and enterprise architecture.',
        theme: 'Cyberpunk & Minimalist Futurism',
        budget: 25000,
        guestCount: 200,
        status: 'planning',
        schedule: [
          { id: 's1', time: '08:30 AM - 09:30 AM', title: 'Registration & Welcome Coffee', description: 'Badge pickup and networking lounge', speakerOrLead: 'Host Staff' },
          { id: 's2', time: '09:30 AM - 10:45 AM', title: 'Opening Keynote: Next-Gen AI', description: 'Key trends and multimodal models', speakerOrLead: 'Dr. Elena Rostova' },
          { id: 's3', time: '11:00 AM - 12:30 PM', title: 'Track 1: Cloud & Edge Computing', description: 'Breakout panel sessions', speakerOrLead: 'Panel Chairs' },
          { id: 's4', time: '12:30 PM - 02:00 PM', title: 'Catered Lunch & Sponsor Expo', description: 'Networking in main exhibition gallery', speakerOrLead: 'Catering Lead' },
          { id: 's5', time: '02:00 PM - 04:30 PM', title: 'Hands-on Hackathon Labs', description: 'Live coding workshops', speakerOrLead: 'Tech Mentors' },
          { id: 's6', time: '04:30 PM - 05:30 PM', title: 'Awards & Evening Reception', description: 'Cocktails and closing remarks', speakerOrLead: 'Summit Director' },
        ],
        checklist: [
          { id: 'c1', task: 'Finalize Convention Center contract', category: 'Venue & Decor', completed: true, dueDate: '6 weeks out', cost: 10000 },
          { id: 'c2', task: 'Confirm Keynote Speaker travel & accommodations', category: 'Staffing', completed: true, dueDate: '4 weeks out', cost: 2500 },
          { id: 'c3', task: 'Select AV sound and recording vendor', category: 'AV & Production', completed: false, dueDate: '3 weeks out', cost: 4000 },
          { id: 'c4', task: 'Order attendee lanyards and eco-friendly badges', category: 'Invitations & PR', completed: false, dueDate: '2 weeks out', cost: 800 },
          { id: 'c5', task: 'Confirm catering dietary restrictions count', category: 'Catering & Bar', completed: false, dueDate: '10 days out', cost: 6000 },
        ],
        budgetBreakdown: [
          { id: 'b1', category: 'Venue Rental & Security', estimatedAmount: 10000, actualAmount: 9500, notes: 'Main hall & breakout rooms' },
          { id: 'b2', category: 'Catering & Coffee Service', estimatedAmount: 6500, actualAmount: 6200, notes: 'Breakfast, boxed lunch, coffee' },
          { id: 'b3', category: 'AV Production & Livestream', estimatedAmount: 4500, actualAmount: 4500, notes: '4 cameras and line audio' },
          { id: 'b4', category: 'Speaker Honorariums & Travel', estimatedAmount: 3000, actualAmount: 2800, notes: 'Flights and lodging' },
          { id: 'b5', category: 'Contingency Reserve', estimatedAmount: 1000, actualAmount: 0, notes: 'Emergency fund' },
        ],
      };
    } else if (sampleType === 'wedding') {
      sampleData = {
        title: 'Botanical Garden Wedding Celebration',
        type: 'Wedding',
        date: dateStr,
        time: '04:00 PM - 11:00 PM',
        location: 'Heritage Orchid Gardens, Portland, OR',
        description: 'An elegant outdoor garden ceremony followed by an open-air pavilion dinner, live string quartet, and dance party.',
        theme: 'Eucalyptus Green, Rose Gold & Warm Amber',
        budget: 18000,
        guestCount: 110,
        status: 'planning',
        schedule: [
          { id: 's1', time: '04:00 PM - 04:30 PM', title: 'Guest Arrival & Champagne Welcome', description: 'Acoustic background music', speakerOrLead: 'Maid of Honor' },
          { id: 's2', time: '04:30 PM - 05:15 PM', title: 'Wedding Ceremony', description: 'Vows and floral ring exchange', speakerOrLead: 'Officiant' },
          { id: 's3', time: '05:15 PM - 06:30 PM', title: 'Cocktail Hour & Golden Hour Photos', description: 'Canapes in the rose courtyard', speakerOrLead: 'Photographer' },
          { id: 's4', time: '06:30 PM - 08:30 PM', title: 'Plated Dinner & Heartfelt Toasts', description: '3-course farm-to-table dinner', speakerOrLead: 'Best Man' },
          { id: 's5', time: '08:30 PM - 11:00 PM', title: 'Cake Cutting & Dance Floor', description: 'Live DJ set and sparkler sendoff', speakerOrLead: 'DJ Chris' },
        ],
        checklist: [
          { id: 'c1', task: 'Reserve Botanical Garden pavilion & permits', category: 'Venue & Decor', completed: true, dueDate: '3 months out', cost: 5000 },
          { id: 'c2', task: 'Tasting session with organic catering team', category: 'Catering & Bar', completed: true, dueDate: '2 months out', cost: 6500 },
          { id: 'c3', task: 'Order floral centerpieces and ceremony arch', category: 'Venue & Decor', completed: false, dueDate: '1 month out', cost: 2200 },
          { id: 'c4', task: 'Send formal RSVP invitations with tracking', category: 'Invitations & PR', completed: true, dueDate: '6 weeks out', cost: 450 },
          { id: 'c5', task: 'Finalize day-of photo shot list', category: 'General', completed: false, dueDate: '2 weeks out', cost: 1800 },
        ],
        budgetBreakdown: [
          { id: 'b1', category: 'Venue & Garden Lawn', estimatedAmount: 5000, actualAmount: 5000, notes: 'Deposit paid' },
          { id: 'b2', category: 'Catering & Open Bar', estimatedAmount: 6500, actualAmount: 6800, notes: 'Full dinner & signature cocktails' },
          { id: 'b3', category: 'Florals & Lighting', estimatedAmount: 2500, actualAmount: 2200, notes: 'Arch, bouquets, lanterns' },
          { id: 'b4', category: 'Photography & DJ', estimatedAmount: 3000, actualAmount: 2900, notes: '8-hour photo coverage' },
          { id: 'b5', category: 'Contingency Fund', estimatedAmount: 1000, actualAmount: 0, notes: 'Unforeseen expenses' },
        ],
      };
    } else {
      sampleData = {
        title: 'Retro 30th Birthday Gala & Lounge',
        type: 'Birthday',
        date: dateStr,
        time: '07:30 PM - 01:00 AM',
        location: 'Skyline Penthouse & Terrace, Chicago, IL',
        description: 'A vibrant disco and retro synthwave milestone birthday party with bespoke craft cocktails and vintage arcade lounge.',
        theme: '80s Neon Sunset & Velvet Gold',
        budget: 6000,
        guestCount: 65,
        status: 'planning',
        schedule: [
          { id: 's1', time: '07:30 PM - 08:30 PM', title: 'Signature Cocktail Welcome Hour', description: 'Retro funk background tunes and polaroid photo booth', speakerOrLead: 'Host' },
          { id: 's2', time: '08:30 PM - 09:30 PM', title: 'Gourmet Tapas & Birthday Roast/Toast', description: 'Hors d’oeuvres and funny video montage', speakerOrLead: 'Friends' },
          { id: 's3', time: '09:30 PM - 10:00 PM', title: 'Birthday Cake Cutting & Champagne Toast', description: 'Custom bakery retro cake', speakerOrLead: 'Birthday VIP' },
          { id: 's4', time: '10:00 PM - 01:00 AM', title: 'DJ Dance Party & Arcade Tournaments', description: 'Dance floor with laser lighting', speakerOrLead: 'DJ Vinyl' },
        ],
        checklist: [
          { id: 'c1', task: 'Book Skyline Penthouse lounge', category: 'Venue & Decor', completed: true, dueDate: '3 weeks out', cost: 2500 },
          { id: 'c2', task: 'Order custom neon sign & disco ball decor', category: 'Venue & Decor', completed: false, dueDate: '10 days out', cost: 600 },
          { id: 'c3', task: 'Hire mixologist and stock premium spirits', category: 'Catering & Bar', completed: false, dueDate: '1 week out', cost: 1800 },
          { id: 'c4', task: 'Create collaborative Spotify playlist', category: 'General', completed: true, dueDate: '2 weeks out', cost: 0 },
        ],
        budgetBreakdown: [
          { id: 'b1', category: 'Venue & Terrace Rental', estimatedAmount: 2500, actualAmount: 2500, notes: 'Includes cleaning fee' },
          { id: 'b2', category: 'Bar & Mixology Service', estimatedAmount: 1800, actualAmount: 1650, notes: 'Signature cocktails & beer' },
          { id: 'b3', category: 'DJ & Sound Gear', estimatedAmount: 900, actualAmount: 900, notes: '4-hour set' },
          { id: 'b4', category: 'Decor & Photo Props', estimatedAmount: 800, actualAmount: 750, notes: 'Neon sign and props' },
        ],
      };
    }

    const newId = await createEvent(user.uid, sampleData);
    const created = {
      ...sampleData,
      id: newId,
      userId: user.uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as EventItem;
    setSelectedEvent(created);
    setActiveTab('event-detail');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onNavigate={(tab) => {
          setActiveTab(tab);
          if (tab === 'dashboard') setSelectedEvent(null);
        }}
        onOpenCreateEvent={() => {
          setEditingEvent(null);
          setIsFormModalOpen(true);
        }}
        onOpenSystemStatus={() => setIsStatusModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* VIEW: Event Detail */}
        {activeTab === 'event-detail' && selectedEvent ? (
          <EventDetail
            event={selectedEvent}
            onBack={() => {
              setSelectedEvent(null);
              setActiveTab('dashboard');
            }}
            onEdit={(ev) => {
              setEditingEvent(ev);
              setIsFormModalOpen(true);
            }}
            onDelete={(id, title) => setDeletingEventInfo({ id, title })}
            onOpenGlobalAIWithEvent={(ev) => {
              setSelectedEvent(ev);
              setActiveTab('chat');
            }}
          />
        ) : activeTab === 'chat' ? (
          /* VIEW: Dedicated Multi-turn AI Assistant */
          <AIChatView
            userId={user.uid}
            conversations={conversations}
            events={events}
            initialEventContext={selectedEvent}
          />
        ) : (
          /* VIEW: Dashboard */
          <Dashboard
            events={events}
            loading={eventsLoading}
            onSelectEvent={(ev) => {
              setSelectedEvent(ev);
              setActiveTab('event-detail');
            }}
            onOpenCreateModal={() => {
              setEditingEvent(null);
              setIsFormModalOpen(true);
            }}
            onEditEvent={(ev) => {
              setEditingEvent(ev);
              setIsFormModalOpen(true);
            }}
            onDeleteEvent={(id, title) => setDeletingEventInfo({ id, title })}
            onOpenAIChatWithContext={(ev) => {
              setSelectedEvent(ev);
              setActiveTab('chat');
            }}
            onCreateSampleEvent={handleCreateSampleEvent}
          />
        )}

      </main>

      {/* Create / Edit Event Form Modal */}
      <EventFormModal
        isOpen={isFormModalOpen}
        initialData={editingEvent}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
      />

      {/* System & Cloud Run Status Modal */}
      <SystemStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
      />

      {/* Delete Confirmation Dialog */}
      {deletingEventInfo && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Delete Event</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-900">{deletingEventInfo.title}</strong>? This action is permanent and will remove all schedule blocks, checklists, and budget data from Cloud Firestore.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeletingEventInfo(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                id="confirm-delete-btn"
                onClick={confirmDeleteEvent}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
