'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getCachedProfile, setCachedProfile, clearCachedProfile, UserProfile } from '@/lib/profileCache';
import { LayoutGrid, GraduationCap, Users, UserCheck, Upload, User, LogOut, Users2, Folder, Briefcase, PlusCircle, FileUp, TrendingUp } from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

// The UserProfile interface is now imported from '@/lib/profileCache'

interface DashboardStats {
  total_students: number;
  total_divisions: number;
  uploaded_today: number;
  divisions?: { id: number; name: string; student_count: number }[];
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  Icon,
  valueColor,
  className = '',
}: {
  label: string;
  value: string | number;
  Icon: React.ElementType;
  valueColor?: string;
  className?: string;
}) {
  return (
    <div
      className={`cf-stat-card ${className}`.trim()}
      style={{
        background: '#FFFFFF',
        borderRadius: '12px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08), 0 0 0 1px #E5E7EB',
        padding: '24px',
        flex: '1 1 0',
        minWidth: '180px',
      }}
    >
      <p
        className="cf-stat-label"
        style={{
          fontSize: '12px',
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#6B7280',
          marginBottom: '8px',
          marginTop: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <Icon size={14} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0 }} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      </p>
      <p
        className="cf-stat-value"
        style={{
          fontSize: '32px',
          fontWeight: 700,
          color: valueColor ?? '#111827',
          lineHeight: 1.1,
          margin: 0,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </p>
    </div>
  );
}

function QuickActionButton({
  label,
  Icon,
  onClick,
  variant = 'primary',
}: {
  label: string;
  Icon: React.ElementType;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}) {
  const [hovered, setHovered] = useState(false);
  const isPrimary = variant === 'primary';
  return (
    <button
      type="button"
      className={`cf-action-btn ${isPrimary ? 'cf-action-primary' : 'cf-action-secondary'}`}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: isPrimary
          ? (hovered ? '#4338CA' : '#4F46E5')
          : (hovered ? '#EEF2FF' : '#FFFFFF'),
        color: isPrimary ? '#FFFFFF' : '#1E1B4B',
        border: isPrimary ? '1px solid transparent' : '1px solid #E5E7EB',
        borderRadius: '10px',
        padding: '12px 18px',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'background 0.15s ease, transform 0.1s ease',
        width: '100%',
        minHeight: '44px',
        textAlign: 'left',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        touchAction: 'manipulation',
      }}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0, color: isPrimary ? '#FFFFFF' : '#4F46E5' }} />
      <span>{label}</span>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FacultyDashboardPage() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [activePath, setActivePath] = useState('/dashboard');

  // ── Data fetching ─────────────────────────────────────────────────────────

  useEffect(() => {
    const cached = getCachedProfile();
    if (cached) setProfile(cached);

    fetch('/api/auth/me')
      .then((res) => {
        if (res.status === 401) {
          clearCachedProfile();
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then((data: UserProfile | null) => {
        if (data) {
          setProfile(data);
          setCachedProfile(data);
        }
      })
      .catch(() => {/* network error — profile stays null */ })
      .finally(() => setLoadingProfile(false));
  }, [router]);

  useEffect(() => {
    fetch('/api/faculty/stats')
      .then((res) => res.json())
      .then((data: DashboardStats) => setStats(data))
      .catch(() => {/* use placeholder */ })
      .finally(() => setLoadingStats(false));
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────

  const handleLogout = useCallback(async () => {
    setLogoutLoading(true);
    try {
      clearCachedProfile();
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
    }
  }, [router]);

  // ── Navigation helpers ────────────────────────────────────────────────────

  const navTo = (path: string) => {
    setActivePath(path);
    router.push(path);
  };

  // ── Prefetch nav routes on mount ──────────────────────────────────────────

  useEffect(() => {
    const role = profile?.role;
    const routes = role === 'hod'
      ? ['/hod/dashboard', '/students', '/upload', '/hod/teachers', '/profile']
      : ['/dashboard', '/students', '/upload', '/profile'];
    routes.forEach((path) => router.prefetch(path));
  }, [profile?.role, router]);

  // ── Derived display values ────────────────────────────────────────────────

  const teacherName = loadingProfile
    ? '...'
    : (profile?.full_name ?? 'Teacher');

  const totalStudents = loadingStats ? '—' : (stats?.total_students ?? 0);
  const totalDivisions = loadingStats ? '—' : (stats?.total_divisions ?? 0);
  const uploadedToday = loadingStats ? '—' : (stats?.uploaded_today ?? 0);
  const assignedDivisionNames = profile?.assigned_divisions ?? [];
  const assignedSet = new Set(assignedDivisionNames.map((n) => n.toLowerCase()));
  const myDivisions = (stats?.divisions ?? []).filter((d) =>
    assignedSet.has(d.name.toLowerCase())
  );

  // ── Shared nav items ──────────────────────────────────────────────────────

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', Icon: LayoutGrid },
    { label: 'Students', path: '/students', Icon: Users },
    { label: 'Attendance', path: '/class-attendance', Icon: UserCheck },
            { label: 'Profile', path: '/profile', Icon: User },
  ];

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        fontFamily:
          "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        display: 'flex',
        minHeight: '100dvh',
        height: '100dvh',
        overflow: 'hidden',
        background: '#F8F9FA',
      }}
    >
      {/* ── Google Inter font import ─────────────────────────────────────── */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        .cf-action-btn:active { transform: scale(0.98); }
        .cf-today-desktop { display: flex; }
        .cf-today-mobile { display: none; }

        /* Mobile compact bento layout & action-first order */
        @media (max-width: 767px) {
          #cf-sidebar { display: none !important; }
          #cf-bottom-nav {
            display: flex !important;
            padding-bottom: env(safe-area-inset-bottom);
            height: calc(64px + env(safe-area-inset-bottom)) !important;
          }
          #cf-main {
            padding: 0 0 calc(80px + env(safe-area-inset-bottom)) 0 !important;
            margin-left: 0 !important;
            height: 100dvh !important;
          }
          #cf-topbar { 
            padding: 12px 16px !important; 
            height: auto !important; 
            flex-wrap: wrap !important;
            gap: 8px !important;
          }
          #cf-content {
            padding: 16px !important;
            display: flex !important;
            flex-direction: column !important;
            gap: 18px !important;
          }
          .cf-section-actions { order: 1; }
          .cf-section-divisions { order: 2; margin-bottom: 0 !important; }
          .cf-section-overview { order: 3; }
          .cf-desktop-divider { display: none !important; }
          .cf-section-heading { font-size: 15px !important; margin-bottom: 10px !important; }

          #cf-cards {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
            margin-bottom: 0 !important;
          }
          .cf-stat-card {
            min-width: 0 !important;
            padding: 14px !important;
            border-radius: 10px !important;
          }
          .cf-stat-label {
            font-size: 10.5px !important;
            margin-bottom: 6px !important;
          }
          .cf-stat-value {
            font-size: 22px !important;
          }
          .cf-today-mobile { display: block; }
          .cf-today-desktop { display: none !important; }

          #cf-actions {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
          .cf-action-btn {
            flex-direction: column !important;
            align-items: flex-start !important;
            justify-content: space-between !important;
            min-height: 76px !important;
            padding: 12px 14px !important;
            font-size: 13px !important;
            line-height: 1.25 !important;
            gap: 8px !important;
          }
          #cf-my-divisions-grid {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
          .cf-div-card {
            padding: 12px !important;
            gap: 10px !important;
            border-radius: 10px !important;
          }
          .cf-div-card-head {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 4px !important;
          }
          .cf-div-card-actions {
            flex-direction: column !important;
            gap: 6px !important;
          }
        }
        /* Bottom nav hidden on desktop */
        @media (min-width: 768px) {
          #cf-bottom-nav { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cf-action-btn { transition: none !important; }
          .cf-action-btn:active { transform: none !important; }
        }

        * { box-sizing: border-box; }
        button:focus-visible { outline: 2px solid #4F46E5; outline-offset: 2px; }
      `}</style>

      {/* ══════════════════════════════════════════════════════════════════
          SIDEBAR (desktop only)
      ══════════════════════════════════════════════════════════════════ */}
      <aside
        id="cf-sidebar"
        style={{
          width: '240px',
          flexShrink: 0,
          background: '#1E1E2E',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'fixed',
          top: 0,
          left: 0,
          zIndex: 20,
        }}
      >
        {/* App name */}
        <div
          style={{
            padding: '28px 24px 20px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <span
            style={{
              color: '#FFFFFF',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '-0.01em',
            }}
          >
            ClassFolio
          </span>
        </div>

        {/* Nav links */}
        <nav
          style={{
            flex: 1,
            padding: '16px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <style>{`
            @keyframes navShimmer {
              0% { background-position: 200% 0; }
              100% { background-position: -200% 0; }
            }
          `}</style>
          {profile === null ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={`nav-skeleton-${i}`}
                style={{
                  height: 44, borderRadius: 8,
                  background: 'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'navShimmer 1.4s infinite',
                }}
              />
            ))
          ) : navItems.map(({ label, path, Icon }) => {
            const isActive = activePath === path;
            return (
              <button
                key={path}
                onClick={() => navTo(path)}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  background: isActive ? '#4F46E5' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#A0A0B0',
                  fontSize: '14px',
                  fontWeight: isActive ? 600 : 400,
                  transition: 'background 0.15s ease, color 0.15s ease',
                  width: '100%',
                  textAlign: 'left',
                  minHeight: '44px',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      'rgba(255,255,255,0.06)';
                    (e.currentTarget as HTMLButtonElement).style.color =
                      '#FFFFFF';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      'transparent';
                    (e.currentTarget as HTMLButtonElement).style.color =
                      '#A0A0B0';
                  }
                }}
              >
              <span style={{ display: 'flex', alignItems: 'center' }}><Icon size={18} strokeWidth={1.75} /></span>
              {label}
              </button>
            );
          })}
        </nav>

        {/* User info + Logout */}
        <div
          style={{
            padding: '16px 12px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              marginBottom: '8px',
            }}
          >
            <p
              style={{
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {teacherName}
            </p>
            <p
              style={{
                color: '#A0A0B0',
                fontSize: '12px',
                margin: '2px 0 0',
                textTransform: 'capitalize',
              }}
            >
              {profile?.role ?? 'Faculty'}
            </p>
          </div>
          <button
            id="sidebar-logout-btn"
            onClick={handleLogout}
            disabled={logoutLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '8px',
              border: 'none',
              cursor: logoutLoading ? 'not-allowed' : 'pointer',
              background: 'transparent',
              color: '#A0A0B0',
              fontSize: '14px',
              fontWeight: 400,
              width: '100%',
              textAlign: 'left',
              minHeight: '44px',
              transition: 'background 0.15s, color 0.15s',
              opacity: logoutLoading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                'rgba(220,38,38,0.12)';
              (e.currentTarget as HTMLButtonElement).style.color = '#FCA5A5';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                'transparent';
              (e.currentTarget as HTMLButtonElement).style.color = '#A0A0B0';
            }}
          >
            <LogOut size={16} strokeWidth={1.75} />
            {logoutLoading ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════════
          MAIN CONTENT AREA
      ══════════════════════════════════════════════════════════════════ */}
      <main
        id="cf-main"
        style={{
          marginLeft: '240px',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          overflow: 'auto',
        }}
      >
        {/* ── Top bar ─────────────────────────────────────────────────────── */}
        <header
          id="cf-topbar"
          style={{
            background: '#FFFFFF',
            borderBottom: '1px solid #E5E7EB',
            padding: '0 32px',
            height: '64px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '18px',
                fontWeight: 600,
                color: '#111827',
                margin: 0,
              }}
            >
              Welcome,{' '}
              <span style={{ color: '#4F46E5' }}>{teacherName}</span>
            </h1>
            <p
              style={{
                fontSize: '12px',
                color: '#6B7280',
                margin: '2px 0 0',
              }}
            >
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>

          {/* Role + Code badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {profile?.faculty_code && (
              <span
                style={{
                  background: '#EEF2FF',
                  color: '#4F46E5',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '9999px',
                }}
              >
                {profile.faculty_code}
              </span>
            )}
            <span
              style={{
                background: '#DBEAFE',
                color: '#2563EB',
                fontSize: '12px',
                fontWeight: 600,
                padding: '4px 12px',
                borderRadius: '9999px',
                textTransform: 'capitalize',
              }}
            >
              {profile?.role ?? 'Faculty'}
            </span>
          </div>
        </header>

        {/* ── Page content ─────────────────────────────────────────────────── */}
        <div
          id="cf-content"
          style={{
            padding: '32px',
            flex: 1,
          }}
        >
          {/* Section: Stat cards */}
          <section aria-labelledby="stats-heading" className="cf-section-overview">
            <h2
              id="stats-heading"
              className="cf-section-heading"
              style={{
                fontSize: '18px',
                fontWeight: 600,
                color: '#111827',
                marginBottom: '16px',
                marginTop: 0,
              }}
            >
              Overview
            </h2>

            <div
              id="cf-cards"
              style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                marginBottom: '32px',
              }}
            >
              <StatCard
                label="Total Students"
                value={totalStudents}
                Icon={Users2}
              />
              <StatCard
                label="Total Divisions"
                value={totalDivisions}
                Icon={Folder}
              />
              <StatCard
                label="My Role"
                value={profile?.faculty_code ? `Faculty · ${profile.faculty_code}` : 'Faculty'}
                Icon={Briefcase}
              />
              <StatCard
                label="Added Today"
                value={uploadedToday}
                Icon={TrendingUp}
                valueColor="#16A34A"
                className="cf-today-mobile"
              />
            </div>
          </section>

          {/* Section: My Assigned Divisions */}
          {myDivisions.length > 0 && (
            <section aria-labelledby="my-divisions-heading" className="cf-section-divisions" style={{ marginBottom: '32px' }}>
              <h2
                id="my-divisions-heading"
                className="cf-section-heading"
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#111827',
                  marginBottom: '16px',
                  marginTop: 0,
                }}
              >
                My Assigned Divisions
              </h2>
              <div id="cf-my-divisions-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                {myDivisions.map((div) => (
                  <div
                    key={div.id}
                    className="cf-div-card"
                    style={{
                      background: '#FFFFFF',
                      borderRadius: '12px',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.08), 0 0 0 1px #E5E7EB',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    <div className="cf-div-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>{div.name}</span>
                      <span style={{ background: '#EEF2FF', color: '#4F46E5', fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '9999px' }}>
                        {div.student_count} students
                      </span>
                    </div>
                    <div className="cf-div-card-actions" style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => navTo(`/class-attendance?divisionId=${div.id}`)}
                        style={{
                          flex: 1,
                          padding: '9px 10px',
                          minHeight: '40px',
                          background: '#4F46E5',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        Take Attendance
                      </button>
                      <button
                        type="button"
                        onClick={() => navTo(`/students?division_id=${div.id}`)}
                        style={{
                          flex: 1,
                          padding: '9px 10px',
                          minHeight: '40px',
                          background: '#FFFFFF',
                          color: '#374151',
                          border: '1px solid #D1D5DB',
                          borderRadius: '8px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          touchAction: 'manipulation',
                        }}
                      >
                        View Students
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Divider */}
          <hr
            className="cf-desktop-divider"
            style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '0 0 28px' }}
          />

          {/* Section: Quick Actions */}
          <section aria-labelledby="actions-heading" className="cf-section-actions">
            <h2
              id="actions-heading"
              className="cf-section-heading"
              style={{
                fontSize: '18px',
                fontWeight: 600,
                color: '#111827',
                marginBottom: '16px',
                marginTop: 0,
              }}
            >
              Quick Actions
            </h2>

            <div
              id="cf-actions"
              style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 180px' }}>
                <QuickActionButton
                  label="Take Attendance"
                  Icon={UserCheck}
                  variant="primary"
                  onClick={() => navTo('/class-attendance')}
                />
              </div>
              <div style={{ flex: '1 1 180px' }}>
                <QuickActionButton
                  label="View Students"
                  Icon={Users}
                  variant="secondary"
                  onClick={() => navTo('/students')}
                />
              </div>
              <div style={{ flex: '1 1 180px' }}>
                <QuickActionButton
                  label="Add Student"
                  Icon={PlusCircle}
                  variant="secondary"
                  onClick={() => navTo('/students/new')}
                />
              </div>
              <div style={{ flex: '1 1 180px' }}>
                <QuickActionButton
                  label="Upload Excel"
                  Icon={FileUp}
                  variant="secondary"
                  onClick={() => navTo('/upload')}
                />
              </div>
            </div>
          </section>

          {/* Upload today card — desktop only (shown inside 2x2 grid on mobile) */}
          {!loadingStats && (
            <div
              className="cf-today-desktop"
              style={{
                marginTop: '32px',
                background: '#FFFFFF',
                borderRadius: '12px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.08), 0 0 0 1px #E5E7EB',
                padding: '20px 24px',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16A34A', flexShrink: 0 }}>
                <TrendingUp size={22} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <p
                  style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#6B7280',
                    margin: '0 0 4px',
                  }}
                >
                  Students Added Today
                </p>
                <p
                  style={{
                    fontSize: '24px',
                    fontWeight: 700,
                    color: '#16A34A',
                    margin: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {uploadedToday}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ══════════════════════════════════════════════════════════════════
          BOTTOM NAVIGATION (mobile only — hidden on desktop via CSS)
      ══════════════════════════════════════════════════════════════════ */}
      <nav
        id="cf-bottom-nav"
        aria-label="Mobile navigation"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '64px',
          background: '#1E1E2E',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'none', /* shown on mobile via CSS */
          alignItems: 'center',
          justifyContent: 'center', gap: 32,
          zIndex: 30,
        }}
      >
        {profile === null ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`mob-skeleton-${i}`}
              style={{
                width: 44, height: 44, borderRadius: 8,
                background: 'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%)',
                backgroundSize: '200% 100%',
                animation: 'navShimmer 1.4s infinite',
              }}
            />
          ))
        ) : (profile?.role === 'hod' ? [
          { Icon: LayoutGrid,    label: 'Home',     path: '/hod/dashboard' },
          { Icon: Users,         label: 'Students', path: '/students' },
          { Icon: UserCheck, label: 'Attendance', path: '/class-attendance' },
          { Icon: User,          label: 'Profile',  path: '/profile' },
        ] : [
          { Icon: LayoutGrid, label: 'Home',     path: '/dashboard' },
          { Icon: Users,      label: 'Students', path: '/students' },
          { Icon: UserCheck, label: 'Attendance', path: '/class-attendance' },
          { Icon: User,       label: 'Profile',  path: '/profile' },
        ]).map(({ Icon, label, path }) => {
          const isActive = activePath === path;
          const isHodNav = profile?.role === 'hod';
          return (
            <button
              key={path}
              onClick={() => navTo(path)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: isHodNav ? '2px' : '3px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: isActive ? '#4F46E5' : '#A0A0B0',
                minWidth: isHodNav ? '44px' : '60px',
                minHeight: '44px',
                padding: isHodNav ? '4px 0' : '6px 0',
              }}
            >
              <Icon size={isHodNav ? 18 : 20} strokeWidth={1.75} />
              <span
                style={{
                  fontSize: isHodNav ? '9px' : '10px',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? '#818CF8' : '#A0A0B0',
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
