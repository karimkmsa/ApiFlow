'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ApiRequestItem,
  ApiResponseData,
  HttpMethod,
  KeyValueRow,
} from '@/types';
import { executeHttpRequest } from '@/utils/sendRequest';
import { useRecentStore } from '@/store/useRecentStore';

export type RequestTab = 'params' | 'headers' | 'body';

// The six things the builder edits. A saved request is the same shape.
export interface RequestForm {
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
}

const BLANK_FORM: RequestForm = {
  name: 'New Request',
  method: 'GET',
  url: '',
  params: [],
  headers: [],
  body: '',
};

function formFromRequest(request: ApiRequestItem): RequestForm {
  return {
    name: request.name,
    method: request.method,
    url: request.url,
    params: request.params,
    headers: request.headers,
    body: request.body,
  };
}

/**
 * What is typed into the builder, the open tab, and the last response.
 *
 * `builderKey` changes when the user picks a request, `newRequestSignal` only
 * when they ask for a blank one; the request itself says what to show.
 */
export function useRequestForm(
  initialRequest: ApiRequestItem | null,
  workspaceId: string,
  builderKey?: number,
  newRequestSignal?: number
) {
  const [form, setForm] = useState<RequestForm>(() =>
    initialRequest ? formFromRequest(initialRequest) : BLANK_FORM
  );
  const [activeTab, setActiveTab] = useState<RequestTab>('params');
  const [response, setResponse] = useState<ApiResponseData | null>(null);
  const [isSending, setIsSending] = useState(false);

  const loadedId = useRef<string | null>(initialRequest?.id ?? null);
  const loadedKey = useRef<number | undefined>(builderKey);
  const resetSignal = useRef<number | undefined>(newRequestSignal);

  useEffect(() => {
    // The one path that clears the fields: the user pressed "New".
    if (resetSignal.current !== newRequestSignal) {
      resetSignal.current = newRequestSignal;
      loadedId.current = null;
      loadedKey.current = builderKey;
      setForm(BLANK_FORM);
      setResponse(null);
      return;
    }

    if (!initialRequest) return;

    const idChanged = loadedId.current !== initialRequest.id;
    const reopened = loadedKey.current !== builderKey;
    loadedId.current = initialRequest.id;
    loadedKey.current = builderKey;

    setForm(formFromRequest(initialRequest));
    // Keep the last response when the same request is saved again.
    if (idChanged || reopened) setResponse(null);
  }, [initialRequest, builderKey, newRequestSignal]);

  function setField<K extends keyof RequestForm>(field: K, value: RequestForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function send() {
    setIsSending(true);
    // Remember it before sending, so a failed call is still recoverable.
    useRecentStore.getState().record({
      id: initialRequest?.id,
      workspaceId,
      name: form.name,
      method: form.method,
      url: form.url,
      params: form.params,
      headers: form.headers,
      body: form.body,
    });

    const result = await executeHttpRequest(form);
    setResponse(result);
    setIsSending(false);
  }

  function reset() {
    setForm(BLANK_FORM);
    setResponse(null);
  }

  return {
    form,
    setField,
    activeTab,
    setActiveTab,
    response,
    isSending,
    send,
    reset,
    clearResponse: () => setResponse(null),
  };
}
