import { useEffect, useRef, useState } from 'react';
import type { Evaluation } from '../types/hpi';
import { saveEvaluations } from '../utils/storage';
import { DraftPersistence } from '../services/draftPersistence';
export function useDraftStorage(
  records: Evaluation[],
  initialError = '',
  commit?: (records: Evaluation[]) => void,
) {
  const coordinator = useRef<DraftPersistence | null>(null),
    mounted = useRef(true);
  if (!coordinator.current)
    coordinator.current = new DraftPersistence(records, saveEvaluations, !initialError);
  coordinator.current.accept(records);
  const [status, setStatus] = useState<'saving' | 'saved' | 'error'>(
      initialError ? 'error' : 'saved',
    ),
    [error, setError] = useState(initialError);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function flush() {
    if (mounted.current) {
      setStatus('saving');
      setError('');
    }
    try {
      await coordinator.current!.flush();
      if (mounted.current) setStatus('saved');
    } catch (e) {
      if (mounted.current) {
        setStatus('error');
        setError((e as Error).message);
      }
      throw e;
    }
  }
  async function recover(operation: () => Promise<Evaluation>) {
    if (!commit) throw Error('La recuperación del navegador no está disponible.');
    setStatus('saving');
    setError('');
    try {
      await coordinator.current!.recover(operation, commit);
      if (mounted.current) setStatus(coordinator.current!.isDurable() ? 'saved' : 'saving');
    } catch (e) {
      if (mounted.current) {
        setStatus(coordinator.current!.isDurable() ? 'saved' : 'error');
        setError(coordinator.current!.isDurable() ? '' : (e as Error).message);
      }
      throw e;
    }
  }
  useEffect(() => {
    if (coordinator.current!.isDurable()) return;
    setStatus('saving');
    const timer = window.setTimeout(() => {
      void flush().catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [records]);
  async function remove(id: string, operation: () => Promise<void>) {
    if (!commit) throw Error('La eliminación del navegador no está disponible.');
    if (mounted.current) {
      setStatus('saving');
      setError('');
    }
    try {
      await coordinator.current!.remove(id, operation, commit);
      if (mounted.current) setStatus(coordinator.current!.isDurable() ? 'saved' : 'saving');
    } catch (e) {
      if (mounted.current) {
        setStatus(coordinator.current!.isDurable() ? 'saved' : 'error');
        setError(coordinator.current!.isDurable() ? '' : (e as Error).message);
      }
      throw e;
    }
  }
  return {
    status,
    error,
    flush,
    recover,
    remove,
    isDurable: () => coordinator.current!.isDurable(),
  };
}
