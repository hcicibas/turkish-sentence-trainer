import { useState, useEffect } from 'react'
import { generateSentences, type CEFRLevel, type Sentence } from './services/claudeService'
import { useSpeech } from './hooks/useSpeech'
import s from './App.module.css'

type Screen = 'welcome' | 'loading' | 'question' | 'finish' | 'error'

const LEVEL_CLASS: Record<CEFRLevel, string> = {
  A1: s.levelA1, A2: s.levelA2,
  B1: s.levelB1, B2: s.levelB2,
  C1: s.levelC1, C2: s.levelC2,
}

const LEVELS: { level: CEFRLevel; label: string }[] = [
  { level: 'A1', label: 'Başlangıç' },
  { level: 'A2', label: 'Temel' },
  { level: 'B1', label: 'Orta' },
  { level: 'B2', label: 'Orta Üstü' },
  { level: 'C1', label: 'İleri' },
  { level: 'C2', label: 'Ustalık' },
]

function isValidLevel(val: string | null): val is CEFRLevel {
  return val !== null && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(val)
}

function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [name, setName] = useState(() => localStorage.getItem('tst_name') || '')
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel | null>(() => {
    const saved = localStorage.getItem('tst_level')
    return isValidLevel(saved) ? saved : null
  })
  const [sentences, setSentences] = useState<Sentence[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { speak, stop, isSpeaking, isSupported } = useSpeech()

  const canStart = name.trim().length > 0 && selectedLevel !== null

  useEffect(() => { stop() }, [screen, stop])

  function persistPrefs() {
    localStorage.setItem('tst_name', name.trim())
    if (selectedLevel) localStorage.setItem('tst_level', selectedLevel)
  }

  async function fetchSentences(): Promise<boolean> {
    if (!selectedLevel) return false
    persistPrefs()
    setError(null)
    setScreen('loading')
    try {
      const result = await generateSentences(selectedLevel, name.trim())
      setSentences(result)
      setCurrentIndex(0)
      setShowAnswer(false)
      setScreen('question')
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bir şeyler ters gitti')
      setScreen('error')
      return false
    }
  }

  function handleNext() {
    stop()
    if (currentIndex < sentences.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setShowAnswer(false)
    } else {
      setScreen('finish')
    }
  }

  function handleChooseDifferent() {
    stop()
    setSelectedLevel(null)
    setSentences([])
    setCurrentIndex(0)
    setShowAnswer(false)
    setScreen('welcome')
  }

  if (screen === 'error') {
    return (
      <div className={s.app}>
        <div className={s.errorScreen}>
          <div className={s.errorIcon}>!</div>
          <h2>Bir sorun oluştu</h2>
          <p className={s.errorMessage}>
            Cümleler oluşturulamadı. Bu bir ağ sorunu veya yapay zeka servisindeki geçici bir problem olabilir.
          </p>
          {error && <p className={s.errorDetail}>{error}</p>}
          <div className={s.errorActions}>
            <button className={s.btnPrimary} onClick={() => fetchSentences()}>
              Tekrar Dene
            </button>
            <button className={s.btnSecondary} onClick={handleChooseDifferent}>
              Başa Dön
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (screen === 'welcome') {
    return (
      <div className={s.app}>
        <div className={s.welcomeScreen}>
          <h1 className={s.title}>
            🇹🇷 Türkçe <span className={s.titleAccent}>Cümle</span> Antrenörü
          </h1>
          <p className={s.subtitle}>Yapay zeka ile seviyene uygun Türkçe cümleler üzerinde pratik yap</p>

          <div className={s.formGroup}>
            <label htmlFor="name-input">Adınız</label>
            <input
              id="name-input"
              className={s.input}
              type="text"
              placeholder="Adınızı girin"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className={s.formGroup}>
            <label>Seviyenizi Seçin</label>
            <div className={s.levelGrid}>
              {LEVELS.map(({ level, label }) => (
                <button
                  key={level}
                  className={`${s.levelCard} ${LEVEL_CLASS[level]} ${selectedLevel === level ? s.selected : ''}`}
                  onClick={() => setSelectedLevel(level)}
                >
                  <span className={s.levelBadge}>{level}</span>
                  <span className={s.levelLabel}>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <button className={s.btnPrimary} disabled={!canStart} onClick={() => fetchSentences()}>
            Antrenmana Başla
          </button>
        </div>
      </div>
    )
  }

  if (screen === 'loading') {
    return (
      <div className={s.app}>
        <div className={s.loadingScreen}>
          <div className={s.spinner} />
          <p className={s.loadingText}>
            <strong>{name}</strong>, <strong>{selectedLevel}</strong> seviyesindeki cümlelerin hazırlanıyor...
          </p>
        </div>
      </div>
    )
  }

  if (screen === 'question') {
    const sentence = sentences[currentIndex]
    const progress = currentIndex + 1
    const total = sentences.length

    return (
      <div className={s.app}>
        <div className={s.questionScreen}>
          <div className={s.questionHeader}>
            <div className={s.progressSection}>
              <div className={s.progressTrack}>
                <div
                  className={s.progressFill}
                  style={{ width: `${(progress / total) * 100}%` }}
                />
              </div>
              <span className={s.progressLabel}>{progress} / {total}</span>
            </div>
            <div className={s.userInfo}>
              <span className={s.userName}>{name}</span>
              <span className={s.userLevel}>{selectedLevel}</span>
            </div>
          </div>

          <div className={s.sentenceArea}>
            <p className={s.turkishSentence}>{sentence.turkish}</p>

            {!showAnswer ? (
              <button className={s.btnSecondary} onClick={() => setShowAnswer(true)}>
                Cevabı Göster
              </button>
            ) : (
              <div className={s.answerReveal}>
                <div className={s.translationRow}>
                  <p className={s.englishTranslation}>{sentence.english}</p>
                  {isSupported && (
                    <button
                      className={`${s.speakerBtn} ${isSpeaking ? s.speakerActive : ''}`}
                      onClick={() => speak(sentence.english)}
                      disabled={isSpeaking}
                      aria-label="Tekrar dinle"
                    >
                      🔊
                    </button>
                  )}
                </div>
                <p className={s.grammarHint}>{sentence.hint}</p>
              </div>
            )}
          </div>

          <div className={s.questionActions}>
            {showAnswer && (
              <button className={s.btnPrimary} onClick={handleNext}>
                {currentIndex < sentences.length - 1 ? 'Sonraki Cümle' : 'Bitir'}
              </button>
            )}
            <button className={s.btnGhost} onClick={() => fetchSentences()}>
              Yeni Cümleler Oluştur
            </button>
            <button className={s.btnGhost} onClick={handleChooseDifferent}>
              Ana Sayfaya Dön
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={s.app}>
      <div className={s.finishScreen}>
        <div className={s.finishIcon}>&#10003;</div>
        <h1>Tebrikler, {name}!</h1>
        <p className={s.finishSubtitle}>
          Tüm <strong>{selectedLevel}</strong> seviyesindeki cümleleri tamamladın.
        </p>
        <div className={s.finishActions}>
          <button className={s.btnPrimary} onClick={() => fetchSentences()}>
            Aynı Seviyeyi Tekrarla
          </button>
          <button className={s.btnSecondary} onClick={handleChooseDifferent}>
            Farklı Seviye Seç
          </button>
        </div>
      </div>
    </div>
  )
}

export default App
