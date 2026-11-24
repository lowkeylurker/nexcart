import { AuthenticatedUser } from './authenticated-user.interface'

export type JwtPayload = Omit<AuthenticatedUser, 'sub'> & {
  sub: string
}

export type ClientJwtPayload = JwtPayload
