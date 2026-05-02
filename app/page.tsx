'use client';

import { useState } from 'react';

export default function TestPage() {
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCall = async () => {
    if (!phone.trim()) {
      alert('Enter a phone number');
      return;
    }
    
    setLoading(true);
    setStatus('Initiating call...');

    try {
      const res = await fetch('/api/elevenlabs/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_phone: phone,
          patient_name: 'Test Patient',
          doctor_name: 'Test Doctor',
          lab_result_summary: 'Test call - checking if agent is working',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatus(`Error: ${data.error || 'Failed to initiate call'}`);
      } else {
        setStatus(`Call initiated! Conversation ID: ${data.conversation_id}`);
      }
    } catch (error) {
      setStatus(`Error: ${String(error)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>ElevenLabs Agent Test</h1>
      <p>Test your HACK agent by initiating a call</p>
      
      <div style={{ marginTop: '1rem' }}>
        <input
          type="tel"
          placeholder="Enter phone number (e.g., +91XXXXXXXXXX)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          style={{ padding: '0.5rem', width: '300px', marginRight: '1rem' }}
        />
        <button
          onClick={handleCall}
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            cursor: loading ? 'not-allowed' : 'pointer',
            backgroundColor: loading ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
          }}
        >
          {loading ? 'Calling...' : 'Call'}
        </button>
      </div>

      {status && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#f0f0f0',
            borderRadius: '4px',
            wordBreak: 'break-all',
          }}
        >
          <strong>Status:</strong> {status}
        </div>
      )}
    </div>
  );
}
