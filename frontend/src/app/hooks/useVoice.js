"use client";

/**
 * useVoice - Hook pour la synthèse vocale (Text-to-Speech).
 * Permet de lire le texte des éléments pour améliorer l'accessibilité.
 */
export const useVoice = () => {
  const speak = (text) => {
    // Annule les lectures en cours pour éviter les superpositions
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR"; // Force la voix en français
    utterance.rate = 1.0;     // Vitesse de lecture normale
    utterance.pitch = 1.0;    // Tonalité de la voix

    window.speechSynthesis.speak(utterance);
  };

  return { speak };
};