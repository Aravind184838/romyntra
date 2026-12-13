import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Heart, Star, RotateCcw, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import SwipeCard from '../components/SwipeCard';
import MatchPopup from '../components/MatchPopup';
import FloatingHearts from '../components/FloatingHearts';

const INTERESTS = ['Hiking', 'Photography', 'Cooking', 'Travel', 'Music', 'Art', 'Reading', 'Gaming',
  'Yoga', 'Dancing', 'Fitness', 'Movies', 'Coffee', 'Wine', 'Pets', 'Foodie', 'Tech', 'Fashion'];

export default function DiscoverPage() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [swiping, setSwiping] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ minAge: '', maxAge: '', interests: [], location: '' });
  const [likeFlash, setLikeFlash] = useState(null); // 'like' | 'pass' | 'super'

  const buildQuery = () => {
    const params = new URLSearchParams();
    if (filters.minAge) params.set('minAge', filters.minAge);
    if (filters.maxAge) params.set('maxAge', filters.maxAge);
    if (filters.interests.length) params.set('interests', filters.interests.join(','));
    if (filters.location) params.set('location', filters.location);
    return params.toString();
  };

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildQuery();
      const { data } = await api.get(`/users/discover${qs ? `?${qs}` : ''}`);
      setProfiles(data.users || []);
    } catch {
      toast.error('Could not load profiles');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadProfiles(); }, [loadProfiles]);

  const toggleInterest = (it) => setFilters(p => ({
    ...p,
    interests: p.interests.includes(it) ? p.interests.filter(x => x !== it) : [...p.interests, it],
  }));

  const resetFilters = () => {
    setFilters({ minAge: '', maxAge: '', interests: [], location: '' });
    setCurrentIdx(0);
  };

  const handleSwipe = useCallback(async (action) => {
    if (swiping) return;
    const profile = profiles[currentIdx];
    if (!profile) return;
    setSwiping(true);
    setLikeFlash(action);
    setTimeout(() => setLikeFlash(null), 600);
    try {
      const { data } = await api.post(`/swipe/${action}`, { targetId: profile._id });
      if (data.match) {
        setMatch({ matchId: data.match._id, user1: user, user2: profile });
      }
      setCurrentIdx(i => i + 1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTimeout(() => setSwiping(false), 400);
    }
  }, [profiles, currentIdx, swiping, user]);

  const visibleProfiles = profiles.slice(currentIdx, currentIdx + 3);
  const done = !loading && currentIdx >= profiles.length;
  const remaining = profiles.length - currentIdx;

  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <FloatingHearts />

      {/* Like/Pass flash overlay */}
      <AnimatePresence>
        {likeFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 50, pointerEvents: 'none',
              background: likeFlash === 'like'
                ? 'radial-gradient(ellipse at center, rgba(244,63,94,0.15) 0%, transparent 70%)'
                : likeFlash === 'super'
                  ? 'radial-gradient(ellipse at center, rgba(96,165,250,0.15) 0%, transparent 70%)'
                  : 'radial-gradient(ellipse at center, rgba(100,100,100,0.1) 0%, transparent 70%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Romantic Header */}
      <div className="romantic-header" style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            {/* Personalized greeting with username */}
            <p style={{
              color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem', fontWeight: 500,
              marginBottom: 2, letterSpacing: '0.5px',
            }}>
              Welcome back ✨
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{ fontSize: 22 }}
              >💘</motion.span>
              <h1 style={{
                fontFamily: 'Outfit, sans-serif', fontSize: '1.6rem', fontWeight: 800,
                background: 'linear-gradient(135deg, #ff6b8a, #ec4899, #c084fc)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>
                Hey, {user?.name?.split(' ')[0] || 'Romyntra'}
              </h1>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem', marginTop: 2 }}>
              {loading ? '✨ Finding your soulmate...' : done
                ? '🌹 All caught up for today!'
                : `💫 ${remaining} romantic ${remaining === 1 ? 'soul' : 'souls'} near you`}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Filter button */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowFilters(p => !p)}
              style={{
                background: showFilters
                  ? 'linear-gradient(135deg, rgba(244,63,94,0.3), rgba(168,85,247,0.3))'
                  : 'rgba(255,255,255,0.06)',
                border: `1px solid ${showFilters ? 'rgba(244,63,94,0.5)' : 'rgba(255,255,255,0.1)'}`,
                borderRadius: 12, width: 40, height: 40,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', backdropFilter: 'blur(12px)',
              }}
            >
              <SlidersHorizontal size={17} color={showFilters ? '#fb7185' : 'rgba(255,255,255,0.5)'} />
            </motion.button>
          </div>
        </div>

        {/* Romantic tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{
            marginTop: 8,
            fontSize: '0.72rem',
            color: 'rgba(244,63,94,0.6)',
            fontStyle: 'italic',
            letterSpacing: '0.5px',
          }}
        >
          &ldquo;Every love story is beautiful, but yours will be my favourite&rdquo; 🌹
        </motion.p>
      </div>

      {/* Filter panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', zIndex: 9, position: 'relative' }}
          >
            <div style={{
              margin: '0 16px',
              background: 'rgba(30,0,40,0.9)',
              backdropFilter: 'blur(20px)',
              borderRadius: 20,
              padding: 20,
              border: '1px solid rgba(244,63,94,0.2)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
              marginBottom: 12,
            }}>
              <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 10 }}>
                🎯 Age Range
              </p>
              <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                {['minAge', 'maxAge'].map((key, i) => (
                  <input key={key} type="number" placeholder={i === 0 ? 'Min age' : 'Max age'} min={18} max={99}
                    value={filters[key]} onChange={e => setFilters(p => ({ ...p, [key]: e.target.value }))}
                    style={{
                      flex: 1, padding: '10px 12px', borderRadius: 12,
                      border: '1.5px solid rgba(244,63,94,0.2)',
                      background: 'rgba(255,255,255,0.06)', color: '#fff',
                      fontSize: '0.85rem', outline: 'none',
                    }}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 10 }}>
                📍 Location
              </p>
              <input type="text" placeholder="City..."
                value={filters.location} onChange={e => setFilters(p => ({ ...p, location: e.target.value }))}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 12,
                  border: '1.5px solid rgba(244,63,94,0.2)',
                  background: 'rgba(255,255,255,0.06)', color: '#fff',
                  fontSize: '0.85rem', outline: 'none', marginBottom: 14, boxSizing: 'border-box',
                }}
              />
              <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: 10 }}>
                💫 Interests
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                {INTERESTS.map(it => (
                  <button key={it} onClick={() => toggleInterest(it)}
                    style={{
                      padding: '5px 12px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 500,
                      cursor: 'pointer', border: '1.5px solid',
                      borderColor: filters.interests.includes(it) ? 'transparent' : 'rgba(244,63,94,0.25)',
                      background: filters.interests.includes(it) ? 'var(--gradient-primary)' : 'rgba(244,63,94,0.06)',
                      color: filters.interests.includes(it) ? '#fff' : 'rgba(255,255,255,0.6)',
                      transition: 'all 0.2s',
                    }}>{it}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => { resetFilters(); setShowFilters(false); }}
                  style={{
                    flex: 1, padding: '11px', borderRadius: 12,
                    border: '1.5px solid rgba(255,255,255,0.15)',
                    background: 'rgba(255,255,255,0.05)', fontWeight: 600,
                    color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: '0.85rem',
                  }}>Reset</button>
                <button onClick={() => { setCurrentIdx(0); setShowFilters(false); }}
                  className="btn btn-primary" style={{ flex: 1, fontSize: '0.85rem' }}>
                  Apply ✨
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card stack */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 24px 0', position: 'relative', zIndex: 5 }}>
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', paddingTop: 80 }}
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ fontSize: 56 }}
            >💘</motion.div>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontStyle: 'italic' }}>
              Finding your perfect match...
            </p>
          </motion.div>
        ) : done ? (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', paddingTop: 60 }}
          >
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ fontSize: 80, marginBottom: 20 }}
            >🌹</motion.div>
            <h2 style={{
              fontFamily: 'Outfit, sans-serif', fontSize: '1.6rem', fontWeight: 800,
              color: '#fff', marginBottom: 8,
            }}>You&apos;ve seen everyone!</h2>
            <p style={{ color: 'rgba(255,255,255,0.45)', marginBottom: 28, fontStyle: 'italic' }}>
              &ldquo;Love will find you when you least expect it&rdquo;
            </p>
            <button onClick={() => { setCurrentIdx(0); loadProfiles(); }} className="btn btn-primary btn-lg">
              <RotateCcw size={16} /> See Them Again
            </button>
          </motion.div>
        ) : (
          <div className="swipe-stack">
            <AnimatePresence>
              {[...visibleProfiles].reverse().map((profile, reverseIdx) => {
                const stackIdx = visibleProfiles.length - 1 - reverseIdx;
                const isTop = stackIdx === 0;
                return (
                  <SwipeCard
                    key={profile._id}
                    profile={profile}
                    isTop={isTop}
                    onSwipe={handleSwipe}
                    style={{
                      scale: 1 - stackIdx * 0.04,
                      y: stackIdx * 12,
                      zIndex: visibleProfiles.length - stackIdx,
                    }}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Action buttons */}
      {!loading && !done && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, padding: '16px 24px 28px', position: 'relative', zIndex: 5 }}
        >
          {/* Pass */}
          <motion.button
            id="btn-pass"
            className="btn-icon pass lg"
            onClick={() => handleSwipe('pass')}
            disabled={swiping}
            whileTap={{ scale: 0.88, rotate: -10 }}
            whileHover={{ scale: 1.1 }}
            style={{ boxShadow: '0 4px 20px rgba(0,0,0,0.3)' }}
          >
            <X size={26} />
          </motion.button>

          {/* Superlike */}
          <motion.button
            id="btn-superlike"
            className="btn-icon super"
            onClick={() => handleSwipe('superlike')}
            disabled={swiping}
            whileTap={{ scale: 0.88, rotate: 10 }}
            whileHover={{ scale: 1.1 }}
          >
            <Star size={22} />
          </motion.button>

          {/* Like — main hero button */}
          <motion.button
            id="btn-like"
            className="btn-icon like xl"
            onClick={() => handleSwipe('like')}
            disabled={swiping}
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.12 }}
            style={{ boxShadow: '0 8px 32px rgba(244,63,94,0.6), 0 0 60px rgba(244,63,94,0.2)' }}
          >
            <Heart size={32} fill="white" />
          </motion.button>
        </motion.div>
      )}

      <Navbar />

      {/* Match popup */}
      <AnimatePresence>
        {match && <MatchPopup match={match} onClose={() => setMatch(null)} />}
      </AnimatePresence>
    </div>
  );
}
