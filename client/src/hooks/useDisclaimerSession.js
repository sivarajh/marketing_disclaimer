import { useReducer, useCallback } from 'react';
import { api } from '../api/client.js';

const initialState = {
  phase: 'IDLE',        // IDLE | UPLOADING | ANALYZING | REVIEWING | EXPORTING | DONE
  sessionId: null,
  filename: null,
  extractedText: null,
  disclaimers: [],
  error: null,
  downloadUrl: null,
};

function reducer(state, action) {
  switch (action.type) {
    case 'UPLOAD_START':
      return { ...state, phase: 'UPLOADING', error: null };

    case 'UPLOAD_SUCCESS':
      return {
        ...state,
        phase: 'ANALYZING',
        sessionId: action.sessionId,
        filename: action.filename,
        extractedText: action.extractedText,
      };

    case 'ANALYZE_SUCCESS':
      return {
        ...state,
        phase: 'REVIEWING',
        disclaimers: action.disclaimers,
      };

    case 'ANALYZE_EMPTY':
      return {
        ...state,
        phase: 'REVIEWING',
        disclaimers: [],
      };

    case 'UPDATE_DISCLAIMER':
      return {
        ...state,
        disclaimers: state.disclaimers.map(d =>
          d.id === action.id ? { ...d, ...action.updates } : d
        ),
      };

    case 'EXPORT_START':
      return { ...state, phase: 'EXPORTING', error: null };

    case 'EXPORT_SUCCESS':
      return { ...state, phase: 'DONE', downloadUrl: action.downloadUrl };

    case 'SET_ERROR':
      return { ...state, phase: 'REVIEWING', error: action.error };

    case 'UPLOAD_ERROR':
      return { ...state, phase: 'IDLE', error: action.error };

    case 'RESET':
      if (state.downloadUrl) URL.revokeObjectURL(state.downloadUrl);
      return { ...initialState };

    default:
      return state;
  }
}

export function useDisclaimerSession() {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleUpload = useCallback(async (file) => {
    dispatch({ type: 'UPLOAD_START' });
    try {
      const { sessionId, filename, extractedText } = await api.upload(file);
      dispatch({ type: 'UPLOAD_SUCCESS', sessionId, filename, extractedText });

      const { disclaimers } = await api.analyze(sessionId, extractedText);
      if (disclaimers.length === 0) {
        dispatch({ type: 'ANALYZE_EMPTY' });
      } else {
        dispatch({ type: 'ANALYZE_SUCCESS', disclaimers });
      }
    } catch (err) {
      dispatch({ type: 'UPLOAD_ERROR', error: err.message });
    }
  }, []);

  const updateDisclaimer = useCallback((id, updates) => {
    dispatch({ type: 'UPDATE_DISCLAIMER', id, updates });
  }, []);

  const acceptDisclaimer = useCallback((id) => {
    dispatch({ type: 'UPDATE_DISCLAIMER', id, updates: { status: 'accepted' } });
  }, []);

  const skipDisclaimer = useCallback((id) => {
    dispatch({ type: 'UPDATE_DISCLAIMER', id, updates: { status: 'skipped' } });
  }, []);

  const restoreDisclaimer = useCallback((id) => {
    dispatch({ type: 'UPDATE_DISCLAIMER', id, updates: { status: 'pending' } });
  }, []);

  const handleExport = useCallback(async (disclaimers, filename) => {
    dispatch({ type: 'EXPORT_START' });
    try {
      const blob = await api.exportDeck(state.sessionId, disclaimers);
      const url = URL.createObjectURL(blob);
      dispatch({ type: 'EXPORT_SUCCESS', downloadUrl: url });

      // Trigger browser download
      const a = document.createElement('a');
      a.href = url;
      a.download = (filename || 'pitch-deck').replace(/\.pptx$/i, '') + '_with_disclaimers.pptx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      dispatch({ type: 'SET_ERROR', error: err.message });
    }
  }, [state.sessionId]);

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return {
    state,
    handleUpload,
    updateDisclaimer,
    acceptDisclaimer,
    skipDisclaimer,
    restoreDisclaimer,
    handleExport,
    reset,
  };
}
