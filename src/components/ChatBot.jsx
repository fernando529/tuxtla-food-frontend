import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ─────────────────────────────────────────────────────────────
// ChatBot — Asistente IA para Tuxtla Food
// Uso: <ChatBot userName={userName} platillos={platillos} />
// ─────────────────────────────────────────────────────────────

const API_URL = 'http://localhost:8000/api/chat'; // 👈 Tu backend FastAPI

const ChatBot = ({ userName = 'Cliente', platillos = [] }) => {
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `¡Hola${userName ? ' ' + userName.split(' ')[0] : ''}! 👋 Soy **Chili 🌶️**, tu asistente de Tuxtla Food. ¿En qué te puedo ayudar? Puedo contarte sobre nuestro menú, precios, tiempos de entrega y más.`,
    },
  ]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const bottomRef               = useRef(null);
  const inputRef                = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 300);
  }, [open]);

  const buildMenuText = () =>
    platillos.map(p =>
      `- ${p.nombre} (${p.cat}): ${p.opciones.map(o => `${o.tam} $${o.precio}`).join(' / ')}`
    ).join('\n');

  const callBackend = async (msgs) => {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: msgs.map(m => ({ role: m.role, content: m.content })),
        menu: buildMenuText(),
      }),
    });
    const data = await response.json();
    return data.reply || 'No pude responder en este momento. 😅';
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const reply = await callBackend(newMessages);
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '¡Ups! Error de conexión. Intenta de nuevo. 🔌',
      }]);
    } finally {
      setLoading(false);
    }
  };

  const sendSugerencia = async (text) => {
    if (loading) return;
    const userMsg = { role: 'user', content: text };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput('');
    setLoading(true);
    try {
      const reply = await callBackend(newMsgs);
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error de conexión. 🔌' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const SUGERENCIAS = ['¿Qué tienen de tacos?', '¿Cuánto tarda el pedido?', '¿Tienen descuentos?', '¿Qué bebidas hay?'];

  const renderText = (text) => {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) =>
      i % 2 === 1 ? <strong key={i}>{part}</strong> : part
    );
  };

  return (
    <>
      {/* ── Botón flotante ── */}
      <motion.button
        onClick={() => setOpen(o => !o)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        style={CS.fab}
        aria-label="Abrir chat"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.span key="close"
              initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}
              style={{ fontSize: '1.3rem', lineHeight: 1 }}>✕</motion.span>
          ) : (
            <motion.span key="open"
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.18 }}
              style={{ fontSize: '1.4rem', lineHeight: 1 }}>🌶️</motion.span>
          )}
        </AnimatePresence>
        {!open && messages.length > 1 && (
          <span style={CS.fabBadge}>{messages.filter(m => m.role === 'assistant').length - 1}</span>
        )}
      </motion.button>

      {/* ── Ventana del chat ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            style={CS.window}
          >
            {/* Header */}
            <div style={CS.header}>
              <div style={CS.headerLeft}>
                <div style={CS.avatar}>🌶️</div>
                <div>
                  <p style={CS.headerName}>Chili</p>
                  <div style={CS.statusRow}>
                    <span style={CS.statusDot} />
                    <span style={CS.statusTxt}>En línea · Tuxtla Food</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} style={CS.closeBtn}>✕</button>
            </div>

            {/* Mensajes */}
            <div style={CS.body}>
              {messages.map((msg, i) => (
                <motion.div key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 }}
                  style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '10px' }}
                >
                  {msg.role === 'assistant' && (
                    <div style={CS.botAvatar}>🌶️</div>
                  )}
                  <div style={msg.role === 'user' ? CS.bubbleUser : CS.bubbleBot}>
                    <p style={CS.bubbleText}>{renderText(msg.content)}</p>
                  </div>
                </motion.div>
              ))}

              {/* Typing indicator */}
              {loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={CS.botAvatar}>🌶️</div>
                  <div style={{ ...CS.bubbleBot, padding: '12px 16px' }}>
                    <div style={CS.typingDots}>
                      {[0, 1, 2].map(n => (
                        <motion.span key={n} style={CS.dot}
                          animate={{ y: [0, -5, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: n * 0.15 }} />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Sugerencias (solo al inicio) */}
              {messages.length === 1 && (
                <div style={{ marginTop: '8px' }}>
                  <p style={CS.sugLabel}>Preguntas frecuentes:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {SUGERENCIAS.map((s, i) => (
                      <button key={i}
                        onClick={() => sendSugerencia(s)}
                        style={CS.chip}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div style={CS.footer}>
              <input
                ref={inputRef}
                style={CS.input}
                placeholder="Escribe tu pregunta…"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                disabled={loading}
              />
              <motion.button
                onClick={sendMessage}
                disabled={!input.trim() || loading}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{ ...CS.sendBtn, opacity: input.trim() && !loading ? 1 : 0.45 }}
              >
                ➤
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// ── Estilos ──────────────────────────────────────────────────
const CS = {
  fab: {
    position: 'fixed', bottom: '28px', right: '28px', zIndex: 9000,
    width: '58px', height: '58px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #FF3008, #ff6b3d)',
    border: 'none', cursor: 'pointer', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 6px 24px rgba(255,48,8,0.45)',
  },
  fabBadge: {
    position: 'absolute', top: '-4px', right: '-4px',
    background: '#25D366', color: 'white', borderRadius: '50%',
    width: '20px', height: '20px', fontSize: '0.65rem',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: '900', border: '2px solid white',
  },
  window: {
    position: 'fixed', bottom: '100px', right: '28px', zIndex: 8999,
    width: '340px', maxHeight: '520px',
    background: 'white', borderRadius: '22px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
    display: 'flex', flexDirection: 'column',
    overflow: 'hidden', fontFamily: "'Poppins', sans-serif",
  },
  header: {
    background: 'linear-gradient(135deg, #FF3008, #ff6b3d)',
    padding: '14px 16px', display: 'flex',
    justifyContent: 'space-between', alignItems: 'center',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '10px' },
  avatar: {
    width: '38px', height: '38px', borderRadius: '50%',
    background: 'rgba(255,255,255,0.25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '1.2rem', border: '2px solid rgba(255,255,255,0.5)',
  },
  headerName: { margin: 0, color: 'white', fontWeight: '800', fontSize: '0.95rem' },
  statusRow:  { display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' },
  statusDot:  { width: '7px', height: '7px', borderRadius: '50%', background: '#98ff98' },
  statusTxt:  { color: 'rgba(255,255,255,0.85)', fontSize: '0.62rem' },
  closeBtn:   { background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '50%', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: {
    flex: 1, overflowY: 'auto', padding: '14px 14px 6px',
    background: '#faf8f6',
    scrollbarWidth: 'thin', scrollbarColor: '#eee transparent',
  },
  botAvatar: {
    width: '28px', height: '28px', borderRadius: '50%',
    background: '#fff3e0', display: 'flex', alignItems: 'center',
    justifyContent: 'center', fontSize: '0.85rem', flexShrink: 0,
    alignSelf: 'flex-end', marginRight: '6px', border: '1.5px solid #ffd0c8',
  },
  bubbleBot: {
    background: 'white', borderRadius: '18px 18px 18px 4px',
    padding: '10px 14px', maxWidth: '78%',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    border: '1px solid #f0ece8',
  },
  bubbleUser: {
    background: 'linear-gradient(135deg, #FF3008, #ff6b3d)',
    borderRadius: '18px 18px 4px 18px',
    padding: '10px 14px', maxWidth: '78%',
    boxShadow: '0 2px 8px rgba(255,48,8,0.2)',
  },
  bubbleText: { margin: 0, fontSize: '0.82rem', lineHeight: '1.5', color: 'inherit', whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  typingDots: { display: 'flex', gap: '4px', alignItems: 'center', height: '16px' },
  dot: { width: '7px', height: '7px', borderRadius: '50%', background: '#FF3008', display: 'inline-block' },
  sugLabel: { fontSize: '0.65rem', color: '#bbb', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 6px' },
  chip: {
    background: 'white', border: '1.5px solid #ffe0d8', color: '#FF3008',
    padding: '5px 11px', borderRadius: '20px', fontSize: '0.72rem',
    cursor: 'pointer', fontWeight: '600', fontFamily: "'Poppins', sans-serif",
    transition: 'all 0.15s',
  },
  footer: {
    padding: '10px 12px', borderTop: '1px solid #f5f0ee',
    background: 'white', display: 'flex', gap: '8px', alignItems: 'center',
  },
  input: {
    flex: 1, padding: '10px 14px', borderRadius: '20px',
    border: '1.5px solid #f0ece8', outline: 'none',
    fontSize: '0.82rem', fontFamily: "'Poppins', sans-serif",
    background: '#faf8f6', color: '#333',
  },
  sendBtn: {
    width: '38px', height: '38px', borderRadius: '50%',
    background: 'linear-gradient(135deg, #FF3008, #ff6b3d)',
    border: 'none', color: 'white', cursor: 'pointer',
    fontSize: '0.9rem', display: 'flex', alignItems: 'center',
    justifyContent: 'center', flexShrink: 0,
    boxShadow: '0 3px 10px rgba(255,48,8,0.3)',
  },
};

export default ChatBot;