import { httpApi } from './dane/http.js';
import { mockApi } from './dane/mock.js';

// serwer (http.js), a z VITE_API=false w client/.env dane przykładowe (mock.js)
export const PRAWDZIWE_API = import.meta.env.VITE_API !== 'false';

export const api = PRAWDZIWE_API ? httpApi : mockApi;
