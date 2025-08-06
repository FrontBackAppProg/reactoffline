import { useEffect, useState } from 'react';

function App() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [status, setStatus] = useState('⏳ Инициализация...');
  const [error, setError] = useState(null);

  useEffect(() => {
    setStatus('🟢 Ждём события beforeinstallprompt...');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); // блокируем авто-показ
      setDeferredPrompt(e); // сохраняем событие
      setShowInstall(true); // показываем кнопку
      setStatus('✅ Событие beforeinstallprompt получено');
    });

    window.addEventListener('appinstalled', () => {
      setStatus('✅ Установлено как PWA!');
    });

    // Проверка service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          setStatus((prev) => prev + '\n✅ Service Worker активен');
        })
        .catch((err) => {
          setError('❌ Service Worker не активен: ' + err.message);
        });
    } else {
      setError('❌ Service Worker НЕ поддерживается');
    }
  }, []);

  const handleInstall = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((result) => {
        if (result.outcome === 'accepted') {
          setStatus('✅ Установлено пользователем');
        } else {
          setStatus('❌ Пользователь отменил установку');
        }
        setDeferredPrompt(null);
        setShowInstall(false);
      });
    }
  };

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>🌐 Мое PWA-приложение</h1>

      {showInstall && <button onClick={handleInstall}>📲 Установить</button>}

      <pre style={{ background: '#eee', padding: 10 }}>
        <strong>Статус:</strong> {status}
        {error && (
          <>
            <br />
            <strong style={{ color: 'red' }}>{error}</strong>
          </>
        )}
      </pre>
    </div>
  );
}

export default App;
