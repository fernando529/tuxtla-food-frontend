import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';

import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import 'leaflet-routing-machine';
import 'leaflet-control-geocoder/dist/Control.Geocoder.css';
import 'leaflet-control-geocoder';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

const MotoIcon = L.icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/713/713311.png',
  iconSize: [45, 45], iconAnchor: [22, 22],
});
const RestoIcon = L.icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/4287/4287715.png',
  iconSize: [40, 40], iconAnchor: [20, 40],
});

// ─────────────────────────────────────────────────
// MATRÍCULAS SECRETAS — generadas en tiempo de carga,
// nunca visibles en pantalla ni en la UI pública.
// Solo el administrador del sistema las conoce.
// ─────────────────────────────────────────────────
const _genMat = (prefix) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = prefix + '-';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  s += '-';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
};
// Matrículas generadas una sola vez en módulo (estables por sesión)
const MAT_ENCARGADO = _genMat('ENC');//
const MAT_INGENIERO = _genMat('ING');//

console.log('ENC:', MAT_ENCARGADO, 'ING:', MAT_INGENIERO);
// Para ver las matrículas en desarrollo, el administrador puede hacer:
//   console.log('ENC:', MAT_ENCARGADO, 'ING:', MAT_INGENIERO)
// desde la consola del navegador. NO se muestran en la UI.

const REPARTIDORES = [
  { id: 1, nombre: 'Carlos Méndez', foto: 'https://randomuser.me/api/portraits/men/32.jpg',   moto: 'Honda CB125 · Roja',    rating: 4.9, entregas: 312, estado: 'En camino' },
  { id: 2, nombre: 'Rodrigo Solis', foto: 'https://randomuser.me/api/portraits/men/44.jpg',   moto: 'Italika FT150 · Negra', rating: 4.8, entregas: 208, estado: 'Disponible' },
  { id: 3, nombre: 'Diana Torres',  foto: 'https://randomuser.me/api/portraits/women/65.jpg', moto: 'Vento Phantom · Azul',  rating: 5.0, entregas: 521, estado: 'Disponible' },
  { id: 4, nombre: 'Javier Ruiz',   foto: 'https://randomuser.me/api/portraits/men/71.jpg',   moto: 'Suzuki GS150 · Blanca', rating: 4.7, entregas: 189, estado: 'Descanso' },
];

const USUARIOS_DEMO = [
  { id: 1, nombre: 'Ana García',    email: 'ana@demo.com',    pedidos: 12, gasto: 1840, fecha: '2025-03-10' },
  { id: 2, nombre: 'Luis Pérez',    email: 'luis@demo.com',   pedidos: 8,  gasto: 1120, fecha: '2025-03-15' },
  { id: 3, nombre: 'María López',   email: 'maria@demo.com',  pedidos: 24, gasto: 3960, fecha: '2025-02-28' },
  { id: 4, nombre: 'Pedro Ruiz',    email: 'pedro@demo.com',  pedidos: 5,  gasto: 680,  fecha: '2025-04-01' },
  { id: 5, nombre: 'Sofía Morales', email: 'sofia@demo.com',  pedidos: 17, gasto: 2550, fecha: '2025-03-22' },
];

const LOGS_DEMO = [
  { ts: '2025-05-01 09:47:12', nivel: 'INFO',  msg: 'Pedido #0021 creado — $185 — Carlos Méndez asignado' },
  { ts: '2025-05-01 09:45:03', nivel: 'INFO',  msg: 'Usuario Ana García inició sesión' },
  { ts: '2025-05-01 09:30:55', nivel: 'WARN',  msg: 'Tiempo de entrega superó 25 min — pedido #0020' },
  { ts: '2025-05-01 09:15:22', nivel: 'INFO',  msg: 'Pedido #0020 entregado — calificación: 5⭐' },
  { ts: '2025-05-01 08:58:11', nivel: 'ERROR', msg: 'Fallo de conexión con API de pago — reintento exitoso' },
  { ts: '2025-05-01 08:44:00', nivel: 'INFO',  msg: 'Diana Torres marcó estado: Disponible' },
  { ts: '2025-05-01 08:30:00', nivel: 'INFO',  msg: 'Servidor iniciado correctamente — v2.4.1' },
];

const PEDIDOS_DEMO = [
  { id: 21, cliente: 'Ana García',    items: 'Cochito Horneado × 2', total: 185, estado: 'En camino',   repartidor: 'Carlos Méndez', hora: '09:47' },
  { id: 20, cliente: 'Luis Pérez',    items: 'Tacos al Pastor × 3',  total: 90,  estado: 'Entregado',  repartidor: 'Diana Torres',  hora: '08:55' },
  { id: 19, cliente: 'María López',   items: 'Mole Chiapaneco × 1',  total: 65,  estado: 'Preparando', repartidor: 'Rodrigo Solis', hora: '09:51' },
  { id: 18, cliente: 'Pedro Ruiz',    items: 'Enchiladas Suizas × 2',total: 145, estado: 'Entregado',  repartidor: 'Carlos Méndez', hora: '08:20' },
  { id: 17, cliente: 'Sofía Morales', items: 'Pizza de Pastor × 1',  total: 160, estado: 'En camino',   repartidor: 'Diana Torres',  hora: '09:38' },
];

const generarCodigo = () => String(Math.floor(100000 + Math.random() * 900000));
const abrirWhatsApp = (tel, msg) => window.open(`https://wa.me/52${tel}?text=${encodeURIComponent(msg)}`, '_blank');
const enviarCodigoWA = (tel, codigo, nombre) =>
  abrirWhatsApp(tel, `🛵 *Tuxtla Food* — ¡Hola ${nombre}!\n\nTu pedido está confirmado. Código de entrega:\n\n🔐 *${codigo}*\n\n¡Buen provecho! 🍽️`);
const enviarCalificacionWA = (tel, nombre) =>
  abrirWhatsApp(tel, `⭐ *Tuxtla Food* — ¡Hola ${nombre}!\n\nTu pedido fue entregado. Abre la app para calificar a tu repartidor. ¡Gracias! 🙌`);
const formatFecha = iso => new Date(iso).toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const formatHora = iso => new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });

// ─────────────────────────────────────────────────
// MatriculaModal — pantalla de acceso con matrícula
// ─────────────────────────────────────────────────
const MatriculaModal = ({ tipo, onSuccess, onCancel }) => {
  const [valor, setValor] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 100); }, []);

  const correcta = tipo === 'encargado' ? MAT_ENCARGADO : MAT_INGENIERO;

  const verificar = () => {
    if (valor.trim().toUpperCase() === correcta) {
      setError(false);
      onSuccess();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 600);
      setValor('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const esEncargado = tipo === 'encargado';
  const gradiente = esEncargado
    ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
    : 'linear-gradient(135deg, #0d0d1a 0%, #1a1a2e 100%)';
  const acento = esEncargado ? '#FFD166' : '#90CAF9';
  const iconoTipo = esEncargado ? '👨‍💼' : '⚙️';
  const labelTipo = esEncargado ? 'Panel Encargado' : 'Panel Ingeniero';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px',
      }}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0, y: 30 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        style={{
          background: gradiente,
          borderRadius: '24px',
          padding: '36px 32px',
          width: '100%', maxWidth: '380px',
          border: `1.5px solid ${acento}33`,
          boxShadow: `0 0 60px ${acento}22, 0 20px 60px rgba(0,0,0,0.5)`,
          textAlign: 'center',
          fontFamily: "'Poppins', sans-serif",
        }}
      >
        {/* Ícono + título */}
        <div style={{
          width: '64px', height: '64px', borderRadius: '50%',
          background: `${acento}18`, border: `2px solid ${acento}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.8rem', margin: '0 auto 16px',
        }}>
          {iconoTipo}
        </div>
        <h2 style={{ color: 'white', margin: '0 0 4px', fontSize: '1.15rem', fontWeight: '900' }}>
          Acceso Restringido
        </h2>
        <p style={{ color: `${acento}bb`, fontSize: '0.75rem', margin: '0 0 24px', letterSpacing: '0.5px' }}>
          {labelTipo.toUpperCase()}
        </p>

        {/* Campo matrícula */}
        <div style={{ marginBottom: '10px' }}>
          <label style={{ display: 'block', textAlign: 'left', fontSize: '0.68rem', color: '#aaa', marginBottom: '6px', letterSpacing: '1px', textTransform: 'uppercase' }}>
            Matrícula de acceso
          </label>
          <motion.input
            ref={inputRef}
            animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
            transition={{ duration: 0.5 }}
            type="password"
            placeholder="Ingresa tu matrícula"
            value={valor}
            onChange={e => { setValor(e.target.value.toUpperCase()); setError(false); }}
            onKeyDown={e => { if (e.key === 'Enter') verificar(); }}
            style={{
              width: '100%', padding: '13px 16px',
              borderRadius: '12px',
              border: error ? '2px solid #FF3008' : `2px solid ${acento}44`,
              background: 'rgba(255,255,255,0.06)',
              color: 'white', fontSize: '1rem',
              outline: 'none', boxSizing: 'border-box',
              fontFamily: "'Courier New', monospace",
              letterSpacing: '3px', textAlign: 'center',
              transition: 'border-color 0.2s',
            }}
          />
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              style={{ color: '#FF3008', fontSize: '0.72rem', margin: '8px 0 0', textAlign: 'left' }}
            >
              ⚠️ Matrícula incorrecta. Intenta de nuevo.
            </motion.p>
          )}
        </div>

        {/* Botones */}
        <button
          onClick={verificar}
          style={{
            width: '100%', padding: '13px',
            background: `linear-gradient(135deg, ${acento}, ${acento}bb)`,
            color: '#0d0d1a', border: 'none', borderRadius: '12px',
            fontWeight: '800', fontSize: '0.9rem', cursor: 'pointer',
            marginTop: '14px', letterSpacing: '0.5px',
            boxShadow: `0 4px 20px ${acento}44`,
          }}
        >
          Verificar acceso →
        </button>
        <button
          onClick={onCancel}
          style={{
            background: 'none', border: 'none', color: '#666',
            fontSize: '0.78rem', cursor: 'pointer', marginTop: '14px',
            width: '100%', padding: '6px',
          }}
        >
          Cancelar
        </button>

        {/* Nota discreta */}
        <p style={{ color: '#333', fontSize: '0.6rem', marginTop: '20px', lineHeight: 1.5 }}>
          Acceso exclusivo para personal autorizado.<br />
          Si no tienes tu matrícula, contacta al administrador.
        </p>
      </motion.div>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────
// StarRating
// ─────────────────────────────────────────────────
const StarRating = ({ value, onChange, size = 32 }) => (
  <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
    {[1, 2, 3, 4, 5].map(s => (
      <span key={s} onClick={() => onChange && onChange(s)}
        style={{ fontSize: size, cursor: onChange ? 'pointer' : 'default', color: s <= value ? '#FFB800' : '#e0e0e0', transition: 'color 0.15s', filter: s <= value ? 'drop-shadow(0 0 3px #FFB80066)' : 'none' }}>★</span>
    ))}
  </div>
);

// ─────────────────────────────────────────────────
// DeliveryTimer
// ─────────────────────────────────────────────────
const DeliveryTimer = ({ seconds }) => {
  const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  const st = seconds > 900
    ? { label: 'Preparando tu pedido', color: '#FFA500', step: 1 }
    : seconds > 0
      ? { label: 'Repartidor en camino', color: '#FF3008', step: 2 }
      : { label: '¡Pedido entregado!', color: '#28a745', step: 3 };
  return (
    <div style={S.timerOverlay}>
      <div style={S.stepperRow}>
        {[1, 2, 3].map((n, i) => (
          <React.Fragment key={n}>
            <div style={{ ...S.stepDot, background: st.step >= n ? (n === 3 ? '#28a745' : '#FF3008') : '#ddd' }} />
            {i < 2 && <div style={{ ...S.stepLine, background: st.step > n ? '#FF3008' : '#ddd' }} />}
          </React.Fragment>
        ))}
      </div>
      <h3 style={{ color: st.color, margin: '5px 0', fontSize: '0.95rem' }}>{st.label}</h3>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
        <span>Restante: <b>{fmt(seconds)}</b></span>
        <span>{st.step === 3 ? 'Finalizado' : 'En tiempo'}</span>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────
// RepartidorCard
// ─────────────────────────────────────────────────
const RepartidorCard = ({ repartidor, codigo, telefono }) => {
  const [sent, setSent] = useState(false);
  return (
    <motion.div initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 18 }} style={S.repartidorCard}>
      <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '14px' }}>
        <img src={repartidor.foto} alt={repartidor.nombre} style={S.avatar} />
        <div>
          <p style={{ margin: 0, fontSize: '0.58rem', color: '#bbb', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Tu repartidor</p>
          <b style={{ fontSize: '1rem', color: '#1a1a1a' }}>{repartidor.nombre}</b>
          <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#777' }}>🏍️ {repartidor.moto}</p>
          <div style={{ fontSize: '0.78rem', marginTop: '3px', display: 'flex', gap: '8px' }}>
            <span>⭐ {repartidor.rating}</span><span>🔥 {repartidor.entregas} entregas</span>
          </div>
        </div>
      </div>
      <div style={S.codigoEntrega}>
        <p style={{ margin: '0 0 8px 0', fontSize: '0.65rem', color: '#999', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>🔐 Código de entrega</p>
        <div style={S.numContainer}>
          {codigo.split('').map((n, i) => (<span key={i} style={S.numDigit}>{n}</span>))}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.6rem', color: '#aaa' }}>Dáselo al repartidor al llegar a tu puerta</p>
      </div>
      <button onClick={() => { enviarCodigoWA(telefono, codigo, repartidor.nombre.split(' ')[0]); setSent(true); }}
        style={{ ...S.btnWhatsapp, opacity: sent ? 0.75 : 1 }}>
        {sent ? '✅ Código enviado' : '📲 Reenviar por WhatsApp'}
      </button>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────
// CalificacionScreen
// ─────────────────────────────────────────────────
const TAGS = ['⚡ Rápido', '😊 Amable', '📦 Cuidadoso', '🎯 Puntual', '🔕 Sin problemas'];
const CalificacionScreen = ({ repartidor, onDone }) => {
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [comentario, setComentario] = useState('');
  const [done, setDone] = useState(false);
  const toggle = t => setTags(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t]);
  const submit = () => { setDone(true); setTimeout(() => onDone(stars), 1800); };
  if (done) return (
    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={S.ratingCard}>
      <div style={{ textAlign: 'center', padding: '50px 20px' }}>
        <div style={{ fontSize: '4rem' }}>🎉</div>
        <h2 style={{ color: '#FF3008', margin: '12px 0 8px' }}>¡Gracias por calificar!</h2>
        <p style={{ color: '#888', fontSize: '0.88rem' }}>Tu opinión ayuda a mejorar el servicio.</p>
      </div>
    </motion.div>
  );
  return (
    <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180 }} style={S.ratingCard}>
      <div style={S.ratingHeader}>
        <div style={{ fontSize: '2.4rem' }}>🛵✅</div>
        <h2 style={{ margin: '8px 0 4px', color: 'white', fontSize: '1.25rem', fontWeight: '900' }}>¡Pedido entregado!</h2>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.85)', fontSize: '0.82rem' }}>¿Cómo estuvo {repartidor.nombre.split(' ')[0]}?</p>
      </div>
      <div style={{ padding: '22px' }}>
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img src={repartidor.foto} alt={repartidor.nombre}
              style={{ width: '76px', height: '76px', borderRadius: '50%', border: '4px solid #FF3008', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', bottom: -3, right: -3, background: '#28a745', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', border: '2px solid white', color: 'white', fontWeight: 'bold' }}>✓</div>
          </div>
          <p style={{ margin: '8px 0 0', fontWeight: '800', fontSize: '0.95rem' }}>{repartidor.nombre}</p>
          <p style={{ margin: '1px 0 0', fontSize: '0.7rem', color: '#999' }}>{repartidor.moto}</p>
        </div>
        <p style={{ textAlign: 'center', fontSize: '0.72rem', color: '#aaa', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '1px' }}>Tu calificación</p>
        <StarRating value={stars} onChange={setStars} size={44} />
        {stars > 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ textAlign: 'center', margin: '8px 0 0', fontSize: '0.85rem', fontWeight: '700', color: stars >= 4 ? '#28a745' : stars >= 3 ? '#FFA500' : '#FF3008' }}>
            {['', 'Malo 😞', 'Mejorable 😕', 'Regular 😐', '¡Muy bien! 👍', '¡Excelente! 🏆'][stars]}
          </motion.p>
        )}
        <p style={{ fontSize: '0.72rem', color: '#aaa', marginTop: '18px', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.8px' }}>¿Qué destacas?</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginBottom: '16px' }}>
          {TAGS.map(t => (
            <button key={t} onClick={() => toggle(t)}
              style={{ ...S.tagBtn, background: tags.includes(t) ? '#FF3008' : '#f5f5f5', color: tags.includes(t) ? 'white' : '#555' }}>{t}</button>
          ))}
        </div>
        <p style={{ fontSize: '0.72rem', color: '#aaa', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Comentario (opcional)</p>
        <textarea style={S.textArea} rows={3} placeholder="¿Algo más que quieras compartir?"
          value={comentario} onChange={e => setComentario(e.target.value)} />
        <button onClick={submit} disabled={stars === 0}
          style={{ ...S.btnMain, opacity: stars > 0 ? 1 : 0.4, marginTop: '12px' }}>Enviar calificación ⭐</button>
        <button onClick={() => onDone(0)}
          style={{ background: 'none', border: 'none', color: '#bbb', fontSize: '0.78rem', cursor: 'pointer', marginTop: '10px', width: '100%' }}>Saltar por ahora</button>
      </div>
    </motion.div>
  );
};

// ─────────────────────────────────────────────────
// HistorialScreen
// ─────────────────────────────────────────────────
const HistorialScreen = ({ historial, onBack }) => {
  const [exp, setExp] = useState(null);
  return (
    <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 220, damping: 25 }} style={S.histContainer}>
      <div style={S.histHeader}>
        <button onClick={onBack} style={S.btnBack}>← Volver</button>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '900' }}>Mis Pedidos</h2>
        <span style={{ fontSize: '0.78rem', color: '#999' }}>{historial.length} pedido{historial.length !== 1 ? 's' : ''}</span>
      </div>
      {historial.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '70px 20px', color: '#ccc' }}>
          <div style={{ fontSize: '4rem', marginBottom: '12px' }}>🍽️</div>
          <p style={{ fontWeight: '700', color: '#bbb', margin: '0 0 6px' }}>Aún no tienes pedidos</p>
          <p style={{ fontSize: '0.8rem', margin: 0 }}>¡Haz tu primer pedido y aparecerá aquí!</p>
        </div>
      ) : (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[...historial].reverse().map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              style={{ ...S.histCard, border: exp === p.id ? '2px solid #FF3008' : '2px solid transparent' }}
              onClick={() => setExp(exp === p.id ? null : p.id)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '5px' }}>
                    <span style={S.pedidoBadge}>#{String(p.id).padStart(4, '0')}</span>
                    <span style={{ ...S.estadoBadge, background: '#e8f5e9', color: '#2e7d32' }}>✅ {p.estado}</span>
                  </div>
                  <p style={{ margin: '0 0 3px', fontWeight: '700', fontSize: '0.83rem', color: '#1a1a1a' }}>
                    {p.items.slice(0, 2).map(it => it.nombre).join(', ')}{p.items.length > 2 ? ` +${p.items.length - 2} más` : ''}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <span style={{ fontSize: '0.68rem', color: '#888' }}>📅 {formatFecha(p.fecha)}</span>
                    <span style={{ fontSize: '0.68rem', color: '#888' }}>🕐 {formatHora(p.fecha)}</span>
                    <span style={{ fontSize: '0.68rem', color: '#888' }}>🛵 {p.repartidor}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '10px' }}>
                  <p style={{ margin: '0 0 4px', fontWeight: '900', fontSize: '1rem', color: '#FF3008' }}>${p.total}</p>
                  {p.calificacion > 0 && <StarRating value={p.calificacion} size={13} />}
                  <span style={{ fontSize: '0.7rem', color: '#ccc' }}>{exp === p.id ? '▲' : '▼'}</span>
                </div>
              </div>
              <AnimatePresence>
                {exp === p.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                    <div style={{ marginTop: '14px', borderTop: '1px dashed #eee', paddingTop: '12px' }}>
                      <p style={{ fontSize: '0.68rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 8px' }}>Detalle del pedido</p>
                      {p.items.map((it, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '5px 0', borderBottom: '1px solid #f9f9f9' }}>
                          <span>{it.nombre} <span style={{ color: '#bbb' }}>({it.tam})</span> ×{it.cantidad}</span>
                          <span style={{ fontWeight: '700' }}>${it.precio * it.cantidad}</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontWeight: '900', fontSize: '0.88rem' }}>
                        <span>Total pagado</span><span style={{ color: '#FF3008' }}>${p.total}</span>
                      </div>
                      <div style={{ marginTop: '10px', background: '#f9f9f9', borderRadius: '10px', padding: '8px 12px', fontSize: '0.7rem', color: '#777' }}>
                        📍 {p.direccion} &nbsp;|&nbsp; 💳 {p.metodoPago}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// PANEL ENCARGADO
// ═══════════════════════════════════════════════════════════════════════
const PanelEncargado = ({ onLogout }) => {
  const [tab, setTab] = useState('pedidos');
  const [pedidos, setPedidos] = useState(PEDIDOS_DEMO);
  const [repartidores, setRepartidores] = useState(REPARTIDORES);
  const [filtro, setFiltro] = useState('Todos');

  const estadoColor = e => {
    if (e === 'En camino')   return { bg: '#fff3e0', color: '#e65100' };
    if (e === 'Entregado')   return { bg: '#e8f5e9', color: '#2e7d32' };
    if (e === 'Preparando')  return { bg: '#e3f2fd', color: '#1565c0' };
    return { bg: '#f5f5f5', color: '#555' };
  };
  const estadoRep = e => {
    if (e === 'En camino')   return { bg: '#fff3e0', color: '#e65100' };
    if (e === 'Disponible')  return { bg: '#e8f5e9', color: '#2e7d32' };
    if (e === 'Descanso')    return { bg: '#fce4ec', color: '#c62828' };
    return { bg: '#f5f5f5', color: '#555' };
  };

  const ventasHoy = pedidos.filter(p => p.estado === 'Entregado').reduce((a, p) => a + p.total, 0);
  const pedidosActivos = pedidos.filter(p => p.estado !== 'Entregado').length;
  const dispReps = repartidores.filter(r => r.estado === 'Disponible').length;
  const filtrados = filtro === 'Todos' ? pedidos : pedidos.filter(p => p.estado === filtro);

  const cambiarEstado = (id, nuevoEstado) => {
    setPedidos(prev => prev.map(p => p.id === id ? { ...p, estado: nuevoEstado } : p));
  };
  const cambiarEstadoRep = (id, nuevoEstado) => {
    setRepartidores(prev => prev.map(r => r.id === id ? { ...r, estado: nuevoEstado } : r));
  };

  return (
    <div style={{ fontFamily: "'Poppins',sans-serif", minHeight: '100vh', background: '#f5f6fa' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.4rem' }}>👨‍💼</span>
          <div>
            <span style={{ color: 'white', fontWeight: '800', fontSize: '1rem' }}>Panel Encargado</span>
            <span style={{ color: '#FF3008', fontWeight: '700', fontSize: '0.7rem', marginLeft: '8px' }}>Tuxtla Food</span>
          </div>
        </div>
        <button onClick={onLogout} style={{ background: 'rgba(255,48,8,0.2)', border: '1px solid rgba(255,48,8,0.4)', color: '#FF3008', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '700' }}>Cerrar sesión</button>
      </div>

      <div style={{ background: 'white', borderBottom: '2px solid #f0f0f0', display: 'flex', padding: '0 24px' }}>
        {[['pedidos', '📋 Pedidos en tiempo real'], ['repartidores', '🛵 Repartidores'], ['ventas', '📊 Ventas del día']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ background: 'none', border: 'none', padding: '14px 20px', cursor: 'pointer', fontWeight: tab === key ? '700' : '500', color: tab === key ? '#FF3008' : '#888', borderBottom: tab === key ? '3px solid #FF3008' : '3px solid transparent', fontSize: '0.85rem', transition: '0.2s' }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '24px' }}>
          {[
            { label: 'Ventas hoy', value: `$${ventasHoy}`, icon: '💰', color: '#28a745' },
            { label: 'Pedidos activos', value: pedidosActivos, icon: '🔥', color: '#FF3008' },
            { label: 'Repartidores libres', value: `${dispReps}/${repartidores.length}`, icon: '🛵', color: '#1565c0' },
          ].map((m, i) => (
            <div key={i} style={{ background: 'white', borderRadius: '14px', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', textAlign: 'center', borderTop: `4px solid ${m.color}` }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>{m.icon}</div>
              <p style={{ margin: 0, fontWeight: '900', fontSize: '1.3rem', color: m.color }}>{m.value}</p>
              <p style={{ margin: '4px 0 0', fontSize: '0.68rem', color: '#999' }}>{m.label}</p>
            </div>
          ))}
        </div>

        {tab === 'pedidos' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
              {['Todos', 'Preparando', 'En camino', 'Entregado'].map(f => (
                <button key={f} onClick={() => setFiltro(f)}
                  style={{ padding: '6px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer', fontWeight: '600', fontSize: '0.75rem', background: filtro === f ? '#FF3008' : '#f0f0f0', color: filtro === f ? 'white' : '#555', transition: '0.2s' }}>
                  {f}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {filtrados.map(p => {
                const ec = estadoColor(p.estado);
                return (
                  <div key={p.id} style={{ background: 'white', borderRadius: '14px', padding: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ background: '#fdeae8', color: '#FF3008', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: '900' }}>#{String(p.id).padStart(4, '0')}</span>
                        <span style={{ background: ec.bg, color: ec.color, padding: '2px 10px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: '700' }}>{p.estado}</span>
                        <span style={{ fontSize: '0.68rem', color: '#bbb' }}>🕐 {p.hora}</span>
                      </div>
                      <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '0.85rem' }}>{p.cliente}</p>
                      <p style={{ margin: '0 0 2px', fontSize: '0.75rem', color: '#777' }}>{p.items}</p>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: '#aaa' }}>🛵 {p.repartidor}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: '0 0 8px', fontWeight: '900', color: '#FF3008', fontSize: '1.1rem' }}>${p.total}</p>
                      {p.estado !== 'Entregado' && (
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          {p.estado === 'Preparando' && (
                            <button onClick={() => cambiarEstado(p.id, 'En camino')}
                              style={{ background: '#fff3e0', color: '#e65100', border: 'none', padding: '5px 10px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer' }}>
                              ➡ En camino
                            </button>
                          )}
                          {p.estado === 'En camino' && (
                            <button onClick={() => cambiarEstado(p.id, 'Entregado')}
                              style={{ background: '#e8f5e9', color: '#2e7d32', border: 'none', padding: '5px 10px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer' }}>
                              ✅ Entregar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {tab === 'repartidores' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: '14px' }}>
            {repartidores.map(r => {
              const er = estadoRep(r.estado);
              return (
                <div key={r.id} style={{ background: 'white', borderRadius: '16px', padding: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: `5px solid ${er.color}` }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
                    <img src={r.foto} alt={r.nombre} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #FF3008' }} />
                    <div>
                      <p style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem' }}>{r.nombre}</p>
                      <p style={{ margin: '2px 0', fontSize: '0.68rem', color: '#999' }}>🏍️ {r.moto}</p>
                      <div style={{ display: 'flex', gap: '6px', fontSize: '0.68rem' }}>
                        <span>⭐ {r.rating}</span><span>📦 {r.entregas}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ background: er.bg, color: er.color, padding: '3px 10px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: '700' }}>{r.estado}</span>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      {r.estado !== 'Disponible' && (
                        <button onClick={() => cambiarEstadoRep(r.id, 'Disponible')}
                          style={{ background: '#e8f5e9', color: '#2e7d32', border: 'none', padding: '4px 8px', borderRadius: '6px', fontSize: '0.62rem', cursor: 'pointer', fontWeight: '700' }}>
                          Liberar
                        </button>
                      )}
                      {r.estado !== 'Descanso' && (
                        <button onClick={() => cambiarEstadoRep(r.id, 'Descanso')}
                          style={{ background: '#fce4ec', color: '#c62828', border: 'none', padding: '4px 8px', borderRadius: '6px', fontSize: '0.62rem', cursor: 'pointer', fontWeight: '700' }}>
                          Descanso
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {tab === 'ventas' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ background: 'white', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', color: '#333' }}>📊 Historial de pedidos de hoy</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #FF3008' }}>
                    {['#', 'Cliente', 'Platillo', 'Total', 'Estado', 'Repartidor'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#FF3008', fontWeight: '700', fontSize: '0.72rem', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pedidos.map((p, i) => {
                    const ec = estadoColor(p.estado);
                    return (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f5f5f5', background: i % 2 === 0 ? 'white' : '#fafafa' }}>
                        <td style={{ padding: '8px 10px', fontWeight: '700', color: '#FF3008' }}>#{String(p.id).padStart(4, '0')}</td>
                        <td style={{ padding: '8px 10px' }}>{p.cliente}</td>
                        <td style={{ padding: '8px 10px', color: '#777' }}>{p.items}</td>
                        <td style={{ padding: '8px 10px', fontWeight: '700' }}>${p.total}</td>
                        <td style={{ padding: '8px 10px' }}>
                          <span style={{ background: ec.bg, color: ec.color, padding: '2px 8px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: '700' }}>{p.estado}</span>
                        </td>
                        <td style={{ padding: '8px 10px', color: '#777' }}>{p.repartidor}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid #FF3008', background: '#fff5f3' }}>
                    <td colSpan={3} style={{ padding: '10px', fontWeight: '700', color: '#FF3008' }}>TOTAL DEL DÍA</td>
                    <td style={{ padding: '10px', fontWeight: '900', color: '#FF3008', fontSize: '1rem' }}>
                      ${pedidos.reduce((a, p) => a + p.total, 0)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// PANEL INGENIERO / ADMIN
// ═══════════════════════════════════════════════════════════════════════
const PanelIngeniero = ({ onLogout }) => {
  const [tab, setTab] = useState('dashboard');
  const [config, setConfig] = useState({
    tiempoEntrega: 20,
    descuento: 65,
    cobertura: 'Tuxtla Gutiérrez',
    whatsappActivo: true,
    modoMantenimiento: false,
    version: '2.4.1',
    apiUrl: 'http://127.0.0.1:8000',
  });
  const [savedConfig, setSavedConfig] = useState(false);

  const guardarConfig = () => { setSavedConfig(true); setTimeout(() => setSavedConfig(false), 2500); };

  const logColor = nivel => {
    if (nivel === 'ERROR') return { bg: '#ffebee', color: '#c62828' };
    if (nivel === 'WARN')  return { bg: '#fff8e1', color: '#ef6c00' };
    return { bg: '#e8f5e9', color: '#2e7d32' };
  };

  return (
    <div style={{ fontFamily: "'Poppins',sans-serif", minHeight: '100vh', background: '#0f0f1a' }}>
      <div style={{ background: '#1a1a2e', borderBottom: '2px solid #FF3008', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.4rem' }}>⚙️</span>
          <div>
            <span style={{ color: 'white', fontWeight: '800', fontSize: '1rem' }}>Panel Ingeniero</span>
            <span style={{ color: '#FF3008', fontWeight: '700', fontSize: '0.7rem', marginLeft: '8px', background: 'rgba(255,48,8,0.15)', padding: '2px 6px', borderRadius: '4px' }}>ADMIN</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#28a745', display: 'inline-block' }} />
          <span style={{ color: '#aaa', fontSize: '0.72rem' }}>Sistema activo · v{config.version}</span>
          <button onClick={onLogout} style={{ background: 'rgba(255,48,8,0.2)', border: '1px solid rgba(255,48,8,0.4)', color: '#FF3008', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '700' }}>Cerrar sesión</button>
        </div>
      </div>

      <div style={{ background: '#1a1a2e', display: 'flex', padding: '0 24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        {[['dashboard', '📊 Dashboard'], ['usuarios', '👥 Usuarios'], ['logs', '📄 Logs'], ['config', '🔧 Configuración']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ background: 'none', border: 'none', padding: '12px 18px', cursor: 'pointer', fontWeight: tab === key ? '700' : '400', color: tab === key ? '#FF3008' : '#888', borderBottom: tab === key ? '3px solid #FF3008' : '3px solid transparent', fontSize: '0.82rem', transition: '0.2s' }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding: '20px 24px' }}>
        {tab === 'dashboard' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: '14px', marginBottom: '24px' }}>
              {[
                { label: 'Total usuarios',    value: USUARIOS_DEMO.length,    icon: '👥', color: '#4A90E2' },
                { label: 'Pedidos totales',   value: PEDIDOS_DEMO.length,     icon: '📦', color: '#FF3008' },
                { label: 'Ingresos brutos',   value: `$${PEDIDOS_DEMO.reduce((a,p) => a+p.total,0)}`, icon: '💰', color: '#28a745' },
                { label: 'Repartidores',      value: REPARTIDORES.length,     icon: '🛵', color: '#9b59b6' },
                { label: 'Rating promedio',   value: (REPARTIDORES.reduce((a,r)=>a+r.rating,0)/REPARTIDORES.length).toFixed(1), icon: '⭐', color: '#FFB800' },
                { label: 'Uptime',            value: '99.8%',                 icon: '📡', color: '#1abc9c' },
              ].map((m, i) => (
                <div key={i} style={{ background: '#1a1a2e', borderRadius: '14px', padding: '16px', border: `1px solid rgba(255,255,255,0.05)`, textAlign: 'center' }}>
                  <div style={{ fontSize: '1.4rem', marginBottom: '6px' }}>{m.icon}</div>
                  <p style={{ margin: 0, fontWeight: '900', fontSize: '1.3rem', color: m.color }}>{m.value}</p>
                  <p style={{ margin: '4px 0 0', fontSize: '0.65rem', color: '#888' }}>{m.label}</p>
                </div>
              ))}
            </div>
            <div style={{ background: '#1a1a2e', borderRadius: '16px', padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '0.9rem', color: '#ccc' }}>📈 Top productos más pedidos</h3>
              {[
                { nombre: 'Cochito Horneado', pedidos: 38, color: '#FF3008' },
                { nombre: 'Tacos al Pastor',  pedidos: 31, color: '#e74c3c' },
                { nombre: 'Mole Chiapaneco',  pedidos: 24, color: '#9b59b6' },
                { nombre: 'Enchiladas Suizas',pedidos: 19, color: '#3498db' },
                { nombre: 'Pizza de Pastor',  pedidos: 15, color: '#1abc9c' },
              ].map((p, i) => (
                <div key={i} style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#ccc', marginBottom: '4px' }}>
                    <span>{p.nombre}</span><span style={{ color: p.color, fontWeight: '700' }}>{p.pedidos} pedidos</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '4px', height: '8px' }}>
                    <motion.div
                      initial={{ width: 0 }} animate={{ width: `${(p.pedidos / 38) * 100}%` }}
                      transition={{ delay: i * 0.1, duration: 0.5 }}
                      style={{ background: p.color, height: '8px', borderRadius: '4px' }} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {tab === 'usuarios' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ background: '#1a1a2e', borderRadius: '16px', padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '0.9rem', color: '#ccc' }}>👥 Usuarios registrados</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,48,8,0.4)' }}>
                    {['ID', 'Nombre', 'Correo', 'Pedidos', 'Gasto total', 'Registro'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#FF3008', fontWeight: '700', fontSize: '0.68rem', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {USUARIOS_DEMO.map((u, i) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '10px', color: '#FF3008', fontWeight: '700' }}>#{u.id}</td>
                      <td style={{ padding: '10px', color: '#e0e0e0', fontWeight: '600' }}>{u.nombre}</td>
                      <td style={{ padding: '10px', color: '#888' }}>{u.email}</td>
                      <td style={{ padding: '10px', color: '#4A90E2', fontWeight: '700' }}>{u.pedidos}</td>
                      <td style={{ padding: '10px', color: '#28a745', fontWeight: '700' }}>${u.gasto}</td>
                      <td style={{ padding: '10px', color: '#888', fontSize: '0.7rem' }}>{u.fecha}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {tab === 'logs' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ background: '#0d0d1a', borderRadius: '16px', padding: '20px', border: '1px solid rgba(255,48,8,0.2)', fontFamily: 'monospace' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '0.85rem', color: '#ccc', fontFamily: "'Poppins',sans-serif" }}>📄 System Logs</h3>
                <span style={{ background: 'rgba(40,167,69,0.2)', color: '#28a745', padding: '3px 10px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: '700' }}>● LIVE</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {LOGS_DEMO.map((log, i) => {
                  const lc = logColor(log.nivel);
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)', borderLeft: `3px solid ${lc.color}` }}>
                      <span style={{ color: '#555', fontSize: '0.65rem', whiteSpace: 'nowrap', marginTop: '2px' }}>{log.ts}</span>
                      <span style={{ background: lc.bg, color: lc.color, padding: '1px 7px', borderRadius: '4px', fontSize: '0.62rem', fontWeight: '900', whiteSpace: 'nowrap', flexShrink: 0 }}>{log.nivel}</span>
                      <span style={{ color: '#ccc', fontSize: '0.72rem', lineHeight: 1.5 }}>{log.msg}</span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {tab === 'config' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: '16px' }}>
              <div style={{ background: '#1a1a2e', borderRadius: '16px', padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#FF3008', textTransform: 'uppercase', letterSpacing: '1px' }}>🍽️ Parámetros generales</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: '#888', display: 'block', marginBottom: '5px' }}>Tiempo de entrega (min)</label>
                    <input type="number" value={config.tiempoEntrega}
                      onChange={e => setConfig(p => ({ ...p, tiempoEntrega: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '0.85rem', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: '#888', display: 'block', marginBottom: '5px' }}>Descuento cupón ($)</label>
                    <input type="number" value={config.descuento}
                      onChange={e => setConfig(p => ({ ...p, descuento: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '0.85rem', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: '#888', display: 'block', marginBottom: '5px' }}>Zona de cobertura</label>
                    <input value={config.cobertura}
                      onChange={e => setConfig(p => ({ ...p, cobertura: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', fontSize: '0.85rem', boxSizing: 'border-box' }} />
                  </div>
                </div>
              </div>

              <div style={{ background: '#1a1a2e', borderRadius: '16px', padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#FF3008', textTransform: 'uppercase', letterSpacing: '1px' }}>⚙️ Sistema</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '0.7rem', color: '#888', display: 'block', marginBottom: '5px' }}>URL de la API</label>
                    <input value={config.apiUrl}
                      onChange={e => setConfig(p => ({ ...p, apiUrl: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: '#4A90E2', fontFamily: 'monospace', fontSize: '0.78rem', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#ccc', fontWeight: '600' }}>WhatsApp notificaciones</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.65rem', color: '#888' }}>Envío automático de códigos</p>
                    </div>
                    <button onClick={() => setConfig(p => ({ ...p, whatsappActivo: !p.whatsappActivo }))}
                      style={{ width: '44px', height: '24px', borderRadius: '12px', border: 'none', background: config.whatsappActivo ? '#25D366' : '#555', cursor: 'pointer', transition: '0.3s', position: 'relative' }}>
                      <span style={{ position: 'absolute', top: '2px', left: config.whatsappActivo ? '22px' : '2px', width: '20px', height: '20px', borderRadius: '50%', background: 'white', transition: '0.3s' }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: config.modoMantenimiento ? 'rgba(255,48,8,0.1)' : 'rgba(255,255,255,0.03)', borderRadius: '8px', border: config.modoMantenimiento ? '1px solid rgba(255,48,8,0.3)' : '1px solid transparent', transition: '0.3s' }}>
                    <div>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: config.modoMantenimiento ? '#FF3008' : '#ccc', fontWeight: '600' }}>Modo mantenimiento</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.65rem', color: '#888' }}>Suspende acceso a clientes</p>
                    </div>
                    <button onClick={() => setConfig(p => ({ ...p, modoMantenimiento: !p.modoMantenimiento }))}
                      style={{ width: '44px', height: '24px', borderRadius: '12px', border: 'none', background: config.modoMantenimiento ? '#FF3008' : '#555', cursor: 'pointer', transition: '0.3s', position: 'relative' }}>
                      <span style={{ position: 'absolute', top: '2px', left: config.modoMantenimiento ? '22px' : '2px', width: '20px', height: '20px', borderRadius: '50%', background: 'white', transition: '0.3s' }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <button onClick={guardarConfig}
              style={{ marginTop: '20px', background: savedConfig ? '#28a745' : '#FF3008', color: 'white', border: 'none', padding: '12px 30px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem', transition: '0.3s' }}>
              {savedConfig ? '✅ Configuración guardada' : '💾 Guardar cambios'}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────
// Map handlers
// ─────────────────────────────────────────────────
const MapViewHandler = ({ center }) => {
  const map = useMap();
  useEffect(() => { if (center) map.setView(center, 16); }, [center, map]);
  return null;
};

const RoutingAndMotorcycle = ({ userPos, storePos, seconds }) => {
  const map = useMap();
  const [routeCoords, setRouteCoords] = useState([]);
  const bikeMarkerRef = useRef(null);
  const routingControlRef = useRef(null);
  useEffect(() => {
    if (!map || !userPos || !storePos) return;
    const control = L.Routing.control({
      waypoints: [L.latLng(storePos[0], storePos[1]), L.latLng(userPos[0], userPos[1])],
      createMarker: () => null,
      lineOptions: { styles: [{ color: '#FF3008', weight: 6, opacity: 0.7 }] },
      addWaypoints: false, draggableWaypoints: false, show: false,
    }).addTo(map);
    routingControlRef.current = control;
    control.on('routesfound', e => { setRouteCoords(e.routes[0].coordinates); });
    return () => {
      if (routingControlRef.current) {
        try { map.removeControl(routingControlRef.current); } catch (e) { console.warn(e); }
        routingControlRef.current = null;
      }
    };
  }, [map, userPos, storePos]);
  useEffect(() => {
    if (routeCoords.length === 0) return;
    if (!bikeMarkerRef.current) bikeMarkerRef.current = L.marker([storePos[0], storePos[1]], { icon: MotoIcon }).addTo(map);
    const TOTAL_TIME = 1200;
    const progress = Math.min(1, Math.max(0, (TOTAL_TIME - seconds) / TOTAL_TIME));
    const point = routeCoords[Math.floor(progress * (routeCoords.length - 1))];
    if (point) bikeMarkerRef.current.setLatLng([point.lat, point.lng]);
    if (seconds === 0) bikeMarkerRef.current.bindPopup('<b>🛵 ¡Llegué con tu pedido!</b>').openPopup();
  }, [seconds, routeCoords, map, storePos]);
  return null;
};

// ═══════════════════════════════════════════════════════════════════════
// CHATBOT Chili 🌶️
// ═══════════════════════════════════════════════════════════════════════
const ChatBot = ({ userName = 'Cliente', platillos = [] }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: `¡Hola${userName ? ' ' + userName.split(' ')[0] : ''}! 👋 Soy **Chili 🌶️**, tu asistente de Tuxtla Food. ¿En qué te puedo ayudar?` }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);
  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 300); }, [open]);
  const buildMenuText = () => platillos.map(p => `- ${p.nombre} (${p.cat}): ${p.opciones.map(o => `${o.tam} $${o.precio}`).join(' / ')}`).join('\n');
  const callAPI = async (msgs) => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: msgs.map(m => ({ role: m.role, content: m.content })), menu: buildMenuText() }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || 'Lo siento, no pude responder. 😅' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: '¡Ups! Error de conexión. 🔌' }]);
    } finally { setLoading(false); }
  };
  const sendMessage = async (textOverride) => {
    const text = (textOverride || input).trim();
    if (!text || loading) return;
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages); setInput('');
    await callAPI(newMessages);
  };
  const renderText = (text) => text.split(/\*\*(.*?)\*\*/g).map((p, i) => i % 2 === 1 ? <strong key={i}>{p}</strong> : p);
  const SUGERENCIAS = ['¿Qué tienen de tacos?', '¿Cuánto tarda el pedido?', '¿Tienen descuentos?', '¿Qué bebidas hay?'];
  return (
    <>
      <motion.button onClick={() => setOpen(o => !o)} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} style={CS.fab}>
        <AnimatePresence mode="wait">
          {open ? <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }} style={{ fontSize: '1.3rem', lineHeight: 1 }}>✕</motion.span>
                : <motion.span key="open" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.18 }} style={{ fontSize: '1.4rem', lineHeight: 1 }}>🌶️</motion.span>}
        </AnimatePresence>
        {!open && messages.length > 1 && <span style={CS.fabBadge}>{messages.filter(m => m.role === 'assistant').length - 1}</span>}
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.92 }} transition={{ type: 'spring', stiffness: 280, damping: 22 }} style={CS.window}>
            <div style={CS.header}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={CS.chatAvatar}>🌶️</div>
                <div>
                  <p style={{ margin: 0, color: 'white', fontWeight: '800', fontSize: '0.95rem' }}>Chili</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#98ff98', display: 'inline-block' }} />
                    <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.62rem' }}>En línea · Tuxtla Food</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} style={CS.closeBtn}>✕</button>
            </div>
            <div style={CS.body}>
              {messages.map((msg, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '10px' }}>
                  {msg.role === 'assistant' && <div style={CS.botAvatarSm}>🌶️</div>}
                  <div style={msg.role === 'user' ? CS.bubbleUser : CS.bubbleBot}>
                    <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: '1.5', color: msg.role === 'user' ? 'white' : '#333', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {renderText(msg.content)}
                    </p>
                  </div>
                </motion.div>
              ))}
              {loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={CS.botAvatarSm}>🌶️</div>
                  <div style={{ ...CS.bubbleBot, padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', height: '16px' }}>
                      {[0, 1, 2].map(n => (
                        <motion.span key={n} style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#FF3008', display: 'inline-block' }}
                          animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: n * 0.15 }} />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
              {messages.length === 1 && (
                <div style={{ marginTop: '8px' }}>
                  <p style={{ fontSize: '0.65rem', color: '#bbb', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 6px' }}>Preguntas frecuentes:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {SUGERENCIAS.map((s, i) => <button key={i} onClick={() => sendMessage(s)} style={CS.chip}>{s}</button>)}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <div style={CS.footer}>
              <input ref={inputRef} style={CS.input} placeholder="Escribe tu pregunta…" value={input}
                onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} disabled={loading} />
              <motion.button onClick={() => sendMessage()} disabled={!input.trim() || loading} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                style={{ ...CS.sendBtn, opacity: input.trim() && !loading ? 1 : 0.45 }}>➤</motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const CS = {
  fab: { position: 'fixed', bottom: '28px', right: '28px', zIndex: 9000, width: '58px', height: '58px', borderRadius: '50%', background: 'linear-gradient(135deg, #FF3008, #ff6b3d)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 24px rgba(255,48,8,0.45)' },
  fabBadge: { position: 'absolute', top: '-4px', right: '-4px', background: '#25D366', color: 'white', borderRadius: '50%', width: '20px', height: '20px', fontSize: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', border: '2px solid white' },
  window: { position: 'fixed', bottom: '100px', right: '28px', zIndex: 8999, width: '340px', maxHeight: '520px', background: 'white', borderRadius: '22px', boxShadow: '0 20px 60px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: "'Poppins', sans-serif" },
  header: { background: 'linear-gradient(135deg, #FF3008, #ff6b3d)', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  chatAvatar: { width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', border: '2px solid rgba(255,255,255,0.5)' },
  closeBtn: { background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '28px', height: '28px', borderRadius: '50%', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, overflowY: 'auto', padding: '14px 14px 6px', background: '#faf8f6', scrollbarWidth: 'thin' },
  botAvatarSm: { width: '28px', height: '28px', borderRadius: '50%', background: '#fff3e0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', flexShrink: 0, alignSelf: 'flex-end', marginRight: '6px', border: '1.5px solid #ffd0c8' },
  bubbleBot: { background: 'white', borderRadius: '18px 18px 18px 4px', padding: '10px 14px', maxWidth: '78%', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #f0ece8' },
  bubbleUser: { background: 'linear-gradient(135deg, #FF3008, #ff6b3d)', borderRadius: '18px 18px 4px 18px', padding: '10px 14px', maxWidth: '78%', boxShadow: '0 2px 8px rgba(255,48,8,0.2)' },
  chip: { background: 'white', border: '1.5px solid #ffe0d8', color: '#FF3008', padding: '5px 11px', borderRadius: '20px', fontSize: '0.72rem', cursor: 'pointer', fontWeight: '600', fontFamily: "'Poppins', sans-serif" },
  footer: { padding: '10px 12px', borderTop: '1px solid #f5f0ee', background: 'white', display: 'flex', gap: '8px', alignItems: 'center' },
  input: { flex: 1, padding: '10px 14px', borderRadius: '20px', border: '1.5px solid #f0ece8', outline: 'none', fontSize: '0.82rem', fontFamily: "'Poppins', sans-serif", background: '#faf8f6', color: '#333' },
  sendBtn: { width: '38px', height: '38px', borderRadius: '50%', background: 'linear-gradient(135deg, #FF3008, #ff6b3d)', border: 'none', color: 'white', cursor: 'pointer', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 3px 10px rgba(255,48,8,0.3)' },
};

// ═══════════════════════════════════════════════════════════════════════
// TuxtlaFoodApp — componente principal
// ═══════════════════════════════════════════════════════════════════════
const TuxtlaFoodApp = () => {
  const [view, setView] = useState('register');
  const [userName, setUserName] = useState('');
  const [cart, setCart] = useState([]);
  const [address, setAddress] = useState('');
  const [telefono, setTelefono] = useState('');
  const [targetPos, setTargetPos] = useState([16.7527, -93.1167]);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [seconds, setSeconds] = useState(1200);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardType, setCardType] = useState('💳');
  const [minimized, setMinimized] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [repartidor, setRepartidor] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [pedidoIdx, setPedidoIdx] = useState(1);
  const [notificado, setNotificado] = useState(false);
  const pedidoRef = useRef(null);

  // ── Acceso secreto: triple-click en el logo ──────────────────────────
  // Los botones de panel NO aparecen en la UI pública.
  // Para acceder: hacer triple-click rápido sobre "Tuxtla Food" en login.
  const [logoClicks, setLogoClicks] = useState(0);
  const logoClickTimer = useRef(null);
  const [showHiddenAccess, setShowHiddenAccess] = useState(false);

  const handleLogoClick = () => {
    const next = logoClicks + 1;
    setLogoClicks(next);
    clearTimeout(logoClickTimer.current);
    if (next >= 3) {
      setShowHiddenAccess(true);
      setLogoClicks(0);
    } else {
      logoClickTimer.current = setTimeout(() => setLogoClicks(0), 800);
    }
  };

  // ── Modal de matrícula ───────────────────────────────────────────────
  const [matriculaTarget, setMatriculaTarget] = useState(null); // 'encargado' | 'ingeniero'

  const solicitarPanel = (tipo) => {
    setShowHiddenAccess(false);
    setMatriculaTarget(tipo);
  };

  const onMatriculaSuccess = () => {
    const destino = matriculaTarget;
    setMatriculaTarget(null);
    setView(destino);
  };

  const onMatriculaCancel = () => {
    setMatriculaTarget(null);
  };

  // ✅ TODOS LOS HOOKS PRIMERO — antes de cualquier return condicional
  useEffect(() => {
    let t;
    if ((view === 'tracking' || minimized) && seconds > 0)
      t = setInterval(() => setSeconds(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [view, seconds, minimized]);

  useEffect(() => {
    if (seconds === 0 && view === 'tracking' && !notificado) {
      setNotificado(true);
      if (telefono) enviarCalificacionWA(telefono, userName.split(' ')[0] || 'Cliente');
      setTimeout(() => setView('calificacion'), 1500);
    }
  }, [seconds, view, notificado, telefono, userName]);

  // ✅ EARLY RETURNS DESPUÉS de todos los hooks
  if (view === 'encargado') return <PanelEncargado onLogout={() => setView('login')} />;
  if (view === 'ingeniero') return <PanelIngeniero onLogout={() => setView('login')} />;

  const platillos = [
    { id: 1,  nombre: 'Cochito Horneado',   cat: 'Tradicional',    img: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=500',   opciones: [{ tam: 'Orden', cant: '350g', precio: 120 }, { tam: 'Kilo', cant: '1kg', precio: 380 }] },
    { id: 2,  nombre: 'Tamal de Chipilín',  cat: 'Tamales',        img: 'https://th.bing.com/th/id/R.a3f8442443ec78ffddf7d0b2c5859764?rik=T0HDL9IWKHQg9A&pid=ImgRaw&r=0', opciones: [{ tam: 'Pieza', cant: '1pz', precio: 25 }, { tam: 'Docena', cant: '12pz', precio: 260 }] },
    { id: 3,  nombre: 'Tacos de Tripa',     cat: 'Tacos',          img: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500',   opciones: [{ tam: 'Orden', cant: '4pz', precio: 85 }, { tam: 'Familiar', cant: '12pz', precio: 240 }] },
    { id: 4,  nombre: 'Pozol de Cacao',     cat: 'Bebidas',        img: 'https://tse1.explicit.bing.net/th/id/OIP.xTFcm-Xv49tuAPLiuQi2RQHaE8?rs=1&pid=ImgDetMain&o=7&rm=3', opciones: [{ tam: 'Litro', cant: '1L', precio: 35 }, { tam: 'Cubeta', cant: '4L', precio: 120 }] },
    { id: 5,  nombre: 'Sopa de Pan',        cat: 'Sopas',          img: 'https://gbprodcdnimages2.azureedge.net/files/styles/recipe_main_image_670x420/windowsazurestorage/recipes/15401176912bdc6bf646cb239335d42b56ad66cefd.jpg', opciones: [{ tam: 'Plato', cant: '400ml', precio: 70 }, { tam: 'Litro', cant: '1L', precio: 150 }] },
    { id: 6,  nombre: 'Chilaquiles Rojos',  cat: 'Desayunos',      img: 'https://images.unsplash.com/photo-1633504581786-316c8002b1b9?w=500',   opciones: [{ tam: 'Sencillos', cant: '300g', precio: 95 }, { tam: 'Con Pollo', cant: '450g', precio: 130 }] },
    { id: 7,  nombre: 'Empanadas',          cat: 'Antojitos',      img: 'https://i.pinimg.com/originals/dc/10/9e/dc109e7ec5f69a10d4c553214406b74b.jpg', opciones: [{ tam: 'Orden', cant: '3pz', precio: 60 }, { tam: 'Docena', cant: '12pz', precio: 220 }] },
    { id: 8,  nombre: 'Tascalate',          cat: 'Bebidas',        img: 'https://tse3.mm.bing.net/th/id/OIP.TaN5NVSBpK2kRR8FlIeT1gHaEK?rs=1&pid=ImgDetMain&o=7&rm=3', opciones: [{ tam: 'Vaso', cant: '500ml', precio: 30 }, { tam: 'Litro', cant: '1L', precio: 55 }] },
    { id: 9,  nombre: 'Enchiladas Suizas',  cat: 'Platos Fuertes', img: 'https://cdn7.kiwilimon.com/recetaimagen/143/16435.jpg',                opciones: [{ tam: 'Orden', cant: '3pz', precio: 110 }, { tam: 'Grande', cant: '5pz', precio: 170 }] },
    { id: 10, nombre: 'Mole Chiapaneco',    cat: 'Tradicional',    img: 'https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=500',   opciones: [{ tam: 'Orden', cant: '400g', precio: 130 }, { tam: 'Kilo', cant: '1kg', precio: 450 }] },
    { id: 11, nombre: 'Quesadilla de Flor', cat: 'Antojitos',      img: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=500',   opciones: [{ tam: 'Pieza', cant: '1pz', precio: 45 }, { tam: 'Orden', cant: '3pz', precio: 120 }] },
    { id: 12, nombre: 'Tacos al Pastor',    cat: 'Tacos',          img: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=500',      opciones: [{ tam: 'Orden', cant: '5pz', precio: 90 }, { tam: 'Mega', cant: '10pz', precio: 170 }] },
    { id: 13, nombre: 'Guacamole',          cat: 'Entradas',       img: 'https://www.cubesnjuliennes.com/wp-content/uploads/2021/02/Homemade-Guacamole-Recipe.jpg', opciones: [{ tam: 'Chico', cant: '200g', precio: 65 }, { tam: 'Grande', cant: '500g', precio: 140 }] },
    { id: 14, nombre: 'Flan Napolitano',    cat: 'Postres',        img: 'https://img.freepik.com/premium-photo/original-mexican-flan-napolitano_762785-1658.jpg?w=2000', opciones: [{ tam: 'Rebanada', cant: '150g', precio: 50 }, { tam: 'Entero', cant: '1.2kg', precio: 380 }] },
    { id: 15, nombre: 'Arroz con Leche',    cat: 'Postres',        img: 'https://th.bing.com/th/id/R.e60c89f5bced94a9f3e9c2bfc80fe25f?rik=QKBWomaV4%2bc3mA&pid=ImgRaw&r=0', opciones: [{ tam: 'Vaso', cant: '250g', precio: 40 }, { tam: 'Litro', cant: '1kg', precio: 140 }] },
    { id: 16, nombre: 'Gorditas',           cat: 'Antojitos',      img: 'https://cdn0.recetasgratis.net/es/posts/5/2/7/gorditas_de_chicharron_76725_orig.jpg', opciones: [{ tam: 'Sencilla', cant: '1pz', precio: 55 }, { tam: 'Orden', cant: '3pz', precio: 150 }] },
    { id: 17, nombre: 'Burrito de Res',     cat: 'Platos Fuertes', img: 'https://townsquare.media/site/11/files/2023/10/attachment-pablo-hernandez-LYU9Mq-BoMI-unsplash.jpg?w=980&q=75', opciones: [{ tam: 'Normal', cant: '350g', precio: 105 }, { tam: 'Jumbo', cant: '600g', precio: 180 }] },
    { id: 18, nombre: 'Agua de Horchata',   cat: 'Bebidas',        img: 'https://insanelygoodrecipes.com/wp-content/uploads/2024/01/A-Pitcher-and-a-Glass-of-Mexican-Horchata.jpg', opciones: [{ tam: 'Litro', cant: '1L', precio: 25 }, { tam: 'Garrafa', cant: '5L', precio: 110 }] },
    { id: 19, nombre: 'Tostadas de Pollo',  cat: 'Antojitos',      img: 'https://chefgoya.b-cdn.net/wp-content/uploads/2024/05/Tostadas-de-Pollo-con-Mayonesa-.png', opciones: [{ tam: 'Orden', cant: '3pz', precio: 75 }, { tam: 'Familiar', cant: '10pz', precio: 230 }] },
    { id: 20, nombre: 'Sope de Cecina',     cat: 'Antojitos',      img: 'https://i.ytimg.com/vi/s31LdzAFzA4/maxresdefault.jpg',                opciones: [{ tam: 'Pieza', cant: '1pz', precio: 60 }, { tam: 'Orden', cant: '3pz', precio: 165 }] },
    { id: 21, nombre: 'Caldo de Res',       cat: 'Sopas',          img: 'https://static01.nyt.com/images/2024/06/07/multimedia/KD-caldo-de-resrex-bljq/KD-caldo-de-resrex-bljq-jumbo.jpg', opciones: [{ tam: 'Plato', cant: '500ml', precio: 115 }, { tam: 'Litro', cant: '1L', precio: 210 }] },
    { id: 22, nombre: 'Churros',            cat: 'Postres',        img: 'https://cocina.guru/wp-content/uploads/2025/01/Receta-de-Churros-con-Chocolate-1024x683.webp', opciones: [{ tam: 'Orden', cant: '4pz', precio: 65 }, { tam: 'Caja', cant: '12pz', precio: 180 }] },
    { id: 23, nombre: 'Pescado Frito',      cat: 'Mariscos',       img: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500',   opciones: [{ tam: 'Mediano', cant: '400g', precio: 150 }, { tam: 'Grande', cant: '700g', precio: 280 }] },
    { id: 24, nombre: 'Camarón',            cat: 'Mariscos',       img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500',   opciones: [{ tam: 'Coctel', cant: '300g', precio: 140 }, { tam: 'Kilo', cant: '1kg', precio: 420 }] },
    { id: 25, nombre: 'Pan de Muerto',      cat: 'Postres',        img: 'https://tse1.explicit.bing.net/th/id/OIP.9ylugZqAEFaMvO2xwarGuAHaE6?rs=1&pid=ImgDetMain&o=7&rm=3', opciones: [{ tam: 'Chico', cant: '1pz', precio: 30 }, { tam: 'Familiar', cant: '1kg', precio: 190 }] },
    { id: 26, nombre: 'Huevos Motuleños',   cat: 'Desayunos',      img: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500',   opciones: [{ tam: 'Sencillo', cant: '2pz', precio: 85 }, { tam: 'Doble', cant: '4pz', precio: 145 }] },
    { id: 27, nombre: 'Café de Olla',       cat: 'Bebidas',        img: 'https://www.isabeleats.com/wp-content/uploads/2020/06/cafe-de-olla-small-5.jpg', opciones: [{ tam: 'Taza', cant: '350ml', precio: 35 }, { tam: 'Termo', cant: '1L', precio: 85 }] },
    { id: 28, nombre: 'Torta de Milanesa',  cat: 'Tortas',         img: 'https://www.sargento.com/assets/Uploads/Recipe/Image/torta__FillWzExNzAsNTgzXQ.jpg', opciones: [{ tam: 'Media', cant: '200g', precio: 50 }, { tam: 'Entera', cant: '450g', precio: 80 }] },
    { id: 29, nombre: 'Nanche en Curtido',  cat: 'Postres',        img: 'https://tse2.mm.bing.net/th/id/OIP.k-UTMr6-3GStlWDA0HwewgHaFJ?rs=1&pid=ImgDetMain&o=7&rm=3', opciones: [{ tam: 'Bolsa', cant: '250g', precio: 45 }, { tam: 'Frasco', cant: '1kg', precio: 160 }] },
    { id: 30, nombre: 'Pizza de Pastor',    cat: 'Fusión',         img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500',   opciones: [{ tam: 'Mediana', cant: '8rebs', precio: 160 }, { tam: 'Grande', cant: '12rebs', precio: 240 }] },
  ];

  const formatCard = v => {
    const raw = v.replace(/\D/g, '');
    const parts = [];
    for (let i = 0; i < raw.length; i += 4) parts.push(raw.slice(i, i + 4));
    if (raw.startsWith('4')) setCardType('Visa 🟦');
    else if (raw.startsWith('5')) setCardType('Mastercard 🟧');
    else setCardType('💳');
    return parts.join(' ');
  };

  const handleLogout = () => {
    setView('register'); setUserName(''); setCart([]); setAddress('');
    setTelefono(''); setSeconds(1200); setMinimized(false);
    setCodigo(''); setRepartidor(null); setNotificado(false);
  };

  const addToCart = (item, opt) => {
    const key = `${item.id}-${opt.tam}`;
    setCart(p => {
      const ex = p.find(i => i.cartKey === key);
      if (ex) return p.map(i => i.cartKey === key ? { ...i, cantidad: i.cantidad + 1 } : i);
      return [...p, { ...item, ...opt, cartKey: key, cantidad: 1 }];
    });
  };

  const removeFromCart = key => {
    setCart(p => {
      const it = p.find(i => i.cartKey === key);
      if (it?.cantidad > 1) return p.map(i => i.cartKey === key ? { ...i, cantidad: i.cantidad - 1 } : i);
      return p.filter(i => i.cartKey !== key);
    });
  };

  const handleOrderConfirm = () => {
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Tuxtla Gutierrez, Chiapas, Mexico')}`)
      .then(r => r.json())
      .then(d => { if (d?.length) setTargetPos([parseFloat(d[0].lat), parseFloat(d[0].lon)]); setView('detalles_pago'); });
  };

  const handlePedidoFinal = async () => {
    const c = generarCodigo();
    const rep = REPARTIDORES[Math.floor(Math.random() * REPARTIDORES.length)];
    setCodigo(c); setRepartidor(rep); setSeconds(1200); setNotificado(false);
    enviarCodigoWA(telefono, c, userName.split(' ')[0] || 'Cliente');
    const nuevo = {
      id: pedidoIdx, fecha: new Date().toISOString(),
      items: cart.map(i => ({ nombre: i.nombre, tam: i.tam, cantidad: i.cantidad, precio: i.precio })),
      total: totalFinal, direccion: address,
      metodoPago: metodoPago === 'efectivo' ? 'Efectivo' : 'Tarjeta',
      repartidor: rep.nombre, estado: 'Entregado', calificacion: 0,
    };
    pedidoRef.current = nuevo;
    setHistorial(p => [...p, nuevo]);
    setPedidoIdx(p => p + 1);
    try {
      await fetch('http://127.0.0.1:8000/api/pedidos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: parseInt(localStorage.getItem('user_id')) || 1, nombre_cliente: userName, telefono: `+52${telefono}`, codigo_entrega: c, repartidor: rep.nombre, total: totalFinal, detalles: cart.map(i => ({ producto_id: i.id, cantidad: i.cantidad, precio_unitario: i.precio })) }),
      });
    } catch { }
    setView('tracking');
  };

  const handleCalificacionDone = stars => {
    if (pedidoRef.current) setHistorial(p => p.map(x => x.id === pedidoRef.current.id ? { ...x, calificacion: stars || 0 } : x));
    setCart([]); setAddress(''); setSeconds(1200);
    setCodigo(''); setRepartidor(null); setNotificado(false); setMinimized(false);
    setView('catalog');
  };

  const tel3 = telefono.slice(0, 3);
  const tel6 = telefono.slice(3, 6);
  const tel10 = telefono.slice(6, 10);
  const telValido = telefono.length === 10;
  const puedeConfirmar = address.trim() && cart.length && telValido;
  const totalItems = cart.reduce((a, i) => a + i.cantidad, 0);
  const subtotal = cart.reduce((a, i) => a + i.precio * i.cantidad, 0);
  const totalFinal = subtotal > 0 ? subtotal - 65 : 0;

  return (
    <div style={{ fontFamily: "'Poppins',sans-serif", color: '#333' }}>
      {/* Modal de matrícula — aparece al seleccionar un panel */}
      <AnimatePresence>
        {matriculaTarget && (
          <MatriculaModal
            tipo={matriculaTarget}
            onSuccess={onMatriculaSuccess}
            onCancel={onMatriculaCancel}
          />
        )}
      </AnimatePresence>

      {/* Menú oculto de acceso especial — aparece solo con triple-click en el logo */}
      <AnimatePresence>
        {showHiddenAccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHiddenAccess(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 8000, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{ background: '#1a1a2e', borderRadius: '20px', padding: '28px 24px', width: '300px', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)', fontFamily: "'Poppins', sans-serif" }}
            >
              <p style={{ color: '#555', fontSize: '0.62rem', textAlign: 'center', letterSpacing: '2px', textTransform: 'uppercase', margin: '0 0 16px' }}>Acceso restringido</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  onClick={() => solicitarPanel('encargado')}
                  style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid rgba(255,209,102,0.4)', background: 'rgba(255,209,102,0.08)', color: '#FFD166', fontWeight: '700', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', transition: '0.2s' }}
                >
                  <span style={{ fontSize: '1.3rem' }}>👨‍💼</span>
                  Panel Encargado
                </button>
                <button
                  onClick={() => solicitarPanel('ingeniero')}
                  style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid rgba(144,202,249,0.4)', background: 'rgba(144,202,249,0.08)', color: '#90CAF9', fontWeight: '700', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '10px', transition: '0.2s' }}
                >
                  <span style={{ fontSize: '1.3rem' }}>⚙️</span>
                  Panel Ingeniero
                </button>
              </div>
              <button onClick={() => setShowHiddenAccess(false)} style={{ background: 'none', border: 'none', color: '#444', fontSize: '0.72rem', cursor: 'pointer', width: '100%', marginTop: '16px', padding: '4px' }}>
                Cancelar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {view === 'historial' && <HistorialScreen historial={historial} onBack={() => setView('catalog')} />}
      </AnimatePresence>
      <AnimatePresence>
        {view === 'calificacion' && repartidor && (
          <div style={S.fullOverlay}><CalificacionScreen repartidor={repartidor} onDone={handleCalificacionDone} /></div>
        )}
      </AnimatePresence>

      {(view === 'register' || view === 'login') && (
        <nav style={S.navAuth}>
          <button style={{ ...S.btnNav, background: view === 'register' ? '#FF3008' : 'transparent', color: view === 'register' ? 'white' : '#333' }} onClick={() => setView('register')}>Crear cuenta</button>
          <button style={{ ...S.btnNav, background: view === 'login' ? '#FF3008' : 'transparent', color: view === 'login' ? 'white' : '#333' }} onClick={() => setView('login')}>Iniciar sesión</button>
        </nav>
      )}

      {view === 'register' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={S.bgRegister}>
          <div style={S.overlayLight}>
            <div style={S.glassCard}>
              {/* Triple-click en el logo para acceso oculto */}
              <h1 style={{ ...S.brand, cursor: 'default', userSelect: 'none' }} onClick={handleLogoClick}>
                Tuxtla Food
              </h1>
              <form onSubmit={async e => {
                e.preventDefault();
                try {
                  const r = await fetch('http://127.0.0.1:8000/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ full_name: userName, email: e.target[1].value, password: e.target[2].value }) });
                  if (r.ok) { const d = await r.json(); localStorage.setItem('user_id', d.user_id); setView('login'); } else alert('Error al registrar.');
                } catch (err) { console.error(err); }
              }} style={S.form}>
                <input style={S.input} placeholder="Nombre" required value={userName} onChange={e => setUserName(e.target.value)} />
                <input style={S.input} type="email" placeholder="Correo" required />
                <input style={S.input} type="password" placeholder="Contraseña" required />
                <button style={S.btnMain}>Registrar</button>
                <p style={S.toggle} onClick={() => setView('login')}>Ya tengo cuenta</p>
              </form>
            </div>
          </div>
        </motion.div>
      )}

      {view === 'login' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={S.bgLogin}>
          <div style={S.overlayDark}>
            <div style={S.glassCardDark}>
              {/* Triple-click en el título para acceso oculto */}
              <h2
                style={{ color: 'white', marginBottom: '6px', cursor: 'default', userSelect: 'none' }}
                onClick={handleLogoClick}
              >
                Iniciar sesión
              </h2>
              <form onSubmit={async e => {
                e.preventDefault();
                try {
                  const r = await fetch('http://127.0.0.1:8000/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e.target[0].value, password: e.target[1].value }) });
                  if (r.ok) { const d = await r.json(); localStorage.setItem('user_id', d.user.id); setUserName(d.user.name); setView('catalog'); } else alert('Credenciales incorrectas');
                } catch (err) { console.error(err); }
              }} style={S.form}>
                <input style={S.inputWhite} type="email" placeholder="Correo" required />
                <input style={S.inputWhite} type="password" placeholder="Contraseña" required />
                <button style={S.btnLogin}>Entrar como Cliente</button>
              </form>
              {/* Los botones de Panel Encargado / Panel Ingeniero han sido ELIMINADOS de la UI pública.
                  Acceso: triple-click sobre el título "Iniciar sesión" o "Tuxtla Food" */}
            </div>
          </div>
        </motion.div>
      )}

      {view === 'catalog' && (
        <div style={{ background: '#f8f9fa', minHeight: '100vh', paddingBottom: minimized ? '100px' : '0' }}>
          <header style={S.header}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{userName || 'Usuario'}</h2>
              <span style={{ color: '#FF3008', fontWeight: '800' }}>Tuxtla Food</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button style={S.btnHistorial} onClick={() => setView('historial')}>
                📋 Historial {historial.length > 0 && <span style={S.histBadge}>{historial.length}</span>}
              </button>
              <button style={S.btnCart} onClick={() => setView('confirm_order')}>🛒 {totalItems} | ${totalFinal > 0 ? totalFinal : 0}</button>
              <button style={S.btnLogout} onClick={handleLogout}>Cerrar</button>
            </div>
          </header>

          {minimized && (
            <motion.div initial={{ y: 100 }} animate={{ y: 0 }} style={S.minimized}
              onClick={() => { setView('tracking'); setMinimized(false); }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontSize: '1.5rem' }}>🛵</span>
                <div style={{ textAlign: 'left' }}>
                  <b style={{ fontSize: '0.9rem', color: '#FF3008' }}>Tu pedido está en camino</b>
                  <p style={{ margin: 0, fontSize: '0.7rem' }}>Haz clic para ver el mapa</p>
                </div>
              </div>
              <div style={S.miniTimer}>{Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</div>
            </motion.div>
          )}

          <div style={S.grid}>
            {platillos.map(p => (
              <div key={p.id} style={S.card}>
                <img src={p.img} alt={p.nombre} style={S.cardImg} />
                <div style={{ padding: '10px' }}>
                  <h4 style={{ fontSize: '0.8rem', margin: '0 0 8px', height: '32px', overflow: 'hidden' }}>{p.nombre}</h4>
                  {p.opciones.map(opt => {
                    const key = `${p.id}-${opt.tam}`;
                    const inCart = cart.find(i => i.cartKey === key);
                    return (
                      <div key={opt.tam} style={S.optRow}>
                        <div style={{ fontSize: '0.65rem', textAlign: 'left' }}>
                          <b>{opt.tam}</b> ({opt.cant})<br /><span style={{ color: '#FF3008' }}>${opt.precio}</span>
                        </div>
                        {inCart ? (
                          <div style={S.qtyBox}>
                            <button onClick={() => removeFromCart(key)} style={S.btnQty}>-</button>
                            <span style={{ fontSize: '0.75rem' }}>{inCart.cantidad}</span>
                            <button onClick={() => addToCart(p, opt)} style={S.btnQty}>+</button>
                          </div>
                        ) : <button onClick={() => addToCart(p, opt)} style={S.btnAdd}>+</button>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'confirm_order' && (
        <div style={S.checkoutWrap}>
          <div style={S.checkoutCard}>
            <h3 style={{ marginBottom: '20px' }}>Tu Carrito</h3>
            <div style={S.itemList}>
              {cart.map(item => (
                <div key={item.cartKey} style={S.cartRow}>
                  <span>{item.nombre} ({item.tam}) ×{item.cantidad}</span>
                  <span style={{ fontWeight: 'bold' }}>${item.precio * item.cantidad}</span>
                </div>
              ))}
            </div>
            <div style={{ margin: '20px 0', borderTop: '2px solid #f0f0f0', paddingTop: '15px' }}>
              <h2 style={{ margin: 0, color: '#FF3008' }}>${totalFinal > 0 ? totalFinal : 0}</h2>
              <p style={{ fontSize: '0.7rem', color: '#999' }}>Descuento de $65 aplicado</p>
            </div>
            <input style={S.inputAddr} placeholder="¿Dónde entregamos? (Calle, Número)" value={address} onChange={e => setAddress(e.target.value)} />
            <div style={S.sectionLbl}><span>📱</span><span>Número de WhatsApp</span></div>
            <div style={{ ...S.phoneWrap, borderColor: telefono.length > 0 && !telValido ? '#FF3008' : '#f0f0f0' }}>
              <div style={S.phonePrefix}><span>🇲🇽</span><span style={{ fontWeight: '700', fontSize: '0.85rem' }}>+52</span></div>
              <input style={S.inputPhone} placeholder="10 dígitos" value={telefono}
                onChange={e => setTelefono(e.target.value.replace(/\D/g, '').slice(0, 10))}
                type="tel" inputMode="numeric" maxLength={10} />
              {telValido && <span style={{ paddingRight: '12px', color: '#28a745', fontSize: '1.1rem' }}>✓</span>}
            </div>
            {telefono.length > 0 && !telValido && <p style={S.phoneErr}>⚠️ Ingresa los 10 dígitos ({telefono.length}/10)</p>}
            {telValido && <p style={S.phoneOk}>✅ +52 {tel3} {tel6} {tel10}</p>}
            {telValido && (
              <div style={S.waNotice}>
                <span>💬</span>
                <p style={{ margin: 0, fontSize: '0.72rem', color: '#075E54' }}>Recibirás un <b>código de seguridad por WhatsApp</b> que deberás darle al repartidor.</p>
              </div>
            )}
            <button style={{ ...S.btnMain, opacity: puedeConfirmar ? 1 : 0.5, cursor: puedeConfirmar ? 'pointer' : 'not-allowed' }}
              onClick={handleOrderConfirm} disabled={!puedeConfirmar}>Continuar al Pago</button>
            <button onClick={() => setView('catalog')} style={{ background: 'none', border: 'none', color: '#888', marginTop: '10px', cursor: 'pointer' }}>Volver al menú</button>
          </div>
        </div>
      )}

      {view === 'detalles_pago' && (
        <div style={S.checkoutWrap}>
          <div style={{ ...S.checkoutCard, maxWidth: '350px' }}>
            <h3 style={{ textAlign: 'center', marginBottom: '15px' }}>Finalizar Pedido</h3>
            <div style={S.contactSum}>
              <span style={{ fontSize: '0.75rem', color: '#888' }}>📲 WhatsApp:</span>
              <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>+52 {tel3} {tel6} {tel10}</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <button onClick={() => setMetodoPago('efectivo')} style={{ ...S.btnMini, background: metodoPago === 'efectivo' ? '#FF3008' : '#eee', color: metodoPago === 'efectivo' ? 'white' : '#333' }}>💵 Efectivo</button>
              <button onClick={() => setMetodoPago('tarjeta')} style={{ ...S.btnMini, background: metodoPago === 'tarjeta' ? '#FF3008' : '#eee', color: metodoPago === 'tarjeta' ? 'white' : '#333' }}>💳 Tarjeta</button>
            </div>
            {metodoPago === 'tarjeta' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={S.tarjetaForm}>
                <label style={S.label}>Número {cardType}</label>
                <input style={S.inputCard} placeholder="0000 0000 0000 0000" value={cardNumber} onChange={e => setCardNumber(formatCard(e.target.value))} maxLength="19" />
                <label style={S.label}>Nombre</label>
                <input style={S.inputCard} placeholder="TITULAR" value={cardName} onChange={e => setCardName(e.target.value.toUpperCase())} />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input style={S.inputCard} placeholder="MM/AA" maxLength="5" value={cardExpiry} onChange={e => setCardExpiry(e.target.value)} />
                  <input style={S.inputCard} type="password" placeholder="CVV" maxLength="3" value={cardCvv} onChange={e => setCardCvv(e.target.value)} />
                </div>
              </motion.div>
            )}
            <div style={{ marginTop: '15px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
              <div style={S.rowPago}><span>Subtotal</span><span>${subtotal}</span></div>
              <div style={S.rowPago}><span style={{ color: 'green' }}>Cupón Tuxtla</span><span>-$65</span></div>
              <div style={{ ...S.rowPago, fontWeight: 'bold', fontSize: '1.2rem', marginTop: '5px' }}><span>Total</span><span>${totalFinal}</span></div>
            </div>
            <div style={S.waNotice}>
              <span>🔐</span>
              <p style={{ margin: 0, fontSize: '0.72rem', color: '#075E54' }}>Se enviará un <b>código de verificación por WhatsApp</b> al +52 {tel3}•••{tel10}</p>
            </div>
            <button style={S.btnMain} onClick={handlePedidoFinal}>Pedir Ahora 🚀</button>
          </div>
        </div>
      )}

      {view === 'tracking' && (
        <div style={{ height: '100vh', position: 'relative' }}>
          <button style={S.btnMinimize} onClick={() => { setView('catalog'); setMinimized(true); }}>
            ➕ Pedir más comida
          </button>
          <div style={S.trackHeader}>
            <h4 style={{ margin: 0, color: '#FF3008' }}>Tu pedido está en camino</h4>
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#666' }}>{address}</p>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#999' }}>📞 +52 {tel3} {tel6} {tel10}</p>
          </div>
          <DeliveryTimer seconds={seconds} />
          {repartidor && <RepartidorCard repartidor={repartidor} codigo={codigo} telefono={telefono} />}
          <MapContainer center={[16.7527, -93.1167]} zoom={15} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <MapViewHandler center={targetPos} />
            <Marker position={[16.7527, -93.1167]} icon={RestoIcon}><Popup>Cocina Central</Popup></Marker>
            <Marker position={targetPos}><Popup>Tu Casa</Popup></Marker>
            <RoutingAndMotorcycle storePos={[16.7527, -93.1167]} userPos={targetPos} seconds={seconds} />
          </MapContainer>
        </div>
      )}

      {view !== 'historial' && view !== 'calificacion' && (
        <ChatBot userName={userName} platillos={platillos} />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════
// Estilos
// ═══════════════════════════════════════════════════════════════════════
const S = {
  bgRegister:    { height: '100vh', backgroundImage: 'url(https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200)', backgroundSize: 'cover' },
  bgLogin:       { height: '100vh', backgroundImage: 'url(https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200)', backgroundSize: 'cover' },
  overlayLight:  { height: '100%', background: 'rgba(255,255,255,0.2)', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  overlayDark:   { height: '100%', background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center' },
  glassCard:     { background: 'white', padding: '30px', borderRadius: '25px', width: '320px', textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' },
  glassCardDark: { background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(12px)', padding: '30px', borderRadius: '25px', width: '340px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.2)' },
  brand:         { color: '#FF3008', marginBottom: '20px', fontWeight: '900' },
  form:          { display: 'flex', flexDirection: 'column', gap: '12px' },
  input:         { padding: '12px', borderRadius: '12px', border: '1px solid #eee', width: '100%', outline: 'none', boxSizing: 'border-box' },
  inputWhite:    { padding: '12px', borderRadius: '12px', border: 'none', background: 'white', width: '100%', outline: 'none', boxSizing: 'border-box' },
  btnMain:       { background: '#FF3008', color: 'white', border: 'none', padding: '14px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', width: '100%', marginTop: '10px', boxShadow: '0 4px 12px rgba(255,48,8,0.3)' },
  btnLogin:      { background: 'white', color: '#FF3008', border: 'none', padding: '14px', borderRadius: '12px', fontWeight: 'bold', width: '100%', cursor: 'pointer' },
  toggle:        { fontSize: '0.8rem', color: '#FF3008', cursor: 'pointer', marginTop: '10px' },
  navAuth:       { position: 'absolute', top: '20px', right: '30px', zIndex: 2000, display: 'flex', gap: '15px' },
  btnNav:        { padding: '10px 20px', borderRadius: '10px', border: '1px solid #FF3008', fontWeight: '600', cursor: 'pointer', transition: '0.3s', fontSize: '0.9rem' },
  header:        { background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '2px solid #FF3008', position: 'sticky', top: 0, zIndex: 100 },
  btnCart:       { background: '#FF3008', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer' },
  btnLogout:     { background: '#f5f5f5', border: 'none', padding: '8px 15px', borderRadius: '20px', cursor: 'pointer' },
  btnHistorial:  { background: '#fff3e0', color: '#FF3008', border: '1.5px solid #FF3008', padding: '8px 14px', borderRadius: '20px', fontWeight: '700', cursor: 'pointer', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '5px' },
  histBadge:     { background: '#FF3008', color: 'white', borderRadius: '50%', width: '18px', height: '18px', fontSize: '0.62rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900' },
  grid:          { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: '12px', padding: '15px' },
  card:          { background: 'white', borderRadius: '15px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
  cardImg:       { width: '100%', height: '100px', objectFit: 'cover' },
  optRow:        { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderTop: '1px solid #f9f9f9', marginTop: '4px' },
  btnAdd:        { background: '#FF3008', color: 'white', border: 'none', width: '24px', height: '24px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' },
  qtyBox:        { display: 'flex', gap: '6px', background: '#f0f0f0', borderRadius: '6px', padding: '3px 6px', alignItems: 'center' },
  btnQty:        { background: '#FF3008', color: 'white', border: 'none', width: '18px', height: '18px', borderRadius: '4px', cursor: 'pointer' },
  minimized:     { position: 'fixed', bottom: '20px', left: '20px', right: '20px', height: '70px', background: 'white', borderRadius: '20px', boxShadow: '0 -5px 25px rgba(0,0,0,0.1)', zIndex: 2000, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 25px', cursor: 'pointer', border: '2px solid #FF3008' },
  miniTimer:     { background: '#fdeae8', color: '#FF3008', padding: '5px 12px', borderRadius: '10px', fontWeight: 'bold', fontSize: '1rem' },
  checkoutWrap:  { display: 'flex', justifyContent: 'center', alignItems: 'flex-start', minHeight: '100vh', background: '#f9f9f9', padding: '20px', paddingTop: '40px' },
  checkoutCard:  { background: 'white', padding: '30px', borderRadius: '25px', width: '100%', maxWidth: '380px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' },
  itemList:      { maxHeight: '200px', overflowY: 'auto', margin: '15px 0' },
  cartRow:       { display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '8px 0', borderBottom: '1px solid #f9f9f9' },
  inputAddr:     { width: '100%', padding: '14px', borderRadius: '15px', border: '2px solid #f0f0f0', textAlign: 'center', outline: 'none', marginBottom: '12px', boxSizing: 'border-box' },
  sectionLbl:    { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: '600', color: '#555', marginBottom: '8px', textAlign: 'left' },
  phoneWrap:     { display: 'flex', alignItems: 'center', border: '2px solid #f0f0f0', borderRadius: '15px', overflow: 'hidden', marginBottom: '6px', background: 'white', transition: 'border-color 0.2s' },
  phonePrefix:   { display: 'flex', alignItems: 'center', gap: '6px', background: '#f5f5f5', padding: '14px', borderRight: '2px solid #f0f0f0', whiteSpace: 'nowrap', userSelect: 'none' },
  inputPhone:    { flex: 1, padding: '14px 12px', border: 'none', outline: 'none', fontSize: '1.05rem', letterSpacing: '3px', textAlign: 'center', fontWeight: '600', background: 'transparent' },
  phoneErr:      { color: '#FF3008', fontSize: '0.72rem', margin: '0 0 10px', textAlign: 'left' },
  phoneOk:       { color: '#28a745', fontSize: '0.75rem', fontWeight: '600', margin: '0 0 10px', textAlign: 'center', background: '#f0fff4', padding: '6px 12px', borderRadius: '8px' },
  waNotice:      { display: 'flex', alignItems: 'flex-start', gap: '8px', background: '#e6f9f0', border: '1px solid #b2dfdb', borderRadius: '12px', padding: '10px 14px', margin: '12px 0', textAlign: 'left' },
  contactSum:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8f9fa', borderRadius: '10px', padding: '10px 14px', marginBottom: '15px', border: '1px solid #eee' },
  btnMini:       { border: 'none', padding: '10px', borderRadius: '10px', flex: 1, cursor: 'pointer', fontWeight: '600' },
  tarjetaForm:   { background: '#fdfdfd', padding: '15px', borderRadius: '15px', border: '1px solid #eee', marginTop: '10px' },
  label:         { fontSize: '0.7rem', color: '#888', display: 'block', marginBottom: '2px', textAlign: 'left' },
  inputCard:     { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #eee', marginBottom: '8px', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' },
  rowPago:       { display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', margin: '4px 0' },
  trackHeader:   { position: 'absolute', top: '20px', left: '20px', zIndex: 1000, background: 'white', padding: '12px 20px', borderRadius: '15px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', borderLeft: '5px solid #FF3008' },
  timerOverlay:  { position: 'absolute', top: '20px', right: '20px', zIndex: 1000, background: 'white', padding: '15px', borderRadius: '20px', width: '220px', textAlign: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' },
  stepperRow:    { display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' },
  stepDot:       { width: '10px', height: '10px', borderRadius: '50%', transition: '0.3s' },
  stepLine:      { width: '30px', height: '3px', transition: '0.3s' },
  btnMinimize:   { position: 'absolute', bottom: '30px', left: '50%', transform: 'translateX(-50%)', zIndex: 1001, background: '#FF3008', color: 'white', border: 'none', padding: '15px 25px', borderRadius: '30px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', gap: '10px' },
  repartidorCard:{ position: 'absolute', bottom: 20, left: 20, zIndex: 1000, background: 'white', padding: '20px', borderRadius: '25px', boxShadow: '0 4px 25px rgba(0,0,0,0.12)', width: '300px', borderLeft: '5px solid #25D366' },
  avatar:        { width: 55, height: 55, borderRadius: '50%', objectFit: 'cover', border: '3px solid #FF3008' },
  codigoEntrega: { background: '#FFF5F2', padding: '15px', borderRadius: '15px', margin: '15px 0', textAlign: 'center', border: '1.5px dashed #FF3008' },
  numContainer:  { display: 'flex', justifyContent: 'center', gap: '8px' },
  numDigit:      { fontSize: '1.4rem', fontWeight: 'bold', color: '#FF3008', background: 'white', padding: '5px 10px', borderRadius: '8px', boxShadow: '0 2px 6px rgba(255,48,8,0.18)', border: '1.5px solid #FFD0C8' },
  btnWhatsapp:   { width: '100%', background: '#25D366', color: 'white', border: 'none', padding: '12px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' },
  fullOverlay:   { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', zIndex: 5000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '16px' },
  ratingCard:    { background: 'white', borderRadius: '28px', width: '100%', maxWidth: '400px', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' },
  ratingHeader:  { background: 'linear-gradient(135deg,#FF3008,#ff6b3d)', padding: '28px 24px 22px', textAlign: 'center' },
  tagBtn:        { border: 'none', padding: '7px 14px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '600', cursor: 'pointer', transition: 'all 0.15s' },
  textArea:      { width: '100%', padding: '12px', borderRadius: '12px', border: '1.5px solid #eee', outline: 'none', fontSize: '0.85rem', resize: 'none', fontFamily: "'Poppins',sans-serif", boxSizing: 'border-box' },
  histContainer: { position: 'fixed', inset: 0, background: '#f8f9fa', zIndex: 4000, overflowY: 'auto' },
  histHeader:    { background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '2px solid #FF3008', position: 'sticky', top: 0, zIndex: 10 },
  btnBack:       { background: 'none', border: 'none', color: '#FF3008', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer' },
  histCard:      { background: 'white', borderRadius: '18px', padding: '16px', boxShadow: '0 3px 12px rgba(0,0,0,0.06)', cursor: 'pointer', transition: 'border 0.2s' },
  pedidoBadge:   { background: '#fdeae8', color: '#FF3008', padding: '2px 8px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: '900', letterSpacing: '0.5px' },
  estadoBadge:   { padding: '2px 10px', borderRadius: '8px', fontSize: '0.68rem', fontWeight: '700' },
};

export default TuxtlaFoodApp;