import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes, decimals = 1) {
  if (!bytes) return '0 B'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

export function formatDate(date) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(date))
}

export function formatDateShort(date) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date))
}

export function truncate(str, n = 40) {
  if (!str) return ''
  return str.length > n ? str.slice(0, n) + '…' : str
}

export function statusColor(status) {
  const map = {
    sent: 'text-emerald-400', pending: 'text-amber-400', failed: 'text-red-400',
    retried: 'text-blue-400', running: 'text-brand-400', paused: 'text-slate-400',
    draft: 'text-slate-500', completed: 'text-emerald-400', stopped: 'text-red-400',
    queued: 'text-slate-400', skipped: 'text-slate-500',
  }
  return map[status] || 'text-slate-400'
}

export function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
