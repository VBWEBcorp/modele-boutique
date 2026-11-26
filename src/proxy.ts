import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { authSecret } from "@/lib/auth-secret";

/**
 * Proxy (ex-middleware, Next 16) : protège /admin et /compte.
 *
 * En HTTPS, Auth.js préfixe le cookie de session (`__Secure-authjs.session-token`) :
 * getToken doit le savoir, sinon il ne trouve jamais la session et renvoie
 * chaque visite de /admin vers la connexion (vécu sur un site client).
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Les deux noms de cookie sont essayés : derrière le proxy HTTPS de Netlify,
  // le protocole vu ici n'est pas fiable, et en local (http) le cookie n'a pas
  // le préfixe __Secure-.
  const secret = authSecret();
  const token =
    (await getToken({ req, secret, secureCookie: true })) ?? (await getToken({ req, secret, secureCookie: false }));

  if (!token) {
    const login = new URL("/connexion", req.url);
    login.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(login);
  }
  if (pathname.startsWith("/admin") && token.role !== "admin") {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/compte/:path*"],
};
