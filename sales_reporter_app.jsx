import React, { useState, useEffect, useMemo } from 'react';
import {
  LogIn, LogOut, User, Users, BarChart3, FileText, Briefcase,
  Settings as SettingsIcon, Plus, Trash2, Edit3, Save, X,
  TrendingUp, Target, Calendar, AlertCircle, CheckCircle2,
  Loader2, Eye, EyeOff, ChevronRight, KeyRound
} from 'lucide-react';

// ============================================================
// Constants
// ============================================================
const STAGES = ['Lead', 'Qualified', 'Proposal Sent', 'Negotiation', 'Closed Won', 'Closed Lost'];
const STAGE_PROBS = { 'Lead': 0.10, 'Qualified': 0.25, 'Proposal Sent': 0.50, 'Negotiation': 0.75, 'Closed Won': 1.00, 'Closed Lost': 0 };
const STAGE_COLORS = {
  'Lead': 'bg-stone-200 text-stone-800',
  'Qualified': 'bg-amber-100 text-amber-900',
  'Proposal Sent': 'bg-blue-100 text-blue-900',
  'Negotiation': 'bg-violet-100 text-violet-900',
  'Closed Won': 'bg-emerald-100 text-emerald-900',
  'Closed Lost': 'bg-rose-100 text-rose-900',
};

const KEYS = { USERS: 'users', ENTRIES: 'daily_entries', DEALS: 'deals', SETTINGS: 'settings' };

// ============================================================
// Utility helpers
// ============================================================
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const todayISO = () => new Date().toISOString().slice(0, 10);
const monthStartISO = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10); };
const fmt = (n, c = 'USD') => `${c} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
const fmtInt = (n) => Number(n || 0).toLocaleString();

function weekRangeOfToday() {
  const d = new Date();
  const day = d.getDay() === 0 ? 7 : d.getDay(); // Mon=1..Sun=7
  const monday = new Date(d); monday.setDate(d.getDate() - (day - 1));
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  return { start: monday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10) };
}

function inSameMonth(dateStr, ref = new Date()) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

function daysIntoMonthPct() {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return now.getDate() / lastDay;
}

// Simple non-secure hash so we don't store passwords in plain text
function simpleHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// ============================================================
// Storage helpers (shared:true so all users see same data)
// ============================================================
async function loadKey(key, defaultVal) {
  try {
    const result = await window.storage.get(key, true);
    return result ? JSON.parse(result.value) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
}
async function saveKey(key, value) {
  try {
    await window.storage.set(key, JSON.stringify(value), true);
  } catch (e) {
    console.error('Save failed:', e);
  }
}

// ============================================================
// Shared UI primitives
// ============================================================
function Btn({ children, onClick, variant = 'primary', size = 'md', disabled, type = 'button', className = '' }) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-all border';
  const variants = {
    primary: 'bg-emerald-900 text-stone-50 border-emerald-900 hover:bg-emerald-800 active:bg-emerald-950 disabled:opacity-50',
    secondary: 'bg-stone-50 text-stone-900 border-stone-300 hover:bg-stone-100 hover:border-stone-400 disabled:opacity-50',
    danger: 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100 disabled:opacity-50',
    ghost: 'bg-transparent text-stone-700 border-transparent hover:bg-stone-100',
  };
  const sizes = { sm: 'text-xs px-2.5 py-1.5', md: 'text-sm px-3.5 py-2', lg: 'text-base px-5 py-2.5' };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
            className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </button>
  );
}

function Input({ label, type = 'text', value, onChange, placeholder, required, error, hint, autoFocus }) {
  return (
    <label className="block">
      {label && <div className="text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">{label}</div>}
      <input
        type={type} value={value ?? ''} onChange={e => onChange(type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
        placeholder={placeholder} required={required} autoFocus={autoFocus}
        className={`w-full px-3 py-2 bg-stone-50 border rounded-md text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-transparent ${error ? 'border-rose-400' : 'border-stone-300'}`}
      />
      {hint && !error && <div className="text-xs text-stone-500 mt-1">{hint}</div>}
      {error && <div className="text-xs text-rose-700 mt-1">{error}</div>}
    </label>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="block">
      {label && <div className="text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">{label}</div>}
      <select value={value} onChange={e => onChange(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-700">
        {options.map(o => typeof o === 'string'
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Textarea({ label, value, onChange, placeholder, rows = 3 }) {
  return (
    <label className="block">
      {label && <div className="text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">{label}</div>}
      <textarea value={value ?? ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-md text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 resize-y" />
    </label>
  );
}

function Card({ title, subtitle, children, action }) {
  return (
    <div className="bg-stone-50 border border-stone-200 rounded-lg overflow-hidden">
      {(title || action) && (
        <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-stone-200">
          <div>
            {title && <h3 className="font-serif text-lg text-stone-900">{title}</h3>}
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

function Stat({ label, value, sublabel, accent }) {
  return (
    <div className="bg-stone-50 border border-stone-200 rounded-lg p-4">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-stone-500">{label}</div>
      <div className={`mt-1.5 font-serif text-2xl ${accent || 'text-stone-900'}`}>{value}</div>
      {sublabel && <div className="text-xs text-stone-500 mt-0.5">{sublabel}</div>}
    </div>
  );
}

function EmptyState({ icon: Icon, title, message }) {
  return (
    <div className="text-center py-12 px-4">
      <Icon className="mx-auto h-10 w-10 text-stone-300" strokeWidth={1.5} />
      <h3 className="mt-3 font-serif text-lg text-stone-700">{title}</h3>
      <p className="mt-1 text-sm text-stone-500">{message}</p>
    </div>
  );
}

function Toast({ message, type = 'success', onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  const colors = type === 'success' ? 'bg-emerald-900 text-emerald-50' : type === 'error' ? 'bg-rose-900 text-rose-50' : 'bg-stone-900 text-stone-50';
  return (
    <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-md shadow-lg ${colors} flex items-center gap-2 max-w-sm`}>
      {type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
      <span className="text-sm">{message}</span>
    </div>
  );
}

// ============================================================
// First-time setup
// ============================================================
function FirstTimeSetup({ onSetup }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');

  function handleSubmit() {
    if (!name.trim() || !username.trim() || !password) { setErr('All fields are required.'); return; }
    if (password.length < 4) { setErr('Password should be at least 4 characters.'); return; }
    if (password !== confirm) { setErr('Passwords do not match.'); return; }
    onSetup({ name: name.trim(), username: username.trim().toLowerCase(), password });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-stone-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-900 rounded-full mb-3">
            <Briefcase className="text-stone-50" size={22} />
          </div>
          <h1 className="font-serif text-3xl text-stone-900">Sales Reporter</h1>
          <p className="text-sm text-stone-600 mt-1">First-time setup — create your admin account</p>
        </div>
        <div className="bg-stone-50 border border-stone-200 rounded-lg p-6 space-y-4 shadow-sm">
          <Input label="Your full name" value={name} onChange={setName} placeholder="e.g. Mwangi Wamukoya" autoFocus />
          <Input label="Username" value={username} onChange={setUsername} placeholder="admin" hint="Used to log in. Lowercase, no spaces." />
          <Input label="Password" type="password" value={password} onChange={setPassword} />
          <Input label="Confirm password" type="password" value={confirm} onChange={setConfirm} error={err} />
          <Btn onClick={handleSubmit} size="lg" className="w-full">Create admin account <ChevronRight size={16} /></Btn>
        </div>
        <p className="text-xs text-stone-500 text-center mt-4">After this, you can add salespeople from inside the app.</p>
      </div>
    </div>
  );
}

// ============================================================
// Login screen
// ============================================================
function LoginScreen({ users, onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [showPw, setShowPw] = useState(false);

  function handleLogin() {
    const u = users.find(x => x.username === username.trim().toLowerCase());
    if (!u || u.passwordHash !== simpleHash(password)) { setErr('Wrong username or password.'); return; }
    onLogin(u);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-stone-100">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-900 rounded-full mb-3">
            <Briefcase className="text-stone-50" size={22} />
          </div>
          <h1 className="font-serif text-3xl text-stone-900">Sales Reporter</h1>
          <p className="text-sm text-stone-600 mt-1">Sign in to your account</p>
        </div>
        <div className="bg-stone-50 border border-stone-200 rounded-lg p-6 space-y-4 shadow-sm">
          <Input label="Username" value={username} onChange={v => { setUsername(v); setErr(''); }} autoFocus />
          <div>
            <div className="text-xs font-medium text-stone-600 uppercase tracking-wider mb-1.5">Password</div>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} value={password}
                     onChange={e => { setPassword(e.target.value); setErr(''); }}
                     onKeyDown={e => e.key === 'Enter' && handleLogin()}
                     className={`w-full px-3 py-2 bg-stone-50 border rounded-md text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 ${err ? 'border-rose-400' : 'border-stone-300'}`} />
              <button type="button" onClick={() => setShowPw(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-stone-700">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {err && <div className="text-xs text-rose-700 mt-1">{err}</div>}
          </div>
          <Btn onClick={handleLogin} size="lg" className="w-full"><LogIn size={16} /> Sign in</Btn>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Top bar
// ============================================================
function TopBar({ currentUser, onLogout, settings, currentView, setCurrentView, isAdmin }) {
  const adminNav = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'people', label: 'Salespeople', icon: Users },
    { id: 'entries', label: 'Daily Entries', icon: FileText },
    { id: 'pipeline', label: 'Pipeline', icon: Briefcase },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];
  const repNav = [
    { id: 'today', label: 'Today', icon: Calendar },
    { id: 'history', label: 'My History', icon: FileText },
    { id: 'pipeline', label: 'My Pipeline', icon: Briefcase },
    { id: 'stats', label: 'My Stats', icon: TrendingUp },
    { id: 'account', label: 'Account', icon: KeyRound },
  ];
  const nav = isAdmin ? adminNav : repNav;

  return (
    <div className="border-b border-stone-200 bg-stone-50 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 bg-emerald-900 rounded-md flex items-center justify-center flex-shrink-0">
            <Briefcase size={16} className="text-stone-50" />
          </div>
          <div className="min-w-0">
            <div className="font-serif text-base text-stone-900 leading-none">Sales Reporter</div>
            <div className="text-[10px] text-stone-500 uppercase tracking-wider mt-0.5 truncate">
              {isAdmin ? 'Admin' : 'Salesperson'} · {currentUser.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="hidden md:inline text-xs text-stone-500 mr-2">{settings.currency}</span>
          <Btn variant="ghost" size="sm" onClick={onLogout}><LogOut size={14} /> Sign out</Btn>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto">
        {nav.map(item => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <button key={item.id} onClick={() => setCurrentView(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap ${active ? 'border-emerald-900 text-emerald-900 font-medium' : 'border-transparent text-stone-600 hover:text-stone-900'}`}>
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// Admin: Manage Salespeople
// ============================================================
function ManagePeople({ users, setUsers, settings, showToast }) {
  const [editingId, setEditingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(null);
  const sales = users.filter(u => u.role === 'salesperson');

  function startAdd() {
    setForm({ name: '', username: '', password: '', monthlyRevenueTarget: 50000, monthlyCallsTarget: 200, monthlyMeetingsTarget: 40, workingDays: 22 });
    setAdding(true); setEditingId(null);
  }
  function startEdit(u) {
    setForm({ ...u, password: '' }); setEditingId(u.id); setAdding(false);
  }
  async function save() {
    if (!form.name.trim() || !form.username.trim()) { showToast('Name and username are required.', 'error'); return; }
    const uname = form.username.trim().toLowerCase();
    const dupe = users.find(u => u.username === uname && u.id !== editingId);
    if (dupe) { showToast('That username is already taken.', 'error'); return; }
    let newUsers;
    if (editingId) {
      newUsers = users.map(u => u.id === editingId ? {
        ...u, name: form.name.trim(), username: uname,
        monthlyRevenueTarget: Number(form.monthlyRevenueTarget) || 0,
        monthlyCallsTarget: Number(form.monthlyCallsTarget) || 0,
        monthlyMeetingsTarget: Number(form.monthlyMeetingsTarget) || 0,
        workingDays: Number(form.workingDays) || 22,
        ...(form.password ? { passwordHash: simpleHash(form.password) } : {}),
      } : u);
    } else {
      if (!form.password || form.password.length < 4) { showToast('Password must be at least 4 characters.', 'error'); return; }
      newUsers = [...users, {
        id: uid(), name: form.name.trim(), username: uname,
        passwordHash: simpleHash(form.password), role: 'salesperson',
        monthlyRevenueTarget: Number(form.monthlyRevenueTarget) || 0,
        monthlyCallsTarget: Number(form.monthlyCallsTarget) || 0,
        monthlyMeetingsTarget: Number(form.monthlyMeetingsTarget) || 0,
        workingDays: Number(form.workingDays) || 22,
      }];
    }
    setUsers(newUsers); await saveKey(KEYS.USERS, newUsers);
    showToast(editingId ? 'Salesperson updated.' : 'Salesperson added.');
    setAdding(false); setEditingId(null); setForm(null);
  }
  async function remove(id) {
    if (!confirm('Remove this salesperson? Their daily entries and deals will stay but become unattributed.')) return;
    const newUsers = users.filter(u => u.id !== id);
    setUsers(newUsers); await saveKey(KEYS.USERS, newUsers);
    showToast('Salesperson removed.');
  }

  return (
    <div className="space-y-4">
      <Card title="Salespeople" subtitle="Add each rep here. Share their username & password with them so they can log in."
            action={!adding && !editingId && <Btn onClick={startAdd} size="sm"><Plus size={14} /> Add salesperson</Btn>}>
        {(adding || editingId) && form && (
          <div className="mb-5 p-4 bg-stone-100 rounded-md border border-stone-200">
            <div className="font-serif text-base text-stone-900 mb-3">{editingId ? 'Edit salesperson' : 'New salesperson'}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input label="Full name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
              <Input label="Username (lowercase, no spaces)" value={form.username} onChange={v => setForm({ ...form, username: v })} />
              <Input label={editingId ? 'New password (leave blank to keep current)' : 'Password'} type="password" value={form.password} onChange={v => setForm({ ...form, password: v })} />
              <Input label={`Monthly revenue target (${settings.currency})`} type="number" value={form.monthlyRevenueTarget} onChange={v => setForm({ ...form, monthlyRevenueTarget: v })} />
              <Input label="Monthly calls target" type="number" value={form.monthlyCallsTarget} onChange={v => setForm({ ...form, monthlyCallsTarget: v })} />
              <Input label="Monthly meetings target" type="number" value={form.monthlyMeetingsTarget} onChange={v => setForm({ ...form, monthlyMeetingsTarget: v })} />
              <Input label="Working days per month" type="number" value={form.workingDays} onChange={v => setForm({ ...form, workingDays: v })} />
            </div>
            <div className="flex gap-2 mt-4">
              <Btn onClick={save}><Save size={14} /> Save</Btn>
              <Btn variant="secondary" onClick={() => { setAdding(false); setEditingId(null); setForm(null); }}><X size={14} /> Cancel</Btn>
            </div>
          </div>
        )}

        {sales.length === 0 ? (
          <EmptyState icon={Users} title="No salespeople yet" message="Click 'Add salesperson' to create your first account." />
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-sm">
              <thead>
              <tr className="border-b border-stone-200">
                <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Name</th>
                <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Username</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Revenue target</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Calls</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Meetings</th>
                <th className="text-right font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Actions</th>
              </tr>
              </thead>
              <tbody>
              {sales.map(u => (
                <tr key={u.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-5 py-2.5 font-medium text-stone-900">{u.name}</td>
                  <td className="px-3 py-2.5 text-stone-600 font-mono text-xs">{u.username}</td>
                  <td className="px-3 py-2.5 text-right text-stone-900">{fmt(u.monthlyRevenueTarget, settings.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700">{fmtInt(u.monthlyCallsTarget)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700">{fmtInt(u.monthlyMeetingsTarget)}</td>
                  <td className="px-5 py-2.5 text-right whitespace-nowrap">
                    <button onClick={() => startEdit(u)} className="text-stone-600 hover:text-emerald-900 mr-3"><Edit3 size={15} /></button>
                    <button onClick={() => remove(u.id)} className="text-stone-600 hover:text-rose-700"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================================
// Admin: Settings
// ============================================================
function AdminSettings({ settings, setSettings, currentUser, users, setUsers, showToast }) {
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');

  async function changeCurrency(c) {
    const s = { ...settings, currency: c }; setSettings(s); await saveKey(KEYS.SETTINGS, s);
    showToast(`Currency switched to ${c}.`);
  }
  async function changePassword() {
    if (!pw || pw.length < 4) { showToast('Password must be at least 4 characters.', 'error'); return; }
    if (pw !== pw2) { showToast('Passwords do not match.', 'error'); return; }
    const newUsers = users.map(u => u.id === currentUser.id ? { ...u, passwordHash: simpleHash(pw) } : u);
    setUsers(newUsers); await saveKey(KEYS.USERS, newUsers);
    setPw(''); setPw2(''); showToast('Password changed.');
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <Card title="Currency" subtitle="Used across daily entries, deals, and dashboards.">
        <Select label="Currency" value={settings.currency} onChange={changeCurrency} options={['USD', 'KES', 'EUR', 'GBP']} />
      </Card>
      <Card title="Change your password">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input label="New password" type="password" value={pw} onChange={setPw} />
          <Input label="Confirm password" type="password" value={pw2} onChange={setPw2} />
        </div>
        <div className="mt-3"><Btn onClick={changePassword}><Save size={14} /> Update password</Btn></div>
      </Card>
    </div>
  );
}

// ============================================================
// Admin: Team Dashboard
// ============================================================
function TeamDashboard({ users, entries, deals, settings }) {
  const reps = users.filter(u => u.role === 'salesperson');
  const week = weekRangeOfToday();

  const teamWeek = useMemo(() => {
    const inW = entries.filter(e => e.date >= week.start && e.date <= week.end);
    return inW.reduce((acc, e) => ({
      calls: acc.calls + (e.calls || 0), meetings: acc.meetings + (e.meetings || 0),
      leads: acc.leads + (e.newLeads || 0), proposals: acc.proposals + (e.proposals || 0),
      deals: acc.deals + (e.dealsClosed || 0), revenue: acc.revenue + (e.revenue || 0),
    }), { calls: 0, meetings: 0, leads: 0, proposals: 0, deals: 0, revenue: 0 });
  }, [entries, week]);

  const monthPct = daysIntoMonthPct();

  const perRep = reps.map(r => {
    const my = entries.filter(e => e.userId === r.id);
    const inWeek = my.filter(e => e.date >= week.start && e.date <= week.end);
    const inMonth = my.filter(e => inSameMonth(e.date));
    const sum = arr => ({
      calls: arr.reduce((s, e) => s + (e.calls || 0), 0),
      meetings: arr.reduce((s, e) => s + (e.meetings || 0), 0),
      leads: arr.reduce((s, e) => s + (e.newLeads || 0), 0),
      proposals: arr.reduce((s, e) => s + (e.proposals || 0), 0),
      deals: arr.reduce((s, e) => s + (e.dealsClosed || 0), 0),
      revenue: arr.reduce((s, e) => s + (e.revenue || 0), 0),
    });
    const week_ = sum(inWeek), month_ = sum(inMonth);
    const targetPct = r.monthlyRevenueTarget ? month_.revenue / r.monthlyRevenueTarget : 0;
    const onTrack = r.monthlyRevenueTarget > 0 && targetPct >= monthPct;
    return { rep: r, week: week_, month: month_, targetPct, onTrack };
  });

  const openDeals = deals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost');
  const pipelineByStage = STAGES.map(s => {
    const ds = deals.filter(d => d.stage === s);
    return {
      stage: s, count: ds.length,
      value: ds.reduce((sum, d) => sum + (d.value || 0), 0),
      weighted: ds.reduce((sum, d) => sum + (d.value || 0) * STAGE_PROBS[s], 0),
    };
  });
  const totalWeighted = openDeals.reduce((s, d) => s + (d.value || 0) * STAGE_PROBS[d.stage], 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-xl text-stone-900">This week</h2>
        <p className="text-xs text-stone-500">{week.start} → {week.end}</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat label="Calls" value={fmtInt(teamWeek.calls)} />
        <Stat label="Meetings" value={fmtInt(teamWeek.meetings)} />
        <Stat label="New leads" value={fmtInt(teamWeek.leads)} />
        <Stat label="Proposals" value={fmtInt(teamWeek.proposals)} />
        <Stat label="Deals closed" value={fmtInt(teamWeek.deals)} />
        <Stat label="Revenue" value={fmt(teamWeek.revenue, settings.currency)} accent="text-emerald-900" />
      </div>

      <Card title="Performance by salesperson" subtitle="Month-to-date vs target. Green = on track for the month, amber = behind.">
        {perRep.length === 0 ? <EmptyState icon={Users} title="No salespeople yet" message="Add salespeople from the Salespeople tab." /> : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-sm">
              <thead>
              <tr className="border-b border-stone-200">
                <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Salesperson</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Wk Calls</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Wk Mtgs</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Wk Rev</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">MTD Rev</th>
                <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Target</th>
                <th className="text-right font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">% of target</th>
              </tr>
              </thead>
              <tbody>
              {perRep.map(({ rep, week, month, targetPct, onTrack }) => (
                <tr key={rep.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-5 py-2.5 font-medium text-stone-900">{rep.name}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700">{fmtInt(week.calls)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700">{fmtInt(week.meetings)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-900">{fmt(week.revenue, settings.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-900 font-medium">{fmt(month.revenue, settings.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-500">{fmt(rep.monthlyRevenueTarget, settings.currency)}</td>
                  <td className="px-5 py-2.5 text-right">
                    {rep.monthlyRevenueTarget > 0 ? (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${onTrack ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
                        {(targetPct * 100).toFixed(0)}% · {onTrack ? 'on track' : 'behind'}
                      </span>
                    ) : <span className="text-stone-400">—</span>}
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Pipeline by stage" subtitle={`${openDeals.length} open deals · Weighted value: ${fmt(totalWeighted, settings.currency)}`}>
          <div className="space-y-1.5">
            {pipelineByStage.map(p => (
              <div key={p.stage} className="flex items-center gap-3">
                <div className="w-28 flex-shrink-0">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STAGE_COLORS[p.stage]}`}>{p.stage}</span>
                </div>
                <div className="flex-1 text-xs text-stone-600">{p.count} deal{p.count !== 1 ? 's' : ''}</div>
                <div className="text-sm text-stone-900 font-medium tabular-nums">{fmt(p.value, settings.currency)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Top open deals" subtitle="Sorted by weighted value">
          {openDeals.length === 0 ? <EmptyState icon={Briefcase} title="No open deals" message="Deals added by salespeople appear here." /> : (
            <div className="space-y-2">
              {[...openDeals]
                .sort((a, b) => (b.value || 0) * STAGE_PROBS[b.stage] - (a.value || 0) * STAGE_PROBS[a.stage])
                .slice(0, 5)
                .map(d => {
                  const owner = users.find(u => u.id === d.userId);
                  return (
                    <div key={d.id} className="flex items-center justify-between gap-3 py-1.5 border-b border-stone-100 last:border-b-0">
                      <div className="min-w-0">
                        <div className="font-medium text-stone-900 truncate">{d.account || '—'}</div>
                        <div className="text-xs text-stone-500 mt-0.5">{owner?.name || 'Unassigned'} · <span className={`inline-block px-1.5 rounded ${STAGE_COLORS[d.stage]}`}>{d.stage}</span></div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-sm font-medium text-stone-900">{fmt(d.value, settings.currency)}</div>
                        <div className="text-xs text-stone-500">×{(STAGE_PROBS[d.stage] * 100).toFixed(0)}%</div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// Admin: All Entries (filterable)
// ============================================================
function AllEntries({ users, entries, settings }) {
  const [repFilter, setRepFilter] = useState('all');
  const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const reps = users.filter(u => u.role === 'salesperson');

  const filtered = entries
    .filter(e => repFilter === 'all' || e.userId === repFilter)
    .filter(e => !from || e.date >= from)
    .filter(e => !to || e.date <= to)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Card title="All daily entries" subtitle={`${filtered.length} entries`}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <Select label="Salesperson" value={repFilter} onChange={setRepFilter}
                options={[{ value: 'all', label: 'All salespeople' }, ...reps.map(r => ({ value: r.id, label: r.name }))]} />
        <Input label="From date" type="date" value={from} onChange={setFrom} />
        <Input label="To date" type="date" value={to} onChange={setTo} />
      </div>
      {filtered.length === 0 ? <EmptyState icon={FileText} title="No entries" message="Daily entries from salespeople appear here." /> : (
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
            <tr className="border-b border-stone-200">
              <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Date</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Salesperson</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Calls</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Mtgs</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Leads</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Props</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Closed</th>
              <th className="text-right font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Revenue</th>
            </tr>
            </thead>
            <tbody>
            {filtered.map(e => {
              const u = users.find(x => x.id === e.userId);
              return (
                <tr key={e.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-5 py-2.5 text-stone-900 tabular-nums">{e.date}</td>
                  <td className="px-3 py-2.5 text-stone-700">{u?.name || '—'}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.calls)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.meetings)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.newLeads)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.proposals)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.dealsClosed)}</td>
                  <td className="px-5 py-2.5 text-right font-medium text-stone-900 tabular-nums">{fmt(e.revenue, settings.currency)}</td>
                </tr>
              );
            })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// Admin: Full Pipeline
// ============================================================
function AdminPipeline({ users, deals, settings }) {
  const [repFilter, setRepFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const reps = users.filter(u => u.role === 'salesperson');
  const filtered = deals
    .filter(d => repFilter === 'all' || d.userId === repFilter)
    .filter(d => stageFilter === 'all' || d.stage === stageFilter)
    .sort((a, b) => (b.value || 0) - (a.value || 0));

  return (
    <Card title="All deals" subtitle={`${filtered.length} deals`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <Select label="Salesperson" value={repFilter} onChange={setRepFilter}
                options={[{ value: 'all', label: 'All salespeople' }, ...reps.map(r => ({ value: r.id, label: r.name }))]} />
        <Select label="Stage" value={stageFilter} onChange={setStageFilter}
                options={[{ value: 'all', label: 'All stages' }, ...STAGES.map(s => ({ value: s, label: s }))]} />
      </div>
      {filtered.length === 0 ? <EmptyState icon={Briefcase} title="No deals" message="Deals added by salespeople appear here." /> : (
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
            <tr className="border-b border-stone-200">
              <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Account</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Owner</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Stage</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Value</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Weighted</th>
              <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Expected close</th>
            </tr>
            </thead>
            <tbody>
            {filtered.map(d => {
              const u = users.find(x => x.id === d.userId);
              return (
                <tr key={d.id} className="border-b border-stone-100 hover:bg-stone-50">
                  <td className="px-5 py-2.5">
                    <div className="font-medium text-stone-900">{d.account || '—'}</div>
                    {d.contact && <div className="text-xs text-stone-500">{d.contact}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-stone-700">{u?.name || '—'}</td>
                  <td className="px-3 py-2.5"><span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STAGE_COLORS[d.stage] || ''}`}>{d.stage}</span></td>
                  <td className="px-3 py-2.5 text-right text-stone-900 tabular-nums">{fmt(d.value, settings.currency)}</td>
                  <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmt((d.value || 0) * STAGE_PROBS[d.stage], settings.currency)}</td>
                  <td className="px-5 py-2.5 text-stone-700 tabular-nums">{d.expectedCloseDate || '—'}</td>
                </tr>
              );
            })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// Salesperson: Daily Entry (Today)
// ============================================================
function DailyEntry({ currentUser, entries, setEntries, settings, showToast }) {
  const today = todayISO();
  const existing = entries.find(e => e.userId === currentUser.id && e.date === today);
  const [date, setDate] = useState(today);
  const [form, setForm] = useState({
    calls: '', meetings: '', newLeads: '', proposals: '', dealsClosed: '', revenue: '',
    blockers: '', priorities: '',
  });

  useEffect(() => {
    const e = entries.find(x => x.userId === currentUser.id && x.date === date);
    setForm(e ? {
      calls: e.calls ?? '', meetings: e.meetings ?? '', newLeads: e.newLeads ?? '',
      proposals: e.proposals ?? '', dealsClosed: e.dealsClosed ?? '', revenue: e.revenue ?? '',
      blockers: e.blockers ?? '', priorities: e.priorities ?? '',
    } : { calls: '', meetings: '', newLeads: '', proposals: '', dealsClosed: '', revenue: '', blockers: '', priorities: '' });
  }, [date, entries, currentUser.id]);

  async function save() {
    const payload = {
      userId: currentUser.id, date,
      calls: Number(form.calls) || 0, meetings: Number(form.meetings) || 0,
      newLeads: Number(form.newLeads) || 0, proposals: Number(form.proposals) || 0,
      dealsClosed: Number(form.dealsClosed) || 0, revenue: Number(form.revenue) || 0,
      blockers: form.blockers || '', priorities: form.priorities || '',
    };
    const ex = entries.find(e => e.userId === currentUser.id && e.date === date);
    const next = ex
      ? entries.map(e => (e.id === ex.id ? { ...e, ...payload } : e))
      : [...entries, { id: uid(), ...payload }];
    setEntries(next); await saveKey(KEYS.ENTRIES, next);
    showToast(ex ? 'Entry updated.' : 'Entry saved.');
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <Card title="Daily entry" subtitle="Fill at the end of every working day. You can also edit past dates.">
        <div className="mb-4 max-w-xs">
          <Input label="Date" type="date" value={date} onChange={setDate} />
          {existing && date === today && <div className="text-xs text-emerald-800 mt-1">You already have an entry for today. Saving will update it.</div>}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Input label="Calls made" type="number" value={form.calls} onChange={v => setForm({ ...form, calls: v })} />
          <Input label="Meetings / visits" type="number" value={form.meetings} onChange={v => setForm({ ...form, meetings: v })} />
          <Input label="New leads added" type="number" value={form.newLeads} onChange={v => setForm({ ...form, newLeads: v })} />
          <Input label="Proposals / quotes sent" type="number" value={form.proposals} onChange={v => setForm({ ...form, proposals: v })} />
          <Input label="Deals closed (count)" type="number" value={form.dealsClosed} onChange={v => setForm({ ...form, dealsClosed: v })} />
          <Input label={`Revenue closed (${settings.currency})`} type="number" value={form.revenue} onChange={v => setForm({ ...form, revenue: v })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <Textarea label="Blockers / help needed" value={form.blockers} onChange={v => setForm({ ...form, blockers: v })} placeholder="What's slowing you down?" />
          <Textarea label="Top 3 priorities for tomorrow" value={form.priorities} onChange={v => setForm({ ...form, priorities: v })} placeholder="1. ...&#10;2. ...&#10;3. ..." />
        </div>
        <div className="mt-4 flex gap-2">
          <Btn onClick={save} size="lg"><Save size={16} /> Save entry</Btn>
        </div>
      </Card>
    </div>
  );
}

// ============================================================
// Salesperson: My History
// ============================================================
function MyHistory({ currentUser, entries, setEntries, settings, showToast }) {
  const my = entries.filter(e => e.userId === currentUser.id).sort((a, b) => b.date.localeCompare(a.date));
  async function remove(id) {
    if (!confirm('Delete this entry?')) return;
    const next = entries.filter(e => e.id !== id);
    setEntries(next); await saveKey(KEYS.ENTRIES, next);
    showToast('Entry deleted.');
  }
  return (
    <Card title="My daily entries" subtitle={`${my.length} entries`}>
      {my.length === 0 ? <EmptyState icon={FileText} title="No entries yet" message="Use the Today tab to log your first day." /> : (
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
            <tr className="border-b border-stone-200">
              <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Date</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Calls</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Mtgs</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Leads</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Props</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Closed</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Revenue</th>
              <th className="text-right font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider"></th>
            </tr>
            </thead>
            <tbody>
            {my.map(e => (
              <tr key={e.id} className="border-b border-stone-100 hover:bg-stone-50">
                <td className="px-5 py-2.5 text-stone-900 tabular-nums">{e.date}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.calls)}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.meetings)}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.newLeads)}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.proposals)}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmtInt(e.dealsClosed)}</td>
                <td className="px-3 py-2.5 text-right font-medium text-stone-900 tabular-nums">{fmt(e.revenue, settings.currency)}</td>
                <td className="px-5 py-2.5 text-right"><button onClick={() => remove(e.id)} className="text-stone-500 hover:text-rose-700"><Trash2 size={15} /></button></td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// Salesperson: My Pipeline
// ============================================================
function MyPipeline({ currentUser, deals, setDeals, settings, showToast }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(null);
  const mine = deals.filter(d => d.userId === currentUser.id);

  function startAdd() {
    setForm({ account: '', contact: '', value: '', stage: 'Lead', expectedCloseDate: '', nextStep: '', notes: '' });
    setEditingId('new');
  }
  function startEdit(d) { setForm({ ...d }); setEditingId(d.id); }
  async function save() {
    if (!form.account.trim()) { showToast('Account name is required.', 'error'); return; }
    let next;
    if (editingId === 'new') {
      next = [...deals, { id: uid(), userId: currentUser.id, ...form, value: Number(form.value) || 0 }];
    } else {
      next = deals.map(d => d.id === editingId ? { ...d, ...form, value: Number(form.value) || 0 } : d);
    }
    setDeals(next); await saveKey(KEYS.DEALS, next);
    setEditingId(null); setForm(null);
    showToast(editingId === 'new' ? 'Deal added.' : 'Deal updated.');
  }
  async function remove(id) {
    if (!confirm('Delete this deal?')) return;
    const next = deals.filter(d => d.id !== id);
    setDeals(next); await saveKey(KEYS.DEALS, next);
    showToast('Deal deleted.');
  }

  const totalValue = mine.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')
    .reduce((s, d) => s + (d.value || 0), 0);
  const weighted = mine.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')
    .reduce((s, d) => s + (d.value || 0) * STAGE_PROBS[d.stage], 0);

  return (
    <Card title="My pipeline" subtitle={`${mine.length} deals · Open value: ${fmt(totalValue, settings.currency)} · Weighted: ${fmt(weighted, settings.currency)}`}
          action={!editingId && <Btn size="sm" onClick={startAdd}><Plus size={14} /> Add deal</Btn>}>
      {editingId && form && (
        <div className="mb-5 p-4 bg-stone-100 rounded-md border border-stone-200">
          <div className="font-serif text-base text-stone-900 mb-3">{editingId === 'new' ? 'New deal' : 'Edit deal'}</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input label="Account" value={form.account} onChange={v => setForm({ ...form, account: v })} />
            <Input label="Contact person" value={form.contact} onChange={v => setForm({ ...form, contact: v })} />
            <Input label={`Deal value (${settings.currency})`} type="number" value={form.value} onChange={v => setForm({ ...form, value: v })} />
            <Select label="Stage" value={form.stage} onChange={v => setForm({ ...form, stage: v })} options={STAGES} />
            <Input label="Expected close date" type="date" value={form.expectedCloseDate} onChange={v => setForm({ ...form, expectedCloseDate: v })} />
            <Input label="Next step" value={form.nextStep} onChange={v => setForm({ ...form, nextStep: v })} placeholder="e.g. Send proposal Wed" />
          </div>
          <div className="mt-3">
            <Textarea label="Notes" value={form.notes} onChange={v => setForm({ ...form, notes: v })} />
          </div>
          <div className="flex gap-2 mt-4">
            <Btn onClick={save}><Save size={14} /> Save</Btn>
            <Btn variant="secondary" onClick={() => { setEditingId(null); setForm(null); }}><X size={14} /> Cancel</Btn>
          </div>
        </div>
      )}

      {mine.length === 0 ? <EmptyState icon={Briefcase} title="No deals yet" message="Track every prospect — this becomes your forecast." /> : (
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
            <tr className="border-b border-stone-200">
              <th className="text-left font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider">Account</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Stage</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Value</th>
              <th className="text-right font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Weighted</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Expected</th>
              <th className="text-left font-medium text-stone-600 px-3 py-2 text-xs uppercase tracking-wider">Next step</th>
              <th className="text-right font-medium text-stone-600 px-5 py-2 text-xs uppercase tracking-wider"></th>
            </tr>
            </thead>
            <tbody>
            {mine.map(d => (
              <tr key={d.id} className="border-b border-stone-100 hover:bg-stone-50">
                <td className="px-5 py-2.5">
                  <div className="font-medium text-stone-900">{d.account || '—'}</div>
                  {d.contact && <div className="text-xs text-stone-500">{d.contact}</div>}
                </td>
                <td className="px-3 py-2.5"><span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STAGE_COLORS[d.stage] || ''}`}>{d.stage}</span></td>
                <td className="px-3 py-2.5 text-right text-stone-900 tabular-nums">{fmt(d.value, settings.currency)}</td>
                <td className="px-3 py-2.5 text-right text-stone-700 tabular-nums">{fmt((d.value || 0) * STAGE_PROBS[d.stage], settings.currency)}</td>
                <td className="px-3 py-2.5 text-stone-700 tabular-nums">{d.expectedCloseDate || '—'}</td>
                <td className="px-3 py-2.5 text-stone-700 text-xs max-w-xs truncate">{d.nextStep}</td>
                <td className="px-5 py-2.5 text-right whitespace-nowrap">
                  <button onClick={() => startEdit(d)} className="text-stone-600 hover:text-emerald-900 mr-3"><Edit3 size={15} /></button>
                  <button onClick={() => remove(d.id)} className="text-stone-600 hover:text-rose-700"><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// Salesperson: My Stats
// ============================================================
function MyStats({ currentUser, entries, deals, settings }) {
  const my = entries.filter(e => e.userId === currentUser.id);
  const myDeals = deals.filter(d => d.userId === currentUser.id);
  const week = weekRangeOfToday();
  const today = todayISO();
  const monthPct = daysIntoMonthPct();

  const todayE = my.find(e => e.date === today);
  const weekSum = my.filter(e => e.date >= week.start && e.date <= week.end);
  const monthSum = my.filter(e => inSameMonth(e.date));

  const sum = arr => ({
    calls: arr.reduce((s, e) => s + (e.calls || 0), 0),
    meetings: arr.reduce((s, e) => s + (e.meetings || 0), 0),
    leads: arr.reduce((s, e) => s + (e.newLeads || 0), 0),
    proposals: arr.reduce((s, e) => s + (e.proposals || 0), 0),
    deals: arr.reduce((s, e) => s + (e.dealsClosed || 0), 0),
    revenue: arr.reduce((s, e) => s + (e.revenue || 0), 0),
  });

  const w = sum(weekSum); const m = sum(monthSum);
  const targetPct = currentUser.monthlyRevenueTarget ? m.revenue / currentUser.monthlyRevenueTarget : 0;
  const onTrack = targetPct >= monthPct;

  const open = myDeals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost');
  const totalOpen = open.reduce((s, d) => s + (d.value || 0), 0);
  const totalWeighted = open.reduce((s, d) => s + (d.value || 0) * STAGE_PROBS[d.stage], 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-xl text-stone-900">Today</h2>
        <p className="text-xs text-stone-500 mt-0.5">{today}</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat label="Calls" value={fmtInt(todayE?.calls)} />
        <Stat label="Meetings" value={fmtInt(todayE?.meetings)} />
        <Stat label="Leads" value={fmtInt(todayE?.newLeads)} />
        <Stat label="Proposals" value={fmtInt(todayE?.proposals)} />
        <Stat label="Deals closed" value={fmtInt(todayE?.dealsClosed)} />
        <Stat label="Revenue" value={fmt(todayE?.revenue, settings.currency)} accent="text-emerald-900" />
      </div>

      <div>
        <h2 className="font-serif text-xl text-stone-900">This week</h2>
        <p className="text-xs text-stone-500 mt-0.5">{week.start} → {week.end}</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat label="Calls" value={fmtInt(w.calls)} />
        <Stat label="Meetings" value={fmtInt(w.meetings)} />
        <Stat label="Leads" value={fmtInt(w.leads)} />
        <Stat label="Proposals" value={fmtInt(w.proposals)} />
        <Stat label="Deals closed" value={fmtInt(w.deals)} />
        <Stat label="Revenue" value={fmt(w.revenue, settings.currency)} accent="text-emerald-900" />
      </div>

      <Card title="Month-to-date vs target">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">Revenue MTD</div>
            <div className="font-serif text-3xl text-stone-900 mt-1">{fmt(m.revenue, settings.currency)}</div>
            <div className="text-xs text-stone-500 mt-1">Target: {fmt(currentUser.monthlyRevenueTarget, settings.currency)}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">% of target</div>
            <div className="font-serif text-3xl text-stone-900 mt-1">{(targetPct * 100).toFixed(0)}%</div>
            <div className="mt-2 h-2 bg-stone-200 rounded-full overflow-hidden">
              <div className={`h-full ${onTrack ? 'bg-emerald-700' : 'bg-amber-600'}`} style={{ width: `${Math.min(100, targetPct * 100)}%` }} />
            </div>
            <div className="mt-1 h-1 bg-transparent relative">
              <div className="absolute top-0 w-0.5 h-3 -mt-2.5 bg-stone-700" style={{ left: `${monthPct * 100}%` }} title="Expected pace" />
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">Status</div>
            <div className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-medium ${onTrack ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
              {onTrack ? <><CheckCircle2 size={14} /> On track</> : <><AlertCircle size={14} /> Behind pace</>}
            </div>
            <div className="text-xs text-stone-500 mt-2">{(monthPct * 100).toFixed(0)}% of month elapsed</div>
          </div>
        </div>
      </Card>

      <Card title="My pipeline summary">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="Open deals" value={fmtInt(open.length)} />
          <Stat label="Open value" value={fmt(totalOpen, settings.currency)} />
          <Stat label="Weighted (forecast)" value={fmt(totalWeighted, settings.currency)} accent="text-emerald-900" />
        </div>
      </Card>
    </div>
  );
}

// ============================================================
// Salesperson: Account (change password)
// ============================================================
function MyAccount({ currentUser, users, setUsers, showToast }) {
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  async function changePassword() {
    if (!pw || pw.length < 4) { showToast('Password must be at least 4 characters.', 'error'); return; }
    if (pw !== pw2) { showToast('Passwords do not match.', 'error'); return; }
    const newUsers = users.map(u => u.id === currentUser.id ? { ...u, passwordHash: simpleHash(pw) } : u);
    setUsers(newUsers); await saveKey(KEYS.USERS, newUsers);
    setPw(''); setPw2(''); showToast('Password changed.');
  }
  return (
    <div className="space-y-4 max-w-2xl">
      <Card title="My account">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between border-b border-stone-100 pb-2"><span className="text-stone-500">Name</span><span className="text-stone-900 font-medium">{currentUser.name}</span></div>
          <div className="flex justify-between border-b border-stone-100 pb-2"><span className="text-stone-500">Username</span><span className="text-stone-900 font-mono">{currentUser.username}</span></div>
          <div className="flex justify-between border-b border-stone-100 pb-2"><span className="text-stone-500">Monthly revenue target</span><span className="text-stone-900">{fmtInt(currentUser.monthlyRevenueTarget)}</span></div>
          <div className="flex justify-between border-b border-stone-100 pb-2"><span className="text-stone-500">Monthly calls target</span><span className="text-stone-900">{fmtInt(currentUser.monthlyCallsTarget)}</span></div>
          <div className="flex justify-between"><span className="text-stone-500">Monthly meetings target</span><span className="text-stone-900">{fmtInt(currentUser.monthlyMeetingsTarget)}</span></div>
        </div>
        <p className="text-xs text-stone-500 mt-3">Ask your admin to change your targets.</p>
      </Card>
      <Card title="Change my password">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input label="New password" type="password" value={pw} onChange={setPw} />
          <Input label="Confirm password" type="password" value={pw2} onChange={setPw2} />
        </div>
        <div className="mt-3"><Btn onClick={changePassword}><Save size={14} /> Update password</Btn></div>
      </Card>
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [entries, setEntries] = useState([]);
  const [deals, setDeals] = useState([]);
  const [settings, setSettings] = useState({ currency: 'USD' });
  const [currentView, setCurrentView] = useState('dashboard');
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'success') { setToast({ message, type }); }

  useEffect(() => {
    async function load() {
      const [u, e, d, s] = await Promise.all([
        loadKey(KEYS.USERS, []),
        loadKey(KEYS.ENTRIES, []),
        loadKey(KEYS.DEALS, []),
        loadKey(KEYS.SETTINGS, { currency: 'USD' }),
      ]);
      setUsers(u || []); setEntries(e || []); setDeals(d || []); setSettings(s || { currency: 'USD' });
      setLoading(false);
    }
    load();
  }, []);

  async function handleFirstSetup({ name, username, password }) {
    const admin = { id: uid(), name, username, passwordHash: simpleHash(password), role: 'admin' };
    const newUsers = [admin];
    setUsers(newUsers); await saveKey(KEYS.USERS, newUsers);
    setCurrentUser(admin);
    setCurrentView('dashboard');
  }

  function handleLogin(user) {
    setCurrentUser(user);
    setCurrentView(user.role === 'admin' ? 'dashboard' : 'today');
  }

  function handleLogout() { setCurrentUser(null); }

  const fontStyles = `
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Manrope:wght@400;500;600;700&display=swap');
    body { background: #F0EBE0; }
    .font-serif { font-family: 'Fraunces', 'Times New Roman', serif; font-optical-sizing: auto; }
    body, button, input, select, textarea { font-family: 'Manrope', system-ui, sans-serif; }
  `;

  if (loading) {
    return (
      <>
        <style>{fontStyles}</style>
        <div className="min-h-screen flex items-center justify-center bg-stone-100">
          <Loader2 className="animate-spin text-stone-500" size={28} />
        </div>
      </>
    );
  }

  // First-time setup if no users at all
  if (users.length === 0) {
    return (
      <>
        <style>{fontStyles}</style>
        <FirstTimeSetup onSetup={handleFirstSetup} />
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </>
    );
  }

  // Login if no current user
  if (!currentUser) {
    return (
      <>
        <style>{fontStyles}</style>
        <LoginScreen users={users} onLogin={handleLogin} />
        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </>
    );
  }

  // Make sure currentUser is fresh
  const fresh = users.find(u => u.id === currentUser.id) || currentUser;
  const isAdmin = fresh.role === 'admin';

  return (
    <>
      <style>{fontStyles}</style>
      <div className="min-h-screen bg-stone-100 text-stone-900">
        <TopBar currentUser={fresh} onLogout={handleLogout} settings={settings}
                currentView={currentView} setCurrentView={setCurrentView} isAdmin={isAdmin} />
        <main className="max-w-7xl mx-auto px-4 py-6">
          {isAdmin && currentView === 'dashboard' && <TeamDashboard users={users} entries={entries} deals={deals} settings={settings} />}
          {isAdmin && currentView === 'people' && <ManagePeople users={users} setUsers={setUsers} settings={settings} showToast={showToast} />}
          {isAdmin && currentView === 'entries' && <AllEntries users={users} entries={entries} settings={settings} />}
          {isAdmin && currentView === 'pipeline' && <AdminPipeline users={users} deals={deals} settings={settings} />}
          {isAdmin && currentView === 'settings' && <AdminSettings settings={settings} setSettings={setSettings} currentUser={fresh} users={users} setUsers={setUsers} showToast={showToast} />}

          {!isAdmin && currentView === 'today' && <DailyEntry currentUser={fresh} entries={entries} setEntries={setEntries} settings={settings} showToast={showToast} />}
          {!isAdmin && currentView === 'history' && <MyHistory currentUser={fresh} entries={entries} setEntries={setEntries} settings={settings} showToast={showToast} />}
          {!isAdmin && currentView === 'pipeline' && <MyPipeline currentUser={fresh} deals={deals} setDeals={setDeals} settings={settings} showToast={showToast} />}
          {!isAdmin && currentView === 'stats' && <MyStats currentUser={fresh} entries={entries} deals={deals} settings={settings} />}
          {!isAdmin && currentView === 'account' && <MyAccount currentUser={fresh} users={users} setUsers={setUsers} showToast={showToast} />}
        </main>
      </div>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </>
  );
}
