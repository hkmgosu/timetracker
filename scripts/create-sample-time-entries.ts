import { prisma } from '../lib/prisma'

async function createSampleTimeEntries() {
  try {
    console.log('🔄 Creating sample time entries...\n')
    
    // Get existing data
    const users = await prisma.usuario.findMany({ select: { id: true, email: true, organizacion_id: true }, take: 3 })
    const projects = await prisma.proyecto.findMany({ select: { id: true, nombre: true, organizacion_id: true }, take: 5 })
    const tasks = await prisma.tarea.findMany({ select: { id: true, nombre: true, organizacion_id: true }, take: 3 })
    
    console.log(`📊 Available data:`)
    console.log(`   Users: ${users.length}`)
    console.log(`   Projects: ${projects.length}`)
    console.log(`   Tasks: ${tasks.length}`)
    
    // Sample time entries data
    const sampleEntries = [
      { description: "Desarrollo de frontend React", hours: 8, daysAgo: 1 },
      { description: "Reunión con cliente", hours: 2, daysAgo: 1 },
      { description: "Testing de APIs", hours: 4, daysAgo: 2 },
      { description: "Documentación técnica", hours: 3, daysAgo: 2 },
      { description: "Code review y refactoring", hours: 6, daysAgo: 3 },
      { description: "Implementación de autenticación", hours: 7, daysAgo: 3 },
      { description: "Diseño de base de datos", hours: 5, daysAgo: 4 },
      { description: "Configuración de CI/CD", hours: 4, daysAgo: 4 },
      { description: "Análisis de requerimientos", hours: 3, daysAgo: 5 },
      { description: "Planning de sprint", hours: 2, daysAgo: 5 },
      { description: "Desarrollo de componentes UI", hours: 8, daysAgo: 6 },
      { description: "Integración con APIs externas", hours: 6, daysAgo: 7 },
      { description: "Optimización de performance", hours: 5, daysAgo: 8 },
      { description: "Deploy a staging", hours: 2, daysAgo: 8 },
      { description: "Bug fixing", hours: 4, daysAgo: 9 }
    ]
    
    let created = 0
    
    for (let i = 0; i < sampleEntries.length; i++) {
      const entry = sampleEntries[i]
      const userIndex = i % users.length
      const projectIndex = i % projects.length
      const taskIndex = tasks.length > 0 ? i % tasks.length : null
      
      const fecha = new Date()
      fecha.setDate(fecha.getDate() - entry.daysAgo)
      
      await prisma.registroHora.create({
        data: {
          descripcion: entry.description,
          duracion: entry.hours * 3600, // Convert hours to seconds
          fecha: fecha,
          usuario_id: users[userIndex].id,
          proyecto_id: projects[projectIndex].id,
          tarea_id: taskIndex !== null ? tasks[taskIndex].id : null,
          organizacion_id: users[userIndex].organizacion_id,
          created_at: fecha,
          updated_at: fecha
        }
      })
      
      created++
      console.log(`✅ Created: "${entry.description}" - ${entry.hours}h (${users[userIndex].email})`)
    }
    
    console.log(`\n🎉 Successfully created ${created} sample time entries!`)
    console.log(`\n💡 Time entries are distributed across:`)
    console.log(`   - ${users.length} users`)
    console.log(`   - ${projects.length} projects`) 
    console.log(`   - ${tasks.length} tasks`)
    console.log(`   - Last 9 days`)
    
  } catch (error) {
    console.error('Error creating time entries:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createSampleTimeEntries()