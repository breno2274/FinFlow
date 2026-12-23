// Redesenha o componente sempre que os dados financeiros mudam

import { useSyncExternalStore } from 'react';
import { getVersion, subscribe } from '../services/storage';

export function useFinflowData(): number {
  return useSyncExternalStore(subscribe, getVersion);
}
