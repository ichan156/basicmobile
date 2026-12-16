import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'bas.api.session';

export const sessionStorage = {
  async get() {
    try {
      const raw =
        Platform.OS === 'web'
          ? globalThis.localStorage?.getItem(KEY) ?? null
          : await SecureStore.getItemAsync(KEY);

      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  },

  async set(profile) {
    const raw = JSON.stringify(profile);
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(KEY, raw);
      return;
    }
    await SecureStore.setItemAsync(KEY, raw);
  },

  async clear() {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(KEY);
      return;
    }
    await SecureStore.deleteItemAsync(KEY);
  },
};