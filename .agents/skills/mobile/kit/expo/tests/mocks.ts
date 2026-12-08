/**
 * Shared mocks: an in-memory keychain, a phone set to Arabic, and expo-router. Import this file first in
 * every test. (jest.mock factories may only use variables whose names start with "mock".)
 */
const mockMemory = new Map<string, string>();
const mockPhone = { languageCode: 'ar' };
const mockReload = jest.fn(async (_reason?: string) => undefined);
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true), push: jest.fn() };

jest.mock('expo-secure-store', () => ({
  getItem: (key: string) => mockMemory.get(key) ?? null,
  setItem: (key: string, value: string) => void mockMemory.set(key, value),
  getItemAsync: async (key: string) => mockMemory.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockMemory.set(key, value),
  deleteItemAsync: async (key: string) => void mockMemory.delete(key),
}));
jest.mock('expo-localization', () => ({ getLocales: () => [mockPhone] }));
jest.mock('expo', () => ({ reloadAppAsync: (reason?: string) => mockReload(reason) }));
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, router: mockRouter }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

export const keychain = mockMemory;
export const phone = mockPhone;
export const reloadAppAsync = mockReload;
export const routerMock = mockRouter;
