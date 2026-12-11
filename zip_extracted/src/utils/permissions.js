export const ROLES = {
  TEAM_LEADER: "team_leader",
  MEMBER: "member",
  FACULTY: "faculty",
}

export function normalizeRole(role) {
  const value = String(role || "").toLowerCase().trim()
  if (value === "team_leader" || value === "leader" || value === "team leader") {
    return ROLES.TEAM_LEADER
  }
  if (value === "faculty" || value === "reviewer" || value === "faculty/reviewer") {
    return ROLES.FACULTY
  }
  return ROLES.MEMBER
}

export function canManageTeam(role) {
  return normalizeRole(role) === ROLES.TEAM_LEADER
}

export function canManageProject(role) {
  return normalizeRole(role) === ROLES.TEAM_LEADER
}

export function canSubmitRepository(role) {
  return normalizeRole(role) === ROLES.TEAM_LEADER
}

export function canManageTasks(role) {
  const r = normalizeRole(role)
  return r === ROLES.TEAM_LEADER || r === ROLES.MEMBER
}

export function canDeleteTask(role) {
  return normalizeRole(role) === ROLES.TEAM_LEADER
}

export function canReviewAnomalies(role) {
  const r = normalizeRole(role)
  return r === ROLES.TEAM_LEADER || r === ROLES.FACULTY
}

export function canGenerateReports(role) {
  const r = normalizeRole(role)
  return r === ROLES.TEAM_LEADER || r === ROLES.FACULTY
}
