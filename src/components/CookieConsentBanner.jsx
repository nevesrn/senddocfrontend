import { useEffect, useState } from "react";

const COOKIE_CONSENT_KEY = "cookie-consent-choice";

export default function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const savedChoice = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    setIsVisible(!savedChoice);
  }, []);

  function saveChoice(choice) {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    setIsVisible(false);
  }

  if (!isVisible) {
    return null;
  }

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Aviso de cookies">
      <div className="cookie-banner__content">
        <p className="cookie-banner__text">
          Este site usa cookies para manter sua sessao e melhorar sua experiencia. Ao continuar, voce pode aceitar o uso desses cookies.
        </p>
        <div className="cookie-banner__actions">
          <button
            type="button"
            className="cookie-banner__button cookie-banner__button--ghost"
            onClick={() => saveChoice("rejected")}
          >
            Agora nao
          </button>
          <button
            type="button"
            className="cookie-banner__button cookie-banner__button--primary"
            onClick={() => saveChoice("accepted")}
          >
            Aceitar cookies
          </button>
        </div>
      </div>
    </div>
  );
}
