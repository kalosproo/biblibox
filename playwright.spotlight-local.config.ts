import base from './playwright.config';
const config = { ...base, use: { ...base.use, channel: 'msedge' } };
export default config;
