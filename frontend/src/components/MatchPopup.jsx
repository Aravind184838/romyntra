import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Heart, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const HEART_EMOJIS = ['❤️', '💕', '💗', '💖', '💝', '🌹', '💞', '💓', '💘'];

const confettiItems = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  emoji: HEART_EMOJIS[i % HEART_EMOJIS.length],
  left: Math.random() * 100,
  delay: Math.random() * 1.2,
  duration: Math.random() * 2 + 2,
  size: Math.random() * 1.2 + 0.7,
  drift: (Math.random() - 0.5) * 60,
}));

const MATCH_MESSAGES = [
  "Two hearts finally found each other 💫",
  "The stars aligned just for you both 🌟",
  "Love is in the air tonight 🌹",
  "Your story begins now ✨",
  "A beautiful connection awaits you 💕",
];

export default function MatchPopup({ match, onClose }) {
  const navigate = useNavigate();
  const [msg] = useState(MATCH_MESSAGES[Math.floor(Math.random() * MATCH_MESSAGES.length)]);

  useEffect(() => {
    const t = setTimeout(onClose, 10000);
    return () => clearTimeout(t);
  }, [onClose]);

  if (!match) return null;
  const { user1, user2, matchId } = match;

  const avatar = (u) =>
    u?.photos?.[0]?.url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(u?.name || '?')}&background=f43f5e&color=fff&size=200`;

  return (
    <AnimatePresence>
      <motion.div
        className="match-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 200, overflow: 'hidden' }}
      >
        {/* Romantic background glow */}
        <div className="match-popup-bg" />

        {/* Additional ambient rings */}
        {[1, 2, 3].map(i => (
          <motion.div
            key={i}
            initial={{ scale: 0, opacity: 0.6 }}
            animate={{ scale: 3 + i, opacity: 0 }}
            transition={{ duration: 2.5, delay: i * 0.3, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              width: 200, height: 200,
              borderRadius: '50%',
              border: '2px solid rgba(244,63,94,0.4)',
              top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
          />
        ))}

        {/* Falling heart confetti */}
        {confettiItems.map(c => (
          <motion.div
            key={c.id}
            initial={{ y: -40, x: `calc(${c.left}vw)`, opacity: 1, rotate: 0 }}
            animate={{ y: '110vh', x: `calc(${c.left}vw + ${c.drift}px)`, opacity: [1, 1, 0], rotate: 360 }}
            transition={{ duration: c.duration, delay: c.delay, ease: 'linear' }}
            style={{
              position: 'fixed', top: 0,
              fontSize: `${c.size}rem`,
              pointerEvents: 'none', zIndex: 300,
              filter: 'drop-shadow(0 0 4px rgba(244,63,94,0.5))',
            }}
          >
            {c.emoji}
          </motion.div>
        ))}

        {/* Main card */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0, y: 60 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.5, opacity: 0, y: 60 }}
          transition={{ type: 'spring', stiffness: 240, damping: 22, delay: 0.1 }}
          onClick={e => e.stopPropagation()}
          style={{
            textAlign: 'center', maxWidth: 380, width: '100%',
            padding: '40px 28px', zIndex: 301, position: 'relative',
            background: 'rgba(15, 0, 25, 0.85)',
            backdropFilter: 'blur(30px)',
            border: '1px solid rgba(244,63,94,0.3)',
            borderRadius: 32,
            boxShadow: '0 0 80px rgba(244,63,94,0.25), 0 0 160px rgba(168,85,247,0.15), inset 0 1px 0 rgba(255,255,255,0.08)',
          }}
        >
          {/* Top sparkle label */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'linear-gradient(135deg, rgba(244,63,94,0.2), rgba(168,85,247,0.2))',
              border: '1px solid rgba(244,63,94,0.3)',
              borderRadius: 999, padding: '5px 14px',
              fontSize: '0.75rem', fontWeight: 600,
              color: 'rgba(255,200,210,0.9)',
              letterSpacing: '1.5px', textTransform: 'uppercase',
              marginBottom: 24,
            }}
          >
            <Sparkles size={12} /> It&apos;s a Match!
          </motion.div>

          {/* Avatars */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 28, gap: 0 }}>
            <motion.div
              initial={{ x: -80, opacity: 0, rotate: -15 }}
              animate={{ x: 0, opacity: 1, rotate: 0 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 18 }}
              style={{ position: 'relative', zIndex: 2 }}
            >
              <img src={avatar(user1)} alt=""
                style={{
                  width: 105, height: 105, borderRadius: '50%', objectFit: 'cover',
                  border: '4px solid rgba(244,63,94,0.8)',
                  boxShadow: '0 8px 40px rgba(244,63,94,0.6), 0 0 0 2px rgba(244,63,94,0.2)',
                }}
              />
            </motion.div>

            {/* Pulsing heart */}
            <motion.div
              animate={{ scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              style={{
                zIndex: 3, fontSize: 34, margin: '0 -10px',
                filter: 'drop-shadow(0 0 16px rgba(244,63,94,1))',
              }}
            >💘</motion.div>

            <motion.div
              initial={{ x: 80, opacity: 0, rotate: 15 }}
              animate={{ x: 0, opacity: 1, rotate: 0 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 18 }}
              style={{ position: 'relative', zIndex: 2 }}
            >
              <img src={avatar(user2)} alt=""
                style={{
                  width: 105, height: 105, borderRadius: '50%', objectFit: 'cover',
                  border: '4px solid rgba(168,85,247,0.8)',
                  boxShadow: '0 8px 40px rgba(168,85,247,0.6), 0 0 0 2px rgba(168,85,247,0.2)',
                }}
              />
            </motion.div>
          </div>

          {/* Names & message */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <h1 style={{
              fontFamily: 'Outfit, sans-serif', fontSize: '2.1rem', fontWeight: 900,
              background: 'linear-gradient(135deg, #fff 0%, #fda4af 50%, #c084fc 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              marginBottom: 10, lineHeight: 1.1,
            }}>
              You & {user2?.name?.split(' ')[0]}
            </h1>
            <p style={{
              color: 'rgba(255,200,220,0.7)', fontSize: '0.9rem',
              marginBottom: 30, fontStyle: 'italic', lineHeight: 1.6,
            }}>
              {msg}
            </p>
          </motion.div>

          {/* Divider */}
          <div style={{
            height: 1, marginBottom: 24,
            background: 'linear-gradient(90deg, transparent, rgba(244,63,94,0.4), transparent)',
          }} />

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <button
              id="match-chat"
              onClick={() => { onClose(); navigate(`/chat/${matchId}`); }}
              className="btn btn-primary btn-lg"
              style={{
                boxShadow: '0 8px 32px rgba(244,63,94,0.5)',
                fontSize: '1rem', letterSpacing: '0.3px',
              }}
            >
              <MessageCircle size={20} /> Send a Message 💬
            </button>
            <button
              id="match-keep-swiping"
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.07)',
                color: 'rgba(255,255,255,0.6)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 999, padding: '14px 32px',
                fontFamily: 'Outfit, sans-serif', fontWeight: 600,
                cursor: 'pointer', backdropFilter: 'blur(8px)',
                fontSize: '0.9rem', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: 8,
                transition: 'all 0.2s',
              }}
            >
              <Heart size={16} /> Keep Swiping
            </button>
          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
