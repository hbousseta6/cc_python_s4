import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    // Logic temporaire pour démonstration
    if (username === 'admin') {
      navigate('/admin');
    } else {
      navigate('/eleve');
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
          <button type="submit" className="btn btn-primary delay-200 animate-fade-in" style={{ width: '100%', marginTop: '1rem' }}>
            Se connecter
          </button>
        </form>
      </div>
    </div>
  );
}
