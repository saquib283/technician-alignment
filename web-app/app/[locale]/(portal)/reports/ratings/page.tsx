'use client';

import { useState, useEffect, useCallback } from 'react';
import { Star, Users, TrendingUp, Award, ThumbsUp, ThumbsDown, BarChart3 } from 'lucide-react';

interface TechRating {
  id: string;
  name: string;
  employeeId: string | null;
  profilePhotoUrl: string | null;
  ratingAvg: number | null;
  totalRated: number;
  totalJobs: number;
  distribution: Record<number, number>;
  completionBreakdown: { full: number; partial: number; incomplete: number };
  satisfactionBreakdown: { satisfied: number; unsatisfied: number };
}

interface Summary {
  totalTechnicians: number;
  totalRatedJobs: number;
  overallAverage: number;
  aboveAverage: number;
  belowAverage: number;
}

export default function RatingsDashboardPage() {
  const [technicians, setTechnicians] = useState<TechRating[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchRatings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/reports/ratings');
      if (res.ok) {
        const data = await res.json();
        setTechnicians(data.technicians || []);
        setSummary(data.summary || null);
      }
    } catch (e) {
      console.error('Failed to fetch ratings:', e);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
     
    fetchRatings();
  }, [fetchRatings]);

  const renderStars = (rating: number | null) => {
    if (rating === null) return <span style={{ color: '#9ca3af', fontSize: 13 }}>Not rated</span>;
    const full = Math.floor(rating);
    const partial = rating - full;
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={16}
            fill={i < full ? '#f59e0b' : i === full && partial > 0 ? `url(#half-${i})` : 'transparent'}
            color={i < full || (i === full && partial > 0) ? '#f59e0b' : '#d1d5db'}
            strokeWidth={1.5}
          />
        ))}
        <span style={{ marginLeft: 6, fontSize: 14, fontWeight: 700, color: '#111827' }}>
          {rating.toFixed(1)}
        </span>
      </div>
    );
  };

  const renderDistributionBar = (distribution: Record<number, number>, total: number) => {
    if (total === 0) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 12 }}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = distribution[star] || 0;
          const pct = (count / total) * 100;
          return (
            <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <span style={{ width: 12, textAlign: 'right', color: '#6b7280' }}>{star}</span>
              <Star size={12} fill="#f59e0b" color="#f59e0b" />
              <div style={{
                flex: 1, height: 8, borderRadius: 4, background: '#f3f4f6', overflow: 'hidden',
              }}>
                <div style={{
                  width: `${pct}%`, height: '100%', borderRadius: 4,
                  background: star >= 4 ? '#10b981' : star >= 3 ? '#f59e0b' : '#ef4444',
                  transition: 'width 0.5s ease',
                }} />
              </div>
              <span style={{ width: 32, textAlign: 'right', color: '#9ca3af', fontWeight: 500 }}>
                {count}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-500 flex items-center justify-center shadow-md shadow-brand-500/10 border border-brand-500/20">
            <Star size={20} className="text-white fill-white" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold font-heading tracking-tight text-slate-900">Technician Ratings</h1>
            <p className="text-slate-500 mt-1 text-sm font-normal">
              Performance metrics and satisfaction scores
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
          <SummaryCard
            icon={<Star size={20} fill="#f59e0b" color="#f59e0b" />}
            label="Overall Average"
            value={summary.overallAverage.toFixed(1)}
            bg="#fffbeb"
            color="#b45309"
          />
          <SummaryCard
            icon={<Users size={20} color="#6366f1" />}
            label="Technicians"
            value={summary.totalTechnicians.toString()}
            bg="#eef2ff"
            color="#4338ca"
          />
          <SummaryCard
            icon={<BarChart3 size={20} color="#10b981" />}
            label="Rated Jobs"
            value={summary.totalRatedJobs.toString()}
            bg="#ecfdf5"
            color="#047857"
          />
          <SummaryCard
            icon={<TrendingUp size={20} color="#6366f1" />}
            label="Above Average"
            value={summary.aboveAverage.toString()}
            bg="#eef2ff"
            color="#4338ca"
          />
        </div>
      )}

      {/* Technician List */}
      {isLoading ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#9ca3af' }}>Loading ratings...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {technicians.map((tech) => (
            <div
              key={tech.id}
              onClick={() => setExpandedId(expandedId === tech.id ? null : tech.id)}
              style={{
                background: 'white', borderRadius: 14, padding: 20,
                border: '1px solid #e5e7eb', cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'box-shadow 0.2s, transform 0.2s',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)'; }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: tech.profilePhotoUrl ? 'transparent' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 700, fontSize: 16,
                  overflow: 'hidden', flexShrink: 0,
                }}>
                  {tech.profilePhotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={tech.profilePhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    tech.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tech.name}
                  </div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>
                    {tech.employeeId || 'No ID'} • {tech.totalJobs} jobs
                  </div>
                </div>
                <div style={{
                  padding: '4px 10px', borderRadius: 8, fontWeight: 700, fontSize: 18,
                  color: tech.ratingAvg && tech.ratingAvg >= 4 ? '#047857' : tech.ratingAvg && tech.ratingAvg >= 3 ? '#b45309' : '#dc2626',
                  background: tech.ratingAvg && tech.ratingAvg >= 4 ? '#ecfdf5' : tech.ratingAvg && tech.ratingAvg >= 3 ? '#fffbeb' : '#fef2f2',
                }}>
                  {tech.ratingAvg?.toFixed(1) || '—'}
                </div>
              </div>

              {/* Stars */}
              {renderStars(tech.ratingAvg)}

              {/* Quick stats */}
              <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#10b981' }}>
                  <ThumbsUp size={13} /> {tech.satisfactionBreakdown.satisfied} satisfied
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#ef4444' }}>
                  <ThumbsDown size={13} /> {tech.satisfactionBreakdown.unsatisfied} unsatisfied
                </div>
              </div>

              {/* Expanded details */}
              {expandedId === tech.id && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #f3f4f6' }}>
                  {/* Rating distribution */}
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Rating Distribution</div>
                  {renderDistributionBar(tech.distribution, tech.totalRated)}

                  {/* Completion breakdown */}
                  <div style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Completion Type</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <CompletionPill label="Full" count={tech.completionBreakdown.full} color="#10b981" />
                      <CompletionPill label="Partial" count={tech.completionBreakdown.partial} color="#f59e0b" />
                      <CompletionPill label="Incomplete" count={tech.completionBreakdown.incomplete} color="#ef4444" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value, bg, color }: { icon: React.ReactNode; label: string; value: string; bg: string; color: string }) {
  return (
    <div style={{
      background: 'white', borderRadius: 12, padding: 20,
      border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8, background: bg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {icon}
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
          <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 500 }}>{label}</div>
        </div>
      </div>
    </div>
  );
}

function CompletionPill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '4px 10px', borderRadius: 8,
      background: `${color}10`, fontSize: 12, fontWeight: 600,
    }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
      <span style={{ color }}>{count}</span>
      <span style={{ color: '#6b7280' }}>{label}</span>
    </div>
  );
}
