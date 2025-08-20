import initApp from './app';

const { VITE_APP_PORT: PORT = 3000 } = import.meta.env;

window.onload = () => initApp();