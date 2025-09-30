import { prisma } from '../lib/prisma'
import fs from 'fs'
import path from 'path'

async function backupTimeEntries() {
  try {
    console.log('🔒 Creating backup of current time entries...\n')
    
    // Get current time entries
    const timeEntries = await prisma.registroHora.findMany({
      include: {
        usuario: true,
        proyecto: true,
        tarea: true
      }
    })
    
    console.log(`📊 Found ${timeEntries.length} time entries to backup`)
    
    // Create backup directory
    const backupDir = path.join(process.cwd(), 'backups')
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir)
    }
    
    // Create backup filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const backupFile = path.join(backupDir, `time-entries-backup-${timestamp}.json`)
    
    // Save backup
    const backupData = {
      timestamp: new Date().toISOString(),
      count: timeEntries.length,
      entries: timeEntries
    }
    
    fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2))
    
    console.log(`✅ Backup saved to: ${backupFile}`)
    console.log(`   Total entries: ${timeEntries.length}`)
    
    // Calculate statistics
    const stats = await prisma.registroHora.aggregate({
      _sum: { duracion: true },
      _min: { fecha: true },
      _max: { fecha: true }
    })
    
    console.log(`\n📊 Backup Statistics:`)
    console.log(`   Total hours: ${Math.round((stats._sum.duracion || 0) / 3600)}`)
    console.log(`   Date range: ${stats._min.fecha?.toISOString().split('T')[0]} to ${stats._max.fecha?.toISOString().split('T')[0]}`)
    
    // Also create a SQL backup command
    console.log(`\n💡 You can also create a SQL backup with:`)
    console.log(`   pg_dump $DATABASE_URL -t registro_hora > backup-registro-hora.sql`)
    
    return backupFile
    
  } catch (error) {
    console.error('❌ Backup failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run backup
if (require.main === module) {
  backupTimeEntries()
}

export { backupTimeEntries }