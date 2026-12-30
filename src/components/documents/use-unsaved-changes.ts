"use client";

import { useEffect } from "react";

export const LEAVE_MESSAGE =
  "Du har ändringar som inte är sparade. Vill du lämna sidan ändå?";

/** Navigation API, som TypeScript inte har typer för än. */
type NavigateEvent = Event & { navigationType: string };
type WindowWithNavigation = Window & { navigation?: EventTarget };

/**
 * Svaret per händelse. Både CV:t och ett öppet brev kan vara osparade, och då
 * ska användaren ändå bara få frågan en gång.
 */
const answers = new WeakMap<Event, boolean>();

function confirmLeave(event: Event) {
  const answer = answers.get(event) ?? window.confirm(LEAVE_MESSAGE);
  answers.set(event, answer);
  return answer;
}

/**
 * Frågar innan användaren lämnar sidan med osparade ändringar: vid omladdning,
 * bakåtknappen, länkar i appen och knappar märkta med data-leaves-page. Next
 * har ingen egen spärr, så klicket fångas innan Link hinner reagera (capture).
 */
export function useUnsavedChanges(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    let isLeaving = false;

    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!isLeaving) event.preventDefault();
    }

    // Bakåt och framåt inne i appen. Äldre webbläsare saknar Navigation API.
    function onNavigate(event: Event) {
      const { navigationType } = event as NavigateEvent;
      if (navigationType !== "traverse" || !event.cancelable) return;
      if (!confirmLeave(event)) event.preventDefault();
    }

    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      const isLeavingButton = event.target.closest("[data-leaves-page]");
      const staysOnPage =
        !isLeavingButton &&
        (!link?.href ||
          link.pathname === window.location.pathname ||
          link.target === "_blank" ||
          link.hasAttribute("download") ||
          event.button !== 0 ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey);
      if (staysOnPage) return;
      if (confirmLeave(event)) {
        // Utloggningen laddar om sidan strax efter. Fråga inte en gång till då,
        // men skydda igen om användaren blir kvar.
        isLeaving = true;
        setTimeout(() => {
          isLeaving = false;
        }, 5000);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    }

    const { navigation } = window as WindowWithNavigation;
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [unsaved]);
}
