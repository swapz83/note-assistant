import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Dashboard() {
  const [notes, setNotes] = useState([]);
  const [actionItems, setActionItems] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [integrationStatus, setIntegrationStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newNoteName, setNewNoteName] = useState('');
  const [creatingNote, setCreatingNote] = useState(false);
  const [activeTab, setActiveTab] = useState('notes');
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [notesRes, actionItemsRes, recommendationsRes, integrationRes] = await Promise.all([
        axios.get('/notes', { headers }),
        axios.get('/action-items?completed=false', { headers }),
        axios.get('/notes/recommendations', { headers }),
        axios.get('/integrations/microsoft/status', { headers })
      ]);

      setNotes(notesRes.data.notes);
      setActionItems(actionItemsRes.data.actionItems);
      setRecommendations(recommendationsRes.data.recommendations);
      setIntegrationStatus(integrationRes.data.hasIntegration);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const createNote = async (e) => {
    e.preventDefault();
    if (!newNoteName.trim()) return;
    
    setCreatingNote(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('/notes', {
        noteName: newNoteName
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Navigate to the new note
      navigate(`/note/${response.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create note');
    } finally {
      setCreatingNote(false);
    }
  };

  const completeActionItem = async (actionItemId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`/action-items/${actionItemId}/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      fetchData(); // Refresh data
    } catch (err) {
      console.error('Error completing action item:', err);
      setError('Failed to complete action item');
    }
  };

  const connectMicrosoftTodo = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/integrations/microsoft/auth-url', {
        headers: { Authorization: `Bearer ${token}` }
      });

      window.location.href = response.data.authUrl;
    } catch (err) {
      console.error('Error getting auth URL:', err);
      setError('Failed to connect to Microsoft To-Do');
    }
  };

  const syncAllActionItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('/integrations/microsoft/sync-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert(`Sync completed! ${response.data.summary.synced} items synced, ${response.data.summary.failed} failed.`);
      fetchData(); // Refresh data
    } catch (err) {
      console.error('Error syncing action items:', err);
      setError('Failed to sync action items');
    }
  };

  const openNote = (noteId) => {
    navigate(`/note/${noteId}`);
  };

  if (loading) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <div className="dashboard-header" style={{ marginBottom: '2rem' }}>
        <h2>📝 My Dashboard</h2>
        
        {/* Tab Navigation */}
        <div className="tabs" style={{ borderBottom: '1px solid #ddd', marginBottom: '2rem' }}>
          <button 
            className={`tab ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => setActiveTab('notes')}
            style={{ 
              padding: '0.5rem 1rem', 
              marginRight: '1rem', 
              backgroundColor: activeTab === 'notes' ? '#3498db' : 'transparent',
              color: activeTab === 'notes' ? 'white' : '#3498db',
              border: '1px solid #3498db',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            📄 Notes ({notes.length})
          </button>
          <button 
            className={`tab ${activeTab === 'actions' ? 'active' : ''}`}
            onClick={() => setActiveTab('actions')}
            style={{ 
              padding: '0.5rem 1rem', 
              marginRight: '1rem',
              backgroundColor: activeTab === 'actions' ? '#e74c3c' : 'transparent',
              color: activeTab === 'actions' ? 'white' : '#e74c3c',
              border: '1px solid #e74c3c',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            ✅ Action Items ({actionItems.length})
          </button>
          <button 
            className={`tab ${activeTab === 'recommendations' ? 'active' : ''}`}
            onClick={() => setActiveTab('recommendations')}
            style={{ 
              padding: '0.5rem 1rem',
              backgroundColor: activeTab === 'recommendations' ? '#27ae60' : 'transparent',
              color: activeTab === 'recommendations' ? 'white' : '#27ae60',
              border: '1px solid #27ae60',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            💡 Recommendations
          </button>
        </div>
      </div>

      {error && <div style={{color: 'red', marginBottom: '1rem'}}>{error}</div>}

      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <div>
          <form onSubmit={createNote} style={{ marginBottom: '2rem', display: 'flex', gap: '1rem' }}>
            <input
              type="text"
              placeholder="Enter note name..."
              value={newNoteName}
              onChange={(e) => setNewNoteName(e.target.value)}
              style={{ flex: 1, padding: '0.75rem', border: '1px solid #ddd', borderRadius: '4px' }}
            />
            <button type="submit" className="btn" disabled={creatingNote} style={{ width: 'auto' }}>
              {creatingNote ? 'Creating...' : 'Create Note'}
            </button>
          </form>

          {notes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#666' }}>
              <h3>No notes yet</h3>
              <p>Create your first note to get started!</p>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note) => (
                <div key={note.id} className="note-card" onClick={() => openNote(note.id)}>
                  <h3>{note.note_name}</h3>
                  <p style={{ color: '#666', fontSize: '0.9rem' }}>
                    Version {note.note_version}
                  </p>
                  <p style={{ color: '#999', fontSize: '0.8rem' }}>
                    Created: {new Date(note.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action Items Tab */}
      {activeTab === 'actions' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3>📋 Action Items</h3>
            <div>
              {!integrationStatus ? (
                <button onClick={connectMicrosoftTodo} className="btn" style={{ width: 'auto', marginRight: '1rem' }}>
                  🔗 Connect Microsoft To-Do
                </button>
              ) : (
                <button onClick={syncAllActionItems} className="btn" style={{ width: 'auto', marginRight: '1rem' }}>
                  🔄 Sync All to Microsoft To-Do
                </button>
              )}
            </div>
          </div>

          {integrationStatus && (
            <div style={{ backgroundColor: '#d4edda', color: '#155724', padding: '1rem', borderRadius: '4px', marginBottom: '1rem' }}>
              ✅ Microsoft To-Do integration is active
            </div>
          )}

          <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem' }}>
            {actionItems.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center' }}>No pending action items found.</p>
            ) : (
              actionItems.map(item => (
                <div key={item.id} style={{ 
                  borderBottom: '1px solid #eee', 
                  padding: '1rem 0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start'
                }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>
                      {item.is_explicit ? '🎯' : '🤖'} {item.action_text}
                    </h4>
                    <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 0.5rem 0' }}>
                      <strong>From note:</strong> {item.note_name}
                    </p>
                    <p style={{ color: '#888', fontSize: '0.8rem', margin: 0 }}>
                      <strong>Context:</strong> {item.extracted_context}
                    </p>
                    <p style={{ color: '#999', fontSize: '0.7rem', margin: '0.5rem 0 0 0' }}>
                      {item.is_explicit ? 'Explicitly marked' : 'AI-detected'} • 
                      Status: {item.status} • 
                      Created: {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button 
                    onClick={() => completeActionItem(item.id)}
                    style={{
                      backgroundColor: '#27ae60',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '0.5rem 1rem',
                      cursor: 'pointer',
                      marginLeft: '1rem'
                    }}
                  >
                    ✓ Complete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Recommendations Tab */}
      {activeTab === 'recommendations' && (
        <div>
          <h3>💡 Recommended Notes</h3>
          <div className="notes-grid">
            {recommendations.length === 0 ? (
              <p style={{ color: '#666' }}>No recommendations available. Create more notes to get AI-powered suggestions!</p>
            ) : (
              recommendations.map(note => (
                <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                  <h4>{note.note_name}</h4>
                  <p style={{ color: '#666', fontSize: '0.9rem' }}>
                    {note.note_content_processed?.substring(0, 100)}...
                  </p>
                  <p style={{ color: '#999', fontSize: '0.8rem' }}>
                    Similarity: {(1 - note.distance).toFixed(2)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
