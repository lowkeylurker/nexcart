// socket.interface.ts
import { Socket } from 'socket.io'

import { JwtPayload } from './jwt-payload.interface'

export interface AuthenticatedSocket extends Socket {
  data: {
    user: JwtPayload
  }
}
