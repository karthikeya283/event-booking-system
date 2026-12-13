import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api" });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export type EventItem = {
  id: string; code: string; name: string; venue: string; category: string;
  startsAt: string; price: number; seats: number;
};
export type User = { id: string; name: string; email: string; role: "USER" | "ADMIN" };
