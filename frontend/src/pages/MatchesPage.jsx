import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Sparkles, Heart, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import FloatingHearts from '../components/FloatingHearts';

const ROMANTIC_QUOTES = [
  '"The best love is the one that makes you a better person"',
  '"You are my today and all of my tomorrows"',
  '"In you, I found my home"',
  '"Every heartbeat speaks your name"',
];

export default function MatchesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quote] = useState(ROMANTIC_QUOTES[Math.floor(Math.random() * ROMANTIC_QUOTES.length)]);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/matches');
        setMatches(data.matches || []);
      } catch { toast.error('Could not load matches'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const avatar = (u) =>
    u?.photos?.[0]?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(u?.name || '?')}&background=f43f5e&color=fff&size=200`;

  return (
    <div className="page" style={{ position: 'relative' }}>
      <FloatingHearts />

      {/* Romantic Header */}
      <div className="romantic-header" style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <motion.span
            animate={{ scale: [1, 1.25, 1], rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            style={{ fontSize: 26 }}
          >💕</motion.span>
          <div>
            <h1 style={{
              fontFamily: 'Outfit, sans-serif', fontSize: '1.5rem', fontWeight: 800,
              background: 'linear-gradient(135deg, #ff6b8a, #ec4899, #c084fc)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              Your Matches
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem' }}>
              {matches.length > 0
                ? `${matches.length} ${matches.length === 1 ? 'heart' : 'hearts'} beating for you 💓`
                : 'Start swiping to find your match'}
            </p>
          </div>
        </div>

        {/* Romantic quote */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{
            fontSize: '0.72rem', color: 'rgba(244,63,94,0.6)',
            fontStyle: 'italic', letterSpacing: '0.3px',
          }}
        >
          {quote} 🌹
        </motion.p>
      </div>

      <div style={{ padding: '16px', maxWidth: 500, margin: '0 auto', position: 'relative', zIndex: 5 }}>
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 60, gap: 16 }}
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ fontSize: 56 }}
            >💘</motion.div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontStyle: 'italic' }}>
              Finding your matches...
            </p>
          </motion.div>
        ) : matches.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '60px 24px' }}
          >
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2.5, repeat: Infinity }}
              style={{ fontSize: 80, marginBottom: 20 }}
            >💫</motion.div>
            <h2 style={{
              fontFamily: 'Outfit, sans-serif', fontSize: '1.5rem', fontWeight: 800,
              color: '#fff', marginBottom: 10,
            }}>No matches yet</h2>
            <p style={{ color: 'rgba(255,255,255,0.4)', marginBottom: 28, fontStyle: 'italic', lineHeight: 1.6 }}>
              &ldquo;Your perfect match is one swipe away&rdquo;
            </p>
            <button onClick={() => navigate('/discover')} className="btn btn-primary btn-lg">
              <Heart size={18} fill="white" /> Start Swiping
            </button>
          </motion.div>
        ) : (
          <AnimatePresence>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 14 }}>
              {matches.map((m, i) => {
                const other = m.users?.find(u => u._id !== user?._id);
                const score = m.matchScore ? Math.round(m.matchScore) : null;

                return (
                  <motion.div
                    key={m._id}
                    initial={{ opacity: 0, scale: 0.85, y: 30 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ delay: i * 0.08, type: 'spring', stiffness: 200, damping: 20 }}
                    style={{
                      borderRadius: 22, overflow: 'hidden',
                      boxShadow: '0 8px 40px rgba(0,0,0,0.6), 0 0 30px rgba(244,63,94,0.1)',
                      cursor: 'pointer', position: 'relative',
                      border: '1px solid rgba(244,63,94,0.15)',
                    }}
                  >
                    {/* Photo */}
                    <div style={{ aspectRatio: '3/4', overflow: 'hidden', position: 'relative' }}>
                      <motion.img
                        src={avatar(other)}
                        alt={other?.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        whileHover={{ scale: 1.07 }}
                        transition={{ duration: 0.4 }}
                      />

                      {/* Score badge */}
                      {score && (
                        <div style={{
                          position: 'absolute', top: 10, right: 10,
                          background: 'var(--gradient-primary)',
                          borderRadius: 999, padding: '3px 8px',
                          fontSize: '0.65rem', fontWeight: 700, color: '#fff',
                          boxShadow: '0 2px 10px rgba(244,63,94,0.5)',
                          display: 'flex', alignItems: 'center', gap: 3,
                        }}>
                          <Star size={9} fill="white" /> {score}%
                        </div>
                      )}
                    </div>

                    {/* Info overlay */}
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      background: 'linear-gradient(transparent, rgba(20,0,30,0.97))',
                      padding: '36px 12px 12px',
                    }}>
                      {/* Name */}
                      <p style={{
                        color: '#fff', fontFamily: 'Outfit, sans-serif',
                        fontWeight: 700, fontSize: '1rem', marginBottom: 2,
                      }}>
                        {other?.name?.split(' ')[0] || 'Unknown'}
                      </p>
                      {m.recommendations?.restaurants?.length > 0 && (
                        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.62rem', marginBottom: 8 }}>
                          🍽️ {m.recommendations.restaurants[0]?.name}
                        </p>
                      )}

                      {/* Action buttons */}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <motion.button
                          id={`match-chat-${m._id}`}
                          onClick={() => navigate(`/chat/${m._id}`)}
                          whileTap={{ scale: 0.94 }}
                          style={{
                            flex: 1, background: 'var(--gradient-primary)', border: 'none', borderRadius: 10,
                            color: '#fff', padding: '8px 0', fontSize: '0.72rem', fontWeight: 700,
                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            gap: 4, boxShadow: '0 4px 14px rgba(244,63,94,0.4)',
                          }}
                        >
                          <MessageCircle size={12} /> Chat
                        </motion.button>
                        <motion.button
                          id={`match-recs-${m._id}`}
                          onClick={() => navigate(`/recommendations/${m._id}`)}
                          whileTap={{ scale: 0.94 }}
                          style={{
                            flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
                            borderRadius: 10, color: '#fff', padding: '8px 0', fontSize: '0.72rem', fontWeight: 700,
                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            gap: 4, backdropFilter: 'blur(8px)',
                          }}
                        >
                          <Sparkles size={12} /> Dates
                        </motion.button>
                      </div>
                    </div>

                    {/* New match heart sparkle */}
                    {i === 0 && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.5, type: 'spring' }}
                        style={{
                          position: 'absolute', top: 10, left: 10,
                          background: 'rgba(244,63,94,0.9)',
                          borderRadius: 999, padding: '3px 8px',
                          fontSize: '0.6rem', fontWeight: 700, color: '#fff',
                          boxShadow: '0 0 14px rgba(244,63,94,0.6)',
                        }}
                      >
                        ✨ New
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>

      <Navbar matchCount={matches.length} />
    </div>
  );
}
