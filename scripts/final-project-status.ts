import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function finalStatus() {
  const guxTechOrg = await prisma.organizacion.findFirst({
    where: { nombre: 'GUX Technologies' }
  })

  if (!guxTechOrg) {
    console.log('GUX Technologies organization not found')
    return
  }

  // Count all projects
  const allProjects = await prisma.proyecto.findMany({
    where: { organizacion_id: guxTechOrg.id },
    include: { equipo: true, cliente: true }
  })

  const stats = {
    total: allProjects.length,
    active: allProjects.filter(p => p.estado === 'active').length,
    withTeam: allProjects.filter(p => p.equipo_id !== null).length,
    withClient: allProjects.filter(p => p.cliente_id !== null).length
  }

  console.log('\n✅ FINAL PROJECT STATUS:')
  console.log('========================')
  console.log(`Total projects: ${stats.total}`)
  console.log(`Active projects: ${stats.active}`)
  console.log(`Projects WITH team: ${stats.withTeam} (${Math.round(stats.withTeam/stats.total*100)}%)`)
  console.log(`Projects WITH client: ${stats.withClient} (${Math.round(stats.withClient/stats.total*100)}%)`)

  // Team distribution
  const teamCounts = new Map<string, number>()
  allProjects.forEach(p => {
    if (p.equipo) {
      const count = teamCounts.get(p.equipo.nombre) || 0
      teamCounts.set(p.equipo.nombre, count + 1)
    }
  })

  console.log('\n📊 Team Distribution:')
  teamCounts.forEach((count, team) => {
    console.log(`  ${team}: ${count} projects`)
  })

  // Sample projects
  console.log('\n📋 Sample active projects (first 5):')
  allProjects
    .filter(p => p.estado === 'active')
    .slice(0, 5)
    .forEach(p => {
      console.log(`  - ${p.nombre}`)
      console.log(`    Team: ${p.equipo?.nombre || 'NO TEAM'}`)
      console.log(`    Client: ${p.cliente?.razon_social || p.cliente?.nombre || 'NO CLIENT'}`)
    })

  await prisma.$disconnect()
}

finalStatus().catch(console.error)