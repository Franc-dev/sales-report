import { SessionOptions } from "iron-session";

export interface SessionData {
  userId: string;
  role: "SUPER_ADMIN" | "SALES_REP";
}

export const sessionOptions: SessionOptions = {
  cookieName: "sales_app_session",
  password: process.env.SESSION_PASSWORD as string,
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8 hours
  },
};
