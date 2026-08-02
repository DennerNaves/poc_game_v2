import React, { useEffect, useRef, useState } from "react";
import { useKeyboardControls } from "@react-three/drei";
import { addEffect } from "@react-three/fiber";
import accessibilityIcon from "./assets/accessibility_icon.png";
import backIcon from "./assets/back_icon.png";
import fullscreenIcon from "./assets/fullscreen_icon.png";
import { useI18n } from "./i18n/I18nProvider.jsx";
import useGame from "./stores/useGame.jsx";

const defaultAccessibilitySettings = {
  brightness: 100,
  fontScale: 100,
  highContrast: false,
  colorBlindMode: false,
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const Interface = () => {
  const time = useRef();
  const [isAccessibilityModalOpen, setIsAccessibilityModalOpen] = useState(false);
  const [accessibilitySettings, setAccessibilitySettings] = useState(defaultAccessibilitySettings);
  const { language, setLanguage, t } = useI18n();

  const launch = useGame((state) => state.launch);
  const restartRun = useGame((state) => state.restartRun);
  const phase = useGame((state) => state.phase);
  const lives = useGame((state) => state.lives);
  const defeated = useGame((state) => state.defeated);
  const progress = useGame((state) => state.progress);
  const trackLength = useGame((state) => state.trackLength);
  const progressPercent = Math.min(100, Math.max(0, (progress / trackLength) * 100));

  const forward = useKeyboardControls((state) => state.forward);
  const backward = useKeyboardControls((state) => state.backward);
  const leftward = useKeyboardControls((state) => state.leftward);
  const rightward = useKeyboardControls((state) => state.rightward);
  const jump = useKeyboardControls((state) => state.jump);

  useEffect(() => {
    const unsubscribeEffect = addEffect(() => {
      const state = useGame.getState();

      let elapsedTime = 0;

      if (state.phase === "playing") elapsedTime = Date.now() - state.startTime;
      else if (state.phase === "ended") elapsedTime = state.endTime - state.startTime;

      elapsedTime /= 1000;
      elapsedTime = elapsedTime.toFixed(2);

      if (time.current) time.current.textContent = elapsedTime;
    });

    return () => {
      unsubscribeEffect();
    };
  }, []);

  useEffect(() => {
    if (phase !== "home") {
      setIsAccessibilityModalOpen(false);
    }
  }, [phase]);

  useEffect(() => {
    const root = document.documentElement;
    const gameBrightness = accessibilitySettings.brightness / 100;
    const gameContrast = accessibilitySettings.highContrast ? 1.28 : 1;
    const gameSaturation = accessibilitySettings.colorBlindMode ? 0.78 : 1;
    const gameHue = accessibilitySettings.colorBlindMode ? "24deg" : "0deg";

    root.style.setProperty("--game-brightness", String(gameBrightness));
    root.style.setProperty("--game-contrast", String(gameContrast));
    root.style.setProperty("--game-saturation", String(gameSaturation));
    root.style.setProperty("--game-hue", gameHue);

    root.classList.toggle("game-high-contrast", accessibilitySettings.highContrast);
    root.classList.toggle("game-colorblind", accessibilitySettings.colorBlindMode);

    return () => {
      root.style.removeProperty("--game-brightness");
      root.style.removeProperty("--game-contrast");
      root.style.removeProperty("--game-saturation");
      root.style.removeProperty("--game-hue");
      root.classList.remove("game-high-contrast");
      root.classList.remove("game-colorblind");
    };
  }, [
    accessibilitySettings.brightness,
    accessibilitySettings.highContrast,
    accessibilitySettings.colorBlindMode,
  ]);

  const updateBrightness = (nextValue) => {
    setAccessibilitySettings((current) => ({
      ...current,
      brightness: clamp(nextValue, 60, 140),
    }));
  };

  const updateFontScale = (nextValue) => {
    setAccessibilitySettings((current) => ({
      ...current,
      fontScale: clamp(nextValue, 85, 135),
    }));
  };

  const toggleSetting = (key) => {
    setAccessibilitySettings((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const enterFullscreen = async () => {
    if (typeof document === "undefined") {
      return;
    }

    const element = document.documentElement;

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    if (element.requestFullscreen) {
      await element.requestFullscreen();
    }
  };

  const resetAccessibility = () => {
    setAccessibilitySettings(defaultAccessibilitySettings);
    setLanguage("pt");
  };

  const restartCurrentRun = () => {
    restartRun();
  };

  const triggerGameKey = (key, code = key) => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key, code, bubbles: true }));
  };

  const interfaceClassName = [
    "interface",
    accessibilitySettings.highContrast ? "interface--contrast" : "",
    accessibilitySettings.colorBlindMode ? "interface--colorblind" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const interfaceStyle = {
    "--ui-brightness": accessibilitySettings.brightness / 100,
    "--ui-font-scale": accessibilitySettings.fontScale / 100,
  };

  return (
    <div className={interfaceClassName} style={interfaceStyle}>
      {phase !== "home" && (
        <>
          <div className="game-topbar">
            <div className="logo">
              <img src="/paredis.png" alt={t.logoAlt} />
            </div>
            <div className="game-topbar__actions">
              <button className="game-topbar__icon" onClick={restartCurrentRun} aria-label={t.restart}>
                <img className="game-topbar__icon-image" src={backIcon} alt="" aria-hidden="true" />
              </button>
              <button
                className="game-topbar__icon"
                onClick={() => setIsAccessibilityModalOpen(true)}
                aria-label={t.accessibility}
              >
                <img className="game-topbar__icon-image" src={accessibilityIcon} alt="" aria-hidden="true" />
              </button>
              <button className="game-topbar__icon" onClick={enterFullscreen} aria-label={t.fullscreen}>
                <img
                  className="game-topbar__icon-image game-topbar__icon-image--fullscreen"
                  src={fullscreenIcon}
                  alt=""
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
          <div ref={time} className="time">
            0.00
          </div>
          <div className="lives-hud" aria-label={`${lives} vidas restantes`}>
            {[0, 1, 2].map((index) => (
              <span key={index} className={index < lives ? "lives-hud__heart" : "lives-hud__heart lives-hud__heart--empty"}>
                ♥
              </span>
            ))}
          </div>
        </>
      )}

      {phase === "home" && (
        <div className="home-screen">
          <img className="home-screen__logo--corner" src="/paredis.png" alt={t.logoAlt} />
          <button className="home-screen__fullscreen-icon" onClick={enterFullscreen} aria-label={t.fullscreen}>
            <img src={fullscreenIcon} alt="" aria-hidden="true" />
          </button>

          <div className="home-screen__content">
            <div className="home-screen__panel">
              <p className="home-screen__eyebrow">{t.eyebrow}</p>
              <h1>{t.title}</h1>
              <p className="home-screen__description">{t.description}</p>

              <div className="home-screen__actions">
                <button className="home-screen__button home-screen__button--play" onClick={launch}>
                  {t.play}
                </button>
                <button
                  className="home-screen__button home-screen__button--accessibility"
                  onClick={() => setIsAccessibilityModalOpen(true)}
                >
                  {t.accessibility}
                </button>
              </div>

              <div className="home-screen__hint">{t.hint}</div>
            </div>
          </div>
        </div>
      )}

      {isAccessibilityModalOpen && (
        <div className="accessibility-modal__overlay">
          <div className="accessibility-modal">
            <button
              className="accessibility-modal__close"
              onClick={() => setIsAccessibilityModalOpen(false)}
            >
              {t.close}
            </button>

            <div className="accessibility-modal__grid">
              <section className="accessibility-card accessibility-card--gold">
                <div className="accessibility-card__header">
                  <div className="accessibility-card__icon">◉</div>
                  <div>
                    <h2>{t.visualTitle}</h2>
                    <p>{t.visualDescription}</p>
                  </div>
                </div>

                <div className="accessibility-slider">
                  <div className="accessibility-slider__top">
                    <span>{t.brightness}</span>
                    <strong>{accessibilitySettings.brightness}%</strong>
                  </div>
                  <div className="accessibility-slider__controls">
                    <button onClick={() => updateBrightness(accessibilitySettings.brightness - 10)}>
                      -
                    </button>
                    <input
                      type="range"
                      min="60"
                      max="140"
                      step="10"
                      value={accessibilitySettings.brightness}
                      onChange={(event) => updateBrightness(Number(event.target.value))}
                    />
                    <button onClick={() => updateBrightness(accessibilitySettings.brightness + 10)}>
                      +
                    </button>
                  </div>
                </div>
              </section>

              <section className="accessibility-card accessibility-card--blue">
                <div className="accessibility-card__header">
                  <div className="accessibility-card__icon">Tt</div>
                  <div>
                    <h2>{t.typographyTitle}</h2>
                    <p>{t.typographyDescription}</p>
                  </div>
                </div>

                <div className="accessibility-slider">
                  <div className="accessibility-slider__top">
                    <span>{t.fontSize}</span>
                    <strong>{accessibilitySettings.fontScale}%</strong>
                  </div>
                  <div className="accessibility-slider__controls">
                    <button onClick={() => updateFontScale(accessibilitySettings.fontScale - 5)}>
                      -
                    </button>
                    <input
                      type="range"
                      min="85"
                      max="135"
                      step="5"
                      value={accessibilitySettings.fontScale}
                      onChange={(event) => updateFontScale(Number(event.target.value))}
                    />
                    <button onClick={() => updateFontScale(accessibilitySettings.fontScale + 5)}>
                      +
                    </button>
                  </div>
                </div>
              </section>

              <section className="accessibility-card accessibility-card--violet">
                <div className="accessibility-toggle">
                  <div>
                    <h3>{t.highContrast}</h3>
                    <p>{t.highContrastDescription}</p>
                  </div>
                  <button
                    className={`accessibility-switch ${accessibilitySettings.highContrast ? "is-on" : ""}`}
                    onClick={() => toggleSetting("highContrast")}
                  >
                    <span />
                  </button>
                </div>
              </section>

              <section className="accessibility-card accessibility-card--pink">
                <div className="accessibility-toggle">
                  <div>
                    <h3>{t.colorBlindMode}</h3>
                    <p>{t.colorBlindDescription}</p>
                  </div>
                  <button
                    className={`accessibility-switch ${accessibilitySettings.colorBlindMode ? "is-on" : ""}`}
                    onClick={() => toggleSetting("colorBlindMode")}
                  >
                    <span />
                  </button>
                </div>
              </section>

              <section className="accessibility-card accessibility-card--sand">
                <div className="accessibility-card__header accessibility-card__header--compact">
                  <div>
                    <h2>{t.language}</h2>
                    <p>{t.languageDescription}</p>
                  </div>
                </div>
                <div className="home-screen__language-options">
                  <button
                    className={`home-screen__language-button ${language === "pt" ? "is-active" : ""}`}
                    onClick={() => setLanguage("pt")}
                  >
                    PT
                  </button>
                  <button
                    className={`home-screen__language-button ${language === "en" ? "is-active" : ""}`}
                    onClick={() => setLanguage("en")}
                  >
                    EN
                  </button>
                  <button
                    className={`home-screen__language-button ${language === "es" ? "is-active" : ""}`}
                    onClick={() => setLanguage("es")}
                  >
                    ES
                  </button>
                </div>
              </section>

              <section className="accessibility-card accessibility-card--preview">
                <div className="accessibility-preview__top">
                  <h2>{t.previewTitle}</h2>
                  <span>{t.livePreview}</span>
                </div>
                <h3>{t.previewHeadline}</h3>
                <p>{t.previewBody}</p>
              </section>
            </div>

            <button className="accessibility-modal__reset" onClick={resetAccessibility}>
              {t.resetDefault}
            </button>
          </div>
        </div>
      )}

      {phase === "ended" && defeated && (
        <div className="defeat-overlay">
          <div className="defeat-card">
            <p className="defeat-card__eyebrow">Fim da corrida</p>
            <h2>Você perdeu!</h2>
            <p>Você chegou a {Math.round(progressPercent)}% da floresta.</p>
            <div className="progress-timeline" aria-label={`Progresso: ${Math.round(progressPercent)}%`}>
              <span className="progress-timeline__start">●</span>
              <div className="progress-timeline__rail">
                <div className="progress-timeline__fill" style={{ width: `${progressPercent}%` }} />
                <span className="progress-timeline__player" style={{ left: `${progressPercent}%` }}>●</span>
              </div>
              <span className="progress-timeline__finish">⚑</span>
            </div>
            <button className="defeat-card__restart" onClick={restartRun}>Tentar novamente</button>
          </div>
        </div>
      )}

      {phase === "ended" && !defeated && (
        <div className="restart" onClick={restartRun}>
          {t.restart}
        </div>
      )}

      {phase !== "home" && (
        <div className="controls">
          <div className="key-wrapper">
            <div className="raw">
              <div className={`key ${forward ? "active" : ""}`} onPointerDown={() => triggerGameKey("ArrowUp")}>
                {t.keyUp}
              </div>
            </div>
            <div className="raw">
              <div className={`key ${leftward ? "active" : ""}`} onPointerDown={() => triggerGameKey("ArrowLeft")}>
                {t.keyLeft}
              </div>
              <div className={`key ${backward ? "active" : ""}`} onPointerDown={() => triggerGameKey("ArrowDown")}>
                {t.keyDown}
              </div>
              <div className={`key ${rightward ? "active" : ""}`} onPointerDown={() => triggerGameKey("ArrowRight")}>
                {t.keyRight}
              </div>
            </div>
            <div className="raw">
              <div className={`key ${jump ? "active" : ""} large`} onPointerDown={() => triggerGameKey(" ", "Space")}>
                {t.keySpace}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Interface;
