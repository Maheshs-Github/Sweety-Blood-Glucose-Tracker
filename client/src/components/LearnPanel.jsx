import { useState } from 'react';
import api, { getErrorMessage } from '../api/client';

const questions = [
  'What is blood glucose and why does it matter?',
  'What are normal glucose ranges?',
  'What can I eat for breakfast to avoid spikes?',
  'What foods are good after dinner?',
  'Why is my fasting reading high?',
  'How does walking after meals help?',
];
const disclaimer = 'General information only, not medical advice. Talk to your doctor for decisions about your health.';

export default function LearnPanel() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function ask(value) {
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const response = await api.post('/ai/ask', { question: value });
      setAnswer(response.data.answer);
    } catch (err) {
      setError(getErrorMessage(err, 'AI Helper is unavailable right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card learn-panel" aria-labelledby="learn-title">
      <h2 id="learn-title">Learn about glucose</h2>
      <p className="muted">Choose a question or ask your own.</p>
      <div className="question-list">
        {questions.map((item) => (
          <button key={item} type="button" className="btn btn-secondary btn-sm question-button" disabled={loading} onClick={() => ask(item)}>{item}</button>
        ))}
      </div>
      <form className="stack-form" onSubmit={(event) => { event.preventDefault(); if (question.trim()) ask(question.trim()); }}>
        <label className="field">
          <span>Your question <small>(optional, up to 300 characters)</small></span>
          <textarea rows="3" maxLength={300} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about glucose, food, or lifestyle" />
        </label>
        <button className="btn btn-primary" type="submit" disabled={loading || !question.trim()}>{loading ? 'Thinking…' : 'Ask'}</button>
      </form>
      {loading && <p role="status" className="muted">Preparing a short answer…</p>}
      {error && <div className="error-box" role="alert">{error}</div>}
      {answer && <div className="ai-answer"><p>{answer}</p><p className="ai-disclaimer">{disclaimer}</p></div>}
    </section>
  );
}
