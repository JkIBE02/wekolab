import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000/api/users" });

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

export const getProfile = () => API.get("/me");

export const updateProfile = (data) =>
  API.put("/update-profile", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
