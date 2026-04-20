import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5165',
  headers: {
    'X-Api-Key': 'minha-chave-secreta-123',
  },
});

export default api;