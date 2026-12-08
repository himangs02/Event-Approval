'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { EventRecord, User } from '@/lib/types';
import LoginView from '@/components/LoginView';
import PortalDashboard from '@/components/PortalDashboard';
import ProformaForm from '@/components/ProformaForm';
import ProformaDetailView from '@/components/ProformaDetailView';

type Screen =
  | { kind: 'LIST' }
  | { kind: 'CREATE' }
  | { kind: 'EDIT'; event: EventRecord }
  | { kind: 'DETAIL'; event: EventRecord };

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<User[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>({ kind: 'LIST' });

  const fetchEvents = useCallback(async () => {
    const res = await fetch('/api/events', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { events: EventRecord[] };
      setEvents(data.events);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = (await res.json()) as {
          user: User | null;
          accounts: User[];
        };
        if (!active) return;
        setAccounts(data.accounts || []);
        setUser(data.user);
        if (data.user) {
          await fetchEvents();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [fetchEvents]);

  const handleLoggedIn = async (loggedInUser: User) => {
    setUser(loggedInUser);
    setScreen({ kind: 'LIST' });
    await fetchEvents();
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setEvents([]);
    setScreen({ kind: 'LIST' });
  };

  const handleEventSavedOrUpdated = (updatedEvent: EventRecord) => {
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === updatedEvent.id);
      if (exists) {
        return prev.map((e) => (e.id === updatedEvent.id ? updatedEvent : e));
      }
      return [updatedEvent, ...prev];
    });
    setScreen({ kind: 'DETAIL', event: updatedEvent });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm font-medium text-slate-600">
        Loading Geeta University Event Approval Portal...
      </div>
    );
  }

  if (!user) {
    return <LoginView accounts={accounts} onLoggedIn={handleLoggedIn} />;
  }

  if (screen.kind === 'CREATE') {
    return (
      <ProformaForm
        convenerName={user.name}
        onCancel={() => setScreen({ kind: 'LIST' })}
        onSaved={handleEventSavedOrUpdated}
      />
    );
  }

  if (screen.kind === 'EDIT') {
    return (
      <ProformaForm
        convenerName={user.name}
        initialEvent={screen.event}
        onCancel={() => setScreen({ kind: 'DETAIL', event: screen.event })}
        onSaved={handleEventSavedOrUpdated}
      />
    );
  }

  if (screen.kind === 'DETAIL') {
    return (
      <ProformaDetailView
        event={screen.event}
        currentUser={user}
        onBack={() => {
          void fetchEvents();
          setScreen({ kind: 'LIST' });
        }}
        onEdit={(ev) => setScreen({ kind: 'EDIT', event: ev })}
        onUpdated={handleEventSavedOrUpdated}
      />
    );
  }

  return (
    <PortalDashboard
      user={user}
      events={events}
      onLogout={handleLogout}
      onCreateNew={() => setScreen({ kind: 'CREATE' })}
      onViewEvent={(ev) => setScreen({ kind: 'DETAIL', event: ev })}
      onEditEvent={(ev) => setScreen({ kind: 'EDIT', event: ev })}
    />
  );
}
