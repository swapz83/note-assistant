import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

function NoteEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [content, setContent] = useState('');
  const [noteName, setNoteName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    fetchNote();
  }, [id]);

  useEffect(() => {
    // Auto-save every 30 seconds
    const interval = setInterval(() => {
      if (note && (content !== note.note || noteName !== note.note_name)) {
        saveNote();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [content, noteName, note]);

  const fetchNote = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/notes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const noteData = response.data.note;
      setNote(noteData);
      setContent(noteData.note || '');
      setNoteName(noteData.note_name || '');
    } catch (err) {
      setError('Failed to fetch note');
    } finally {
      setLoading(false);
    }
  };

  const saveNote = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/notes/${id}`, {
        note: content,
        noteName: noteName
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setLastSaved(new Date());
      // Update local note state
      setNote(prev => ({ ...prev, note: content, note_name: noteName }));
    } catch (err) {
      setError('Failed to save note');
    } finally {
      setSaving(false);
    }
  };

  const deleteNote = async () => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/notes/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to delete note');
    }
  };

  if (loading) return <div className="container">Loading...</div>;
  if (!note) return <div className="container">Note not found</div>;

  return (
    <div className="container">
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button onClick={() => navigate('/dashboard')} className="btn btn-secondary" style={{ width: 'auto' }}>
          ← Back to Dashboard
        </button>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={saveNote} className="btn" disabled={saving} style={{ width: 'auto' }}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button onClick={deleteNote} className="btn" style={{ backgroundColor: '#e74c3c', width: 'auto' }}>
            Delete
          </button>
        </div>
      </div>

      {error && <div style={{color: 'red', marginBottom: '1rem'}}>{error}</div>}

      <div className="note-editor">
        <div className="form-group">
          <label htmlFor="noteName">Note Name:</label>
          <input
            type="text"
            id="noteName"
            value={noteName}
            onChange={(e) => setNoteName(e.target.value)}
            style={{ marginBottom: '1rem' }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="content">Content:</label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing your note..."
          />
        </div>

        {lastSaved && (
          <div style={{ color: '#666', fontSize: '0.9rem', marginTop: '1rem' }}>
            Last saved: {lastSaved.toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
}

export default NoteEditor;
