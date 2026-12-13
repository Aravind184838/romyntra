import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowLeft, Heart } from 'lucide-react';
import { io as socketIO } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import api, { getSocketUrl } from '../services/api';
import toast from 'react-hot-toast';

const SOCKET_URL = getSocketUrl();

function MessageBubble({ msg, isOwn }) {
  return (
    <div style={{ display: 'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
      <div style={{
        maxWidth: '70%', padding: '10px 16px', borderRadius: 18,
        background: isOwn
          ? 'linear-gradient(135deg, #f43f5e 0%, #ec4899 50%, #a855f7 100%)'
          : 'rgba(255,255,255,0.08)',
        color: '#fff',
        fontSize: 15, lineHeight: 1.5, wordBreak: 'break-word',
        boxShadow: isOwn
          ? '0 4px 16px rgba(244,63,94,0.35)'
          : '0 2px 8px rgba(0,0,0,0.2)',
        border: isOwn ? 'none' : '1px solid rgba(255,255,255,0.1)',
        backdropFilter: isOwn ? 'none' : 'blur(10px)',
        borderBottomRightRadius: isOwn ? 5 : 18,
        borderBottomLeftRadius: isOwn ? 18 : 5,
      }}>
        {msg.content || ''}
        {msg.isAiReply && <span style={{ fontSize: 11, opacity: 0.6, display: 'block', marginTop: 2 }}>✨ AI</span>}
      </div>
    </div>
  );
}

function MatchItem({ match, user, onClick }) {
  const other = match.users?.find(u => String(u._id) !== String(user?._id));
  const c = match.lastMessage?.content || '';
  const isOwn = String(match.lastMessage?.sentBy || '') === String(user?._id || '');
  const preview = isOwn ? `You: ${c}` : c;
  const avatar = other?.photos?.[0]?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(other?.name || '?')}&background=f43f5e&color=fff&size=80`;

  return (
    <div onClick={onClick}
      style={{
        padding: 14, margin: '0 0 10px', background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(244,63,94,0.15)', borderRadius: 16, cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 12,
        backdropFilter: 'blur(12px)', transition: 'all 0.2s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(244,63,94,0.08)'}
      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
    >
      <img src={avatar} alt={other?.name}
        style={{
          width: 48, height: 48, borderRadius: '50%', objectFit: 'cover',
          border: '2px solid rgba(244,63,94,0.3)', flexShrink: 0
        }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ color: '#fff', fontFamily: 'Outfit,sans-serif', fontSize: '0.95rem' }}>{other?.name || 'User'}</b>
        <p style={{
          color: 'rgba(255,255,255,0.45)', fontSize: '0.82rem', marginTop: 2,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
        }}>{preview || 'Start a conversation 💕'}</p>
      </div>
      <Heart size={14} color="rgba(244,63,94,0.4)" />
    </div>
  );
}

export default function ChatPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);
  const userIdRef = useRef(user?._id);
  userIdRef.current = user?._id;

  // Socket.IO connection
  useEffect(() => {
    const token = localStorage.getItem('romyntra_token');
    if (!token) return;
    const socket = socketIO(SOCKET_URL, {
      auth: { token },
      extraHeaders: {
        'Bypass-Tunnel-Reminder': 'true'
      },
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    socket.on('connect', () => {
      if (matchId) {
        socket.emit('join_chat', { matchId });
      }
    });

    socket.on('new_message', (msg) => {
      setMessages(prev => {
        if (prev.some(m => m._id === msg._id)) return prev;
        // Skip own messages (already added as plaintext temp)
        if (String(msg.sender?._id || msg.sender) === String(userIdRef.current)) return prev;
        return [...prev, msg];
      });
    });

    socket.on('error', (err) => {
      toast.error(err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [matchId]);

  // Re-join chat room when matchId changes
  useEffect(() => {
    if (socketRef.current?.connected && matchId) {
      socketRef.current.emit('join_chat', { matchId });
    }
  }, [matchId]);

  // Fetch all matches
  useEffect(() => {
    api.get('/matches').then(r => {
      setMatches(r.data.matches || []);
      setReady(true);
    }).catch(err => {
      setError(err.message);
      setReady(true);
    });
  }, []);

  // Fetch messages for active chat
  useEffect(() => {
    if (!matchId || !user) return;
    api.get(`/chat/${matchId}`).then(r => {
      setMessages(r.data.messages || []);
    }).catch(() => {
      toast.error('Failed to load messages');
    });
  }, [matchId, user]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Send message (plaintext — no encryption)
  const sendMsg = useCallback(async () => {
    if (!text.trim()) return;
    const plaintext = text.trim();

    // Add message immediately so sender sees it
    const tempMsg = {
      _id: 'temp_' + Date.now(),
      content: plaintext,
      encrypted: false,
      sender: { _id: user._id, name: user.name, photos: user.photos || [] },
      createdAt: new Date().toISOString(),
      messageType: 'text',
      isAiReply: false,
    };
    setMessages(prev => [...prev, tempMsg]);
    setText('');

    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit('send_message', { matchId, content: plaintext, messageType: 'text', encrypted: false });
    } else {
      try {
        await api.post(`/chat/${matchId}`, { content: plaintext, messageType: 'text', encrypted: false });
      } catch {
        setMessages(prev => prev.filter(m => m._id !== tempMsg._id));
        toast.error('Failed to send message');
      }
    }
  }, [text, matchId, user]);

  const matched = matches.find(m => m._id === matchId);
  const other = matched?.users?.find(u => String(u._id) !== String(user?._id));

  if (error) {
    return (
      <div style={{ padding: 20, fontFamily: 'Arial', textAlign: 'center' }}>
        <p style={{ color: 'red' }}>Error: {error}</p>
        <button onClick={() => navigate('/matches')} style={{ marginTop: 12, padding: '8px 16px' }}>Back to Matches</button>
      </div>
    );
  }

  // Match list (no matchId)
  if (!matchId) {
    return (
      <div className="page" style={{ minHeight: '100vh', paddingBottom: 80 }}>
        {/* Header with back button */}
        <div className="romantic-header" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/matches')}
            style={{
              background: 'rgba(255,255,255,0.08)', borderRadius: 12,
              width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)'
            }}>
            <ArrowLeft size={18} color="rgba(255,255,255,0.7)" />
          </button>
          <div style={{ flex: 1 }}>
            <h1 style={{
              fontFamily: 'Outfit,sans-serif', fontSize: '1.4rem', fontWeight: 800,
              background: 'linear-gradient(135deg, #ff6b8a, #ec4899, #c084fc)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>Messages</h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem' }}>
              {matches.length > 0 ? `${matches.length} conversation${matches.length === 1 ? '' : 's'} 💬` : 'No messages yet'}
            </p>
          </div>
        </div>

        <div style={{ padding: '16px 16px 0', maxWidth: 500, margin: '0 auto' }}>
          {matches.map(m => (
            <MatchItem key={m._id} match={m} user={user}
              onClick={() => navigate('/chat/' + m._id)} />
          ))}
          {!ready && (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>💌</div>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontStyle: 'italic' }}>Loading conversations...</p>
            </div>
          )}
          {ready && matches.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>💬</div>
              <h3 style={{ color: '#fff', fontFamily: 'Outfit,sans-serif', fontWeight: 700, marginBottom: 8 }}>No messages yet</h3>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', marginBottom: 24 }}>Match with someone to start chatting!</p>
              <button onClick={() => navigate('/discover')} className="btn btn-primary">
                <Heart size={16} fill="white" /> Start Discovering
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Active chat
  return (
    <div style={{
      fontFamily: 'Inter,sans-serif', display: 'flex', flexDirection: 'column', height: '100vh',
      background: 'linear-gradient(180deg, #0f0018 0%, #1a0028 50%, #0f0018 100%)',
    }}>
      {/* Chat header */}
      <div style={{
        padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12,
        background: 'rgba(15,0,25,0.95)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(244,63,94,0.2)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
      }}>
        <button onClick={() => navigate('/chat')}
          style={{
            background: 'rgba(255,255,255,0.08)', borderRadius: 12,
            width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)'
          }}>
          <ArrowLeft size={18} color="rgba(255,255,255,0.7)" />
        </button>
        <b style={{ flex: 1, color: '#fff', fontFamily: 'Outfit,sans-serif', fontSize: '1.05rem' }}>{other?.name || 'Chat'}</b>
        <button onClick={() => navigate('/recommendations/' + matchId)}
          style={{
            border: 'none', borderRadius: 10, padding: '7px 14px', background: 'var(--gradient-primary)',
            color: '#fff', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            boxShadow: '0 4px 14px rgba(244,63,94,0.4)'
          }}>
          <Sparkles size={14} /> Dates
        </button>
      </div>

      {/* Messages area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px' }}>
        {messages.map(msg => (
          <MessageBubble key={msg._id} msg={msg} isOwn={String(msg.sender?._id || msg.sender) === String(user?._id)} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div style={{
        padding: '12px 16px', display: 'flex', gap: 8,
        background: 'rgba(15,0,25,0.95)', backdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(244,63,94,0.15)',
      }}>
        <input value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMsg()}
          placeholder='Type a message...'
          style={{
            flex: 1, borderRadius: 20, border: '1px solid rgba(244,63,94,0.2)',
            padding: '10px 18px', fontSize: 15, outline: 'none',
            background: 'rgba(255,255,255,0.06)', color: '#fff',
            fontFamily: 'Inter,sans-serif',
          }}
        />
        <button onClick={sendMsg}
          style={{
            borderRadius: 20, border: 'none', padding: '10px 22px', cursor: 'pointer',
            background: 'linear-gradient(135deg, #f43f5e, #ec4899)', color: '#fff',
            fontWeight: 600, fontSize: '0.9rem',
            boxShadow: '0 4px 14px rgba(244,63,94,0.4)',
          }}>Send</button>
      </div>
    </div>
  );
}