'use client';

import { useState, useEffect, useCallback, Fragment } from 'react';
import { Shield, Search, ChevronLeft, ChevronRight, Filter, User, Clock, FileText } from 'lucide-react';

interface AuditLog {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  changes: Record<string, unknown> | null;
  userId: string | null;
  user: { name: string; email: string; role: string } | null;
  createdAt: string;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filters
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const pageSize = 25;

  useEffect(() => {
    let ignore = false;
    const fetchLogs = async () => {
      if (!ignore) setIsLoading(true);
      const params = new URLSearchParams();
      params.set('skip', ((page - 1) * pageSize).toString());
      params.set('take', pageSize.toString());
      if (entityFilter) params.set('entity', entityFilter);
      if (actionFilter) params.set('action', actionFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      try {
        const res = await fetch(`/api/audit-logs?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (!ignore) {
            setLogs(data.logs || []);
            setTotal(data.total || 0);
          }
        }
      } catch (e) {
        console.error('Failed to fetch audit logs:', e);
      }
      if (!ignore) setIsLoading(false);
    };

    void fetchLogs();
    
    return () => { ignore = true; };
  }, [page, entityFilter, actionFilter, startDate, endDate]);

  const totalPages = Math.ceil(total / pageSize);

  const getActionColor = (action: string) => {
    if (action.startsWith('create')) return '#10b981';
    if (action.startsWith('update') || action.startsWith('toggle')) return '#f59e0b';
    if (action.startsWith('delete') || action.startsWith('reset')) return '#ef4444';
    return '#6366f1';
  };

  const getEntityIcon = (entity?: string | null) => {
    if (!entity) return '📄';
    const icons: Record<string, string> = {
      user: '👤',
      outlet: '🏪',
      job: '📋',
      setting: '⚙️',
      technician: '🔧',
    };
    return icons[entity.toLowerCase()] || '📄';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div>
      {/* Page Header */}
      <div className="relative mb-6 pb-6 pt-4">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-white to-transparent rounded-2xl -z-10 border border-brand-100/50 shadow-sm" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 py-4 px-6">
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex h-12 w-12 rounded-xl bg-white border border-brand-100 shadow-sm items-center justify-center text-brand-600 shrink-0">
              <Shield size={24} />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-800 tracking-tight">Audit Logs</h1>
              <p className="text-slate-500 text-sm md:text-base mt-1 font-normal max-w-2xl">
                Track all system actions and changes • {total.toLocaleString()} total entries
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap',
        padding: 16, background: 'white', borderRadius: 12,
        border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6b7280' }}>
          <Filter size={16} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>Filters:</span>
        </div>
        <select
          value={entityFilter}
          onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }}
          style={filterSelectStyle}
        >
          <option value="">All Entities</option>
          <option value="user">User</option>
          <option value="outlet">Outlet</option>
          <option value="job">Job</option>
          <option value="setting">Setting</option>
        </select>
        <select
          value={actionFilter}
          onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
          style={filterSelectStyle}
        >
          <option value="">All Actions</option>
          <option value="create_user">Create User</option>
          <option value="update_user">Update User</option>
          <option value="toggle_user">Toggle User</option>
          <option value="reset_password">Reset Password</option>
          <option value="create_outlet">Create Outlet</option>
          <option value="update_outlet">Update Outlet</option>
          <option value="toggle_outlet">Toggle Outlet</option>
          <option value="update_settings">Update Settings</option>
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
          placeholder="Start Date"
          style={filterInputStyle}
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
          placeholder="End Date"
          style={filterInputStyle}
        />
      </div>

      {/* Table */}
      <div style={{
        background: 'white', borderRadius: 12,
        border: '1px solid #e5e7eb', overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}>
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#9ca3af' }}>
            Loading audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#9ca3af' }}>
            <Shield size={40} strokeWidth={1.5} />
            <p style={{ marginTop: 8 }}>No audit logs found</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                <th style={thStyle}>Timestamp</th>
                <th style={thStyle}>Entity</th>
                <th style={thStyle}>Action</th>
                <th style={thStyle}>User</th>
                <th style={thStyle}>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <Fragment key={log.id}>
                  <tr
                    style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }}
                    onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                  >
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Clock size={13} color="#9ca3af" />
                        <span style={{ fontSize: 12, color: '#6b7280' }}>{formatDate(log.createdAt)}</span>
                      </div>
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '2px 10px', borderRadius: 6,
                        background: '#f3f4f6', fontSize: 12, fontWeight: 600,
                      }}>
                        {getEntityIcon(log.entity)} {log.entity}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        display: 'inline-block', padding: '2px 10px', borderRadius: 6,
                        fontSize: 12, fontWeight: 600,
                        color: getActionColor(log.action),
                        background: `${getActionColor(log.action)}15`,
                      }}>
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <User size={13} color="#9ca3af" />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>
                            {log.user?.name || 'System'}
                          </div>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>
                            {log.user?.email || ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={tdStyle}>
                      <span style={{ fontSize: 11, color: '#9ca3af' }}>
                        {log.entityId ? `ID: ${log.entityId.slice(0, 8)}...` : '—'}
                      </span>
                    </td>
                  </tr>
                  {expandedId === log.id && log.changes && (
                    <tr key={`${log.id}-details`}>
                      <td colSpan={5} style={{ padding: '0 16px 16px' }}>
                        <div style={{
                          background: '#f8fafc', borderRadius: 8,
                          padding: 16, fontSize: 12,
                          border: '1px solid #e5e7eb',
                          fontFamily: 'monospace',
                          maxHeight: 300, overflow: 'auto',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, color: '#6366f1' }}>
                            <FileText size={14} /> Change Details
                          </div>
                          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#374151' }}>
                            {JSON.stringify(log.changes, null, 2)}
                          </pre>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '12px 16px', borderTop: '1px solid #e5e7eb', background: '#fafafa',
          }}>
            <span style={{ fontSize: 13, color: '#6b7280' }}>
              Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                style={paginationBtnStyle}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={{ display: 'flex', alignItems: 'center', fontSize: 13, color: '#374151', fontWeight: 600 }}>
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                style={paginationBtnStyle}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Inline styles
const thStyle: React.CSSProperties = {
  textAlign: 'left', padding: '10px 16px', fontSize: 11,
  fontWeight: 700, color: '#6b7280', textTransform: 'uppercase',
  letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb',
};

const tdStyle: React.CSSProperties = {
  padding: '12px 16px', verticalAlign: 'middle',
};

const filterSelectStyle: React.CSSProperties = {
  padding: '6px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
  fontSize: 13, color: '#374151', background: '#f9fafb', outline: 'none',
};

const filterInputStyle: React.CSSProperties = {
  padding: '6px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
  fontSize: 13, color: '#374151', background: '#f9fafb', outline: 'none',
};

const paginationBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 4,
  padding: '6px 12px', borderRadius: 8, border: '1px solid #e5e7eb',
  background: 'white', fontSize: 13, cursor: 'pointer', color: '#374151',
};
