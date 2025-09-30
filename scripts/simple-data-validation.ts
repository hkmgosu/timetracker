import { prisma } from '../lib/prisma'

async function simpleDataValidation() {
  try {
    console.log('🔍 Simple data validation for GUX organization...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Basic counts
    console.log('📊 BASIC DATA COUNTS:')
    const clients = await prisma.cliente.count({ where: { organizacion_id: organizationId } })
    const teams = await prisma.equipo.count({ where: { organizacion_id: organizationId } })
    const projects = await prisma.proyecto.count({ where: { organizacion_id: organizationId } })
    const tasks = await prisma.tarea.count({ where: { organizacion_id: organizationId, eliminado: false } })
    const timeEntries = await prisma.registroHora.count({ where: { organizacion_id: organizationId, eliminado: false } })
    const users = await prisma.usuario.count({ where: { organizacion_id: organizationId, activo: true } })
    
    console.log(`- Clients: ${clients}`)
    console.log(`- Teams: ${teams}`)
    console.log(`- Projects: ${projects}`)
    console.log(`- Tasks: ${tasks}`)
    console.log(`- Time Entries: ${timeEntries}`)
    console.log(`- Active Users: ${users}`)
    
    // Sample projects with relationships
    console.log('\n📋 SAMPLE PROJECTS WITH RELATIONSHIPS:')
    const sampleProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } },
        equipo: { select: { nombre: true } }
      },
      take: 5
    })
    
    sampleProjects.forEach((project, index) => {
      console.log(`${index + 1}. "${project.nombre}"`)
      console.log(`   - Client: ${project.cliente?.nombre || 'No client'}`)
      console.log(`   - Team: ${project.equipo?.nombre || 'No team'}`)
      console.log(`   - Status: ${project.estado}`)
    })
    
    // Sample teams with counts
    console.log('\n👥 SAMPLE TEAMS:')
    const sampleTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        _count: {
          select: {
            usuarios: { where: { activo: true } },
            proyectos: true
          }
        }
      },
      take: 5
    })
    
    sampleTeams.forEach((team, index) => {
      console.log(`${index + 1}. "${team.nombre}"`)
      console.log(`   - Active users: ${team._count.usuarios}`)
      console.log(`   - Projects: ${team._count.proyectos}`)
      console.log(`   - Active: ${team.activo}`)
    })
    
    // Time entries sample
    if (timeEntries > 0) {
      console.log('\n⏰ SAMPLE TIME ENTRIES:')
      const sampleTimeEntries = await prisma.registroHora.findMany({
        where: { organizacion_id: organizationId, eliminado: false },
        include: {
          usuario: { select: { nombre: true, apellido: true } },
          proyecto: { select: { nombre: true } },
          tarea: { select: { nombre: true } }
        },
        take: 3
      })
      
      sampleTimeEntries.forEach((entry, index) => {
        const hours = Math.round((entry.duracion || 0) / 3600 * 10) / 10
        console.log(`${index + 1}. ${hours}h - "${entry.descripcion || 'No description'}"`)
        console.log(`   - User: ${entry.usuario.nombre} ${entry.usuario.apellido}`)
        console.log(`   - Project: ${entry.proyecto?.nombre || 'No project'}`)
        console.log(`   - Task: ${entry.tarea?.nombre || 'No task'}`)
        console.log(`   - Date: ${entry.fecha?.toISOString().split('T')[0] || 'No date'}`)
      })
    } else {
      console.log('\n⏰ TIME ENTRIES:')
      console.log('- No time entries found')
    }
    
    // Summary
    console.log('\n📊 QUICK ASSESSMENT:')
    const issues = []
    
    if (projects === 0) issues.push('No projects found')
    if (teams === 0) issues.push('No teams found')
    if (clients === 0) issues.push('No clients found')
    if (tasks === 0) issues.push('No tasks found')
    if (timeEntries === 0) issues.push('No time entries found')
    if (users === 0) issues.push('No active users found')
    
    if (issues.length === 0) {
      console.log('✅ Basic data structure looks good!')
    } else {
      console.log('⚠️  Potential issues:')
      issues.forEach(issue => console.log(`   - ${issue}`))
    }
    
  } catch (error) {
    console.error('❌ Error during validation:', error)
  } finally {
    await prisma.$disconnect()
  }
}

simpleDataValidation()