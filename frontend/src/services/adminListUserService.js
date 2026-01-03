import axios from "axios";

const API_BASE = "http://localhost:8000/api/accounts";

export const getAllUsers = ({ q, page, pageSize }) => {
  const token = localStorage.getItem("accessToken");

  return axios.get(`${API_BASE}/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params: {
      q,
      page,
      page_size: pageSize,
    },
  });
};
