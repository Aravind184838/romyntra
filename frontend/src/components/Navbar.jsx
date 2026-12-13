import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, Heart, MessageCircle, User } from 'lucide-react';

const ITEMS = [
  { path: '/discover', icon: Compass,       label: 'Discover', emoji: '🔍' },
  { path: '/matches',  icon: Heart,         label: 'Matches',  emoji: '💕' },
  { path: '/chat',     icon: MessageCircle, label: 'Chat',     emoji: '💬' },
  { path: '/profile',  icon: User,          label: 'Profile',  emoji: '✨' },
];

export default function Navbar({ matchCount = 0, messageCount = 0 }) {
  const navigate     = useNavigate();
  const { pathname } = useLocation();

  const badges = { '/matches': matchCount, '/chat': messageCount };

  return (
    <nav className="bottom-nav">
      {ITEMS.map(({ path, icon: Icon, label }) => {
        const active = pathname.startsWith(path);
        const badge  = badges[path] || 0;

        return (
          <motion.button
            key={path}
            id={`nav-${label.toLowerCase()}`}
            className={`nav-item${active ? ' active' : ''}`}
            onClick={() => navigate(path)}
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.05 }}
          >
            <div style={{ position: 'relative', zIndex: 1 }}>
              {/* Active glow pill */}
              <AnimatePresence>
                {active && (
                  <motion.div
                    layoutId="nav-pill"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    style={{
                      position: 'absolute',
                      inset: -10,
                      borderRadius: 14,
                      background: 'linear-gradient(135deg, rgba(244,63,94,0.2), rgba(168,85,247,0.2))',
                      boxShadow: '0 0 20px rgba(244,63,94,0.25)',
                    }}
                  />
                )}
              </AnimatePresence>

              <Icon
                size={22}
                strokeWidth={active ? 2.5 : 1.8}
                style={{
                  position: 'relative',
                  zIndex: 1,
                  fill: active ? 'rgba(244,63,94,0.2)' : 'none',
                }}
              />

              {/* Badge */}
              <AnimatePresence>
                {badge > 0 && (
                  <motion.span
                    className="nav-badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                  >
                    {badge > 9 ? '9+' : badge}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <span style={{
              fontSize: '0.68rem',
              fontWeight: active ? 700 : 400,
              letterSpacing: active ? '0.3px' : '0',
              marginTop: 2,
            }}>
              {label}
            </span>
          </motion.button>
        );
      })}
    </nav>
  );
}
