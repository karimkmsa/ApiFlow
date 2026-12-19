'use client';

import { useState } from 'react';
import { ApiRequestItem, SaveRequestPayload } from '@/types';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { RequestForm } from './useRequestForm';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Where to save: the current workspace, one the user picked, or a new one. */
export interface SaveTarget {
  workspaceId?: string;
  createWorkspaceName?: string;
}

interface UseSaveRequestOptions {
  initialRequest: ApiRequestItem | null;
  workspaceId: string;
  form: RequestForm;
  onSaveRequest: (payload: SaveRequestPayload) => Promise<ApiRequestItem | null>;
}

/** The Save button's little state machine, plus the "save into" menu. */
export function useSaveRequest({
  initialRequest,
  workspaceId,
  form,
  onSaveRequest,
}: UseSaveRequestOptions) {
  const [state, setState] = useState<SaveState>('idle');
  const [message, setMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  async function save(target: SaveTarget = {}) {
    setMenuOpen(false);
    setState('saving');
    setMessage('');

    const saved = await onSaveRequest({
      id: initialRequest?.id,
      workspaceId: target.workspaceId ?? workspaceId,
      ...form,
      createWorkspaceName: target.createWorkspaceName,
    });

    if (saved) {
      setNewWorkspaceName('');
      setState('saved');
      setTimeout(() => setState('idle'), 1800);
      return;
    }

    setState('error');
    setMessage(useWorkspaceStore.getState().error ?? 'Could not save.');
  }

  return {
    state,
    message,
    menuOpen,
    setMenuOpen,
    newWorkspaceName,
    setNewWorkspaceName,
    save,
  };
}
