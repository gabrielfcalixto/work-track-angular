// Em produção o nginx serve o front e repassa /api para a API (mesma origem, sem CORS)
export const environment = {
  production: true,
  apiUrl: '/api'
};
