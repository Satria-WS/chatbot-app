export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
};

export type AuthRedirectData = {
  redirectTo: string;
};
