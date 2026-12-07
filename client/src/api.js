import { httpApi } from './dane/http.js';
import { mockApi } from './dane/mock.js';

// dane przykładowe (mock.js) albo serwer (http.js), gdy w client/.env jest VITE_API=true
export const PRAWDZIWE_API = import.meta.env.VITE_API === 'true';

export const api = PRAWDZIWE_API ? httpApi : mockApi;
