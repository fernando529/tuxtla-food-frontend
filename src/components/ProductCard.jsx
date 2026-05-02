import React from 'react';

export default function ProductCard({ producto, onAdd }) {
  const getImageUrl = (name) => {
    return new URL(`../assets/${name}`, import.meta.url).href;
  };

  return (
    <div style={{ 
      display: 'flex', padding: '15px', background: '#fff', 
      borderRadius: '15px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', 
      alignItems: 'center', marginBottom: '12px', position: 'relative' 
    }}>
      <div style={{ flex: 1 }}>
        <h4 style={{ margin: '0 0 5px 0', fontSize: '1rem', color: '#333' }}>{producto.nombre}</h4>
        <p style={{ fontSize: '0.8rem', color: '#777', marginBottom: '8px', paddingRight: '15px' }}>{producto.desc}</p>
        <span style={{ fontWeight: 'bold', color: '#333', fontSize: '1.1rem' }}>${producto.precio}.00</span>
      </div>
      
      <div style={{ position: 'relative' }}>
        <img 
          src={getImageUrl(producto.imagen)} 
          alt={producto.nombre} 
          style={{ width: '95px', height: '95px', borderRadius: '12px', objectFit: 'cover' }}
          onError={(e) => e.target.src = 'https://via.placeholder.com/95?text=Comida'}
        />
        {/* BOTÓN DE AGREGAR (+) */}
        <button 
          onClick={() => onAdd(producto)}
          style={{ 
            position: 'absolute', bottom: '-8px', right: '-8px',
            backgroundColor: '#ff3008', color: '#fff', border: 'none', 
            width: '32px', height: '32px', borderRadius: '50%', 
            fontSize: '1.4rem', fontWeight: 'bold', cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.3)', display: 'flex',
            alignItems: 'center', justifyContent: 'center'
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}