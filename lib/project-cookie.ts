export const PROJECT_COOKIE_NAME = "project_id";
export const PROJECT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function getProjectIdFromCookie(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const parts = document.cookie.split(";").map((p) => p.trim());
  const cookie = parts.find((p) => p.startsWith(`${PROJECT_COOKIE_NAME}=`));
  if (!cookie) {
    return null;
  }

  const value = cookie.slice(`${PROJECT_COOKIE_NAME}=`.length);
  return value || null;
}

export function setProjectIdCookie(projectId: string) {
  if (typeof document === "undefined") {
    return;
  }

  // biome-ignore lint/suspicious/noDocumentCookie: Lightweight client-side cookie to share selected project with server routes.
  document.cookie = `${PROJECT_COOKIE_NAME}=${encodeURIComponent(projectId)}; path=/; max-age=${PROJECT_COOKIE_MAX_AGE}`;
}

export function clearProjectIdCookie() {
  if (typeof document === "undefined") {
    return;
  }

  // biome-ignore lint/suspicious/noDocumentCookie: Lightweight client-side cookie to share selected project with server routes.
  document.cookie = `${PROJECT_COOKIE_NAME}=; path=/; max-age=0`;
}
