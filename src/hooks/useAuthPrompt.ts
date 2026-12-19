'use client';

import { useState } from 'react';

// The "sign in required" modal: whether it is open and which action it is blocking.
export function useAuthPrompt(defaultActionText: string) {
  const [isOpen, setIsOpen] = useState(false);
  const [actionText, setActionText] = useState(defaultActionText);

  function open(action = defaultActionText) {
    setActionText(action);
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  return { isOpen, actionText, open, close };
}
