#!/usr/bin/env ts-node

/**
 * Script to create recent tasks and time entries for last 30 days
 * Based on existing test data created during MVP development
 * Creates realistic data for each of the 9 activity types
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 9 activity types from timetracker-v0 mockup
const ACTIVITY_TYPES = [
  'desarrollo',
  'diseño', 
  'testing',
  'documentacion',
  'gestion',
  'investigacion',
  'reunion',
  'resolucion_incidentes',
  'garantia'
]

// Realistic task templates for each activity type
const TASK_TEMPLATES = {
  desarrollo: [
    'Desarrollo de API REST para {project}',
    'Implementación frontend React para {project}', 
    'Integración de base de datos PostgreSQL',
    'Desarrollo de componentes UI reutilizables',
    'Optimización de rendimiento de la aplicación'
  ],
  diseño: [
    'Diseño de mockups para {project}',
    'Creación de wireframes UX/UI',
    'Diseño de sistema de componentes',
    'Prototipado de interfaz de usuario',
    'Diseño responsive para móviles'
  ],
  testing: [
    'Testing QA de funcionalidades {project}',
    'Pruebas de integración de APIs',
    'Testing de regresión automatizado',
    'Validación de flujos de usuario',
    'Pruebas de rendimiento y carga'
  ],
  documentacion: [
    'Documentación técnica de {project}',
    'Manual de usuario para administradores',
    'Documentación de APIs y endpoints',
    'Guía de instalación y despliegue',
    'Documentación de arquitectura del sistema'
  ],
  gestion: [
    'Gestión de proyecto {project}',
    'Planificación de sprints y tareas',
    'Coordinación con stakeholders',
    'Gestión de recursos y timeline',
    'Seguimiento de métricas de proyecto'
  ],
  investigacion: [
    'Investigación de tecnologías para {project}',
    'Análisis de requerimientos técnicos',
    'Research de mejores prácticas',
    'Estudio de factibilidad técnica',
    'Investigación de herramientas y frameworks'
  ],
  reunion: [
    'Reunión de seguimiento {project}',
    'Daily standup con el equipo',
    'Reunión con cliente para validación',
    'Sprint review y retrospectiva',
    'Reunión de alineación técnica'
  ],
  resolucion_incidentes: [
    'Resolución de bug crítico en {project}',
    'Fix de issues reportados por QA',
    'Solución de problemas de rendimiento',
    'Corrección de errores de integración',
    'Hotfix para problemas en producción'
  ],
  garantia: [
    'Soporte post-entrega {project}',
    'Mantenimiento correctivo del sistema',
    'Soporte técnico a usuarios finales',
    'Monitoreo y seguimiento post-go-live',
    'Garantía y estabilización del sistema'
  ]
}

// Realistic time entry descriptions
const TIME_ENTRY_DESCRIPTIONS = {
  desarrollo: [
    'Implementación de endpoints de API',
    'Desarrollo de componentes frontend',
    'Configuración de base de datos',
    'Code review y refactoring',
    'Integración de servicios externos'
  ],
  diseño: [
    'Creación de mockups en Figma',
    'Diseño de interfaz de usuario',
    'Prototipado interactivo',
    'Revisión y iteración de diseños',
    'Definición de sistema de colores'
  ],
  testing: [
    'Ejecución de casos de prueba',
    'Testing manual de funcionalidades',
    'Automatización de pruebas',
    'Reporte y seguimiento de bugs',
    'Validación de criterios de aceptación'
  ],
  documentacion: [
    'Redacción de documentación técnica',
    'Actualización de manuales de usuario',
    'Documentación de procesos',
    'Creación de guías de instalación',
    'Review y corrección de documentos'
  ],
  gestion: [
    'Planificación de tareas del sprint',
    'Seguimiento de avance del proyecto',
    'Coordinación con stakeholders',
    'Gestión de riesgos y dependencias',
    'Actualización de timelines y presupuestos'
  ],
  investigacion: [
    'Research de nuevas tecnologías',
    'Análisis de arquitectura técnica',
    'Evaluación de herramientas',
    'Estudio de casos de uso',
    'Análisis de requerimientos'
  ],
  reunion: [
    'Daily standup meeting',
    'Reunión de seguimiento con cliente',
    'Sprint planning meeting',
    'Sesión de brainstorming',
    'Review de entregables'
  ],
  resolucion_incidentes: [
    'Debugging de issue crítico',
    'Análisis de logs de error',
    'Implementación de fix urgente',
    'Testing de corrección aplicada',
    'Comunicación de resolución'
  ],
  garantia: [
    'Monitoreo de sistema en producción',
    'Soporte técnico a usuarios',
    'Mantenimiento preventivo',
    'Resolución de consultas post-entrega',
    'Seguimiento de KPIs del sistema'
  ]
}

async function createRecentTasksAndTimeEntries() {
  try {
    console.log('🔄 Creando tareas y registros de horas recientes para últimos 30 días...')
    
    // Get organization for GUX Technologies
    const organization = await prisma.organizacion.findFirst({
      where: { nombre: 'GUX Technologies' }
    })
    
    if (!organization) {
      throw new Error('No se encontró la organización GUX Technologies')
    }
    
    // Get active users from teams (LEADER and MEMBER roles for time tracking)
    const activeUsers = await prisma.usuario.findMany({
      where: {
        organizacion_id: organization.id,
        activo: true,
        rol: { in: ['LEADER', 'MEMBER'] },
        equipo_id: { not: null }
      },
      include: {
        equipo: true
      }
    })
    
    if (activeUsers.length === 0) {
      console.log('⚠️  No se encontraron usuarios activos con roles LEADER/MEMBER')
      return
    }
    
    console.log(`👥 Usuarios activos encontrados: ${activeUsers.length}`)
    activeUsers.forEach(user => {
      console.log(`  - ${user.nombre} ${user.apellido} (${user.rol}) - Equipo: ${user.equipo?.nombre}`)
    })
    
    // Get active projects for task creation
    const projects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organization.id,
        estado: { not: 'cancelled' }
      },
      include: {
        cliente: true,
        equipo: true
      },
      take: 15 // Limit to 15 projects for manageable data
    })
    
    console.log(`📊 Proyectos activos encontrados: ${projects.length}`)
    
    const createdTasks = []
    const createdTimeEntries = []
    
    // Create 2-3 tasks per activity type (18-27 total tasks)
    for (const activityType of ACTIVITY_TYPES) {
      const tasksForActivity = 2 + Math.floor(Math.random() * 2) // 2-3 tasks
      const templates = TASK_TEMPLATES[activityType]
      
      for (let i = 0; i < tasksForActivity; i++) {
        // Select random project
        const project = projects[Math.floor(Math.random() * projects.length)]
        
        // Select random user from project's team (if available) or any active user
        let assignedUser = activeUsers[Math.floor(Math.random() * activeUsers.length)]
        if (project.equipo) {
          const teamUsers = activeUsers.filter(u => u.equipo_id === project.equipo_id)
          if (teamUsers.length > 0) {
            assignedUser = teamUsers[Math.floor(Math.random() * teamUsers.length)]
          }
        }
        
        // Generate task name
        const template = templates[Math.floor(Math.random() * templates.length)]
        const taskName = template.replace('{project}', project.nombre.substring(0, 30))
        
        // Create task
        const task = await prisma.tarea.create({
          data: {
            nombre: taskName,
            descripcion: `Tarea de ${activityType} para el proyecto ${project.nombre}`,
            actividad_tipo: activityType,
            estado: 'active',
            prioridad: Math.floor(Math.random() * 3) + 1, // 1-3
            horas_estimadas: 8 + Math.floor(Math.random() * 16), // 8-24 hours
            facturable: Math.random() > 0.2, // 80% billable
            proyecto_id: project.id,
            propietario_id: assignedUser.id,
            equipo_id: assignedUser.equipo_id,
            organizacion_id: organization.id
          }
        })
        
        console.log(`✅ Tarea creada: ${task.nombre} [${activityType}] - ${assignedUser.nombre}`)
        createdTasks.push({ task, assignedUser, activityType })
      }
    }
    
    console.log(`\n📋 Total de tareas creadas: ${createdTasks.length}`)
    
    // Create time entries for the last 30 days
    console.log('\n🕒 Creando registros de horas para los últimos 30 días...')
    
    const today = new Date()
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(today.getDate() - 30)
    
    // Create 3-5 time entries per task spread across last 30 days
    for (const { task, assignedUser, activityType } of createdTasks) {
      const entriesPerTask = 3 + Math.floor(Math.random() * 3) // 3-5 entries
      const descriptions = TIME_ENTRY_DESCRIPTIONS[activityType]
      
      for (let i = 0; i < entriesPerTask; i++) {
        // Random date within last 30 days (but skip weekends)
        let randomDate: Date
        do {
          const daysBack = Math.floor(Math.random() * 30)
          randomDate = new Date()
          randomDate.setDate(today.getDate() - daysBack)
        } while (randomDate.getDay() === 0 || randomDate.getDay() === 6) // Skip weekends
        
        // Random work hours (2-8 hours)
        const hours = 2 + Math.floor(Math.random() * 7)
        const duration = hours * 3600 // Convert to seconds
        
        // Random description
        const description = descriptions[Math.floor(Math.random() * descriptions.length)]
        
        const timeEntry = await prisma.registroHora.create({
          data: {
            duracion: duration,
            fecha: randomDate,
            descripcion: description,
            usuario_id: assignedUser.id,
            tarea_id: task.id,
            proyecto_id: task.proyecto_id,
            organizacion_id: organization.id
          }
        })
        
        createdTimeEntries.push(timeEntry)
      }
      
      const taskHours = createdTimeEntries
        .filter(entry => entry.tarea_id === task.id)
        .reduce((sum, entry) => sum + entry.duracion, 0) / 3600
      
      console.log(`  ⏰ ${task.nombre}: ${taskHours}h registradas`)
    }
    
    console.log(`\n🎉 Proceso completado exitosamente!`)
    console.log(`📋 Tareas creadas: ${createdTasks.length}`)
    console.log(`⏰ Registros de horas creados: ${createdTimeEntries.length}`)
    
    // Final summary by activity type
    console.log('\n📊 Distribución por tipo de actividad:')
    for (const activityType of ACTIVITY_TYPES) {
      const tasksCount = createdTasks.filter(ct => ct.activityType === activityType).length
      const totalHours = createdTimeEntries
        .filter(entry => {
          const task = createdTasks.find(ct => ct.task.id === entry.tarea_id)
          return task?.activityType === activityType
        })
        .reduce((sum, entry) => sum + entry.duracion, 0) / 3600
      
      console.log(`  - ${activityType}: ${tasksCount} tareas, ${Math.round(totalHours)}h registradas`)
    }
    
    const totalHours = createdTimeEntries.reduce((sum, entry) => sum + entry.duracion, 0) / 3600
    console.log(`\n🎯 Total general: ${Math.round(totalHours)}h en los últimos 30 días`)
    
  } catch (error) {
    console.error('❌ Error creando tareas y registros de horas recientes:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
if (require.main === module) {
  createRecentTasksAndTimeEntries()
    .then(() => {
      console.log('✅ Script completado exitosamente')
      process.exit(0)
    })
    .catch((error) => {
      console.error('❌ Script falló:', error)
      process.exit(1)
    })
}

export { createRecentTasksAndTimeEntries }