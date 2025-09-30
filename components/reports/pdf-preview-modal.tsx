"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Download, X, Loader2 } from "lucide-react"
import { generatePdfPreview } from "@/components/reports/generate-pdf-report"
import type { DateRange } from "react-day-picker"

interface PdfPreviewModalProps {
  isOpen: boolean
  onClose: () => void
  reportType: string
  dateRange: DateRange
  selectedTeamMember?: string
  selectedClient?: string
  data?: any
}

export function PdfPreviewModal({
  isOpen,
  onClose,
  reportType,
  dateRange,
  selectedTeamMember,
  selectedClient,
  data,
}: PdfPreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true)
      generatePdfPreview({
        reportType,
        dateRange,
        selectedTeamMember,
        selectedClient,
        data,
      })
        .then((url) => {
          setPdfUrl(url)
          setIsLoading(false)
        })
        .catch((error) => {
          console.error("Error generating PDF preview:", error)
          setIsLoading(false)
        })
    } else {
      // Limpiar la URL cuando se cierra el modal para liberar memoria
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl)
        setPdfUrl(null)
      }
    }
  }, [isOpen, reportType, dateRange, selectedTeamMember, selectedClient, data])

  const handleDownload = () => {
    if (pdfUrl) {
      const link = document.createElement("a")
      link.href = pdfUrl
      link.download = `reporte-gux-${reportType}-${new Date().toISOString().split("T")[0]}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col bg-gux-darkblue border-gux-blue/20 text-white">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-semibold text-white">Vista previa del reporte</DialogTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="border-gux-blue text-gux-blue hover:bg-gux-blue/10"
              onClick={handleDownload}
              disabled={isLoading || !pdfUrl}
            >
              <Download className="mr-2 h-4 w-4" />
              Descargar PDF
            </Button>
            <Button
              variant="ghost"
              className="text-gray-400 hover:text-white hover:bg-gray-800"
              onClick={onClose}
              size="icon"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Cerrar</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 mt-4 bg-white rounded-md overflow-hidden">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-gux-navy">
              <div className="flex flex-col items-center">
                <Loader2 className="h-8 w-8 text-gux-blue animate-spin mb-2" />
                <p className="text-gray-300">Generando vista previa...</p>
              </div>
            </div>
          ) : pdfUrl ? (
            <iframe src={pdfUrl} className="w-full h-full border-0" title="Vista previa del PDF" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gux-navy">
              <p className="text-gray-300">No se pudo generar la vista previa del PDF.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
