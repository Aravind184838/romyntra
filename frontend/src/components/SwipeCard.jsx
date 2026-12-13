import { useState } from 'react';
import { motion, useMotionValue, useTransform, useAnimation } from 'framer-motion';
import { MapPin, Info } from 'lucide-react';

export default function SwipeCard({ profile, onSwipe, isTop, style }) {
  const [showInfo, setShowInfo] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const controls = useAnimation();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-28, 28]);
  const likeOp = useTransform(x, [20, 100], [0, 1]);
  const nopeOp = useTransform(x, [-20, -100], [0, 1]);
  const superOp = useTransform(y, [-100, -30], [1, 0]);

  if (!profile) return null;

  const photos = profile.photos?.length
    ? profile.photos
    : [{ url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&q=80' }];

  const handleDragEnd = async (_, info) => {
    const { offset, velocity } = info;
    const swipeX = Math.abs(offset.x) > 120 || Math.abs(velocity.x) > 500;
    const swipeU = offset.y < -120 || velocity.y < -500;

    if (swipeU && isTop) {
      await controls.start({ y: -window.innerHeight, opacity: 0, transition: { duration: 0.35 } });
      onSwipe('superlike');
    } else if (swipeX && offset.x > 0 && isTop) {
      await controls.start({ x: window.innerWidth + 200, rotate: 30, opacity: 0, transition: { duration: 0.35 } });
      onSwipe('like');
    } else if (swipeX && offset.x < 0 && isTop) {
      await controls.start({ x: -window.innerWidth - 200, rotate: -30, opacity: 0, transition: { duration: 0.35 } });
      onSwipe('pass');
    } else {
      controls.start({ x: 0, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 300, damping: 25 } });
    }
  };

  const age = profile.dob
    ? Math.floor((Date.now() - new Date(profile.dob)) / (365.25 * 24 * 60 * 60 * 1000))
    : profile.age || '?';

  return (
    <motion.div
      className="swipe-card"
      style={{ ...style, x, y, rotate, cursor: isTop ? 'grab' : 'default' }}
      animate={controls}
      drag={isTop}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
    >
      {/* Photo */}
      <img
        src={photos[photoIdx]?.url || photos[photoIdx]}
        alt={profile.name}
        className="swipe-card-img"
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
        style={{ transition: 'opacity 0.3s' }}
        onError={(e) => {
          if (!e.target.dataset.fallback) {
            e.target.dataset.fallback = '1';
            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&size=600&background=1a1a2e&color=f43f5e&bold=true&format=png`;
          }
        }}
      />

      {/* Romantic gradient overlay */}
      <div className="swipe-card-overlay" />

      {/* Subtle rose vignette at top */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 120,
        background: 'linear-gradient(180deg, rgba(80,0,30,0.25) 0%, transparent 100%)',
        pointerEvents: 'none',
      }} />

      {/* Photo progress dots */}
      {photos.length > 1 && (
        <div style={{
          position: 'absolute', top: 14, left: 0, right: 0,
          display: 'flex', gap: 5, justifyContent: 'center', padding: '0 16px',
          zIndex: 10,
        }}>
          {photos.map((_, i) => (
            <button key={i} onClick={() => setPhotoIdx(i)}
              style={{
                flex: 1, height: 3.5, borderRadius: 2, border: 'none', cursor: 'pointer',
                background: i === photoIdx
                  ? 'rgba(255,255,255,0.95)'
                  : 'rgba(255,255,255,0.35)',
                boxShadow: i === photoIdx ? '0 0 8px rgba(255,255,255,0.6)' : 'none',
                transition: 'all 0.2s',
              }}
            />
          ))}
        </div>
      )}

      {/* Photo tap zones */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '40%', height: '100%', zIndex: 5 }}
        onClick={() => setPhotoIdx(p => Math.max(0, p - 1))} />
      <div style={{ position: 'absolute', top: 0, right: 0, width: '40%', height: '100%', zIndex: 5 }}
        onClick={() => setPhotoIdx(p => Math.min(photos.length - 1, p + 1))} />

      {/* Swipe indicators */}
      <motion.div className="swipe-indicator like" style={{ opacity: likeOp }}>
        LOVE 💚
      </motion.div>
      <motion.div className="swipe-indicator nope" style={{ opacity: nopeOp }}>
        NOPE 💔
      </motion.div>
      <motion.div className="swipe-indicator super" style={{ opacity: superOp }}>
        SUPER ⭐
      </motion.div>

      {/* Card info */}
      <div className="swipe-card-info" style={{ zIndex: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <h2 style={{
                fontSize: '1.6rem', fontWeight: 800,
                fontFamily: 'Outfit, sans-serif',
                textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              }}>
                {profile.name}, {age}
              </h2>
              {profile.isVerified && (
                <span style={{
                  background: 'var(--gradient-primary)',
                  borderRadius: 999, padding: '2px 8px',
                  fontSize: '0.65rem', fontWeight: 700, color: '#fff',
                }}>✓</span>
              )}
            </div>

            {profile.location?.city && (
              <p style={{
                display: 'flex', alignItems: 'center', gap: 5,
                opacity: 0.85, fontSize: '0.85rem',
                textShadow: '0 1px 4px rgba(0,0,0,0.5)',
              }}>
                <MapPin size={13} /> {profile.location.city}
              </p>
            )}
          </div>

          <motion.button
            onClick={() => setShowInfo(p => !p)}
            whileTap={{ scale: 0.9 }}
            style={{
              background: showInfo
                ? 'linear-gradient(135deg, rgba(244,63,94,0.6), rgba(168,85,247,0.6))'
                : 'rgba(255,255,255,0.15)',
              border: '1.5px solid rgba(255,255,255,0.3)',
              borderRadius: '50%',
              width: 38, height: 38,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', cursor: 'pointer', backdropFilter: 'blur(10px)',
              boxShadow: showInfo ? '0 0 20px rgba(244,63,94,0.4)' : 'none',
              transition: 'all 0.2s',
            }}
          >
            <Info size={17} />
          </motion.button>
        </div>

        {/* Bio & interests */}
        {showInfo && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ marginTop: 14 }}
          >
            {/* Divider */}
            <div style={{
              height: 1, marginBottom: 12,
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
            }} />

            {profile.bio && (
              <p style={{
                fontSize: '0.87rem', opacity: 0.88, marginBottom: 10,
                lineHeight: 1.55, fontStyle: 'italic',
                textShadow: '0 1px 4px rgba(0,0,0,0.5)',
              }}>
                &ldquo;{profile.bio}&rdquo;
              </p>
            )}

            {profile.interests?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {profile.interests.slice(0, 5).map(it => (
                  <span key={it} style={{
                    background: 'rgba(244,63,94,0.25)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(244,63,94,0.3)',
                    borderRadius: 20, padding: '3px 11px',
                    fontSize: '0.73rem', fontWeight: 500,
                    color: 'rgba(255,210,220,0.95)',
                  }}>
                    {it}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
