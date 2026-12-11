export function formatDate(value, options = {}) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  })
}

export function formatDateTime(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatRelativeTime(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSeconds < 60) return "Just now"
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`
  return formatDate(value)
}

export function getInitials(name) {
  if (!name) return "U"
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function parseGithubRepoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, error: "Please enter a repository URL." }
  }

  const trimmed = rawUrl.trim().replace(/\.git\/?$/, "").replace(/\/+$/, "")
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, error: "URL must begin with https://github.com/." }
    }
    if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
      return {
        valid: false,
        error: "Only github.com repositories are supported in this version.",
      }
    }
    const segments = parsed.pathname.split("/").filter(Boolean)
    if (segments.length < 2) {
      return {
        valid: false,
        error: "Enter a full repository URL like https://github.com/owner/repository.",
      }
    }

    const [owner, repo] = segments
    const validSegment = /^[A-Za-z0-9_.-]+$/
    if (!validSegment.test(owner) || !validSegment.test(repo)) {
      return { valid: false, error: "Repository owner or name contains invalid characters." }
    }

    return {
      valid: true,
      owner,
      repo,
      normalizedUrl: `https://github.com/${owner}/${repo}`,
    }
  } catch {
    return {
      valid: false,
      error: "Malformed URL. Example: https://github.com/organization/smart-attendance",
    }
  }
}
