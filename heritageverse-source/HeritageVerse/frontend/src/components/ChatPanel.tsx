import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Send, Sparkles, X } from 'lucide-react';
import { museumGalleries } from '../data';
import type { Citation, Exhibit, Gallery } from '../types/museum';
import { askMuseumGuide } from '../services/api';

type Message = { role: 'visitor' | 'guide'; text: string; sources?: Citation[] };
type Props = {
  currentExhibit?: Exhibit; currentGallery?: Gallery; guided: boolean;
  request?: { id: number; item: Exhibit };
  onClose: () => void;
  onTravel?: (area: string) => void;
};

export default function ChatPanel({ currentExhibit, currentGallery, guided, request, onClose, onTravel }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const conversation = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const currentQuery = useRef<AbortController | null>(null);
  const handledRequest = useRef<number | undefined>(undefined);
  const topic = useRef<{ id: string | null; context: string }>({ id: null, context: '' });
  const welcomed = useRef(new Set<string>());
  const introduced = useRef(new Set<string>());

  useEffect(() => () => currentQuery.current?.abort(), []);
  useEffect(() => {
    const element = conversation.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, pending]);

  useEffect(() => {
    if (!guided || !currentGallery || welcomed.current.has(currentGallery.id)) return;
    welcomed.current.add(currentGallery.id);
    setMessages(previous => [...previous, { role: 'guide', text: currentGallery.intro,
      sources: [{ title: currentGallery.name, url: currentGallery.source }] }]);
  }, [currentGallery, guided]);

  useEffect(() => {
    if (!guided || !currentExhibit || introduced.current.has(currentExhibit.id)) return;
    introduced.current.add(currentExhibit.id);
    setMessages(previous => [...previous, { role: 'guide', text: currentExhibit.name + ' · ' + currentExhibit.description,
      sources: [{ title: currentExhibit.name, url: currentExhibit.source }] }]);
  }, [currentExhibit, guided]);

  async function submit(value: string, exhibit = currentExhibit) {
    const text = value.trim();
    if (!text || currentQuery.current) return;
    const context = [currentGallery?.id, exhibit?.id].join('/');
    const request = new AbortController();
    currentQuery.current = request;
    setQuestion('');
    setError('');
    setMessages(previous => [...previous, { role: 'visitor', text }]);
    setPending(true);
    try {
      const response = await askMuseumGuide(text, {
        previousTopic: topic.current.context === context ? topic.current.id : null,
        exhibitId: exhibit?.id, gallery: currentGallery?.id,
      }, request.signal);
      topic.current = { id: response.topicId, context };
      setMessages(previous => [...previous, { role: 'guide', text: response.answer, sources: response.sources }]);
    } catch {
      if (!request.signal.aborted) {
        setError('The guide could not reply. Please try again.');
        setQuestion(text);
      }
    } finally {
      currentQuery.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }

  useEffect(() => {
    if (!request || handledRequest.current === request.id || pending) return;
    handledRequest.current = request.id;
    void submit('Tell me about ' + request.item.name + '.', request.item);
  // The request ID identifies each explicit question from an exhibit panel.
  }, [request, pending]);

  const nextGallery = museumGalleries[museumGalleries.findIndex(gallery => gallery.id === currentGallery?.id) + 1];
  const suggestions = currentExhibit
    ? ['Tell me about ' + currentExhibit.name + '.', 'What is it made of?']
    : currentGallery
      ? ['What can I see in Gallery ' + currentGallery.id + '?', 'How is the museum laid out?']
      : ['When did Muzium Negara open?', 'What is the Dong Son Bell?'];

  return <aside className="chat-panel" aria-label="Museum guide">
    <header className="chat-heading">
      <span className="icon-tile guide-avatar"><Sparkles size={22} /></span>
      <div><h2>Museum guide</h2><p><span className="open-dot" /> Muzium Negara knowledge base</p></div>
      <button className="icon-button" aria-label="Close guide" onClick={onClose}><X size={21} /></button>
    </header>
    <div className="chat-conversation" ref={conversation} role="log" aria-live="polite" aria-label="Conversation">
      <div className="chat-message guide">Selamat datang! Ask me about the museum, its galleries or the objects you discover.</div>
      {messages.map((message, index) => <div className={'chat-message ' + message.role} key={index}>
        {message.text}
        {message.sources && message.sources.length > 0 && <div className="chat-sources">{message.sources.map(source =>
          <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><BookOpen size={12} /> {source.title} <ArrowUpRight size={11} /></a>)}</div>}
      </div>)}
      {pending && <div className="chat-message guide thinking">Looking in the knowledge base…</div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
    </div>
    <div className="chat-bottom">
      {guided && nextGallery && onTravel && <button className="chat-route" onClick={() => onTravel(nextGallery.id)}>
        {currentGallery ? 'Next gallery · ' : 'Start tour · '}{nextGallery.name}<ArrowRight size={14} />
      </button>}
      {messages.length < 3 && <div className="chat-prompts">{suggestions.map(suggestion =>
        <button key={suggestion} disabled={pending} onClick={() => void submit(suggestion)}>{suggestion} <ArrowUpRight size={12} /></button>)}</div>}
      <form className="chat-form" onSubmit={event => { event.preventDefault(); void submit(question); }}>
        <input aria-label="Ask the museum guide" placeholder="Ask about the museum…" ref={input} maxLength={500} value={question}
          onChange={event => setQuestion(event.target.value)} />
        <button type="submit" aria-label="Send question" disabled={pending || !question.trim()}><Send size={17} /></button>
      </form>
    </div>
  </aside>;
}
