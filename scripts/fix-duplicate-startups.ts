import { prisma } from '../lib/prisma'

async function main() {
  const teams = await prisma.equipo.findMany({
    where: {
      nombre: 'Startups',
      activo: true
    },
    include: {
      usuarios: true,
      proyectos: true
    },
    orderBy: {
      created_at: 'asc' // Oldest first
    }
  })
  
  console.log(`Found ${teams.length} active "Startups" teams`)
  
  // Find the team with the most members (or keep the oldest if tied)
  let keepTeam = teams[0]
  for (const team of teams) {
    if (team.usuarios.length > keepTeam.usuarios.length) {
      keepTeam = team
    }
  }
  
  console.log(`\nKeeping team ${keepTeam.id} with ${keepTeam.usuarios.length} members`)
  console.log(`Members: ${keepTeam.usuarios.map(u => u.email).join(', ')}`)
  
  // Soft delete all other Startups teams
  for (const team of teams) {
    if (team.id !== keepTeam.id) {
      console.log(`\nSoft deleting team ${team.id}...`)
      
      // Move members to the kept team if they have any
      if (team.usuarios.length > 0) {
        console.log(`  Moving ${team.usuarios.length} members to kept team...`)
        await prisma.usuario.updateMany({
          where: { equipo_id: team.id },
          data: { equipo_id: keepTeam.id }
        })
      }
      
      // Move projects if any
      if (team.proyectos.length > 0) {
        console.log(`  Moving ${team.proyectos.length} projects to kept team...`)
        await prisma.proyecto.updateMany({
          where: { equipo_id: team.id },
          data: { equipo_id: keepTeam.id }
        })
      }
      
      // Soft delete the duplicate team
      await prisma.equipo.update({
        where: { id: team.id },
        data: { activo: false }
      })
      console.log(`  Team soft deleted`)
    }
  }
  
  console.log('\n✅ Cleanup complete!')
  
  await prisma.$disconnect()
}

main()
