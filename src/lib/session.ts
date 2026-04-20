import { SessionOptions } from "iron-session";
import { SessionUser } from "@/types";

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: "bellis_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 8, // 8 hours
  },
};

declare module "iron-session" {
  interface IronSessionData {
    user?: SessionUser;
  }
}
