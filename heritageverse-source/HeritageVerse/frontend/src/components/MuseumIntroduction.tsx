import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, DoorOpen, Globe } from 'lucide-react';
import './museum-introduction.css';

const languages = [
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'en', label: 'English' },
  { code: 'zh-Hans', label: '中文' },
] as const;
type Language = typeof languages[number]['code'];

const copy = {
  ms: {
    back: 'Kembali ke peta',
    visit: 'Lawat muzium',
    language: 'Tukar bahasa',
    photo: 'Pintu masuk utama Muzium Negara dengan tangga dan mural mozek',
    description: 'Dibuka di Kuala Lumpur pada tahun 1963, Muzium Negara menampilkan seni bina yang diilhamkan oleh istana Melayu tradisional. Empat galeri utamanya menelusuri sejarah negara dari zaman prasejarah dan kerajaan Melayu, melalui zaman penjajahan hingga Malaysia moden.',
  },
  en: {
    back: 'Back to map',
    visit: 'Visit',
    language: 'Change language',
    photo: 'Muzium Negara’s main entrance, steps and mosaic murals',
    description: 'Opened in Kuala Lumpur in 1963, Malaysia’s national museum draws on the architecture of traditional Malay palaces. Its four main galleries trace the country’s history from prehistory and the Malay kingdoms through the colonial era to modern Malaysia.',
  },
  'zh-Hans': {
    back: '返回地图',
    visit: '参观',
    language: '切换语言',
    photo: '马来西亚国家博物馆的主入口、台阶和马赛克壁画',
    description: '马来西亚国家博物馆于 1963 年在吉隆坡开放，建筑设计取材于传统马来宫殿。馆内四个主要展厅从史前时期和马来王国讲起，展现殖民时期及现代马来西亚的发展。',
  },
} satisfies Record<Language, { back: string; visit: string; language: string; photo: string; description: string }>;

const languageStorageKey = 'heritageverse-museum-language';

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageStorageKey);
    return languages.find(({ code }) => code === saved)?.code ?? 'en';
  } catch {
    return 'en';
  }
}

export default function MuseumIntroduction({ active, playingVisit, onBack, onVisit }: {
  active: boolean;
  playingVisit: boolean;
  onBack: () => void;
  onVisit: (trigger: HTMLButtonElement) => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const languageControl = useRef<HTMLDivElement>(null);
  const languageTrigger = useRef<HTMLButtonElement>(null);
  const [language, setLanguage] = useState(initialLanguage);
  const [menuOpen, setMenuOpen] = useState(false);
  const text = copy[language];

  useEffect(() => {
    if (active) title.current?.focus({ preventScroll: true });
    else setMenuOpen(false);
  }, [active]);

  useEffect(() => {
    if (!active || !menuOpen) return;
    const controls = languageControl.current;
    controls?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();

    const hideOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !controls?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', hideOnOutsidePress);
    return () => document.removeEventListener('pointerdown', hideOnOutsidePress);
  }, [active, menuOpen]);

  function closeLanguageMenu() {
    setMenuOpen(false);
    languageTrigger.current?.focus({ preventScroll: true });
  }

  function changeLanguage(next: Language) {
    setLanguage(next);
    try {
      localStorage.setItem(languageStorageKey, next);
    } catch {
      // A blocked storage setting still allows language changes during the visit.
    }
    closeLanguageMenu();
  }

  return <main className="museum-introduction" data-active={active} lang={language}
    aria-labelledby="museum-introduction-title" inert={!active || playingVisit}
    onKeyDown={event => {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        closeLanguageMenu();
      }
    }}>
    <div className="museum-introduction-photo">
      <img src="/assets/muzium-negara-entrance.webp" alt={text.photo}
        width={1360} height={1020} decoding="async" fetchPriority="low" draggable={false} />
    </div>
    <div className="museum-introduction-copy">
      <h1 id="museum-introduction-title" ref={title} tabIndex={-1} lang="ms">Muzium Negara</h1>
      <p aria-live="polite">{text.description}</p>
      <button className="museum-introduction-visit" type="button" onClick={event => onVisit(event.currentTarget)}>
        <DoorOpen size={21} aria-hidden="true" />
        {text.visit}
      </button>
    </div>
    <button className="museum-introduction-icon museum-introduction-back" type="button" aria-label={text.back}
      title={text.back} onClick={onBack}><ArrowLeft size={22} aria-hidden="true" /></button>
    <div className="museum-introduction-language" ref={languageControl}>
      <button className="museum-introduction-icon" type="button" ref={languageTrigger}
        aria-label={text.language} title={text.language} aria-expanded={menuOpen}
        aria-controls="museum-introduction-languages" onClick={() => setMenuOpen(open => !open)}>
        <Globe size={22} aria-hidden="true" />
      </button>
      <div className="museum-introduction-languages" id="museum-introduction-languages"
        role="group" aria-label={text.language} hidden={!menuOpen}>
        {languages.map(({ code, label }) => <button key={code} type="button" lang={code}
          aria-pressed={language === code} onClick={() => changeLanguage(code)}>
          {label}
          {language === code && <Check size={16} aria-hidden="true" />}
        </button>)}
      </div>
    </div>
  </main>;
}
