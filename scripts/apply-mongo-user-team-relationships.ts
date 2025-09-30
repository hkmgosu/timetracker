import { prisma } from '../lib/prisma'
import { MongoClient } from 'mongodb'

async function applyMongoUserTeamRelationships() {
  let mongoClient: MongoClient | null = null
  
  try {
    console.log('🔍 Checking original MongoDB user roles and team assignments...\n')
    
    const organizationId = 'ef14dbdb-a748-411f-907d-cc8b29bddda1'
    
    // Connect to MongoDB legacy database
    const mongoUrl = 'mongodb://localhost:27017'
    mongoClient = new MongoClient(mongoUrl)
    await mongoClient.connect()
    const mongoDb = mongoClient.db('timetracker_legacy')
    
    console.log('✅ Connected to MongoDB legacy database')
    
    // Get all users from MongoDB with their original team assignments
    const mongoUsers = await mongoDb.collection('users').find({}).toArray()
    console.log(`📊 Found ${mongoUsers.length} users in MongoDB legacy`)
    
    // Get teams from MongoDB
    const mongoTeams = await mongoDb.collection('teams').find({}).toArray()
    console.log(`📊 Found ${mongoTeams.length} teams in MongoDB legacy`)
    
    // Get our current PostgreSQL users and teams
    const pgUsers = await prisma.usuario.findMany({
      where: { organizacion_id: organizationId, activo: true }
    })
    
    const pgTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId }
    })
    
    console.log(`📊 Found ${pgUsers.length} users in PostgreSQL`)
    console.log(`📊 Found ${pgTeams.length} teams in PostgreSQL\n`)
    
    // Create email-based mapping for users
    const pgUsersByEmail = new Map()
    pgUsers.forEach(user => {
      pgUsersByEmail.set(user.email.toLowerCase(), user)
    })
    
    // Create name-based mapping for teams (since we renamed them)
    const teamNameMapping = new Map([
      ['Team 65d8f9ae7c81e32ece50dea6', 'Startups'],
      ['Team 65e1fc312bfe60d43ac17991', 'Gladiadores'], 
      ['Team 65e1fc3d2bfe60d43ac17993', 'R-Solver'],
      ['Team 65e1fc472bfe60d43ac17995', 'Supercampeones'],
      ['Team 66d868af4091e38d4156f413', 'Diseño']
    ])
    
    const pgTeamsByName = new Map()
    pgTeams.forEach(team => {
      pgTeamsByName.set(team.nombre, team)
    })
    
    console.log('🔍 Analyzing MongoDB user-team relationships:')
    
    const userUpdates = []
    const teamLeaderUpdates = []
    
    for (const mongoUser of mongoUsers) {
      const email = mongoUser.email?.toLowerCase()
      if (!email) continue
      
      const pgUser = pgUsersByEmail.get(email)
      if (!pgUser) {
        console.log(`⚠️  User ${email} found in MongoDB but not in PostgreSQL`)
        continue
      }
      
      // Check original role and team assignment
      const originalRole = mongoUser.role || mongoUser.type
      const originalTeamId = mongoUser.teamId || mongoUser.team
      
      let newRole = 'ADMIN' // Default
      let teamAssignment = null
      let shouldBeLeader = false
      
      // Map MongoDB roles to PostgreSQL roles
      if (originalRole === 'admin' || originalRole === 'super-admin') {
        newRole = originalRole === 'super-admin' ? 'SUPER_ADMIN' : 'ADMIN'
      } else if (originalRole === 'leader' || originalRole === 'manager') {
        newRole = 'LEADER'
        shouldBeLeader = true
      } else if (originalRole === 'member' || originalRole === 'employee') {
        newRole = 'MEMBER'
      }
      
      // Find team assignment
      if (originalTeamId) {
        const mongoTeam = mongoTeams.find(t => 
          t._id.toString() === originalTeamId || 
          t.id === originalTeamId
        )
        
        if (mongoTeam) {
          const teamName = teamNameMapping.get(mongoTeam.name) || mongoTeam.name
          const pgTeam = pgTeamsByName.get(teamName)
          
          if (pgTeam) {
            teamAssignment = pgTeam.id
            
            console.log(`📋 ${mongoUser.name || mongoUser.firstName + ' ' + mongoUser.lastName} (${email})`)
            console.log(`   MongoDB: ${originalRole} in ${mongoTeam.name}`)
            console.log(`   PostgreSQL: ${newRole} in ${teamName}`)
            
            userUpdates.push({
              userId: pgUser.id,
              email: email,
              name: pgUser.nombre + ' ' + pgUser.apellido,
              newRole: newRole,
              teamId: teamAssignment,
              teamName: teamName
            })
            
            if (shouldBeLeader) {
              teamLeaderUpdates.push({
                teamId: teamAssignment,
                teamName: teamName,
                leaderId: pgUser.id,
                leaderName: pgUser.nombre + ' ' + pgUser.apellido
              })
            }
          }
        }
      } else if (newRole !== pgUser.rol) {
        // Update role even if no team assignment
        console.log(`📋 ${pgUser.nombre} ${pgUser.apellido} (${email}): ${pgUser.rol} → ${newRole}`)
        userUpdates.push({
          userId: pgUser.id,
          email: email,
          name: pgUser.nombre + ' ' + pgUser.apellido,
          newRole: newRole,
          teamId: null,
          teamName: null
        })
      }
    }
    
    console.log(`\n📊 Summary of updates:`)
    console.log(`- ${userUpdates.length} user updates planned`)
    console.log(`- ${teamLeaderUpdates.length} team leader assignments planned`)
    
    if (userUpdates.length === 0) {
      console.log('✅ No updates needed - all users already have correct roles and teams')
      return
    }
    
    console.log('\n🔄 Applying updates...')
    
    // Apply user role and team updates
    for (const update of userUpdates) {
      try {
        await prisma.usuario.update({
          where: { id: update.userId },
          data: {
            rol: update.newRole,
            equipo_id: update.teamId
          }
        })
        
        console.log(`✅ Updated ${update.name}: ${update.newRole}${update.teamName ? ` in ${update.teamName}` : ''}`)
      } catch (error) {
        console.error(`❌ Error updating ${update.email}:`, error)
      }
    }
    
    // Apply team leader assignments
    for (const leaderUpdate of teamLeaderUpdates) {
      try {
        await prisma.equipo.update({
          where: { id: leaderUpdate.teamId },
          data: { lider_id: leaderUpdate.leaderId }
        })
        
        console.log(`👑 Set ${leaderUpdate.leaderName} as leader of ${leaderUpdate.teamName}`)
      } catch (error) {
        console.error(`❌ Error setting team leader:`, error)
      }
    }
    
    // Show final result
    console.log('\n📊 Final team composition:')
    const finalTeams = await prisma.equipo.findMany({
      where: { organizacion_id: organizationId },
      include: {
        usuarios: {
          where: { activo: true },
          select: { nombre: true, apellido: true, rol: true, email: true }
        },
        lider: {
          select: { nombre: true, apellido: true, rol: true }
        }
      },
      orderBy: { nombre: 'asc' }
    })
    
    finalTeams.forEach(team => {
      console.log(`\n🏢 ${team.nombre} (${team.usuarios.length} members):`)
      if (team.lider) {
        console.log(`  👑 Leader: ${team.lider.nombre} ${team.lider.apellido} (${team.lider.rol})`)
      }
      team.usuarios.forEach(user => {
        const icon = user.rol === 'LEADER' ? '👑' : user.rol === 'MEMBER' ? '👤' : '👮'
        console.log(`  ${icon} ${user.nombre} ${user.apellido} (${user.rol}) - ${user.email}`)
      })
    })
    
    console.log('\n✅ MongoDB user-team relationships applied successfully!')
    
  } catch (error) {
    console.error('❌ Error applying MongoDB relationships:', error)
  } finally {
    if (mongoClient) {
      await mongoClient.close()
    }
    await prisma.$disconnect()
  }
}

applyMongoUserTeamRelationships()