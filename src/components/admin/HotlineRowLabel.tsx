'use client'
import React from 'react'
import { useRowLabel } from '@payloadcms/ui'

/** Hotline rows in Settings show the organisation and its number instead of "ორგანიზაცია 01". */
export function HotlineRowLabel() {
  const { data, rowNumber } = useRowLabel<{ name?: string; phone?: string }>()
  const name = data?.name?.trim()
  const phone = data?.phone?.trim()
  if (!name && !phone) return <span>ორგანიზაცია {String((rowNumber ?? 0) + 1).padStart(2, '0')}</span>
  return <span>{[name, phone].filter(Boolean).join(' · ')}</span>
}
