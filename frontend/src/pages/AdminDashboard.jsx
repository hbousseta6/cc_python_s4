import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000/api';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [voyages, setVoyages] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [toast, setToast] = useState(null);
  
  // Forms
  const [newUser, setNewUser] = useState({ username: '', password: '', is_eleve: true, is_admin: false });
  const [newVoyage, setNewVoyage] = useState({ titre: '', lieu: '', description: '', date_sortie: '', places_max: '', tarif: '' });
  
  // Modal
  const [modal, setModal] = useState(null);
  const [inscritsModal, setInscritsModal] = useState(null);
  
  // Notification
  const [notifMessage, setNotifMessage] = useState('');
  const [notifTarget, setNotifTarget] = useState('');
  const [sendToAll, setSendToAll] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [voyageFilter, setVoyageFilter] = useState('');

  const isAdmin = localStorage.getItem('is_admin') === 'true';

  useEffect(() => {
    if (!isAdmin) {
      window.location.href = '/login';
    }
  }, [isAdmin]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/stats/`);
      setStats(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchUtilisateurs = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/utilisateurs/`);
      setUtilisateurs(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchVoyages = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/voyages/`);
      setVoyages(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchInscriptions = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/inscriptions/`);
      setInscriptions(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchPaiements = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/paiements/`);
      setPaiements(res.data);
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchUtilisateurs();
    fetchVoyages();
    fetchInscriptions();
    fetchPaiements();
  }, [fetchStats, fetchUtilisateurs, fetchVoyages, fetchInscriptions, fetchPaiements]);

  // ===== USER ACTIONS =====
  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/utilisateurs/`, newUser);
      setNewUser({ username: '', password: '', is_eleve: true, is_admin: false });
      fetchUtilisateurs();
      fetchStats();
      showToast('Utilisateur créé avec succès !');
    } catch (err) {
      showToast('Erreur lors de la création', 'error');
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await axios.delete(`${API}/utilisateurs/${id}/`);
      fetchUtilisateurs();
      fetchStats();
      setModal(null);
      showToast('Utilisateur supprimé');
    } catch (err) {
      showToast('Erreur de suppression', 'error');
    }
  };

  const handleToggleRole = async (id) => {
    try {
      await axios.post(`${API}/utilisateurs/${id}/toggle_role/`);
      fetchUtilisateurs();
      fetchStats();
      showToast('Rôle mis à jour');
    } catch (err) {
      showToast('Erreur de mise à jour', 'error');
    }
  };

  // ===== VOYAGE ACTIONS =====
  const handleCreateVoyage = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/voyages/`, newVoyage);
      setNewVoyage({ titre: '', lieu: '', description: '', date_sortie: '', places_max: '', tarif: '' });
      fetchVoyages();
      fetchStats();
      showToast('Voyage créé avec succès !');
    } catch (err) {
      showToast('Erreur lors de la création du voyage', 'error');
    }
  };

  const handleDeleteVoyage = async (id) => {
    try {
      await axios.delete(`${API}/voyages/${id}/`);
      fetchVoyages();
      fetchStats();
      setModal(null);
      showToast('Voyage supprimé');
    } catch (err) {
      showToast('Erreur de suppression', 'error');
    }
  };

  const handleToggleActive = async (id) => {
    try {
      await axios.post(`${API}/voyages/${id}/toggle_active/`);
      fetchVoyages();
      fetchStats();
      showToast('Statut du voyage mis à jour');
    } catch (err) {
      showToast('Erreur de mise à jour', 'error');
    }
  };

  const handleViewInscrits = async (voyageId, voyageTitre) => {
    try {
      const res = await axios.get(`${API}/voyages/${voyageId}/inscrits/`);
      setInscritsModal({ titre: voyageTitre, inscrits: res.data });
    } catch (err) {
      showToast('Erreur chargement inscrits', 'error');
    }
  };

  // ===== INSCRIPTION ACTIONS =====
  const handleAnnulerInscription = async (id) => {
    try {
      await axios.post(`${API}/inscriptions/${id}/annuler/`);
      fetchInscriptions();
      fetchVoyages();
      fetchStats();
      fetchPaiements();
      setModal(null);
      showToast('Inscription annulée');
    } catch (err) {
      showToast("Erreur d'annulation", 'error');
    }
  };

  // ===== PAIEMENT ACTIONS =====
  const handleMarkPayment = async (id, status) => {
    try {
      const endpoint = status === 'COMPLETE' ? 'marquer_complete' : 'marquer_echoue';
      await axios.post(`${API}/paiements/${id}/${endpoint}/`);
      fetchPaiements();
      showToast(`Paiement marqué comme ${status === 'COMPLETE' ? 'complété' : 'échoué'}`);
    } catch (err) {
      showToast('Erreur lors de la mise à jour du paiement', 'error');
    }
  };

  // ===== NOTIFICATION ACTIONS =====
  const handleSendNotification = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/notifications/envoyer/`, {
        message: notifMessage,
        utilisateur_id: sendToAll ? null : notifTarget,
        envoyer_a_tous: sendToAll,
      });
      setNotifMessage('');
      setNotifTarget('');
      showToast('Notification envoyée !');
    } catch (err) {
      showToast("Erreur d'envoi", 'error');
    }
  };

  // ===== FILTERS =====
  const filteredUsers = utilisateurs.filter(u =>
    u.username.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredInscriptions = voyageFilter
    ? inscriptions.filter(i => i.voyage_details?.id === parseInt(voyageFilter))
    : inscriptions;

  // ===== TABS =====
  const tabs = [
    { key: 'overview', label: '🏠 Vue d\'ensemble' },
    { key: 'users', label: '👥 Utilisateurs' },
    { key: 'voyages', label: '✈️ Voyages' },
    { key: 'inscriptions', label: '📋 Inscriptions' },
    { key: 'paiements', label: '💳 Paiements' },
    { key: 'notifications', label: '🔔 Notifications' },
  ];

  return (
    <div style={{ padding: '1.5rem 2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      {/* Logout */}
      <button onClick={() => { localStorage.clear(); window.location.href = '/login'; }} className="btn btn-secondary btn-sm logout-btn">⬅ Déconnexion</button>

      {/* Header */}
      <div className="page-header animate-fade-in">
        <h1>🛡️ Tableau de bord Admin</h1>
        <p>Gérez les utilisateurs, voyages, inscriptions et notifications</p>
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

      {/* ============ OVERVIEW ============ */}
      {activeTab === 'overview' && stats && (
        <div className="animate-fade-in">
          <div className="kpi-grid">
            <div className="kpi-card kpi-purple animate-fade-in delay-100">
              <span className="kpi-icon">👥</span>
              <div className="kpi-value animate-count">{stats.total_utilisateurs}</div>
              <div className="kpi-label">Utilisateurs ({stats.total_eleves} élèves, {stats.total_admins} admins)</div>
            </div>
            <div className="kpi-card kpi-blue animate-fade-in delay-200">
              <span className="kpi-icon">✈️</span>
              <div className="kpi-value animate-count">{stats.voyages_actifs}</div>
              <div className="kpi-label">Voyages actifs / {stats.total_voyages} total</div>
            </div>
            <div className="kpi-card kpi-green animate-fade-in delay-300">
              <span className="kpi-icon">✅</span>
              <div className="kpi-value animate-count">{stats.inscriptions_confirmees}</div>
              <div className="kpi-label">Inscriptions confirmées</div>
            </div>
            <div className="kpi-card kpi-amber animate-fade-in delay-300">
              <span className="kpi-icon">⏳</span>
              <div className="kpi-value animate-count">{stats.en_liste_attente}</div>
              <div className="kpi-label">En liste d'attente</div>
            </div>
            <div className="kpi-card kpi-rose animate-fade-in delay-400">
              <span className="kpi-icon">💺</span>
              <div className="kpi-value animate-count">{stats.places_disponibles}</div>
              <div className="kpi-label">Places disponibles / {stats.places_totales} totales</div>
            </div>
          </div>

          {/* Recent activity */}
          <div className="glass-card-static" style={{ marginTop: '1rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>📊 Résumé rapide</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.08)', borderRadius: '12px', border: '1px solid rgba(239,68,68,0.15)' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.inscriptions_annulees}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Inscriptions annulées</div>
              </div>
              <div style={{ padding: '1rem', background: 'rgba(59,130,246,0.08)', borderRadius: '12px', border: '1px solid rgba(59,130,246,0.15)' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.total_voyages - stats.voyages_actifs}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Voyages désactivés</div>
              </div>
              <div style={{ padding: '1rem', background: 'rgba(16,185,129,0.08)', borderRadius: '12px', border: '1px solid rgba(16,185,129,0.15)' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.places_totales > 0 ? Math.round((stats.inscriptions_confirmees / stats.places_totales) * 100) : 0}%</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Taux de remplissage</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ USERS ============ */}
      {activeTab === 'users' && (
        <div className="animate-fade-in">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
            {/* Create Form */}
            <div className="glass-card-static">
              <h3 style={{ marginBottom: '1.25rem' }}>➕ Nouvel utilisateur</h3>
              <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input className="input-field" type="text" placeholder="Nom d'utilisateur" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} required />
                <input className="input-field" type="password" placeholder="Mot de passe" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} required />
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={newUser.is_eleve} onChange={e => setNewUser({...newUser, is_eleve: e.target.checked})} /> Élève
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={newUser.is_admin} onChange={e => setNewUser({...newUser, is_admin: e.target.checked})} /> Admin
                  </label>
                </div>
                <button type="submit" className="btn btn-primary">Créer</button>
              </form>
            </div>

            {/* Users List */}
            <div>
              <div className="search-bar">
                <span className="search-icon">🔍</span>
                <input type="text" placeholder="Rechercher un utilisateur..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
              </div>

              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nom</th>
                      <th>Rôle</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr><td colSpan="4" style={{ textAlign: 'center', padding: '2rem' }}>Aucun utilisateur trouvé</td></tr>
                    ) : (
                      filteredUsers.map(u => (
                        <tr key={u.id}>
                          <td style={{ color: 'var(--text-dim)' }}>#{u.id}</td>
                          <td style={{ fontWeight: 500 }}>{u.username}</td>
                          <td>
                            <span className={`badge ${u.is_admin ? 'badge-admin' : 'badge-eleve'}`}>
                              {u.is_admin ? '🛡️ Admin' : '🎓 Élève'}
                            </span>
                          </td>
                          <td>
                            <div className="action-btns">
                              <button className="btn btn-warning btn-sm" onClick={() => handleToggleRole(u.id)} title="Changer rôle">
                                🔄
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: 'deleteUser', id: u.id, name: u.username })} title="Supprimer">
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ VOYAGES ============ */}
      {activeTab === 'voyages' && (
        <div className="animate-fade-in">
          {/* Create Form */}
          <div className="glass-card-static" style={{ marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1.25rem' }}>➕ Nouveau voyage</h3>
            <form onSubmit={handleCreateVoyage}>
              <div className="form-grid">
                <input className="input-field" type="text" placeholder="Titre du voyage" value={newVoyage.titre} onChange={e => setNewVoyage({...newVoyage, titre: e.target.value})} required />
                <input className="input-field" type="text" placeholder="Lieu" value={newVoyage.lieu} onChange={e => setNewVoyage({...newVoyage, lieu: e.target.value})} required />
                <input className="input-field" type="datetime-local" value={newVoyage.date_sortie} onChange={e => setNewVoyage({...newVoyage, date_sortie: e.target.value})} required />
                <input className="input-field" type="number" placeholder="Places max" value={newVoyage.places_max} onChange={e => setNewVoyage({...newVoyage, places_max: e.target.value})} required />
                <input className="input-field" type="number" step="0.01" placeholder="Tarif (MAD)" value={newVoyage.tarif} onChange={e => setNewVoyage({...newVoyage, tarif: e.target.value})} required />
                <textarea className="input-field form-full" placeholder="Description du voyage" value={newVoyage.description} onChange={e => setNewVoyage({...newVoyage, description: e.target.value})} required style={{ resize: 'vertical', minHeight: '80px' }}></textarea>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>Créer le voyage</button>
            </form>
          </div>

          {/* Voyages Table */}
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voyage</th>
                  <th>Lieu</th>
                  <th>Date</th>
                  <th>Places</th>
                  <th>Tarif</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {voyages.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>Aucun voyage</td></tr>
                ) : (
                  voyages.map(v => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 600 }}>{v.titre}</td>
                      <td>📍 {v.lieu}</td>
                      <td>{new Date(v.date_sortie).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <span style={{ color: v.places_restantes > 0 ? 'var(--secondary)' : 'var(--danger)' }}>
                          {v.nb_inscrits}/{v.places_max}
                        </span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{v.tarif} MAD</td>
                      <td>
                        <span className={`badge ${v.is_active ? 'badge-active' : 'badge-inactive'}`}>
                          {v.is_active ? '✅ Actif' : '⏸️ Inactif'}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          <button className="btn btn-secondary btn-sm" onClick={() => handleViewInscrits(v.id, v.titre)} title="Voir inscrits">
                            👁️
                          </button>
                          <button className="btn btn-warning btn-sm" onClick={() => handleToggleActive(v.id)} title={v.is_active ? 'Désactiver' : 'Activer'}>
                            {v.is_active ? '⏸️' : '▶️'}
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: 'deleteVoyage', id: v.id, name: v.titre })} title="Supprimer">
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============ INSCRIPTIONS ============ */}
      {activeTab === 'inscriptions' && (
        <div className="animate-fade-in">
          <div className="section-header">
            <h2>📋 Toutes les inscriptions</h2>
            <select className="select-field" style={{ width: 'auto', minWidth: '200px' }} value={voyageFilter} onChange={e => setVoyageFilter(e.target.value)}>
              <option value="">Tous les voyages</option>
              {voyages.map(v => (
                <option key={v.id} value={v.id}>{v.titre}</option>
              ))}
            </select>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Élève</th>
                  <th>Voyage</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInscriptions.length === 0 ? (
                  <tr><td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>Aucune inscription</td></tr>
                ) : (
                  filteredInscriptions.map(i => (
                    <tr key={i.id}>
                      <td style={{ color: 'var(--text-dim)' }}>#{i.id}</td>
                      <td style={{ fontWeight: 500 }}>{i.eleve_details?.username || `Élève #${i.eleve}`}</td>
                      <td>{i.voyage_details?.titre || `Voyage #${i.voyage}`}</td>
                      <td>{new Date(i.date_inscription).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <span className={`badge ${i.statut === 'CONFIRMEE' ? 'badge-confirmee' : 'badge-annulee'}`}>
                          {i.statut === 'CONFIRMEE' ? '✅ Confirmée' : '❌ Annulée'}
                        </span>
                      </td>
                      <td>
                        {i.statut === 'CONFIRMEE' && (
                          <button className="btn btn-danger btn-sm" onClick={() => setModal({ type: 'annulerInscription', id: i.id, name: `${i.eleve_details?.username} → ${i.voyage_details?.titre}` })}>
                            Annuler
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============ PAIEMENTS ============ */}
      {activeTab === 'paiements' && (
        <div className="animate-fade-in">
          <div className="section-header">
            <h2>💳 Gestion des Paiements</h2>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Élève</th>
                  <th>Voyage</th>
                  <th>Montant</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paiements.length === 0 ? (
                  <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>Aucun paiement</td></tr>
                ) : (
                  paiements.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-dim)' }}>#{p.id}</td>
                      <td style={{ fontWeight: 500 }}>{p.eleve_nom}</td>
                      <td>{p.voyage_titre}</td>
                      <td style={{ fontWeight: 600 }}>{p.montant} MAD</td>
                      <td>{new Date(p.date_paiement).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <span className={`badge ${p.statut === 'COMPLETE' ? 'badge-confirmee' : p.statut === 'ECHOUE' ? 'badge-annulee' : 'badge-en-attente'}`}>
                          {p.statut === 'COMPLETE' ? '✅ Complété' : p.statut === 'ECHOUE' ? '❌ Échoué' : '⏳ En attente'}
                        </span>
                      </td>
                      <td>
                        <div className="action-btns">
                          {p.statut !== 'COMPLETE' && (
                            <button className="btn btn-primary btn-sm" onClick={() => handleMarkPayment(p.id, 'COMPLETE')} title="Marquer complété">
                              ✅ Valider
                            </button>
                          )}
                          {p.statut !== 'ECHOUE' && (
                            <button className="btn btn-danger btn-sm" onClick={() => handleMarkPayment(p.id, 'ECHOUE')} title="Marquer échoué">
                              ❌ Échouer
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============ NOTIFICATIONS ============ */}
      {activeTab === 'notifications' && (
        <div className="animate-fade-in">
          <div className="glass-card-static" style={{ maxWidth: '600px' }}>
            <h3 style={{ marginBottom: '1.25rem' }}>📨 Envoyer une notification</h3>
            <form onSubmit={handleSendNotification} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <textarea className="input-field" placeholder="Message de la notification..." value={notifMessage} onChange={e => setNotifMessage(e.target.value)} required style={{ resize: 'vertical', minHeight: '100px' }}></textarea>
              
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input type="checkbox" checked={sendToAll} onChange={e => setSendToAll(e.target.checked)} />
                Envoyer à tous les élèves
              </label>

              {!sendToAll && (
                <select className="select-field" value={notifTarget} onChange={e => setNotifTarget(e.target.value)} required={!sendToAll}>
                  <option value="">Choisir un utilisateur...</option>
                  {utilisateurs.map(u => (
                    <option key={u.id} value={u.id}>{u.username} ({u.is_admin ? 'Admin' : 'Élève'})</option>
                  ))}
                </select>
              )}

              <button type="submit" className="btn btn-primary" disabled={!notifMessage || (!sendToAll && !notifTarget)}>
                📩 Envoyer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ============ CONFIRM MODAL ============ */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>⚠️ Confirmation</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
              {modal.type === 'deleteUser' && `Supprimer l'utilisateur "${modal.name}" ? Cette action est irréversible.`}
              {modal.type === 'deleteVoyage' && `Supprimer le voyage "${modal.name}" ? Toutes les inscriptions associées seront perdues.`}
              {modal.type === 'annulerInscription' && `Annuler l'inscription "${modal.name}" ?`}
            </p>
            <div className="confirm-actions">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Annuler</button>
              <button className="btn btn-danger" onClick={() => {
                if (modal.type === 'deleteUser') handleDeleteUser(modal.id);
                if (modal.type === 'deleteVoyage') handleDeleteVoyage(modal.id);
                if (modal.type === 'annulerInscription') handleAnnulerInscription(modal.id);
              }}>
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ INSCRITS MODAL ============ */}
      {inscritsModal && (
        <div className="modal-overlay" onClick={() => setInscritsModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>👥 Inscrits — {inscritsModal.titre}</h3>
              <button className="modal-close" onClick={() => setInscritsModal(null)}>✕</button>
            </div>
            {inscritsModal.inscrits.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">📭</span>
                <p>Aucun inscrit pour ce voyage</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Élève</th>
                      <th>Date</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inscritsModal.inscrits.map(i => (
                      <tr key={i.id}>
                        <td style={{ fontWeight: 500 }}>{i.eleve_username}</td>
                        <td>{new Date(i.date_inscription).toLocaleDateString('fr-FR')}</td>
                        <td>
                          <span className={`badge ${i.statut === 'CONFIRMEE' ? 'badge-confirmee' : 'badge-annulee'}`}>
                            {i.statut}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
