import { UserRole } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      phone?: string | null;
      firstName: string;
      lastName: string;
      name?: string | null;
      image?: string | null;
      role: UserRole;
      isSuspended: boolean;
    };
  }

  interface User {
    id: string;
    email: string;
    phone?: string | null;
    firstName: string;
    lastName: string;
    role: UserRole;
    isSuspended: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    email: string;
    phone?: string | null;
    firstName: string;
    lastName: string;
    role: UserRole;
    isSuspended: boolean;
  }
}
