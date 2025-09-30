import { prisma } from '../lib/prisma'

async function assignUsersToTeams() {
  try {
    console.log('🔧 Assigning users to teams based on roles...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Get all teams
    const teams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      orderBy: { nombre: 'asc' }
    })
    
    console.log(`📋 Found ${teams.length} teams:`)
    teams.forEach(team => console.log(`- ${team.nombre} (${team.id})`))
    console.log()
    
    // Get all users with MEMBER or LEADER roles
    const users = await prisma.usuario.findMany({
      where: {
        organizacion_id: organizationId,
        activo: true,
        rol: { in: ['MEMBER', 'LEADER'] }
      }
    })
    
    console.log(`👥 Found ${users.length} users with MEMBER/LEADER roles:`)
    users.forEach(user => console.log(`- ${user.nombre} ${user.apellido} (${user.rol})`))
    console.log()
    
    if (users.length === 0) {
      console.log('⚠️  No MEMBER or LEADER users found. Creating some test users...')
      
      // Create test users for each team
      const testUsers = [
        // Startups team
        { nombre: 'Carlos', apellido: 'González', email: 'carlos.gonzalez@gux.tech', rol: 'LEADER', teamName: 'Startups' },
        { nombre: 'María', apellido: 'Rodríguez', email: 'maria.rodriguez@gux.tech', rol: 'MEMBER', teamName: 'Startups' },
        { nombre: 'Juan', apellido: 'Pérez', email: 'juan.perez@gux.tech', rol: 'MEMBER', teamName: 'Startups' },
        
        // Gladiadores team
        { nombre: 'Ana', apellido: 'Martínez', email: 'ana.martinez@gux.tech', rol: 'LEADER', teamName: 'Gladiadores' },
        { nombre: 'Pedro', apellido: 'López', email: 'pedro.lopez@gux.tech', rol: 'MEMBER', teamName: 'Gladiadores' },
        { nombre: 'Sofía', apellido: 'García', email: 'sofia.garcia@gux.tech', rol: 'MEMBER', teamName: 'Gladiadores' },
        
        // Supercampeones team
        { nombre: 'Luis', apellido: 'Sánchez', email: 'luis.sanchez@gux.tech', rol: 'LEADER', teamName: 'Supercampeones' },
        { nombre: 'Carmen', apellido: 'Torres', email: 'carmen.torres@gux.tech', rol: 'MEMBER', teamName: 'Supercampeones' },
        
        // R-Solver team
        { nombre: 'Roberto', apellido: 'Díaz', email: 'roberto.diaz@gux.tech', rol: 'LEADER', teamName: 'R-Solver' },
        { nombre: 'Laura', apellido: 'Fernández', email: 'laura.fernandez@gux.tech', rol: 'MEMBER', teamName: 'R-Solver' },
        { nombre: 'Diego', apellido: 'Morales', email: 'diego.morales@gux.tech', rol: 'MEMBER', teamName: 'R-Solver' },
        
        // Diseño team
        { nombre: 'Valentina', apellido: 'Silva', email: 'valentina.silva@gux.tech', rol: 'LEADER', teamName: 'Diseño' },
        { nombre: 'Andrés', apellido: 'Castro', email: 'andres.castro@gux.tech', rol: 'MEMBER', teamName: 'Diseño' },
        { nombre: 'Isabella', apellido: 'Vargas', email: 'isabella.vargas@gux.tech', rol: 'MEMBER', teamName: 'Diseño' },
      ]
      
      for (const userData of testUsers) {
        const team = teams.find(t => t.nombre === userData.teamName)
        if (!team) {
          console.log(`⚠️  Team ${userData.teamName} not found for user ${userData.nombre}`)
          continue
        }
        
        try {
          const user = await prisma.usuario.create({
            data: {
              nombre: userData.nombre,
              apellido: userData.apellido,
              email: userData.email,
              password_hash: '$2b$10$k8Y0HeB.Q0xigF3k5CMfVeQKOIUUbDSCTQ.3KT8OhNGNZTcI3BQHC', // password123
              rol: userData.rol as any,
              activo: true,
              organizacion_id: organizationId,
              equipo_id: team.id,
              valor_hora: 50000, // Default hourly rate
              created_at: new Date(),
              updated_at: new Date()
            }
          })
          console.log(`✅ Created ${userData.rol}: ${user.nombre} ${user.apellido} → ${team.nombre}`)
        } catch (error: any) {
          if (error.code === 'P2002') {
            console.log(`⚠️  User ${userData.email} already exists`)
          } else {
            console.log(`❌ Error creating ${userData.nombre}: ${error.message}`)
          }
        }
      }
    } else {
      // Distribute existing users across teams
      console.log('\n📊 Distributing existing users across teams...')
      
      let teamIndex = 0
      for (const user of users) {
        if (!user.equipo_id) {
          const team = teams[teamIndex % teams.length]
          
          await prisma.usuario.update({
            where: { id: user.id },
            data: { equipo_id: team.id }
          })
          
          console.log(`✅ Assigned ${user.nombre} ${user.apellido} (${user.rol}) → ${team.nombre}`)
          teamIndex++
        } else {
          console.log(`⏭️  ${user.nombre} ${user.apellido} already has a team`)
        }
      }
    }
    
    // Update team leaders if needed
    console.log('\n👑 Setting team leaders...')
    for (const team of teams) {
      if (!team.lider_id) {
        // Find a LEADER in this team
        const leader = await prisma.usuario.findFirst({
          where: {
            equipo_id: team.id,
            rol: 'LEADER',
            activo: true
          }
        })
        
        if (leader) {
          await prisma.equipo.update({
            where: { id: team.id },
            data: { lider_id: leader.id }
          })
          console.log(`✅ Set ${leader.nombre} ${leader.apellido} as leader of ${team.nombre}`)
        } else {
          console.log(`⚠️  No LEADER found for ${team.nombre}`)
        }
      }
    }
    
    // Show final team composition
    console.log('\n📊 Final team composition:')
    const finalTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { activo: true },
          select: {
            nombre: true,
            apellido: true,
            email: true,
            rol: true
          }
        },
        lider: {
          select: {
            nombre: true,
            apellido: true
          }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    finalTeams.forEach(team => {
      console.log(`\n${team.nombre}:`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido}`)
      }
      console.log(`  👥 Members (${team.usuarios.length}):`)
      team.usuarios.forEach(user => {
        const roleIcon = user.rol === 'LEADER' ? '👑' : '👤'
        console.log(`     ${roleIcon} ${user.nombre} ${user.apellido} (${user.rol})`)
      })
    })
    
  } catch (error) {
    console.error('❌ Error assigning users to teams:', error)
  } finally {
    await prisma.$disconnect()
  }
}

assignUsersToTeams()