import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function EleveDashboard() {
  const [voyages, setVoyages] = useState([]);
  const [message, setMessage] = useState('');

  const fetchVoyages = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/voyages/');
      setVoyages(res.data);
    } catch (err) {
      console.error("Erreur chargement voyages", err);
    }
  };

  useEffect(() => {
    fetchVoyages();
  }, []);

  const handleInscription = async (voyageId) => {
    // Dans une vraie application, l'ID de l'élève serait récupéré via le JWT ou la session.
    // Pour cet exemple simple, nous allons supposer que l'élève a l'ID 2 (à adapter selon la BDD).
    const eleveId = 2; 

    try {
      await axios.post('http://localhost:8000/api/inscriptions/', {
        eleve: eleveId,
        voyage: voyageId,
        statut: 'CONFIRMEE'
      });
      setMessage('Inscription réussie !');
      fetchVoyages(); // Mettre à jour les places restantes
      
      // Effacer le message après 3 secondes
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error("Erreur d'inscription", err);
      setMessage("Erreur lors de l'inscription (peut-être êtes-vous déjà inscrit ?)");
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
      <h1 className="animate-fade-in" style={{ textAlign: 'center', marginBottom: '2rem' }}>Espace Élève : Voyages Disponibles</h1>
      
      {message && (
        <div style={{ padding: '1rem', background: 'var(--secondary)', color: 'white', borderRadius: '8px', marginBottom: '1rem', textAlign: 'center' }} className="animate-fade-in">
          {message}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
        {voyages.length === 0 ? (
          <p style={{ textAlign: 'center', width: '100%' }}>Aucun voyage disponible pour le moment.</p>
        ) : (
          voyages.map((voyage, index) => (
            <div key={voyage.id} className={`glass-card animate-fade-in delay-${(index % 3 + 1) * 100}`}>
              <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>{voyage.titre}</h2>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>📍 {voyage.lieu}</h3>
              
              <p style={{ marginBottom: '1rem', minHeight: '60px' }}>{voyage.description}</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                <span>📅 {new Date(voyage.date_sortie).toLocaleDateString('fr-FR')}</span>
                <span style={{ fontWeight: 'bold' }}>💰 {voyage.tarif} €</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: voyage.places_restantes > 0 ? 'var(--secondary)' : 'var(--error)' }}>
                  {voyage.places_restantes} places restantes
                </span>
                <button 
                  className="btn btn-primary" 
                  onClick={() => handleInscription(voyage.id)}
                  disabled={voyage.places_restantes === 0}
                  style={{ opacity: voyage.places_restantes === 0 ? 0.5 : 1, cursor: voyage.places_restantes === 0 ? 'not-allowed' : 'pointer' }}
                >
                  {voyage.places_restantes === 0 ? 'Complet' : "S'inscrire"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
