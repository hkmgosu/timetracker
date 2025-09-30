"use client"

import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import type { DateRange } from "react-day-picker"

interface PdfReportOptions {
  reportType: string
  dateRange: DateRange
  selectedTeamMember?: string
  selectedClient?: string
  data?: any
  preview?: boolean
}

export async function generatePdfPreview(options: PdfReportOptions): Promise<string> {
  const doc = await generatePdfDocument(options)
  const blob = doc.output("blob")
  return URL.createObjectURL(blob)
}

export function generatePdfReport(options: PdfReportOptions) {
  generatePdfDocument(options).then((doc) => {
    // Guardar el PDF
    doc.save(`reporte-gux-${options.reportType}-${new Date().toISOString().split("T")[0]}.pdf`)
  })
}

// Función principal para generar el documento PDF
async function generatePdfDocument(options: PdfReportOptions): Promise<jsPDF> {
  const { reportType, dateRange, selectedTeamMember, selectedClient, data } = options

  // Crear un nuevo documento PDF
  const doc = new jsPDF()

  // Configurar metadatos del documento
  doc.setProperties({
    title: `Reporte GUX - ${getReportTypeName(reportType)}`,
    subject: `Período: ${dateRange.from?.toLocaleDateString()} - ${dateRange.to?.toLocaleDateString()}`,
    author: "GUX Time Tracker",
    creator: "GUX Time Tracker",
  })

  // Añadir encabezado
  addHeader(doc, reportType, dateRange)

  // Añadir contenido según el tipo de reporte
  switch (reportType) {
    case "activity":
      generateActivityReport(doc, data, dateRange)
      break
    case "client":
      generateClientReport(doc, data, dateRange, selectedClient)
      break
    case "team":
      generateTeamReport(doc, dateRange, selectedTeamMember, selectedClient)
      break
    case "performance":
      generatePerformanceReport(doc, dateRange, selectedClient)
      break
    default:
      doc.text("No se ha seleccionado un tipo de reporte válido.", 20, 60)
  }

  // Añadir pie de página
  addFooter(doc)

  return doc
}

// Función para obtener el nombre del tipo de reporte
function getReportTypeName(reportType: string): string {
  switch (reportType) {
    case "activity":
      return "Distribución por Actividad"
    case "client":
      return "Resumen por Cliente"
    case "team":
      return "Horas por Miembro"
    case "performance":
      return "Rendimiento de Proyectos"
    default:
      return "Reporte"
  }
}

// Función para añadir el encabezado al PDF
function addHeader(doc: jsPDF, reportType: string, dateRange: DateRange) {
  // Logo (simulado con texto por ahora)
  doc.setFontSize(22)
  doc.setTextColor(0, 114, 187) // Color azul GUX
  doc.text("GUX", 20, 20)

  // Título del reporte
  doc.setFontSize(18)
  doc.setTextColor(40, 40, 40)
  doc.text(`Reporte: ${getReportTypeName(reportType)}`, 20, 30)

  // Período
  doc.setFontSize(12)
  doc.setTextColor(80, 80, 80)
  doc.text(`Período: ${dateRange.from?.toLocaleDateString()} - ${dateRange.to?.toLocaleDateString()}`, 20, 40)

  // Línea separadora
  doc.setDrawColor(0, 114, 187) // Color azul GUX
  doc.setLineWidth(0.5)
  doc.line(20, 45, 190, 45)
}

// Función para añadir el pie de página
function addFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages()

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)

    // Línea separadora
    doc.setDrawColor(0, 114, 187) // Color azul GUX
    doc.setLineWidth(0.3)
    doc.line(20, 280, 190, 280)

    // Texto del pie de página
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(`GUX Time Tracker - Generado el ${new Date().toLocaleDateString()}`, 20, 287)

    // Número de página
    doc.text(`Página ${i} de ${pageCount}`, 170, 287)
  }
}

// Función para generar el reporte de actividad
function generateActivityReport(doc: jsPDF, data: any[], dateRange: DateRange) {
  doc.setFontSize(14)
  doc.setTextColor(40, 40, 40)
  doc.text("Distribución de Horas por Tipo de Actividad", 20, 60)

  // Tabla de actividades
  const tableData = data.map((item) => [
    item.name,
    `${item.hours} horas`,
    `${Math.round((item.hours / data.reduce((sum, i) => sum + i.hours, 0)) * 100)}%`,
  ])

  // Añadir total
  const totalHours = data.reduce((sum, item) => sum + item.hours, 0)
  tableData.push(["TOTAL", `${totalHours} horas`, "100%"])

  autoTable(doc, {
    startY: 70,
    head: [["Actividad", "Horas", "Porcentaje"]],
    body: tableData,
    headStyles: {
      fillColor: [0, 114, 187],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [249, 249, 249],
    },
    margin: { top: 70 },
  })

  // Añadir notas explicativas
  const finalY = (doc as any).lastAutoTable.finalY + 20
  doc.setFontSize(12)
  doc.setTextColor(80, 80, 80)
  doc.text("Notas:", 20, finalY)
  doc.setFontSize(10)
  doc.text("• Este reporte muestra la distribución de horas trabajadas por tipo de actividad.", 20, finalY + 10)
  doc.text(
    "• Los porcentajes se calculan sobre el total de horas registradas en el período seleccionado.",
    20,
    finalY + 20,
  )
}

// Función para generar el reporte de cliente
function generateClientReport(doc: jsPDF, data: any[], dateRange: DateRange, selectedClient?: string) {
  doc.setFontSize(14)
  doc.setTextColor(40, 40, 40)

  const title =
    selectedClient && selectedClient !== "all"
      ? `Horas por Proyecto - Cliente: ${getClientName(selectedClient)}`
      : "Horas por Cliente y Proyecto"

  doc.text(title, 20, 60)

  // Agrupar datos por cliente
  const clientGroups: Record<string, any[]> = {}
  data.forEach((item) => {
    if (!clientGroups[item.client]) {
      clientGroups[item.client] = []
    }
    clientGroups[item.client].push(item)
  })

  // Crear tabla para cada cliente o una tabla general
  let startY = 70

  Object.entries(clientGroups).forEach(([client, projects], index) => {
    if (index > 0) {
      startY = (doc as any).lastAutoTable.finalY + 15
    }

    // Título del cliente si hay múltiples
    if (Object.keys(clientGroups).length > 1 && selectedClient === "all") {
      doc.setFontSize(12)
      doc.setTextColor(0, 114, 187)
      doc.text(client, 20, startY)
      startY += 10
    }

    const tableData = projects.map((project) => [project.project, `${project.hours} horas`])

    // Añadir total por cliente
    const totalHours = projects.reduce((sum, project) => sum + project.hours, 0)
    tableData.push(["TOTAL", `${totalHours} horas`])

    autoTable(doc, {
      startY,
      head: [["Proyecto", "Horas"]],
      body: tableData,
      headStyles: {
        fillColor: [0, 114, 187],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      footStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [249, 249, 249],
      },
      margin: { top: startY },
    })
  })

  // Añadir notas explicativas
  const finalY = (doc as any).lastAutoTable.finalY + 20
  doc.setFontSize(12)
  doc.setTextColor(80, 80, 80)
  doc.text("Notas:", 20, finalY)
  doc.setFontSize(10)
  doc.text("• Este reporte muestra las horas trabajadas por proyecto para cada cliente.", 20, finalY + 10)
  doc.text("• Los totales representan la suma de horas dedicadas a todos los proyectos del cliente.", 20, finalY + 20)
}

// Función para generar el reporte de equipo
function generateTeamReport(doc: jsPDF, dateRange: DateRange, selectedMember?: string, selectedClient?: string) {
  doc.setFontSize(14)
  doc.setTextColor(40, 40, 40)

  let title = "Horas por Miembro del Equipo"
  if (selectedMember && selectedMember !== "all") {
    title += ` - ${getMemberName(selectedMember)}`
  }
  if (selectedClient && selectedClient !== "all") {
    title += ` - Cliente: ${getClientName(selectedClient)}`
  }

  doc.text(title, 20, 60)

  // Datos de ejemplo para el reporte
  const teamData = [
    { name: "Constanza Gahona", role: "Head of Product", hours: 148, tasks: 15, projects: 3, efficiency: "Alta" },
    { name: "Matías Fernández", role: "Product Designer", hours: 152, tasks: 18, projects: 2, efficiency: "Alta" },
    { name: "Valentina Rojas", role: "UX Researcher", hours: 120, tasks: 10, projects: 2, efficiency: "Media" },
    { name: "Diego Mendoza", role: "Product Manager", hours: 160, tasks: 22, projects: 3, efficiency: "Alta" },
    { name: "Camila Ortiz", role: "UI Designer", hours: 135, tasks: 14, projects: 2, efficiency: "Media" },
  ]

  // Filtrar datos si es necesario
  let filteredData = teamData
  if (selectedMember && selectedMember !== "all") {
    filteredData = teamData.filter((member) => member.name === getMemberName(selectedMember))
  }

  const tableData = filteredData.map((member) => [
    member.name,
    member.role,
    `${member.hours} horas`,
    member.tasks.toString(),
    member.projects.toString(),
    member.efficiency,
  ])

  // Añadir total
  const totalHours = filteredData.reduce((sum, member) => sum + member.hours, 0)
  const totalTasks = filteredData.reduce((sum, member) => sum + member.tasks, 0)
  const uniqueProjects = new Set(filteredData.flatMap((member) => Array(member.projects).fill(0)))

  tableData.push(["TOTAL", "", `${totalHours} horas`, totalTasks.toString(), uniqueProjects.size.toString(), ""])

  autoTable(doc, {
    startY: 70,
    head: [["Miembro", "Rol", "Horas", "Tareas", "Proyectos", "Eficiencia"]],
    body: tableData,
    headStyles: {
      fillColor: [0, 114, 187],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [240, 240, 240],
      textColor: [0, 0, 0],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [249, 249, 249],
    },
    margin: { top: 70 },
  })

  // Añadir notas explicativas
  const finalY = (doc as any).lastAutoTable.finalY + 20
  doc.setFontSize(12)
  doc.setTextColor(80, 80, 80)
  doc.text("Notas:", 20, finalY)
  doc.setFontSize(10)
  doc.text("• Este reporte muestra las horas trabajadas por cada miembro del equipo.", 20, finalY + 10)
  doc.text(
    "• La eficiencia se calcula en base a la relación entre tareas completadas y horas trabajadas.",
    20,
    finalY + 20,
  )
}

// Función para generar el reporte de rendimiento
function generatePerformanceReport(doc: jsPDF, dateRange: DateRange, selectedClient?: string) {
  doc.setFontSize(14)
  doc.setTextColor(40, 40, 40)

  let title = "Rendimiento de Proyectos"
  if (selectedClient && selectedClient !== "all") {
    title += ` - Cliente: ${getClientName(selectedClient)}`
  }

  doc.text(title, 20, 60)

  // Datos de ejemplo para el reporte
  const performanceData = [
    { project: "Proyecto Web", client: "Empresa ABC", estimated: 240, actual: 212, complete: 88, efficiency: 112 },
    { project: "App Móvil", client: "Empresa ABC", estimated: 320, actual: 308, complete: 92, efficiency: 104 },
    { project: "Sistema Interno", client: "Empresa ABC", estimated: 400, actual: 400, complete: 100, efficiency: 100 },
    {
      project: "Sistema de Gestión Financiera",
      client: "Corporación XYZ",
      estimated: 280,
      actual: 325,
      complete: 74,
      efficiency: 84,
    },
    {
      project: "Portal de Clientes",
      client: "Corporación XYZ",
      estimated: 200,
      actual: 35,
      complete: 16,
      efficiency: 100,
    },
  ]

  // Filtrar datos si es necesario
  let filteredData = performanceData
  if (selectedClient && selectedClient !== "all") {
    filteredData = performanceData.filter((project) => project.client === getClientName(selectedClient))
  }

  const tableData = filteredData.map((project) => [
    project.project,
    project.client,
    `${project.estimated}h`,
    `${project.actual}h`,
    `${project.complete}%`,
    `${project.efficiency}%`,
  ])

  autoTable(doc, {
    startY: 70,
    head: [["Proyecto", "Cliente", "Horas Est.", "Horas Act.", "Avance", "Eficiencia"]],
    body: tableData,
    headStyles: {
      fillColor: [0, 114, 187],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [249, 249, 249],
    },
    margin: { top: 70 },
  })

  // Añadir notas explicativas
  const finalY = (doc as any).lastAutoTable.finalY + 20
  doc.setFontSize(12)
  doc.setTextColor(80, 80, 80)
  doc.text("Notas:", 20, finalY)
  doc.setFontSize(10)
  doc.text("• Este reporte muestra el rendimiento de los proyectos en términos de horas y avance.", 20, finalY + 10)
  doc.text(
    "• La eficiencia se calcula como: 100 + (Horas estimadas - Horas actuales) / Horas estimadas * 100",
    20,
    finalY + 20,
  )
  doc.text(
    "• Un valor de eficiencia mayor a 100% indica que el proyecto está avanzando más rápido de lo estimado.",
    20,
    finalY + 30,
  )
}

// Funciones auxiliares
function getClientName(clientId: string): string {
  const clientNames: Record<string, string> = {
    "1": "Empresa ABC",
    "2": "Corporación XYZ",
    "3": "Industrias 123",
    "4": "Servicios Globales",
  }
  return clientNames[clientId] || "Cliente seleccionado"
}

function getMemberName(memberId: string): string {
  const memberNames: Record<string, string> = {
    "1": "Constanza Gahona",
    "2": "Matías Fernández",
    "3": "Valentina Rojas",
    "4": "Diego Mendoza",
    "5": "Camila Ortiz",
  }
  return memberNames[memberId] || "Miembro seleccionado"
}
