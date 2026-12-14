import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { API_BASE_URL } from './http'

window.Pusher = Pusher

export function createEcho(token) {
  const port = Number(import.meta.env.VITE_REVERB_PORT || 8080)

  return new Echo({
  broadcaster: 'reverb',
  key: import.meta.env.VITE_REVERB_APP_KEY,
  wsHost: import.meta.env.VITE_REVERB_HOST || 'reverb-app-production-2c4cab98.up.railway.app',
  wsPort: 80,
  wssPort: 443,
  forceTLS: (import.meta.env.VITE_REVERB_SCHEME || 'https') === 'https',
  enabledTransports: ['ws', 'wss'],

  // Otorisasi channel privat (conversation.{id} & App.Models.User.{id})
  authEndpoint: `${import.meta.env.VITE_API_URL}/broadcasting/auth`,

    auth: {
      headers: token
        ? { Authorization: `Bearer ${token}`, Accept: 'application/json' }
        : {},
    },
  })
}