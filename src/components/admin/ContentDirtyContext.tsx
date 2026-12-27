'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type ContentDirtyContextValue = {
  dirty: boolean;
  setDirty: (value: boolean) => void;
};

const ContentDirtyContext = createContext<ContentDirtyContextValue>({
  dirty: false,
  setDirty: () => undefined,
});

/**
 * Lets the content-page editor tell the surrounding content layout that it
 * has unsaved changes, so tab navigation can warn before discarding them.
 * The layout (and this provider) stays mounted across tab-page switches.
 */
export function ContentDirtyProvider({ children }: { children: ReactNode }) {
  const [dirty, setDirtyState] = useState(false);
  const setDirty = useCallback((value: boolean) => setDirtyState(value), []);
  const value = useMemo(() => ({ dirty, setDirty }), [dirty, setDirty]);
  return <ContentDirtyContext.Provider value={value}>{children}</ContentDirtyContext.Provider>;
}

export function useContentDirty() {
  return useContext(ContentDirtyContext);
}
