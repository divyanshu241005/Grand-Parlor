import { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  Mail,
  Trash2,
  LogOut,
  Check,
  ShieldAlert,
  UserCircle2,
  Link2,
} from 'lucide-react';
import {
  type AuthProvider,
  type UserProfile,
  registerAccount,
  loginAccount,
  logoutAccount,
  updateAccountProfile,
  deleteAccountPermanently,
} from '../services/api';
import { GAME_BY_ID, type GameId } from '../games/catalog';

interface AccountPanelProps {
  user: UserProfile | null;
  token: string | null;
  equippedEmblemSvg: string | null;
  onAuthChange: (token: string | null, user: UserProfile | null) => void;
  onOpenStudio: () => void;
}

const PROVIDERS: { id: AuthProvider; label: string; placeholder: string; helper: string }[] = [
  { id: 'gmail', label: 'Gmail', placeholder: 'player@gmail.com', helper: 'Use your @gmail.com address' },
  { id: 'instagram', label: 'Instagram ID', placeholder: '@grandparlor_pro', helper: 'Your Instagram handle' },
  { id: 'facebook', label: 'Facebook ID', placeholder: 'facebook.username', helper: 'Your Facebook ID or username' },
  { id: 'email', label: 'Other Email', placeholder: 'you@domain.com', helper: 'Any standard email address' },
];

export function AccountPanel({
  user,
  token,
  equippedEmblemSvg,
  onAuthChange,
  onOpenStudio,
}: AccountPanelProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [provider, setProvider] = useState<AuthProvider>('gmail');
  const [identifier, setIdentifier] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Profile edit / linked IDs state
  const [editName, setEditName] = useState(user?.displayName ?? '');
  const [linkGmail, setLinkGmail] = useState(user?.linkedIds.gmail ?? '');
  const [linkEmail, setLinkEmail] = useState(user?.linkedIds.email ?? '');
  const [linkInsta, setLinkInsta] = useState(user?.linkedIds.instagram ?? '');
  const [linkFb, setLinkFb] = useState(user?.linkedIds.facebook ?? '');

  // Delete account confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');

  const activeProviderMeta = PROVIDERS.find((p) => p.id === provider)!;

  const sanitizedEmblem = useMemo(() => {
    const raw = user?.equippedEmblemSvg || equippedEmblemSvg;
    if (!raw) return null;
    return DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true } });
  }, [user?.equippedEmblemSvg, equippedEmblemSvg]);

  const syncEditFields = (u: UserProfile) => {
    setEditName(u.displayName);
    setLinkGmail(u.linkedIds.gmail ?? '');
    setLinkEmail(u.linkedIds.email ?? '');
    setLinkInsta(u.linkedIds.instagram ?? '');
    setLinkFb(u.linkedIds.facebook ?? '');
  };

  async function handleSubmitAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerAccount({
          provider,
          identifier,
          displayName,
          password,
        });
        onAuthChange(res.token, res.user);
        syncEditFields(res.user);
        setPassword('');
        setNotice('Account created and signed in.');
      } else {
        const res = await loginAccount({
          provider,
          identifier,
          password,
        });
        onAuthChange(res.token, res.user);
        syncEditFields(res.user);
        setPassword('');
        setNotice('Welcome back to Grand Parlor.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign-in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveLinks(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !user) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const { user: updated } = await updateAccountProfile(token, {
        displayName: editName || user.displayName,
        linkedIds: {
          gmail: linkGmail,
          email: linkEmail,
          instagram: linkInsta,
          facebook: linkFb,
        },
      });
      onAuthChange(token, updated);
      syncEditFields(updated);
      setNotice('Profile and linked IDs saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (token) {
      await logoutAccount(token).catch(() => {});
    }
    onAuthChange(null, null);
    setShowDeleteConfirm(false);
    setDeletePhrase('');
    setNotice('Signed out cleanly.');
  }

  async function handleConfirmDelete() {
    if (!token) return;
    if (deletePhrase.trim().toUpperCase() !== 'DELETE') {
      setError('Type DELETE in the confirmation box to permanently remove your account.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await deleteAccountPermanently(token);
      onAuthChange(null, null);
      setShowDeleteConfirm(false);
      setDeletePhrase('');
      setIdentifier('');
      setDisplayName('');
      setPassword('');
      setNotice(res.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setBusy(false);
    }
  }

  if (!user || !token) {
    return (
      <section className="max-w-2xl mx-auto py-4">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold text-[#F5F1E8] tracking-tight text-balance">
            Player Account
          </h1>
          <p className="mt-2 text-sm text-[#A8B0BA]">
            Create or sign in with your Gmail, Instagram ID, Facebook ID, or any other email address. You can delete your account permanently at any time.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="mb-4 px-4 py-3 rounded-xl bg-[#0F5132]/30 border border-[#3E8E68]/50 text-sm text-[#D8F3DC]"
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 px-4 py-3 rounded-xl bg-[#6F2320]/40 border border-[#C84B31]/60 text-sm text-[#FADBD8]"
          >
            {error}
          </div>
        )}

        <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6">
          <div className="flex items-center gap-1 p-1 bg-[#16191D] rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 min-h-[44px] text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#D4A359] text-[#16191D]'
                  : 'text-[#A8B0BA] hover:text-[#F5F1E8]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 min-h-[44px] text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#D4A359] text-[#16191D]'
                  : 'text-[#A8B0BA] hover:text-[#F5F1E8]'
              }`}
            >
              Sign In
            </button>
          </div>

          <div className="mb-5">
            <span className="block text-xs font-medium text-[#A8B0BA] mb-2">
              Sign-in Identity Method
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setProvider(p.id);
                    setError(null);
                  }}
                  className={`min-h-[44px] px-3 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
                    provider === p.id
                      ? 'bg-[#262C34] border-[#D4A359] text-[#F5F1E8]'
                      : 'bg-[#16191D] border-[#2C333D] text-[#A8B0BA] hover:text-[#F5F1E8]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmitAuth} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="acc-display-name" className="block text-sm font-medium text-[#E5E0D5] mb-1.5">
                  Player Name
                </label>
                <input
                  id="acc-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Aryan"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] placeholder:text-[#6B7480] focus:outline-none focus:border-[#D4A359]"
                />
              </div>
            )}

            <div>
              <label htmlFor="acc-identifier" className="block text-sm font-medium text-[#E5E0D5] mb-1.5">
                {activeProviderMeta.label}
              </label>
              <input
                id="acc-identifier"
                type={provider === 'gmail' || provider === 'email' ? 'email' : 'text'}
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={activeProviderMeta.placeholder}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] placeholder:text-[#6B7480] focus:outline-none focus:border-[#D4A359]"
              />
              <p className="mt-1 text-xs text-[#8D96A3]">{activeProviderMeta.helper}</p>
            </div>

            <div>
              <label htmlFor="acc-password" className="block text-sm font-medium text-[#E5E0D5] mb-1.5">
                Password
              </label>
              <input
                id="acc-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] placeholder:text-[#6B7480] focus:outline-none focus:border-[#D4A359]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] mt-2 px-5 py-3 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] disabled:opacity-60 transition-colors"
            >
              {busy
                ? 'Please wait...'
                : mode === 'register'
                ? `Create Account with ${activeProviderMeta.label}`
                : `Sign In with ${activeProviderMeta.label}`}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#2C333D]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#1D2127] border border-[#2C333D] overflow-hidden flex items-center justify-center shrink-0">
            {sanitizedEmblem ? (
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: sanitizedEmblem }}
              />
            ) : (
              <UserCircle2 className="w-9 h-9 text-[#D4A359]" />
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8]">
              {user.displayName}
            </h1>
            <p className="text-xs text-[#A8B0BA] mt-1">
              Primary ID: {user.primaryProvider.toUpperCase()} · {user.primaryIdentifier}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenStudio}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#1D2127] text-sm font-medium text-[#F5F1E8] hover:border-[#D4A359] transition-colors whitespace-nowrap"
          >
            Edit Crest
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] text-sm font-medium text-[#A8B0BA] hover:text-[#F5F1E8] flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {notice && (
        <div role="status" className="px-4 py-3 rounded-xl bg-[#0F5132]/30 border border-[#3E8E68]/50 text-sm text-[#D8F3DC]">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="px-4 py-3 rounded-xl bg-[#6F2320]/40 border border-[#C84B31]/60 text-sm text-[#FADBD8]">
          {error}
        </div>
      )}

      {/* Match Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Matches Played', value: user.stats.played },
          { label: 'Victories', value: user.stats.wins },
          { label: 'Draws', value: user.stats.draws },
          { label: 'Defeats', value: user.stats.losses },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#1D2127] border border-[#2C333D] rounded-xl p-4">
            <p className="text-xs text-[#8D96A3]">{stat.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Linked IDs Management */}
      <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Link2 className="w-4 h-4 text-[#D4A359]" />
          <h2 className="font-display text-lg font-semibold text-[#F5F1E8]">
            Linked Sign-In IDs
          </h2>
        </div>
        <p className="text-xs text-[#A8B0BA] mb-5">
          Attach your Gmail, Instagram ID, Facebook ID, or another email so you can sign in with any of them.
        </p>

        <form onSubmit={handleSaveLinks} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="edit-display-name" className="block text-xs font-medium text-[#A8B0BA] mb-1">
              Display Name
            </label>
            <input
              id="edit-display-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="link-gmail" className="block text-xs font-medium text-[#A8B0BA] mb-1">
              Gmail Address
            </label>
            <input
              id="link-gmail"
              type="email"
              value={linkGmail}
              onChange={(e) => setLinkGmail(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="link-instagram" className="block text-xs font-medium text-[#A8B0BA] mb-1">
              Instagram ID
            </label>
            <input
              id="link-instagram"
              type="text"
              value={linkInsta}
              onChange={(e) => setLinkInsta(e.target.value)}
              placeholder="@username"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="link-facebook" className="block text-xs font-medium text-[#A8B0BA] mb-1">
              Facebook ID
            </label>
            <input
              id="link-facebook"
              type="text"
              value={linkFb}
              onChange={(e) => setLinkFb(e.target.value)}
              placeholder="facebook.id"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div>
            <label htmlFor="link-email" className="block text-xs font-medium text-[#A8B0BA] mb-1">
              Other Email
            </label>
            <input
              id="link-email"
              type="email"
              value={linkEmail}
              onChange={(e) => setLinkEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] flex items-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              Save Profile & IDs
            </button>
          </div>
        </form>
      </div>

      {/* Per-Game Breakdown */}
      {Object.keys(user.stats.byGame).length > 0 && (
        <div className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#F5F1E8] mb-3">
            Game Record
          </h2>
          <div className="divide-y divide-[#2C333D]">
            {Object.entries(user.stats.byGame).map(([gid, rec]) => (
              <div key={gid} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-[#E5E0D5] font-medium">
                  {GAME_BY_ID[gid as GameId]?.name ?? gid}
                </span>
                <span className="font-mono text-xs text-[#A8B0BA] tabular-nums">
                  {rec.wins} wins / {rec.played} played
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Permanent Account Deletion Zone */}
      <div className="bg-[#23191B] border border-[#6F2320]/70 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#E07A5F] shrink-0 mt-0.5" />
          <div className="flex-1">
            <h2 className="font-display text-lg font-semibold text-[#F5F1E8]">
              Delete Account
            </h2>
            <p className="text-xs text-[#C8B2B0] mt-1">
              Permanently erase your player profile, linked Gmail/Instagram/Facebook/email identifiers, emblem, and match history. This action cannot be undone.
            </p>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(true);
                  setError(null);
                }}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#6F2320] text-[#FADBD8] text-sm font-medium hover:bg-[#8C2F2B] inline-flex items-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete My Account
              </button>
            ) : (
              <div className="mt-4 p-4 rounded-xl bg-[#16191D] border border-[#8C2F2B] space-y-3">
                <label htmlFor="confirm-delete-input" className="block text-xs font-medium text-[#FADBD8]">
                  Type <span className="font-mono font-bold">DELETE</span> to permanently remove your account
                </label>
                <input
                  id="confirm-delete-input"
                  type="text"
                  value={deletePhrase}
                  onChange={(e) => setDeletePhrase(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full sm:max-w-xs min-h-[44px] px-3 py-2 rounded-lg bg-[#1D2127] border border-[#6F2320] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#E07A5F]"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmDelete}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#DC5B40] transition-colors"
                  >
                    Confirm Permanent Deletion
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeletePhrase('');
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] text-sm text-[#A8B0BA] hover:text-[#F5F1E8] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
