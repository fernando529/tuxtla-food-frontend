import React, { useState, useEffect } from 'react';

const DoorDashApp = () => {
  // --- ESTADOS DE CONTROL ---
  const [view, setView] = useState('presentation'); 
  const [authMode, setAuthMode] = useState('register'); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [cart, setCart] = useState([]);
  const [userData, setUserData] = useState({ nombre: '', email: '', password: '', telefono: '' }); 

  // --- LÓGICA DEL MAPA DE RASTREO ---
  const [orderStatus, setOrderStatus] = useState('preparing'); 
  const [riderPos, setRiderPos] = useState({ x: 10, y: 80 });

  useEffect(() => {
    let timer;
    if (view === 'tracking') {
      setOrderStatus('preparing');
      setRiderPos({ x: 10, y: 80 });
      
      timer = setInterval(() => {
        setRiderPos(prev => {
          if (prev.x < 85) {
            if (prev.x > 30) setOrderStatus('shipping');
            return { ...prev, x: prev.x + 2 };
          }
          setOrderStatus('delivered');
          clearInterval(timer);
          return prev;
        });
      }, 500);
    }
    return () => clearInterval(timer);
  }, [view]);

  // --- CATÁLOGO DE COMIDA ---
  const foodCatalog = [
    { id: 1, nombre: "Hamburguesa Angus", precio: 120, img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500" },
    { id: 2, nombre: "Pizza Pepperoni", precio: 180, img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=500" },
    { id: 3, nombre: "Sushi Variado", precio: 150, img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500" },
    { id: 4, nombre: "Ensalada César", precio: 95, img: "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=500" }
  ];

  // --- MANEJADORES DE EVENTOS ---
  const handleInputChange = (e) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (authMode === 'register') {
      if (!userData.email.includes('@') || !userData.email.includes('.')) {
        alert("Por favor ingrese un correo válido");
        return;
      }
      alert("registro exitoso");
      setAuthMode('login');
      setUserData({ ...userData, password: '' });
    } else {
      setIsLoggedIn(true);
      setView('catalog');
      window.scrollTo(0, 0);
    }
  };

  const scrollToAuth = () => {
    document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.navBrand} onClick={() => setView('presentation')}>🍔 Tuxtla Food</div>
        <div style={styles.navLinks}>
          {!isLoggedIn ? (
            <>
              <span style={styles.navTextLink} onClick={() => { setAuthMode('register'); scrollToAuth(); }}>Sign Up</span>
              <button style={styles.btnNavSignIn} onClick={() => { setAuthMode('login'); scrollToAuth(); }}>Sign In</button>
            </>
          ) : (
            <div style={styles.userProfile}>
              <span style={styles.welcomeMsg}>Bienvenido, <strong>{userData.nombre || "Usuario"}</strong></span>
              <button style={styles.btnLogout} onClick={() => { setIsLoggedIn(false); setView('presentation'); setCart([]); }}>Salir</button>
            </div>
          )}
        </div>
      </nav>

      {view === 'presentation' && (
        <>
          <header style={styles.hero}>
            <div style={styles.heroOverlay}>
              <h1 style={styles.heroTitle}>Future-Ready Orders, Delivered On Time</h1>
              <button style={styles.btnHero} onClick={scrollToAuth}>Order Now</button>
            </div>
          </header>
          <section id="auth-section" style={styles.authSection}>
            <div style={styles.authCard}>
              <form onSubmit={handleAuthSubmit}>
                <h3 style={styles.brandLogo}>DoorDash</h3>
                {authMode === 'register' && (
                  <>
                    <input name="nombre" placeholder="Nombre completo" style={styles.input} onChange={handleInputChange} required />
                    <input name="telefono" placeholder="Teléfono" style={styles.input} onChange={handleInputChange} required />
                  </>
                )}
                <input name="email" type="email" placeholder="Email" style={styles.input} onChange={handleInputChange} required />
                <input name="password" type="password" placeholder="Contraseña" style={styles.input} onChange={handleInputChange} required />
                <button type="submit" style={styles.btnSubmit}>{authMode === 'register' ? 'Crear Usuario' : 'Entrar'}</button>
                <p onClick={() => setAuthMode(authMode === 'register' ? 'login' : 'register')} style={styles.toggleLink}>
                   {authMode === 'register' ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate"}
                </p>
              </form>
            </div>
          </section>
        </>
      )}

      {view === 'catalog' && (
        <main style={styles.catalogContainer}>
          <div style={styles.catalogLayout}>
            <div style={styles.foodGrid}>
              {foodCatalog.map(item => (
                <div key={item.id} style={styles.foodCard}>
                  <img src={item.img} style={styles.foodImg} alt={item.nombre} />
                  <div style={styles.foodInfo}>
                    <h3>{item.nombre}</h3>
                    <p style={styles.foodPrice}>${item.precio}.00</p>
                    <button style={styles.btnAdd} onClick={() => setCart([...cart, item])}>Agregar</button>
                  </div>
                </div>
              ))}
            </div>
            <aside style={styles.cartAside}>
              <h3>Tu Carrito</h3>
              {cart.length === 0 ? <p>Vacío</p> : cart.map((item, i) => <div key={i} style={styles.cartItem}>{item.nombre} - ${item.precio}</div>)}
              <button style={styles.btnPay} onClick={() => setView('tracking')} disabled={cart.length === 0}>Pagar y Rastrear</button>
            </aside>
          </div>
        </main>
      )}

      {view === 'tracking' && (
        <div style={styles.mapContainer}>
          <h2>Rastreando tu pedido en Tuxtla</h2>
          <div style={styles.mapArea}>
            <div style={{ ...styles.rider, left: `${riderPos.x}%`, top: `${riderPos.y}%` }}>🏍️</div>
            <div style={styles.homeIcon}>🏠</div>
          </div>
          <div style={styles.statusBox}>
            <p>Estado: <strong>{orderStatus === 'preparing' ? 'Preparando' : orderStatus === 'shipping' ? 'En camino' : '¡Entregado!'}</strong></p>
            <button onClick={() => setView('catalog')} style={styles.btnBack}>Volver al menú</button>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: { minHeight: '100vh', background: '#f8f9fa', fontFamily: 'sans-serif' },
  navbar: { display: 'flex', justifyContent: 'space-between', padding: '15px 5%', background: 'white', position: 'fixed', width: '100%', zIndex: 10, boxShadow: '0 2px 5px rgba(0,0,0,0.1)', boxSizing: 'border-box', top: 0 },
  navBrand: { fontSize: '1.5rem', fontWeight: 'bold', cursor: 'pointer' },
  navLinks: { display: 'flex', gap: '15px', alignItems: 'center' },
  btnNavSignIn: { background: '#FF3008', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer' },
  hero: { height: '50vh', backgroundImage: 'url("https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1000")', backgroundSize: 'cover', backgroundPosition: 'center', marginTop: '60px' },
  heroOverlay: { height: '100%', background: 'rgba(0,0,0,0.4)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'white' },
  authSection: { padding: '50px 0', display: 'flex', justifyContent: 'center' },
  authCard: { background: 'white', padding: '30px', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', width: '350px', textAlign: 'center' },
  input: { width: '100%', padding: '10px', margin: '10px 0', borderRadius: '5px', border: '1px solid #ddd', boxSizing: 'border-box' },
  btnSubmit: { width: '100%', padding: '10px', background: '#FF3008', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' },
  toggleLink: { color: '#007bff', cursor: 'pointer', marginTop: '15px', fontSize: '0.9rem' },
  catalogContainer: { paddingTop: '100px' },
  catalogLayout: { display: 'flex', padding: '0 5%', gap: '20px' },
  foodGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px', flex: 3 },
  foodCard: { background: 'white', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' },
  foodImg: { width: '100%', height: '180px', objectFit: 'cover' },
  foodInfo: { padding: '15px' },
  foodPrice: { color: '#FF3008', fontWeight: 'bold', fontSize: '1.2rem' },
  cartAside: { flex: 1, background: 'white', padding: '20px', borderRadius: '10px', height: 'fit-content', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' },
  cartItem: { padding: '10px 0', borderBottom: '1px solid #eee' },
  btnPay: { width: '100%', padding: '10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginTop: '15px', fontWeight: 'bold' },
  mapContainer: { paddingTop: '120px', textAlign: 'center' },
  mapArea: { width: '80%', height: '350px', background: '#e9ecef', margin: '20px auto', position: 'relative', borderRadius: '15px', border: '2px solid #ddd' },
  rider: { position: 'absolute', fontSize: '2.5rem', transition: 'all 0.5s linear' },
  homeIcon: { position: 'absolute', right: '5%', top: '75%', fontSize: '3rem' },
  btnBack: { padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', marginTop: '15px' }
};

export default DoorDashApp;