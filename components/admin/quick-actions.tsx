'use client'

import { ActionForm, Submit } from './ui'
import { confirmAppointment } from '@/app/admin/_actions/appointments'

export function ConfirmButton({ id }: { id: string }) {
  return (
    <ActionForm action={confirmAppointment}>
      <input type="hidden" name="id" value={id} />
      <Submit className="px-4 py-2">Accepter</Submit>
    </ActionForm>
  )
}
