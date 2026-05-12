import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      // 1. Obtenir le token
      const res = await axios.post('http://localhost:8000/api/token/', {
        username,
        password
      });
      const { access, refresh } = res.data;
      
      // Décoder le token pour avoir l'ID utilisateur
      const base64Url = access.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(window.atob(base64));
      const userId = payload.user_id;

      // 2. Obtenir les détails de l'utilisateur pour connaître son rôle
      const userRes = await axios.get(`http://localhost:8000/api/utilisateurs/${userId}/`);
      const user = userRes.data;

      // 3. Stocker dans le localStorage
      localStorage.setItem('accessToken', access);
      localStorage.setItem('refreshToken', refresh);
      localStorage.setItem('userId', userId);
      localStorage.setItem('username', user.username);
      localStorage.setItem('is_admin', user.is_admin);
      localStorage.setItem('is_eleve', user.is_eleve);

      // 4. Rediriger selon le rôle
      if (user.is_admin) {
        navigate('/admin');
      } else {
        navigate('/eleve');
      }
    } catch (err) {
      console.error(err);
      setError("Identifiants incorrects ou problème de connexion au serveur.");
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', width: '100%' }}>
      <div className="glass-card animate-fade-in" style={{ width: '100%', maxWidth: '400px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', fontSize: '1.5rem' }}>Connexion VoyageScolaire</h2>
        <form onSubmit={handleLogin}>
          <div className="input-group delay-100 animate-fade-in">
            <label className="input-label">Nom d'utilisateur</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="Ex: eleve123 ou admin" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required 
            />
          </div>
          <div className="input-group delay-200 animate-fade-in">
            <label className="input-label">Mot de passe</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>
          {error && <p style={{ color: 'var(--danger)', fontSize: '0.9rem', textAlign: 'center', marginTop: '1rem' }}>{error}</p>}
          <button type="submit" className="btn btn-primary delay-200 animate-fade-in" style={{ width: '100%', marginTop: '1rem' }}>
            Se connecter
          </button>
        </form>
      </div>
    </div>
  );
}
