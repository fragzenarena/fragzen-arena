import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Users,
  IndianRupee,
  Trophy,
  Utensils,
  Search,
  Trash2,
  LogOut,
  Lock,
  RefreshCw,
  TrendingUp,
  Send,
  Zap,
  BarChart3,
  UserCheck,
  Mail,
  Instagram,
  Sparkles,
  CheckCircle2,
  Copy,
} from 'lucide-react';

export default function AdminDashboard({ onClose }) {
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('fxa_admin_token') || '');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'squads' | 'marketing'
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [leads, setLeads] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(t);
  }, [search]);

  // Automation states
  const [testEmailTo, setTestEmailTo] = useState('');
  const [autoMsg, setAutoMsg] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState('all');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  // Instagram Auto-Marketing Approval Queue
  const [igCampaigns, setIgCampaigns] = useState([]);
  const [igConfigured, setIgConfigured] = useState(false);
  const [generatingIg, setGeneratingIg] = useState(false);

  const fetchOverview = useCallback(async (token) => {
    if (!token) return;
    setLoading(true);
    try {
      const [ovRes, igRes] = await Promise.all([
        fetch('/api/admin/overview', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/instagram/campaigns', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (ovRes.status === 401 || ovRes.status === 403) {
        localStorage.removeItem('fxa_admin_token');
        setAdminToken('');
        return;
      }
      const data = await ovRes.json();
      setStats(data.stats);
      setBookings(data.bookings || []);
      setLeads(data.unconvertedLeads || []);
      setWaitlist(data.waitlist || []);

      if (igRes.ok) {
        const igData = await igRes.json();
        setIgCampaigns(igData.campaigns || []);
        setIgConfigured(Boolean(igData.igConfigured));
      }
    } catch {
      setError('Failed to load organizer overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      fetchOverview(adminToken);
    }
  }, [adminToken, fetchOverview]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid passcode');
      localStorage.setItem('fxa_admin_token', data.token);
      setAdminToken(data.token);
      setPasscode('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportExcel = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/admin/export.xlsx', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Fragzen-Arena-Bookings.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleDeleteBooking = async (id) => {
    const previous = bookings;
    setBookings((prev) => prev.filter((b) => b.id !== id));
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        fetchOverview(adminToken);
      } else {
        setBookings(previous);
      }
    } catch {
      setBookings(previous);
    }
  };

  const handleToggleTickets = async (live, notifyAll = false) => {
    const prevLive = stats?.ticketsLive;
    setStats((prev) => (prev ? { ...prev, ticketsLive: live } : prev));
    setAutoMsg(live ? 'Switching tickets LIVE & notifying waitlist...' : 'Switching to Pre-Launch (Notify Me) mode...');
    try {
      const res = await fetch('/api/admin/toggle-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ live, notifyAll }),
      });
      const data = await res.json();
      setStats((prev) => (prev ? { ...prev, ticketsLive: data.ticketsLive } : prev));
      if (!data.ticketsLive) {
        setAutoMsg('Tickets paused (Pre-Launch Notify Me mode active).');
      } else if (data.totalRecipients === 0) {
        setAutoMsg('TICKETS ARE NOW LIVE! (0 users/waitlist in database yet — register a player first.)');
      } else if (data.notifiedCount === 0 && data.lastError) {
        setAutoMsg(`TICKETS ARE NOW LIVE, but email failed: ${data.lastError}`);
      } else {
        setAutoMsg(`TICKETS ARE NOW LIVE! Sent live launch emails to ${data.notifiedCount} of ${data.totalRecipients} players.`);
      }
    } catch (err) {
      setAutoMsg(err.message);
    }
  };

  const handleSendAllReminders = async () => {
    setAutoMsg('Sending match-day reminder emails to all booked squads...');
    try {
      const res = await fetch('/api/admin/send-reminders', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setAutoMsg(`Match Reminders: Sent ${data.sentCount} of ${data.total} Gmail reminders.`);
    } catch (err) {
      setAutoMsg(err.message);
    }
  };

  const handleNudgeLeads = async () => {
    setAutoMsg('Sending follow-up emails to unconverted leads...');
    try {
      const res = await fetch('/api/admin/nudge-leads', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      setAutoMsg(`Lead Nudge: Sent ${data.sentCount} of ${data.totalLeads} follow-up emails.`);
    } catch (err) {
      setAutoMsg(err.message);
    }
  };

  const handleTestGmail = async () => {
    setAutoMsg('Sending test email...');
    try {
      const res = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ to: testEmailTo }),
      });
      const data = await res.json();
      setAutoMsg(data.sent ? `Test Gmail sent! (${data.note})` : data.note || data.error);
    } catch (err) {
      setAutoMsg(err.message);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setSendingBroadcast(true);
    setAutoMsg('');
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          target: broadcastTarget,
          subject: broadcastSubject,
          message: broadcastBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed');
      setAutoMsg(`Broadcast delivered to ${data.sentCount} of ${data.totalRecipients} Gmail recipients!`);
      setBroadcastSubject('');
      setBroadcastBody('');
    } catch (err) {
      setAutoMsg(err.message);
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleGenerateIg = async () => {
    setGeneratingIg(true);
    setAutoMsg('');
    try {
      const res = await fetch('/api/admin/instagram/generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setIgCampaigns(data.campaigns || []);
        setAutoMsg('Generated 3 Bangalore Instagram campaigns! Review and approve before publishing.');
      }
    } finally {
      setGeneratingIg(false);
    }
  };

  const handleUpdateIgDraft = async (id, caption, hashtags) => {
    await fetch(`/api/admin/instagram/campaigns/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ caption, hashtags }),
    });
  };

  const handleApproveIg = async (campaign) => {
    setAutoMsg('');
    const fullText = `${campaign.caption}\n\n${campaign.hashtags}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullText).catch(() => {});
    }
    const res = await fetch(`/api/admin/instagram/campaigns/${campaign.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    if (!res.ok) {
      setAutoMsg(data.error || 'Approval failed');
      return;
    }
    setIgCampaigns((prev) => prev.map((c) => (c.id === campaign.id ? data.campaign : c)));
    setAutoMsg(data.note);
  };

  const handleDeleteIg = async (id) => {
    await fetch(`/api/admin/instagram/campaigns/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    setIgCampaigns((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('fxa_admin_token');
    setAdminToken('');
    setStats(null);
    setBookings([]);
    if (onClose) onClose();
  };

  const filtered = bookings.filter((b) => {
    if (!debouncedSearch.trim()) return true;
    const q = debouncedSearch.toLowerCase();
    return (
      b.squadName?.toLowerCase().includes(q) ||
      b.bookingCode?.toLowerCase().includes(q) ||
      b.userEmail?.toLowerCase().includes(q) ||
      b.userPhone?.toLowerCase().includes(q) ||
      b.players?.some((p) => p.name.toLowerCase().includes(q) || p.pubgId.toLowerCase().includes(q))
    );
  });

  if (!adminToken) {
    return (
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          minHeight: 'calc(100vh - 120px)',
          paddingTop: 64,
          paddingBottom: 80,
          backgroundImage: 'url(/images/hero-arena.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(5,5,7,0.75) 0%, rgba(5,5,7,0.92) 100%)',
            zIndex: 0,
          }}
        />
        <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="armor-plate-gold"
            style={{ maxWidth: 440, margin: '0 auto', padding: 28 }}
          >
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em' }}>
              PRIVATE ORGANIZER ACCESS
            </div>
            <h2 className="font-hero" style={{ fontSize: 30, marginTop: 6, marginBottom: 8 }}>
              ADMIN COMMAND
            </h2>
            <p style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 20 }}>
              Enter your organizer passcode to access Marketing KPIs, Automation, Squad Roster &amp; Excel Export.
            </p>

            <form onSubmit={handleAdminLogin} style={{ display: 'grid', gap: 14 }}>
              <div style={{ position: 'relative' }}>
                <Lock size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 14 }} />
                <input
                  type="password"
                  placeholder="Organizer Passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="input-field"
                  style={{ paddingLeft: 38 }}
                  required
                />
              </div>

              {error && (
                <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(255,30,45,0.16)', border: '1px solid rgba(255,30,45,0.5)', color: '#fca5a5', fontSize: 12 }}>
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary font-display" style={{ padding: '13px 18px', fontSize: 13 }}>
                UNLOCK COMMAND CENTER
              </button>
            </form>
          </motion.div>
        </div>
      </section>
    );
  }

  const maxDailyRev = stats?.dailyVelocity?.length
    ? Math.max(...stats.dailyVelocity.map((d) => d.revenue), 2000)
    : 2000;

  return (
    <section
      style={{
        position: 'relative',
        zIndex: 2,
        minHeight: 'calc(100vh - 120px)',
        paddingTop: 32,
        paddingBottom: 80,
        backgroundImage: 'url(/images/hero-arena.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(5,5,7,0.82) 0%, rgba(5,5,7,0.95) 100%)',
          zIndex: 0,
        }}
      />

      <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
        {/* Header Banner */}
        <div
          className="armor-plate"
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: 24,
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <img
            src="/images/character-duo.webp"
            alt="Fragzen Arena Admin"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%', opacity: 0.25, zIndex: 0 }}
          />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em' }}>
              MARKETING • REVENUE • AUTOMATION
            </div>
            <h2 className="font-hero" style={{ fontSize: 'clamp(24px, 4vw, 34px)', marginTop: 4 }}>
              FRAGZEN COMMAND CENTER
            </h2>
          </div>

          <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={() => fetchOverview(adminToken)}
              className="btn-secondary font-display"
              style={{ padding: '10px 14px', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} /> REFRESH
            </button>
            <button
              onClick={handleExportExcel}
              disabled={downloading}
              className="btn-primary font-display"
              style={{ padding: '10px 18px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <Download size={15} />
              {downloading ? 'EXPORTING...' : 'EXCEL (.XLSX)'}
            </button>
            <button
              onClick={handleAdminLogout}
              className="btn-secondary font-display"
              style={{ padding: '10px 14px', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <LogOut size={14} color="#ff1e2d" /> EXIT
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          {[
            { id: 'overview', label: 'MARKETING KPIs & ANALYTICS', icon: BarChart3 },
            { id: 'waitlist', label: `WAITLIST (${waitlist.length})`, icon: Mail },
            { id: 'squads', label: `SQUAD ROSTER (${bookings.length}/25)`, icon: Users },
            { id: 'marketing', label: `GMAIL & LEADS (${leads.length})`, icon: Zap },
            { id: 'instagram', label: `INSTAGRAM AUTO-ADS (${igCampaigns.length})`, icon: Instagram },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className="font-display"
                style={{
                  padding: '10px 16px',
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  border: active ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.14)',
                  background: active ? '#ff1e2d' : 'rgba(16,17,26,0.9)',
                  color: '#ffffff',
                }}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>

        {autoMsg && (
          <div
            className="armor-plate"
            style={{
              padding: '12px 16px',
              marginBottom: 18,
              borderColor: '#22c55e',
              color: '#22c55e',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {autoMsg}
          </div>
        )}

        {/* Skeleton Loader while fetching initial Admin data */}
        {loading && !stats && (
          <div style={{ display: 'grid', gap: 16, marginBottom: 20 }}>
            <div className="skeleton-shimmer" style={{ height: 84 }} />
            <div className="responsive-2col">
              <div className="skeleton-shimmer" style={{ height: 110 }} />
              <div className="skeleton-shimmer" style={{ height: 110 }} />
            </div>
            <div className="skeleton-shimmer" style={{ height: 140 }} />
          </div>
        )}

        {/* TAB 1: MARKETING KPIs & ANALYTICS */}
        {activeTab === 'overview' && stats && (
          <>
            {/* Pre-Launch / Go Live Control Bar */}
            <div
              className="armor-plate-gold"
              style={{
                padding: 20,
                marginBottom: 20,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div>
                <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: !stats.ticketsLive ? '#ffb800' : '#22c55e', letterSpacing: '0.14em' }}>
                  {!stats.ticketsLive ? '● LANDING PAGE: COMING SOON (WAITLISTING ON)' : '● LANDING PAGE: LIVE WEBSITE (TICKETS OPEN)'}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', marginTop: 4 }}>
                  People on Waitlist: <strong style={{ color: '#ffb800' }}>{waitlist.length}</strong> • Registered Users: <strong>{stats.totalUsers}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {!stats.ticketsLive ? (
                  <button
                    onClick={() => handleToggleTickets(true, true)}
                    className="btn-primary font-display"
                    style={{ padding: '11px 18px', fontSize: 12 }}
                  >
                    SHOWCASE LIVE WEBSITE &amp; NOTIFY ALL ({waitlist.length + stats.totalUsers})
                  </button>
                ) : (
                  <button
                    onClick={() => handleToggleTickets(false, false)}
                    className="btn-secondary font-display"
                    style={{ padding: '11px 16px', fontSize: 12, fontWeight: 700 }}
                  >
                    SHOWCASE COMING SOON PAGE
                  </button>
                )}
              </div>
            </div>

            <div className="responsive-2col" style={{ marginBottom: 20 }}>
              <div className="armor-plate-gold" style={{ padding: 18 }}>
                <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Trophy size={14} color="#ff1e2d" /> CAPACITY FILL RATE
                </div>
                <div className="font-hero" style={{ fontSize: 32, marginTop: 6 }}>
                  {stats.fillRate}% <span style={{ fontSize: 16, color: '#94a3b8' }}>({stats.totalBookings}/25)</span>
                </div>
                <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 99, marginTop: 8 }}>
                  <div style={{ width: `${stats.fillRate}%`, height: '100%', background: '#ff1e2d', borderRadius: 99 }} />
                </div>
              </div>

              <div className="armor-plate" style={{ padding: 18 }}>
                <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IndianRupee size={14} color="#22c55e" /> REVENUE VS ₹15K PRIZE POOL
                </div>
                <div className="font-hero" style={{ fontSize: 32, color: '#22c55e', marginTop: 6 }}>
                  ₹{stats.totalRevenue.toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: 12, color: stats.netProfit >= 0 ? '#22c55e' : '#f87171', marginTop: 4 }}>
                  Net after ₹15K prize: {stats.netProfit >= 0 ? `+₹${stats.netProfit.toLocaleString('en-IN')}` : `-₹${Math.abs(stats.netProfit).toLocaleString('en-IN')}`}
                </div>
              </div>

              <div className="armor-plate" style={{ padding: 18 }}>
                <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserCheck size={14} color="#3b82f6" /> SIGNUP → PAID CONVERSION
                </div>
                <div className="font-hero" style={{ fontSize: 32, color: '#3b82f6', marginTop: 6 }}>
                  {stats.conversionRate}%
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  {stats.convertedUsers} paid / {stats.totalUsers} registered ({stats.unconvertedCount} leads)
                </div>
              </div>

              <div className="armor-plate" style={{ padding: 18 }}>
                <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <TrendingUp size={14} color="#ffb800" /> MEAL UPGRADE RATE &amp; ARPU
                </div>
                <div className="font-hero" style={{ fontSize: 32, color: '#ffb800', marginTop: 6 }}>
                  {stats.upgradeRate}%
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  Avg Ticket: ₹{stats.avgTicket} • Upgrades: +₹{stats.upgradeRevenue}
                </div>
              </div>

              <div className="armor-plate" style={{ padding: 18 }}>
                <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} color="#22c55e" /> WEBSITE VISITORS
                </div>
                <div className="font-hero" style={{ fontSize: 32, color: '#ffffff', marginTop: 6 }}>
                  {(stats.totalVisits || 0).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  Today: <strong style={{ color: '#22c55e' }}>{(stats.todayVisits || 0).toLocaleString('en-IN')}</strong> visits
                </div>
              </div>
            </div>

            {/* Visual Charts Row */}
            <div className="responsive-2col">
              {/* Meal Mix Breakdown */}
              <div className="armor-plate" style={{ padding: 22 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Utensils size={16} color="#ff1e2d" /> MEAL SELECTION BREAKDOWN
                </div>
                {[
                  { label: 'Complimentary Sandwiches', count: stats.mealCounts.Sandwiches, color: '#22c55e' },
                  { label: 'Burgers Upgrade (+₹400)', count: stats.mealCounts.Burgers, color: '#ffb800' },
                  { label: 'Pizzas Upgrade (+₹600)', count: stats.mealCounts.Pizzas, color: '#ff1e2d' },
                ].map((m) => {
                  const pct = stats.totalBookings > 0 ? Math.round((m.count / stats.totalBookings) * 100) : 0;
                  return (
                    <div key={m.label} style={{ marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                        <span>{m.label}</span>
                        <strong>{m.count} squads ({pct}%)</strong>
                      </div>
                      <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 99 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: m.color, borderRadius: 99 }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Daily Booking Velocity */}
              <div className="armor-plate" style={{ padding: 22 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BarChart3 size={16} color="#3b82f6" /> DAILY BOOKING VELOCITY
                </div>
                {stats.dailyVelocity.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#94a3b8', padding: '24px 0' }}>
                    No bookings recorded yet. Share your link to track daily revenue!
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 140, paddingTop: 16 }}>
                    {stats.dailyVelocity.map((d) => {
                      const h = Math.max(18, Math.round((d.revenue / maxDailyRev) * 100));
                      return (
                        <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 10, color: '#22c55e', fontWeight: 700 }}>₹{d.revenue}</span>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: 44,
                              height: `${h}%`,
                              background: 'linear-gradient(180deg, #ff1e2d, #991b1b)',
                              borderRadius: '6px 6px 0 0',
                            }}
                          />
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>{d.date.slice(5)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* TAB: WAITLIST LIST */}
        {activeTab === 'waitlist' && (
          <div className="armor-plate" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#ffb800' }}>
                  PRIORITY WAITLIST ({waitlist.length} PLAYERS WAITING)
                </div>
                <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  Registered players waiting for tickets to go live.
                </p>
              </div>
              <button
                onClick={() => handleToggleTickets(true, true)}
                className="btn-primary font-display"
                style={{ padding: '10px 16px', fontSize: 12 }}
              >
                GO LIVE &amp; EMAIL ALL ({waitlist.length})
              </button>
            </div>

            {waitlist.length === 0 ? (
              <div style={{ padding: 28, textAlign: 'center', color: '#94a3b8' }}>
                No players on the waitlist yet.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {waitlist.map((w, idx) => (
                  <div
                    key={w.id}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        #{idx + 1} {w.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1' }}>{w.email}</div>
                      {w.phone && <div style={{ fontSize: 11, color: '#94a3b8' }}>{w.phone}</div>}
                    </div>
                    {w.phone && (
                      <a
                        href={`sms:${w.phone}?body=${encodeURIComponent(
                          `Hey ${w.name}! Fragzen Arena PUBG tickets are going live soon. Keep an eye on your Gmail (${w.email})!`
                        )}`}
                        style={{
                          background: 'rgba(34, 197, 94, 0.16)',
                          border: '1px solid rgba(34, 197, 94, 0.45)',
                          color: '#22c55e',
                          padding: '6px 10px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        SMS
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SQUAD ROSTER */}
        {activeTab === 'squads' && (
          <>
            <div className="armor-plate" style={{ padding: 14, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Search size={16} color="#94a3b8" />
              <input
                type="text"
                placeholder="Search by Squad Name, Booking Code, PUBG ID, Gmail, or Mobile..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ background: 'transparent', border: 'none', color: '#f8fafc', width: '100%', fontSize: 14, outline: 'none' }}
              />
            </div>

            <div className="armor-plate" style={{ padding: 20, overflowX: 'auto' }}>
              {loading ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>Loading bookings...</div>
              ) : filtered.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>No squad bookings found.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 820 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', textAlign: 'left', color: '#94a3b8' }}>
                      <th style={{ padding: '10px 8px' }}>Code</th>
                      <th style={{ padding: '10px 8px' }}>Squad &amp; Date</th>
                      <th style={{ padding: '10px 8px' }}>4 Players (PUBG IDs)</th>
                      <th style={{ padding: '10px 8px' }}>Meal</th>
                      <th style={{ padding: '10px 8px' }}>Paid / UTR</th>
                      <th style={{ padding: '10px 8px' }}>Gmail &amp; Mobile</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((b) => (
                      <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <td style={{ padding: '12px 8px', fontWeight: 700, color: '#ff1e2d' }}>{b.bookingCode}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{b.squadName}</div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{b.date}</div>
                        </td>
                        <td style={{ padding: '12px 8px', fontSize: 12, color: '#cbd5e1' }}>
                          {b.players?.map((p, i) => (
                            <div key={i}>
                              {p.name} <span style={{ color: '#94a3b8' }}>({p.pubgId})</span>
                            </div>
                          ))}
                        </td>
                        <td style={{ padding: '12px 8px', fontSize: 12 }}>{b.foodItems?.[0]?.name || 'Sandwiches'}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700, color: '#22c55e' }}>₹{b.totalAmount}</div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{b.transactionId}</div>
                        </td>
                        <td style={{ padding: '12px 8px', fontSize: 12, color: '#cbd5e1' }}>
                          <div>{b.userEmail}</div>
                          {b.userPhone && <div style={{ fontSize: 11, color: '#94a3b8' }}>{b.userPhone}</div>}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            {b.userPhone && (
                              <a
                                href={`sms:${b.userPhone}?body=${encodeURIComponent(
                                  `Fragzen Arena Confirmed! Code: ${b.bookingCode} | Squad: ${b.squadName} | Date: ${b.date}. Venue: 39/40 Lady Curzon Rd, Bengaluru. Bring your phone only!`
                                )}`}
                                style={{
                                  background: 'rgba(34, 197, 94, 0.16)',
                                  border: '1px solid rgba(34, 197, 94, 0.45)',
                                  color: '#22c55e',
                                  padding: '5px 8px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                }}
                              >
                                SMS
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteBooking(b.id)}
                              style={{
                                background: 'rgba(255,30,45,0.12)',
                                border: '1px solid rgba(255,30,45,0.35)',
                                color: '#ff1e2d',
                                padding: '6px 8px',
                                borderRadius: 6,
                                cursor: 'pointer',
                              }}
                              title="Delete Booking"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* TAB 3: MARKETING AUTOMATION & UNCONVERTED LEADS */}
        {activeTab === 'marketing' && (
          <div className="responsive-2col">
            {/* Quick 1-Click Automations + Broadcast */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="armor-plate-gold" style={{ padding: 22 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Zap size={16} color="#ff1e2d" /> 1-CLICK GMAIL AUTOMATIONS
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <button onClick={handleSendAllReminders} className="btn-primary font-display" style={{ padding: '12px 16px', fontSize: 12 }}>
                    SEND MATCH-DAY REMINDERS TO ALL BOOKED SQUADS ({bookings.length})
                  </button>
                  <button onClick={handleNudgeLeads} className="btn-secondary font-display" style={{ padding: '12px 16px', fontSize: 12, fontWeight: 700 }}>
                    AUTO-NUDGE UNCONVERTED LEADS ({leads.length})
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  <input
                    type="email"
                    placeholder="Test recipient @gmail.com"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                    className="input-field"
                    style={{ padding: '8px 12px', fontSize: 12 }}
                  />
                  <button onClick={handleTestGmail} className="btn-secondary font-display" style={{ padding: '8px 14px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    TEST GMAIL
                  </button>
                </div>
              </div>

              {/* Custom Broadcast Campaign */}
              <form onSubmit={handleBroadcast} className="armor-plate" style={{ padding: 22, display: 'grid', gap: 12 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Mail size={16} color="#3b82f6" /> CUSTOM GMAIL BROADCAST CAMPAIGN
                </div>
                <select
                  value={broadcastTarget}
                  onChange={(e) => setBroadcastTarget(e.target.value)}
                  className="input-field"
                >
                  <option value="all">Target: All Registered Users ({stats?.totalUsers || 0})</option>
                  <option value="booked">Target: Booked Squads Only ({bookings.length})</option>
                  <option value="leads">Target: Unconverted Leads Only ({leads.length})</option>
                </select>
                <input
                  type="text"
                  placeholder="Email Subject (e.g. Room ID & Check-in Time)"
                  value={broadcastSubject}
                  onChange={(e) => setBroadcastSubject(e.target.value)}
                  className="input-field"
                  required
                />
                <textarea
                  rows={4}
                  placeholder="Write your announcement or promo message..."
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  className="input-field"
                  required
                />
                <button type="submit" disabled={sendingBroadcast} className="btn-primary font-display" style={{ padding: '12px 16px', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Send size={14} /> {sendingBroadcast ? 'SENDING BROADCAST...' : 'SEND BROADCAST NOW'}
                </button>
              </form>
            </div>

            {/* Unconverted Leads Follow-up List */}
            <div className="armor-plate" style={{ padding: 22 }}>
              <div className="font-display" style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
                UNCONVERTED LEADS ({leads.length})
              </div>
              <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 14 }}>
                Players who registered their Gmail &amp; Mobile Number but haven&apos;t paid yet.
              </p>

              {leads.length === 0 ? (
                <div style={{ fontSize: 13, color: '#22c55e', padding: '20px 0' }}>
                  100% conversion — every registered user has booked!
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10, maxHeight: 440, overflowY: 'auto' }}>
                  {leads.map((l) => (
                    <div
                      key={l.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{l.name}</div>
                        <div style={{ fontSize: 11, color: '#cbd5e1' }}>{l.email}</div>
                        {l.phone && <div style={{ fontSize: 11, color: '#94a3b8' }}>{l.phone}</div>}
                      </div>
                      {l.phone && (
                        <a
                          href={`sms:${l.phone}?body=${encodeURIComponent(
                            `Hey ${l.name}! Only ${stats?.remainingSlots ?? 25}/25 squad slots left at Fragzen Arena Bengaluru. Complete your ₹2,000 squad pass to lock your spot!`
                          )}`}
                          style={{
                            background: 'rgba(34, 197, 94, 0.16)',
                            border: '1px solid rgba(34, 197, 94, 0.45)',
                            color: '#22c55e',
                            padding: '6px 10px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none',
                            flexShrink: 0,
                          }}
                        >
                          SMS LEAD
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: INSTAGRAM BANGALORE AUTO-MARKETING (APPROVAL REQUIRED) */}
        {activeTab === 'instagram' && (
          <div>
            <div
              className="armor-plate-gold"
              style={{
                padding: 22,
                marginBottom: 20,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div>
                <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em' }}>
                  BANGALORE GEO-TARGETED CAMPAIGNS • APPROVAL GATE ENABLED
                </div>
                <h3 className="font-hero" style={{ fontSize: 28, marginTop: 4 }}>
                  INSTAGRAM AUTO-GENERATOR
                </h3>
                <p style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
                  {igConfigured
                    ? 'Meta Instagram Graph API connected — approved campaigns publish live.'
                    : 'Drafts require your approval before posting. Click Approve to copy/publish.'}
                </p>
              </div>
              <button
                onClick={handleGenerateIg}
                disabled={generatingIg}
                className="btn-primary font-display"
                style={{ padding: '12px 20px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <Sparkles size={15} />
                {generatingIg ? 'GENERATING...' : 'AUTO-GENERATE BANGALORE CAMPAIGNS'}
              </button>
            </div>

            {igCampaigns.length === 0 ? (
              <div className="armor-plate" style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                Click <strong>AUTO-GENERATE BANGALORE CAMPAIGNS</strong> above to create ready-to-approve Instagram posts, Reels, and Bangalore ad targeting.
              </div>
            ) : (
              <div className="responsive-2col">
                {igCampaigns.map((c) => (
                  <div key={c.id} className="armor-plate" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d' }}>
                        {c.type}
                      </span>
                      <span
                        className="font-display"
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: c.status === 'PENDING_APPROVAL' ? 'rgba(255, 184, 0, 0.16)' : 'rgba(34, 197, 94, 0.16)',
                          color: c.status === 'PENDING_APPROVAL' ? '#ffb800' : '#22c55e',
                        }}
                      >
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: 16 }}>{c.title}</div>

                    <img
                      src={c.image}
                      alt={c.title}
                      style={{ width: '100%', height: 170, objectFit: 'cover', objectPosition: 'center 15%', borderRadius: 10 }}
                    />

                    <div style={{ fontSize: 11, color: '#3b82f6', background: 'rgba(59,130,246,0.1)', padding: '8px 10px', borderRadius: 8 }}>
                      <strong>Targeting:</strong> {c.targeting}
                    </div>

                    <textarea
                      rows={5}
                      value={c.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setIgCampaigns((prev) => prev.map((x) => (x.id === c.id ? { ...x, caption: val } : x)));
                      }}
                      onBlur={() => handleUpdateIgDraft(c.id, c.caption, c.hashtags)}
                      className="input-field"
                      style={{ fontSize: 12 }}
                    />

                    <input
                      type="text"
                      value={c.hashtags}
                      onChange={(e) => {
                        const val = e.target.value;
                        setIgCampaigns((prev) => prev.map((x) => (x.id === c.id ? { ...x, hashtags: val } : x)));
                      }}
                      onBlur={() => handleUpdateIgDraft(c.id, c.caption, c.hashtags)}
                      className="input-field"
                      style={{ fontSize: 11, color: '#94a3b8' }}
                    />

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleApproveIg(c)}
                        className="btn-primary font-display"
                        style={{ flex: 1, padding: '10px 12px', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      >
                        {igConfigured ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                        {igConfigured ? 'APPROVE & PUBLISH' : 'APPROVE & COPY'}
                      </button>
                      <a
                        href={c.image}
                        download={`Fragzen-${c.id}.jpg`}
                        className="btn-secondary font-display"
                        style={{ padding: '10px 12px', fontSize: 11, fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <Download size={13} />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteIg(c.id)}
                        className="btn-secondary"
                        style={{ padding: '10px 12px', color: '#ff1e2d' }}
                        title="Reject Draft"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
