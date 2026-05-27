"use client"

import { useEffect } from "react"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { refreshAppState, useAppState, useMoney } from "@/lib/app-state"

interface PrintDocumentProps {
  title: string
  number: string
  /** For example "Bill to" with the customer's name and address. */
  party: { label: string; lines: (string | null | undefined)[] }
  details: [label: string, value: string | null | undefined][]
  columns: string[]
  /** Every column after the first is aligned to the right. */
  rows: string[][]
  totals: [label: string, amount: number][]
  notes?: [label: string, text: string | null | undefined][]
  /** Printed across the top, for example CANCELLED. */
  stamp?: string
}

/** One page on white paper, whatever the screen theme is. */
export function PrintDocument({ title, number, party, details, columns, rows, totals, notes = [], stamp }: PrintDocumentProps) {
  const { settings } = useAppState()
  const money = useMoney()

  useEffect(() => {
    refreshAppState().catch(() => {})
  }, [])

  // The browser suggests the page title as the PDF file name.
  useEffect(() => {
    document.title = `${title} ${number}`
  }, [title, number])

  if (!settings) return <p className="p-8">Loading...</p>

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-3xl p-8 print:max-w-none print:p-0">
        <div className="mb-6 flex justify-end print:hidden">
          <Button className="bg-black text-white hover:bg-black/80" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print or save as PDF
          </Button>
        </div>

        {stamp && <p className="mb-4 border-2 border-red-700 py-1 text-center text-lg font-bold text-red-700">{stamp}</p>}

        <div className="flex justify-between gap-8 border-b border-gray-300 pb-6">
          <div>
            <p className="text-xl font-bold">{settings.companyName}</p>
            <p className="whitespace-pre-line text-sm">{settings.address}</p>
            <p className="text-sm">{settings.phone}</p>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold">{title}</h1>
            <p>{number}</p>
          </div>
        </div>

        <div className="flex justify-between gap-8 py-6 text-sm">
          <div>
            <p className="text-gray-600">{party.label}</p>
            {party.lines.filter(Boolean).map((line, index) => (
              <p key={index} className={`whitespace-pre-line ${index === 0 ? "font-semibold" : ""}`}>{line}</p>
            ))}
          </div>
          <table className="h-fit">
            <tbody>
              {details.filter(([, value]) => value).map(([label, value]) => (
                <tr key={label}>
                  <td className="pr-4 text-gray-600">{label}</td>
                  <td className="text-right">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-black">
              {columns.map((column, index) => (
                <th key={column} className={`py-2 ${index === 0 ? "text-left" : "pl-3 text-right"}`}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="break-inside-avoid border-b border-gray-200">
                {row.map((cell, index) => (
                  <td key={index} className={`py-2 ${index === 0 ? "text-left" : "whitespace-nowrap pl-3 text-right tabular-nums"}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <table className="ml-auto mt-4 break-inside-avoid text-sm">
          <tbody>
            {totals.map(([label, amount], index) => (
              <tr key={label} className={index === totals.length - 1 ? "border-t-2 border-black font-bold" : ""}>
                <td className="py-1 pr-8">{label}</td>
                <td className="py-1 text-right tabular-nums">{money(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-8 space-y-4 text-sm">
          {notes.filter(([, text]) => text).map(([label, text]) => (
            <div key={label} className="break-inside-avoid">
              <p className="font-semibold">{label}</p>
              <p className="whitespace-pre-line">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
