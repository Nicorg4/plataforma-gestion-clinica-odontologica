import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { PatientNotes } from '@/components/patients/patient-notes'
import { api, type PatientNote } from '@/lib/api'

afterEach(() => vi.restoreAllMocks())

it('pagina los mensajes y vuelve a una página válida al archivar el último', async () => {
  let notes = Array.from({ length: 4 }, (_, index) => ({ id: `note-${index}`, content: `Mensaje ${index + 1}`, createdAt: '2026-12-03T12:00:00Z', archivedAt: null, author: { displayName: 'Recepción' } })) as PatientNote[]
  vi.spyOn(api, 'get').mockImplementation(async () => notes as never)
  vi.spyOn(api, 'post').mockImplementation(async () => { const archived = notes[3]; notes = notes.slice(0, 3); return archived as never })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><PatientNotes patientId="patient-1" canWrite /></QueryClientProvider>)
  expect(await screen.findByText('Mensaje 1')).toBeVisible()
  expect(screen.queryByText('Mensaje 4')).not.toBeInTheDocument()
  const pagination = screen.getByRole('navigation', { name: 'Paginación de mensajes' })
  await userEvent.click(within(pagination).getByRole('button', { name: 'Siguiente' }))
  expect(screen.getByText('Mensaje 4')).toBeVisible()
  expect(screen.queryByText('Mensaje 1')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Archivar' }))
  await waitFor(() => expect(screen.getByText('Mensaje 1')).toBeVisible())
  expect(screen.queryByText('Mensaje 4')).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Paginación de mensajes' })).not.toBeInTheDocument()
})
