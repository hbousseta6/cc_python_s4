import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function AdminDashboard() {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [voyages, setVoyages] = useState([]);
  
  const [newUser, setNewUser] = useState({ username: '', password: '', is_eleve: true, is_admin: false });
  const [newVoyage, setNewVoyage] = useState({ titre: '', lieu: '', description: '', date_sortie: '', places_max: '', tarif: '' });

  const fetchUtilisateurs = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/utilisateurs/');
      setUtilisateurs(res.data);
    } catch (err) {
      console.error("Erreur chargement utilisateurs", err);
    }
  };

  const fetchVoyages = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/voyages/');
      setVoyages(res.data);
    } catch (err) {
      console.error("Erreur chargement voyages", err);
    }
  };

  useEffect(() => {
    fetchUtilisateurs();
    fetchVoyages();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:8000/api/utilisateurs/', newUser);
      setNewUser({ username: '', password: '', is_eleve: true, is_admin: false });
      fetchUtilisateurs();
    } catch (err) {
      console.error("Erreur création utilisateur", err);
    }
  };

  const handleCreateVoyage = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:8000/api/voyages/', newVoyage);
      setNewVoyage({ titre: '', lieu: '', description: '', date_sortie: '', places_max: '', tarif: '' });
      fetchVoyages();
    } catch (err) {
      console.error("Erreur création voyage", err);
    }
  };

  return (
    <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <h1 className="animate-fade-in" style={{ textAlign: 'center', marginBottom: '1rem' }}>Tableau de bord Administrateur</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        
        {/* Gestion des Utilisateurs */}
        <div className="glass-card animate-fade-in delay-100">
          <h2>Gestion des Utilisateurs</h2>
          
          <form onSubmit={handleCreateUser} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input className="input-field" type="text" placeholder="Nom d'utilisateur" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} required />
            <input className="input-field" type="password" placeholder="Mot de passe" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} required />
            <div style={{ display: 'flex', gap: '1rem' }}>
              <label>
                <input type="checkbox" checked={newUser.is_eleve} onChange={e => setNewUser({...newUser, is_eleve: e.target.checked})} /> Élève
              </label>
              <label>
                <input type="checkbox" checked={newUser.is_admin} onChange={e => setNewUser({...newUser, is_admin: e.target.checked})} /> Admin
              </label>
            </div>
            <button type="submit" className="btn btn-primary">Créer Utilisateur</button>
          </form>

          <div style={{ marginTop: '2rem' }}>
            <h3>Liste des utilisateurs</h3>
            <ul style={{ listStyleType: 'none', padding: 0, marginTop: '1rem' }}>
              {utilisateurs.map(u => (
                <li key={u.id} style={{ padding: '0.5rem', borderBottom: '1px solid var(--surface-border)' }}>
                  {u.username} - {u.is_admin ? 'Admin' : 'Élève'}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Gestion des Voyages */}
        <div className="glass-card animate-fade-in delay-200">
          <h2>Gestion des Voyages</h2>
          
          <form onSubmit={handleCreateVoyage} style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input className="input-field" type="text" placeholder="Titre" value={newVoyage.titre} onChange={e => setNewVoyage({...newVoyage, titre: e.target.value})} required />
            <input className="input-field" type="text" placeholder="Lieu" value={newVoyage.lieu} onChange={e => setNewVoyage({...newVoyage, lieu: e.target.value})} required />
            <textarea className="input-field" placeholder="Description" value={newVoyage.description} onChange={e => setNewVoyage({...newVoyage, description: e.target.value})} required style={{ resize: 'vertical' }}></textarea>
            <input className="input-field" type="datetime-local" value={newVoyage.date_sortie} onChange={e => setNewVoyage({...newVoyage, date_sortie: e.target.value})} required />
            <input className="input-field" type="number" placeholder="Places max" value={newVoyage.places_max} onChange={e => setNewVoyage({...newVoyage, places_max: e.target.value})} required />
            <input className="input-field" type="number" step="0.01" placeholder="Tarif (€)" value={newVoyage.tarif} onChange={e => setNewVoyage({...newVoyage, tarif: e.target.value})} required />
            
            <button type="submit" className="btn btn-primary">Créer Voyage</button>
          </form>

          <div style={{ marginTop: '2rem' }}>
            <h3>Liste des voyages</h3>
            <ul style={{ listStyleType: 'none', padding: 0, marginTop: '1rem' }}>
              {voyages.map(v => (
                <li key={v.id} style={{ padding: '0.5rem', borderBottom: '1px solid var(--surface-border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span><strong>{v.titre}</strong> - {v.lieu}</span>
                  <span style={{ color: 'var(--secondary)' }}>{v.places_restantes} places</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
}
