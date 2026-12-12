const base = import.meta.env.BASE_URL;
const key = "vestoria_fund_login_return";

function valid(path: string | null): path is string {
  return !!path && path.startsWith("/") && !path.startsWith("//")
    && !path.includes("\\") && !/^\/(auth|login)([/?#]|$)/.test(path);
}

export function rememberLoginReturn() {
  if (!location.pathname.startsWith(base)) return;
  const path = "/" + location.pathname.slice(base.length) + location.search + location.hash;
  if (valid(path)) sessionStorage.setItem(key, path);
}

export function consumeLoginReturn() {
  const path = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  return valid(path) ? path : "/";
}
