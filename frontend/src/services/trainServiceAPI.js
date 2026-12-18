import api from "@/lib/axios";


export const trainAPI = {
  getTrains: (params) => api.get('/trains', { params }),
  getTrainById: (id) => api.get(`/trains/${id}`),
  createTrain: (data) => api.post('/trains/create', data),
  updateTrain: (id, data) => api.put(`/trains/${id}`, data),
  deleteTrain: (id) => api.delete(`/trains/${id}`),
  // trains-service nhận status dưới dạng JSON string (ví dụ: "inactive"),
  // không phải object { status: "inactive" }.
  updateTrainStatus: (id, status) => api.put(
    `/trains/${id}/status`,
    typeof status === 'string' ? status : status.status,
    { headers: { 'Content-Type': 'text/plain' } },
  ),
};
