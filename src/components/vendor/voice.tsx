// @ts-nocheck
'use client';
import React from 'react';
import {
  Bot,
  Mic,
  Sparkles,
  ShoppingCart,
  ChartNoAxesCombined,
  Users,
  Boxes,
  Clock,
  Globe,
  Sliders,
} from 'lucide-react';
import { Btn, SectionHeader } from '@/components/shared/ui';

const voiceGreeting = (name, language = 'en-IN') =>
  language === 'ta-IN'
    ? `வணக்கம், ${name}. இன்று நான் எப்படி உதவலாம்?`
    : `Hi, ${name}. How can I help you today?`;

function matchingVoices(language, voices = []) {
  const exact = voices.filter((v) => v.lang?.toLowerCase() === language.toLowerCase());
  const family = voices.filter((v) => v.lang?.toLowerCase().startsWith(language.slice(0, 2)));
  return exact.length ? [...exact, ...family.filter((v) => !exact.includes(v))] : family;
}

function speakVoice(_text, _preferences, done) {
  done?.();
  return false;
}

function VoicePreferences() {
  return (
    <div className="coming-soon-inline">
      <div className="coming-soon-inline-head">
        <span className="soon-pill">COMING SOON</span>
        <b>Voice settings are not active yet</b>
      </div>
      <p>
        Language selection (English &amp; Tamil), voice styles, speaking speed, and microphone
        permissions will be enabled here once HYNOX Voice AI is released.
      </p>
      <div className="coming-soon-chips">
        <span><Globe size={14} /> English (India) &amp; Tamil</span>
        <span><Sliders size={14} /> Voice style &amp; speed presets</span>
        <span><Mic size={14} /> Hands-free mic input</span>
      </div>
    </div>
  );
}

const PLANNED_FEATURES = [
  {
    icon: Mic,
    title: 'Hands-free voice billing',
    detail: 'Speak items and quantities (e.g. “2 Cappuccino”) in English or Tamil to build a draft bill in seconds.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Instant sales & GST summaries',
    detail: 'Ask for today’s sales, last 10 days revenue, top products, or pending payments without leaving the counter.',
  },
  {
    icon: Users,
    title: 'Customer history lookup',
    detail: 'Quickly check a repeat customer’s past orders, total spend, and eligible loyalty rewards.',
  },
  {
    icon: Boxes,
    title: 'Smart stock alerts',
    detail: 'Check low-stock and out-of-stock tracked items through simple text or voice questions.',
  },
];

function Assistant({ data, navigate }) {
  return (
    <>
      <SectionHeader
        tag="HYNOX VOICE AI"
        title="Voice assistant"
        description="Voice-guided billing and AI workspace insights are on the way."
        actions={<span className="soon-pill soon-pill-lg"><Clock size={14} /> Coming soon</span>}
      />

      <section className="panel coming-soon-card">
        <div className="coming-soon-hero">
          <div className="assistant-orb coming-soon-orb">
            <Bot size={34} />
          </div>
          <span className="soon-pill">UNDER DEVELOPMENT</span>
          <h2>HYNOX Voice AI is coming soon</h2>
          <p>
            The voice and AI assistant for <b>{data?.profile?.name || 'your workspace'}</b> is not
            integrated in this version yet. No microphone access is requested, and no voice data is
            recorded or sent.
          </p>
        </div>

        <div className="coming-soon-grid">
          {PLANNED_FEATURES.map(({ icon: Icon, title, detail }) => (
            <article className="coming-soon-feature" key={title}>
              <span className="coming-soon-icon">
                <Icon size={20} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="coming-soon-footer">
          <div className="coming-soon-note">
            <Sparkles size={17} />
            <span>In the meantime, all manual billing, reports, inventory, and customer tools are ready to use.</span>
          </div>
          <div className="coming-soon-actions">
            <Btn icon={ShoppingCart} onClick={() => navigate('pos')}>New order</Btn>
            <Btn variant="secondary" icon={ChartNoAxesCombined} onClick={() => navigate('reports')}>View reports</Btn>
            <Btn variant="secondary" icon={Users} onClick={() => navigate('customers')}>Customers</Btn>
          </div>
        </div>
      </section>
    </>
  );
}

export { voiceGreeting, matchingVoices, speakVoice, VoicePreferences, Assistant };
