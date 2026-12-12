import { apiClient, getApiBaseUrl } from "./client"

export const authApi = {
  getGithubLoginUrl: () => {
    const base = getApiBaseUrl()
    return `${base}/auth/github`
  },
  handleCallback: (params) => apiClient.get("/auth/callback", { params }).then((r) => r.data),
  getMe: () =>
    apiClient.get("/auth/me").then((r) => {
      const data = r.data
      apiClient.defaults.headers.common["X-CSRF-Token"] = data.csrf
      return {
        ...data,
        full_name: data.name,
        github_username: data.username,
        academic_year: data.semester,
      }
    }),
  logout: () => apiClient.post("/auth/logout").then((r) => r.data),
  // Note: Profile update endpoint documented in FRONTEND_API_GAPS.md if backend exposes PUT /auth/me
  updateProfile: (payload) => apiClient.put("/auth/me", payload).then((r) => r.data),
}

export const teamsApi = {
  create: (payload) => apiClient.post("/teams", payload).then((r) => r.data),
  list: (params) => apiClient.get("/teams", { params }).then((r) => r.data),
  get: (teamId) => apiClient.get(`/teams/${teamId}`).then((r) => r.data),
  join: (payload) => apiClient.post("/teams/join", payload).then((r) => r.data),
  invite: (teamId, payload) =>
    apiClient.post(`/teams/${teamId}/invite`, payload).then((r) => r.data),
  getMembers: (teamId) => apiClient.get(`/teams/${teamId}/members`).then((r) => r.data),
}

export const projectsApi = {
  create: (payload) => apiClient.post("/projects", payload).then((r) => r.data),
  list: (params) => apiClient.get("/projects", { params }).then((r) => r.data),
  get: (projectId) => apiClient.get(`/projects/${projectId}`).then((r) => r.data),
  update: (projectId, payload) =>
    apiClient.put(`/projects/${projectId}`, payload).then((r) => r.data),
  delete: (projectId) => apiClient.delete(`/projects/${projectId}`).then((r) => r.data),
}

export const repositoriesApi = {
  submit: (payload) => apiClient.post("/repositories/submit", payload).then((r) => r.data),
  get: (repositoryId) => apiClient.get(`/repositories/${repositoryId}`).then((r) => r.data),
  sync: (repositoryId) =>
    apiClient.post(`/repositories/${repositoryId}/sync`).then((r) => r.data),
  delete: (repositoryId) =>
    apiClient.delete(`/repositories/${repositoryId}`).then((r) => r.data),
}

export const tasksApi = {
  create: (payload) => apiClient.post("/tasks", payload).then((r) => r.data),
  list: (params) => apiClient.get("/tasks", { params }).then((r) => r.data),
  get: (taskId) => apiClient.get(`/tasks/${taskId}`).then((r) => r.data),
  update: (taskId, payload) => apiClient.put(`/tasks/${taskId}`, payload).then((r) => r.data),
  delete: (taskId) => apiClient.delete(`/tasks/${taskId}`).then((r) => r.data),
  addComment: (taskId, payload) =>
    apiClient.post(`/tasks/${taskId}/comments`, payload).then((r) => r.data),
  addDeliverable: (taskId, payload) => {
    const isFormData = payload instanceof FormData
    return apiClient
      .post(`/tasks/${taskId}/deliverables`, payload, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
      })
      .then((r) => r.data)
  },
}

export const analyticsApi = {
  getOverview: (projectId, params) =>
    apiClient.get(`/analytics/${projectId}`, { params }).then((r) => r.data),
  getMembers: (projectId, params) =>
    apiClient.get(`/analytics/${projectId}/members`, { params }).then((r) => r.data),
  getActivity: (projectId, params) =>
    apiClient.get(`/analytics/${projectId}/activity`, { params }).then((r) => r.data),
}

export const mlApi = {
  analyze: (projectId) => apiClient.post(`/ml/analyze/${projectId}`).then((r) => r.data),
  getStatus: (projectId) => apiClient.get(`/ml/status/${projectId}`).then((r) => r.data),
}

export const anomaliesApi = {
  listByProject: (projectId, params) =>
    apiClient.get(`/anomalies/${projectId}`, { params }).then((r) => r.data),
  get: (anomalyId) => apiClient.get(`/anomalies/${anomalyId}`).then((r) => r.data),
  review: (anomalyId, payload) =>
    apiClient.put(`/anomalies/${anomalyId}/review`, payload).then((r) => r.data),
}

export const reportsApi = {
  list: (projectId) => apiClient.get(`/reports/${projectId}`).then((r) => r.data),
  generate: (projectId, payload) =>
    apiClient.post(`/reports/${projectId}/generate`, payload).then((r) => r.data),
  downloadPdf: (projectId, reportId) =>
    apiClient
      .get(`/reports/${projectId}/${reportId}/download`, { responseType: "blob" })
      .then((r) => r.data),
}

export const notificationsApi = {
  list: (params) => apiClient.get("/notifications", { params }).then((r) => r.data),
  markRead: (notificationId) =>
    apiClient.put(`/notifications/${notificationId}/read`).then((r) => r.data),
}
