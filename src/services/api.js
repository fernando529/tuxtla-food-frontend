import axios from 'axios';

const api = axios.create({
  baseURL: 'http://3.83.222.183:8000/api',
});

// --- AUTENTICACIÓN ---
export const registerUser = async (userData) => {
  try {
    const response = await api.post('/register', userData);
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || "Error al registrar usuario";
  }
};

export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/login', credentials);
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || "Credenciales incorrectas";
  }
};

export default api;