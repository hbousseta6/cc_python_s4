import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000/api';

export default function EleveDashboard() {
  const [activeTab, setActiveTab] = useState('voyages');
  const [voyages, setVoyages] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [toast, setToast] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const eleveId = localStorage.getItem('userId');
  
  useEffect(() => {
    if (!eleveId) {
      window.location.href = '/login';
    }
  }, [eleveId]);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchVoyages = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/voyages/`);
      setVoyages(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchInscriptions = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/inscriptions/?eleve=${eleveId}`);
      setInscriptions(res.data);
    } catch (err) { console.error(err); }
  }, [eleveId]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/notifications/?utilisateur=${eleveId}`);
      setNotifications(res.data);
    } catch (err) { console.error(err); }
  }, [eleveId]);

  const fetchPaiements = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/paiements/?eleve_id=${eleveId}`);
      setPaiements(res.data);
    } catch (err) { console.error(err); }
  }, [eleveId]);

  useEffect(() => {
    fetchVoyages();
    fetchInscriptions();
    fetchNotifications();
    fetchPaiements();
  }, [fetchVoyages, fetchInscriptions, fetchNotifications, fetchPaiements]);

  // Handle Stripe Success/Cancel redirects
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const sessionId = query.get('session_id');
    
    if (query.get('success') && sessionId) {
      axios.post(`${API}/verify-checkout-session/`, { session_id: sessionId })
        .then(() => {
          showToast('🎉 Paiement réussi et inscription confirmée !');
          fetchInscriptions();
          fetchPaiements();
        })
        .catch((err) => {
          console.error(err);
          showToast('Erreur lors de la vérification du paiement.', 'warning');
        })
        .finally(() => {
          window.history.replaceState(null, '', window.location.pathname);
        });
    } else if (query.get('success')) {
      showToast('🎉 Paiement réussi et inscription confirmée !');
      window.history.replaceState(null, '', window.location.pathname);
    }
    
    if (query.get('canceled')) {
      showToast('Paiement annulé. Vous pouvez réessayer plus tard.', 'error');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [fetchInscriptions, fetchPaiements]);

  // Check if student is already registered for a trip (confirmed or pending)
  const getInscriptionStatus = (voyageId) => {
    return inscriptions.find(i => i.voyage === voyageId && (i.statut === 'CONFIRMEE' || i.statut === 'EN_ATTENTE'));
  };

  const handleInscriptionClick = async (voyage) => {
    try {
      const response = await axios.post(`${API}/create-checkout-session/`, {
        voyage_id: voyage.id,
        eleve_id: eleveId
      });
      // Redirect to Stripe
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || err.response?.data?.detail || "Erreur lors de la redirection vers Stripe.";
      showToast(msg, 'error');
    }
  };

  const handleAnnuler = async (inscriptionId) => {
    try {
      await axios.post(`${API}/inscriptions/${inscriptionId}/annuler/`);
      showToast('Inscription annulée');
      fetchInscriptions();
      fetchVoyages();
    } catch (err) {
      showToast("Erreur d'annulation", 'error');
    }
  };

  const handleMarkRead = async (notifId) => {
    try {
      await axios.post(`${API}/notifications/${notifId}/mark_read/`);
      fetchNotifications();
    } catch (err) { console.error(err); }
  };

  // Filter voyages
  const filteredVoyages = voyages.filter(v => {
    const matchSearch = v.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        v.lieu.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSearch && v.is_active;
  });

  const unreadCount = notifications.filter(n => !n.lue).length;

  const tabs = [
    { key: 'voyages', label: '🗺️ Voyages' },
    { key: 'inscriptions', label: '📝 Mes Inscriptions' },
    { key: 'paiements', label: '💳 Mes Paiements' },
    { key: 'notifications', label: `🔔 Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
    { key: 'profil', label: '👤 Mon Profil' },
  ];

  return (
    <div style={{ padding: '1.5rem 2rem', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      {/* Logout */}
      <a href="/login" className="btn btn-secondary btn-sm logout-btn">⬅ Déconnexion</a>

      {/* Header */}
      <div className="page-header animate-fade-in">
        <h1>🎓 Espace Élève</h1>
        <p>Découvrez les voyages scolaires, gérez vos inscriptions et notifications</p>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      {/* Tab Navigation */}
      <nav className="tab-nav animate-fade-in delay-100">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* ============ VOYAGES ============ */}
      {activeTab === 'voyages' && (
        <div className="animate-fade-in">
          <div className="search-bar">
            <span className="search-icon">🔍</span>
            <input type="text" placeholder="Rechercher un voyage par titre ou lieu..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>

          {filteredVoyages.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🗺️</span>
              <p>Aucun voyage disponible pour le moment</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredVoyages.map((voyage, index) => {
                const alreadyRegistered = getInscriptionStatus(voyage.id);
                const isFull = voyage.places_restantes === 0;
                const isClosed = new Date() > new Date(new Date(voyage.date_sortie).getTime() - 3 * 24 * 60 * 60 * 1000);

                return (
                  <div key={voyage.id} className={`glass-card voyage-card animate-fade-in`} style={{ animationDelay: `${(index % 6) * 80}ms` }}>
                    <div className="voyage-card-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                        <h2 style={{ color: 'var(--primary)', fontSize: '1.15rem', flex: 1 }}>{voyage.titre}</h2>
                        <span className={`badge ${isClosed ? 'badge-annulee' : isFull ? 'badge-annulee' : 'badge-active'}`} style={{ flexShrink: 0, marginLeft: '0.5rem' }}>
                          {isClosed ? 'Fermé' : isFull ? 'Complet' : 'Ouvert'}
                        </span>
                      </div>
                      
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        📍 {voyage.lieu}
                      </p>
                      
                      <p style={{ marginBottom: '1rem', fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text)', minHeight: '50px' }}>
                        {voyage.description.length > 120 ? voyage.description.substring(0, 120) + '...' : voyage.description}
                      </p>
                      
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <span>📅 {new Date(voyage.date_sortie).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                        <span style={{ fontWeight: 600, color: 'var(--warning)' }}>💰 {voyage.tarif} MAD</span>
                      </div>
                    </div>

                    <div className="voyage-card-footer">
                      <span style={{ fontSize: '0.85rem', color: isFull ? 'var(--danger)' : 'var(--secondary)', fontWeight: 500 }}>
                        💺 {voyage.places_restantes}/{voyage.places_max} places
                      </span>
                      
                      {alreadyRegistered ? (
                        <span className={`badge ${alreadyRegistered.statut === 'CONFIRMEE' ? 'badge-confirmee' : 'badge-warning'}`} style={{ padding: '0.4rem 0.8rem' }}>
                          {alreadyRegistered.statut === 'CONFIRMEE' ? '✅ Inscrit' : '⏳ Paiement en cours'}
                        </span>
                      ) : isClosed ? (
                        <span className="badge badge-annulee" style={{ padding: '0.4rem 0.8rem' }}>🚫 Clôturé</span>
                      ) : (
                        <button 
                          className={`btn ${isFull ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                          onClick={() => handleInscriptionClick(voyage)}
                          disabled={isFull}
                        >
                          {isFull ? '⏳ Liste d\'attente' : "✍️ S'inscrire & Payer"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============ MES INSCRIPTIONS ============ */}
      {activeTab === 'inscriptions' && (
        <div className="animate-fade-in">
          <div className="section-header">
            <h2>📝 Mes Inscriptions</h2>
            <span className="badge badge-confirmee" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
              {inscriptions.filter(i => i.statut === 'CONFIRMEE').length} active(s)
            </span>
          </div>

          {inscriptions.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📝</span>
              <p>Vous n'êtes inscrit à aucun voyage</p>
              <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setActiveTab('voyages')}>
                Découvrir les voyages
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {inscriptions.map((insc, index) => (
                <div key={insc.id} className="glass-card-static animate-fade-in" style={{ animationDelay: `${index * 80}ms`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.4rem' }}>
                      {insc.voyage_details?.titre || `Voyage #${insc.voyage}`}
                    </h3>
                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                      <span>📍 {insc.voyage_details?.lieu}</span>
                      <span>📅 {insc.voyage_details?.date_sortie ? new Date(insc.voyage_details.date_sortie).toLocaleDateString('fr-FR') : ''}</span>
                      <span>💰 {insc.voyage_details?.tarif} MAD</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`badge ${insc.statut === 'CONFIRMEE' ? 'badge-confirmee' : insc.statut === 'EN_ATTENTE' ? 'badge-warning' : 'badge-annulee'}`}>
                      {insc.statut === 'CONFIRMEE' ? '✅ Confirmée' : insc.statut === 'EN_ATTENTE' ? '⏳ En attente' : '❌ Annulée'}
                    </span>
                    {insc.statut === 'CONFIRMEE' && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleAnnuler(insc.id)}>
                        Annuler
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ MES PAIEMENTS ============ */}
      {activeTab === 'paiements' && (
        <div className="animate-fade-in">
          <div className="section-header">
            <h2>💳 Mes Paiements</h2>
            <span className="badge badge-en-attente" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
              {paiements.filter(p => p.statut === 'EN_ATTENTE').length} en attente
            </span>
          </div>

          {paiements.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">💳</span>
              <p>Vous n'avez aucun paiement enregistré</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {paiements.map((p, index) => (
                <div key={p.id} className="glass-card-static animate-fade-in" style={{ animationDelay: `${index * 80}ms`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '0.4rem' }}>
                      {p.voyage_titre}
                    </h3>
                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                      <span>💰 Montant : {p.montant} MAD</span>
                      <span>📅 Mis à jour : {new Date(p.date_paiement).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`badge ${p.statut === 'COMPLETE' ? 'badge-confirmee' : p.statut === 'ECHOUE' ? 'badge-annulee' : 'badge-en-attente'}`}>
                      {p.statut === 'COMPLETE' ? '✅ Réglé' : p.statut === 'ECHOUE' ? '❌ Échoué' : '⏳ En attente'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ NOTIFICATIONS ============ */}
      {activeTab === 'notifications' && (
        <div className="animate-fade-in">
          <div className="section-header">
            <h2>🔔 Mes Notifications</h2>
            {unreadCount > 0 && (
              <span className="badge badge-en-attente" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
                {unreadCount} non lue(s)
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🔔</span>
              <p>Aucune notification</p>
            </div>
          ) : (
            <div className="notif-list">
              {notifications.map((notif, index) => (
                <div
                  key={notif.id}
                  className={`notif-item ${!notif.lue ? 'notif-unread' : ''} animate-fade-in`}
                  style={{ animationDelay: `${index * 60}ms`, cursor: !notif.lue ? 'pointer' : 'default' }}
                  onClick={() => !notif.lue && handleMarkRead(notif.id)}
                >
                  <div className={`notif-dot ${notif.lue ? 'read' : ''}`}></div>
                  <div className="notif-body">
                    <div className="notif-message">{notif.message}</div>
                    <div className="notif-time">
                      {new Date(notif.date_creation).toLocaleString('fr-FR', {
                        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ PROFIL ============ */}
      {activeTab === 'profil' && (
        <div className="animate-fade-in" style={{ maxWidth: '500px', margin: '0 auto' }}>
          <div className="glass-card-static">
            <div className="profile-card">
              <div className="profile-avatar">
                🎓
              </div>
              <div className="profile-name">Élève #{eleveId}</div>
              <div className="profile-role">Compte Élève</div>
              
              <div style={{ width: '100%', marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(15,23,42,0.4)', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Inscriptions actives</span>
                  <span style={{ fontWeight: 600, color: 'var(--secondary)' }}>{inscriptions.filter(i => i.statut === 'CONFIRMEE').length}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(15,23,42,0.4)', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Paiements en attente</span>
                  <span style={{ fontWeight: 600, color: 'var(--warning)' }}>{paiements.filter(p => p.statut === 'EN_ATTENTE').length}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(15,23,42,0.4)', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Notifications non lues</span>
                  <span style={{ fontWeight: 600, color: 'var(--warning)' }}>{unreadCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(15,23,42,0.4)', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Total voyages disponibles</span>
                  <span style={{ fontWeight: 600, color: 'var(--info)' }}>{voyages.filter(v => v.is_active).length}</span>
                </div>
              </div>

              <button onClick={() => { localStorage.clear(); window.location.href = '/login'; }} className="btn btn-danger" style={{ marginTop: '1.5rem', width: '100%' }}>
                🚪 Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
