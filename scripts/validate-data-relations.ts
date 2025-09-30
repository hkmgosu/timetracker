import { prisma } from '../lib/prisma'

async function validateDataRelations() {
  try {
    console.log('🔍 Validating all data relations in the database...\n')
    
    // Organization context for filtering
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1' // GUX Technologies
    
    // 1. Validate Organization Data
    console.log('📊 ORGANIZATION DATA:')
    const totalClients = await prisma.cliente.count({ where: { organizacion_id: organizationId } })
    const totalTeams = await prisma.equipo.count({ where: { organizacion_id: organizationId } })
    const totalProjects = await prisma.proyecto.count({ where: { organizacion_id: organizationId } })
    const totalTasks = await prisma.tarea.count({ where: { organizacion_id: organizationId, eliminado: false } })
    const totalTimeEntries = await prisma.registroHora.count({ where: { organizacion_id: organizationId, eliminado: false } })
    const totalUsers = await prisma.usuario.count({ where: { organizacion_id: organizationId, activo: true } })
    
    console.log(`- Total Clients: ${totalClients}`)
    console.log(`- Total Teams: ${totalTeams}`)
    console.log(`- Total Projects: ${totalProjects}`)
    console.log(`- Total Tasks: ${totalTasks}`)
    console.log(`- Total Time Entries: ${totalTimeEntries}`)
    console.log(`- Total Active Users: ${totalUsers}\n`)

    // 2. Validate Client-Project Relations
    console.log('🔗 CLIENT-PROJECT RELATIONS:')
    const projectsWithClients = await prisma.proyecto.count({
      where: {
        organizacion_id: organizationId,
        NOT: { cliente_id: null }
      }
    })
    const projectsWithoutClients = totalProjects - projectsWithClients
    
    console.log(`- Projects with clients: ${projectsWithClients}/${totalProjects} (${Math.round(projectsWithClients/totalProjects*100)}%)`)
    console.log(`- Projects without clients: ${projectsWithoutClients}`)

    // Check for orphaned projects (cliente_id points to non-existent client)
    const orphanedProjects = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        NOT: { cliente_id: null },
        cliente: null
      },
      select: { id: true, nombre: true, cliente_id: true }
    })
    
    if (orphanedProjects.length > 0) {
      console.log(`❌ Orphaned projects (invalid cliente_id): ${orphanedProjects.length}`)
      orphanedProjects.slice(0, 3).forEach(p => console.log(`   - ${p.nombre} (cliente_id: ${p.cliente_id})`))
    } else {
      console.log(`✅ No orphaned projects found`)
    }

    // 3. Validate Team-Project Relations
    console.log('\n🔗 TEAM-PROJECT RELATIONS:')
    const projectsWithTeams = await prisma.proyecto.count({
      where: {
        organizacion_id: organizationId,
        NOT: { equipo_id: null }
      }
    })
    const projectsWithoutTeams = totalProjects - projectsWithTeams
    
    console.log(`- Projects with teams: ${projectsWithTeams}/${totalProjects} (${Math.round(projectsWithTeams/totalProjects*100)}%)`)
    console.log(`- Projects without teams: ${projectsWithoutTeams}`)

    // Check for orphaned projects (equipo_id points to non-existent team)
    const orphanedProjectTeams = await prisma.proyecto.findMany({
      where: {
        organizacion_id: organizationId,
        NOT: { equipo_id: null },
        equipo: null
      },
      select: { id: true, nombre: true, equipo_id: true }
    })
    
    if (orphanedProjectTeams.length > 0) {
      console.log(`❌ Orphaned project-team relations: ${orphanedProjectTeams.length}`)
    } else {
      console.log(`✅ No orphaned project-team relations`)
    }

    // 4. Validate User-Team Relations
    console.log('\n🔗 USER-TEAM RELATIONS:')
    const usersWithTeams = await prisma.usuario.count({
      where: {
        organizacion_id: organizationId,
        activo: true,
        NOT: { equipo_id: null }
      }
    })
    const usersWithoutTeams = totalUsers - usersWithTeams
    
    console.log(`- Users with teams: ${usersWithTeams}/${totalUsers} (${Math.round(usersWithTeams/totalUsers*100)}%)`)
    console.log(`- Users without teams: ${usersWithoutTeams}`)

    // 5. Validate Task-Project Relations
    console.log('\n🔗 TASK-PROJECT RELATIONS:')
    const tasksWithProjects = await prisma.tarea.count({
      where: {
        organizacion_id: organizationId,
        eliminado: false,
        NOT: { proyecto_id: null }
      }
    })
    const tasksWithoutProjects = totalTasks - tasksWithProjects
    
    console.log(`- Tasks with projects: ${tasksWithProjects}/${totalTasks} (${totalTasks > 0 ? Math.round(tasksWithProjects/totalTasks*100) : 0}%)`)
    console.log(`- Tasks without projects: ${tasksWithoutProjects}`)

    // 6. Validate Time Entry Relations
    console.log('\n🔗 TIME ENTRY RELATIONS:')
    const timeEntriesWithUsers = await prisma.registroHora.count({
      where: {
        organizacion_id: organizationId,
        eliminado: false,
        NOT: { usuario_id: null }
      }
    })
    
    const timeEntriesWithProjects = await prisma.registroHora.count({
      where: {
        organizacion_id: organizationId,
        eliminado: false,
        NOT: { proyecto_id: null }
      }
    })
    
    const timeEntriesWithTasks = await prisma.registroHora.count({
      where: {
        organizacion_id: organizationId,
        eliminado: false,
        NOT: { tarea_id: null }
      }
    })
    
    if (totalTimeEntries > 0) {
      console.log(`- Time entries with users: ${timeEntriesWithUsers}/${totalTimeEntries} (${Math.round(timeEntriesWithUsers/totalTimeEntries*100)}%)`)
      console.log(`- Time entries with projects: ${timeEntriesWithProjects}/${totalTimeEntries} (${Math.round(timeEntriesWithProjects/totalTimeEntries*100)}%)`)
      console.log(`- Time entries with tasks: ${timeEntriesWithTasks}/${totalTimeEntries} (${Math.round(timeEntriesWithTasks/totalTimeEntries*100)}%)`)
    } else {
      console.log(`- No time entries found`)
    }

    // 7. Check Team Leadership
    console.log('\n👥 TEAM LEADERSHIP:')
    const teamsWithLeaders = await prisma.equipo.count({
      where: {
        organizacion_id: organizationId,
        NOT: { lider_id: null }
      }
    })
    
    const teamsWithManagers = await prisma.equipo.count({
      where: {
        organizacion_id: organizationId,
        NOT: { manager_id: null }
      }
    })
    
    console.log(`- Teams with leaders: ${teamsWithLeaders}/${totalTeams} (${totalTeams > 0 ? Math.round(teamsWithLeaders/totalTeams*100) : 0}%)`)
    console.log(`- Teams with managers: ${teamsWithManagers}/${totalTeams} (${totalTeams > 0 ? Math.round(teamsWithManagers/totalTeams*100) : 0}%)`)

    // 8. Sample Team Data Quality
    console.log('\n📋 TEAM DATA QUALITY:')
    const sampleTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      select: {
        id: true,
        nombre: true,
        activo: true,
        _count: {
          select: {
            usuarios: { where: { activo: true } },
            proyectos: { where: { estado: { not: 'cancelled' } } }
          }
        }
      },
      take: 5
    })
    
    sampleTeams.forEach((team, index) => {
      console.log(`${index + 1}. ${team.nombre}`)
      console.log(`   - Members: ${team._count.usuarios}`)
      console.log(`   - Projects: ${team._count.proyectos}`)
      console.log(`   - Active: ${team.activo}`)
    })

    // 9. Sample Project Data Quality
    console.log('\n📋 PROJECT DATA QUALITY:')
    const sampleProjects = await prisma.proyecto.findMany({
      where: { organizacion_id: organizationId },
      include: {
        cliente: { select: { nombre: true } },
        equipo: { select: { nombre: true } }
      },
      take: 5
    })
    
    sampleProjects.forEach((project, index) => {
      console.log(`${index + 1}. ${project.nombre}`)
      console.log(`   - Client: ${project.cliente?.nombre || 'No client'}`)
      console.log(`   - Team: ${project.equipo?.nombre || 'No team'}`)
      console.log(`   - Status: ${project.estado}`)
    })

    // 10. Summary
    console.log('\n📊 VALIDATION SUMMARY:')
    const issues = []
    
    if (projectsWithoutClients > 0) {
      issues.push(`${projectsWithoutClients} projects without clients`)
    }
    if (projectsWithoutTeams > totalProjects * 0.5) {
      issues.push(`${projectsWithoutTeams} projects without teams (>${Math.round(projectsWithoutTeams/totalProjects*100)}%)`)
    }
    if (usersWithoutTeams > 0) {
      issues.push(`${usersWithoutTeams} users without teams`)
    }
    if (teamsWithLeaders < totalTeams * 0.5) {
      issues.push(`Only ${teamsWithLeaders}/${totalTeams} teams have leaders`)
    }
    if (totalTasks === 0) {
      issues.push(`No tasks found in organization`)
    }
    if (totalTimeEntries === 0) {
      issues.push(`No time entries found in organization`)
    }
    
    if (issues.length === 0) {
      console.log('✅ All data relations appear to be healthy!')
    } else {
      console.log('⚠️  Issues found:')
      issues.forEach(issue => console.log(`   - ${issue}`))
    }

  } catch (error) {
    console.error('❌ Error validating data relations:', error)
  } finally {
    await prisma.$disconnect()
  }
}

validateDataRelations()