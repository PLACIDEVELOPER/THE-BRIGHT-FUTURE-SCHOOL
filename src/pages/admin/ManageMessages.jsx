import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get, onValue, update, remove } from 'firebase/database';
import { auth, db } from '../../firebase/config';
import { useSchoolData } from '../../context/SchoolContext';

function formatFirebaseError(err, nodeName) {
  const code = err?.code || '';
  const msg = err?.message || '';
  if (code === 'PERMISSION_DENIED' || msg.toLowerCase().includes('permission_denied')) {
    return `Access denied on "${nodeName}". Confirm your UID is set to true under /admins and your Realtime Database rules are published.`;
  }
  return msg || `Failed to load ${nodeName}.`;
}

export default function ManageMessages() {
  const schoolData = useSchoolData() || {};
  const [currentUser, setCurrentUser] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveInquiries, setLiveInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  // Pop-up modal state & clicked element reference
  const [popupMessage, setPopupMessage] = useState('');
  const lastClickedElRef = useRef(null);
  const topContainerRef = useRef(null);

  const handleRetry = useCallback(() => {
    setErrorMsg('');
    setLoading(true);
    setRetryCount((c) => c + 1);
  }, []);

  const handleClosePopup = () => {
    setPopupMessage('');

    // Auto-scroll smoothly to the top of the page and focus/align where the user clicked
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (lastClickedElRef.current && document.body.contains(lastClickedElRef.current)) {
      lastClickedElRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      lastClickedElRef.current = null;
    } else if (topContainerRef.current) {
      topContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    let isMounted = true;
    let unsubMessages = null;
    let unsubInquiries = null;

    const cleanupListeners = () => {
      if (unsubMessages) {
        unsubMessages();
        unsubMessages = null;
      }
      if (unsubInquiries) {
        unsubInquiries();
        unsubInquiries = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;
      cleanupListeners();
      setCurrentUser(user || null);

      if (!user) {
        setLiveMessages([]);
        setLiveInquiries([]);
        setErrorMsg('You are signed out. Please log in with an admin account.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMsg('');

      try {
        const adminSnap = await get(ref(db, `admins/${user.uid}`));
        if (!isMounted) return;

        if (!adminSnap.exists() || adminSnap.val() !== true) {
          setLiveMessages([]);
          setLiveInquiries([]);
          setErrorMsg(
            `This account is not authorized as an admin in Realtime Database. Add key "${user.uid}" with boolean value true under /admins.`
          );
          setLoading(false);
          return;
        }
      } catch (err) {
        if (!isMounted) return;
        setErrorMsg(formatFirebaseError(err, `admins/${user.uid}`));
        setLoading(false);
        return;
      }

      let messagesReady = false;
      let inquiriesReady = false;
      const markReady = () => {
        if (messagesReady && inquiriesReady && isMounted) {
          setLoading(false);
        }
      };

      unsubMessages = onValue(
        ref(db, 'contactMessages'),
        (snap) => {
          if (!isMounted) return;
          const raw = snap.val() || {};
          const list = Object.entries(raw).map(([id, item]) => ({
            id,
            ...item,
            _node: 'contactMessages',
          }));
          setLiveMessages(list);
          messagesReady = true;
          markReady();
        },
        (err) => {
          if (!isMounted) return;
          setErrorMsg(formatFirebaseError(err, 'contactMessages'));
          messagesReady = true;
          markReady();
        }
      );

      unsubInquiries = onValue(
        ref(db, 'admissionInquiries'),
        (snap) => {
          if (!isMounted) return;
          const raw = snap.val() || {};
          const list = Object.entries(raw).map(([id, item]) => ({
            id,
            ...item,
            _node: 'admissionInquiries',
            type: 'admission_inquiry',
          }));
          setLiveInquiries(list);
          inquiriesReady = true;
          markReady();
        },
        (err) => {
          if (!isMounted) return;
          setErrorMsg((prev) => {
            const next = formatFirebaseError(err, 'admissionInquiries');
            return prev && prev !== next ? `${prev} ${next}` : next;
          });
          inquiriesReady = true;
          markReady();
        }
      );
    });

    return () => {
      isMounted = false;
      unsubAuth();
      cleanupListeners();
    };
  }, [retryCount]);

  const contextMessages = Array.isArray(schoolData.contactMessages)
    ? schoolData.contactMessages.map((m) => ({ ...m, _node: m._node || 'contactMessages' }))
    : [];

  const mergedMessages = liveMessages.length > 0 ? liveMessages : contextMessages;

  const items = [...mergedMessages, ...liveInquiries]
    .map((item) => {
      const isInquiry =
        item._node === 'admissionInquiries' || item.type === 'admission_inquiry';
      const isRead = Boolean(
        item.read || (item.status && item.status !== 'pending' && item.status !== 'unread')
      );

      return {
        ...item,
        isInquiry,
        isRead,
        displayName: item.name || item.parentName || item.studentName || 'Unnamed Sender',
        displayPhone: item.phone || item.parentPhone || 'N/A',
        displayEmail: item.email || item.parentEmail || 'N/A',
        displayChild: item.childName || item.studentName || '',
        displayLevel: item.levelApplying || item.applyingLevel || item.applyingGrade || '',
        timestamp: item.createdAt || item.submittedAt || 0,
      };
    })
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const markRead = async (item, event) => {
    if (!item?.id || !item?._node) return;
    lastClickedElRef.current = event?.currentTarget?.closest('.card') || event?.currentTarget || null;

    const key = `${item._node}:${item.id}`;
    setBusyKey(key);
    setErrorMsg('');

    try {
      const payload =
        item._node === 'admissionInquiries'
          ? { read: true, status: 'reviewed', updatedAt: Date.now() }
          : { read: true, updatedAt: Date.now() };

      await update(ref(db, `${item._node}/${item.id}`), payload);
      setPopupMessage(
        `${item.isInquiry ? 'Admission inquiry' : 'Message'} from ${item.displayName} has been marked as read.`
      );
    } catch (err) {
      setErrorMsg(formatFirebaseError(err, item._node));
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (item, event) => {
    if (!item?.id || !item?._node) return;
    lastClickedElRef.current = event?.currentTarget?.closest('.card') || null;

    const key = `${item._node}:${item.id}`;
    setBusyKey(key);
    setErrorMsg('');

    try {
      await remove(ref(db, `${item._node}/${item.id}`));
      setPopupMessage(
        `${item.isInquiry ? 'Admission inquiry' : 'Message'} from ${item.displayName} has been deleted.`
      );
    } catch (err) {
      setErrorMsg(formatFirebaseError(err, item._node));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div ref={topContainerRef}>
      {/* Confirmation Pop-up Modal (OK button only) */}
      {popupMessage && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 9999,
          }}
        >
          <div
            className="card"
            style={{
              maxWidth: '400px',
              width: '100%',
              padding: '1.75rem',
              textAlign: 'center',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '48px',
                height: '48px',
                borderRadius: '9999px',
                backgroundColor: '#dcfce7',
                color: '#15803d',
                marginBottom: '0.85rem',
              }}
            >
              <CheckCircle2 size={26} />
            </div>

            <h2 style={{ fontSize: '1.15rem', color: 'var(--color-primary)', margin: '0 0 0.5rem' }}>
              Confirmed
            </h2>

            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem', margin: '0 0 1.35rem' }}>
              {popupMessage}
            </p>

            <button
              type="button"
              className="btn btn-primary"
              style={{ minWidth: '110px' }}
              autoFocus
              onClick={handleClosePopup}
            >
              OK
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <h1 style={{ fontSize: '1.45rem', color: 'var(--color-primary)', margin: 0 }}>
          Contact Messages &amp; Admission Inquiries ({items.length})
        </h1>

        <button type="button" className="btn btn-outline btn-sm" onClick={handleRetry} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {errorMsg && (
        <div
          className="card"
          style={{
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
            color: '#991b1b',
            backgroundColor: '#fef2f2',
            borderColor: '#fca5a5',
          }}
        >
          <p style={{ margin: 0, fontWeight: 600 }}>{errorMsg}</p>
          {currentUser && (
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#7f1d1d' }}>
              Signed-in email: <strong>{currentUser.email || 'N/A'}</strong> • UID:{' '}
              <code style={{ userSelect: 'all', background: '#fee2e2', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
                {currentUser.uid}
              </code>
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '2rem', color: 'var(--color-text-secondary)' }}>
          Loading messages and admission inquiries...
        </div>
      ) : items.length === 0 && !errorMsg ? (
        <div className="card" style={{ padding: '2rem', color: 'var(--color-text-secondary)' }}>
          No messages or admission inquiries received yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {items.map((item) => {
            const itemKey = `${item._node}:${item.id}`;
            const isBusy = busyKey === itemKey;

            return (
              <div
                key={itemKey}
                className="card"
                style={{
                  padding: '1.35rem',
                  borderLeft: `4px solid ${item.isRead ? 'var(--color-border-strong)' : 'var(--color-accent)'}`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.35rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="badge badge-primary">
                        {item.isInquiry ? 'Admission Inquiry' : 'Contact Message'}
                      </span>
                      <span className={`badge ${item.isRead ? 'badge-success' : 'badge-accent'}`}>
                        {item.isRead ? 'Read' : 'Unread'}
                      </span>
                      <strong style={{ fontSize: '1rem', color: 'var(--color-primary)' }}>
                        {item.displayName}
                      </strong>
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                      Phone: {item.displayPhone} • Email: {item.displayEmail}
                      {item.displayChild
                        ? ` • Child: ${item.displayChild}${item.displayLevel ? ` (${item.displayLevel})` : ''}`
                        : ''}
                    </p>

                    {(item.dateOfBirth || item.gender || item.address || item.previousSchool) && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
                        {item.gender ? `Gender: ${item.gender} • ` : ''}
                        {item.dateOfBirth ? `DOB: ${item.dateOfBirth} • ` : ''}
                        {item.address ? `Address: ${item.address}` : ''}
                        {item.previousSchool ? ` • Previous School: ${item.previousSchool}` : ''}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {!item.isRead && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={isBusy}
                        onClick={(e) => markRead(item, e)}
                      >
                        <Check size={14} /> Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isBusy}
                      onClick={(e) => handleDelete(item, e)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>

                {item.subject && (
                  <p style={{ fontWeight: 600, fontSize: '0.92rem', marginTop: '0.6rem' }}>
                    Subject: {item.subject}
                  </p>
                )}

                {(item.message || item.notes) && (
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem', marginTop: '0.35rem' }}>
                    {item.message || item.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}