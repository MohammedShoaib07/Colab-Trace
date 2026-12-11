import axios from "axios"

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  ""
).replace(/\/+$/, "")

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 20000,
})

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export function getApiBaseUrl() {
  return API_BASE_URL
}

export function setCsrfToken(token) {
  if (typeof token === "string" && token) {
    apiClient.defaults.headers.common["X-CSRF-Token"] = token
  } else {
    delete apiClient.defaults.headers.common["X-CSRF-Token"]
  }
}

export function normalizeApiError(error) {
  if (!error) {
    return { status: 0, message: "An unknown error occurred.", details: null }
  }

  if (error.response) {
    const { status, data } = error.response
    let message = "Request failed."

    if (typeof data?.detail === "string") {
      message = data.detail
    } else if (Array.isArray(data?.detail)) {
      message = data.detail.map((d) => d.msg || JSON.stringify(d)).join("; ")
    } else if (typeof data?.message === "string") {
      message = data.message
    } else if (status === 401) {
      message = "Your session has expired or you are not signed in."
    } else if (status === 403) {
      message = "You do not have permission to perform this action."
    } else if (status === 404) {
      message = "The requested resource was not found."
    } else if (status >= 500) {
      message = "The server encountered an error. Please try again later."
    }

    return {
      status,
      message,
      details: data || null,
      isValidation: status === 422 || status === 400,
      isUnauthorized: status === 401,
      isForbidden: status === 403,
    }
  }

  if (error.request) {
    return {
      status: 0,
      message:
        "Unable to reach the CollabTrace backend server. Check that VITE_API_URL is configured and the server is running.",
      details: null,
      isNetworkError: true,
    }
  }

  return {
    status: 0,
    message: error.message || "Unexpected client error.",
    details: null,
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error)
    if (normalized.isUnauthorized && typeof unauthorizedHandler === "function") {
      unauthorizedHandler(normalized)
    }
    return Promise.reject(normalized)
  }
)
