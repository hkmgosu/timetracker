import { prisma } from '../lib/prisma'
import fs from 'fs'
import path from 'path'

async function restoreTimeEntries(backupFile?: string) {
  try {
    // Find backup file
    if (!backupFile) {
      const backupDir = path.join(process.cwd(), 'backups')
      const files = fs.readdirSync(backupDir).filter(f => f.startsWith('time-entries-backup-'))
      
      if (files.length === 0) {
        console.log('❌ No backup files found in backups/ directory')
        return
      }
      
      // Use most recent backup
      files.sort().reverse()
      backupFile = path.join(backupDir, files[0])
      console.log(`📂 Using most recent backup: ${files[0]}`)
    }
    
    console.log('🔄 Restoring time entries from backup...\n')
    
    // Read backup file
    const backupData = JSON.parse(fs.readFileSync(backupFile, 'utf-8'))
    
    console.log(`📊 Backup info:`)
    console.log(`   Created: ${backupData.timestamp}`)
    console.log(`   Entries: ${backupData.count}`)
    
    // Clear current time entries
    console.log('\n🗑️ Clearing current time entries...')
    const deleted = await prisma.registroHora.deleteMany({})
    console.log(`   Deleted ${deleted.count} entries`)
    
    // Restore entries
    console.log('\n📥 Restoring entries...')
    
    for (const entry of backupData.entries) {
      try {
        await prisma.registroHora.create({
          data: {
            id: entry.id,
            duracion: entry.duracion,
            fecha: new Date(entry.fecha),
            descripcion: entry.descripcion,
            usuario_id: entry.usuario_id,
            proyecto_id: entry.proyecto_id,
            tarea_id: entry.tarea_id,
            organizacion_id: entry.organizacion_id,
            eliminado: entry.eliminado,
            created_at: new Date(entry.created_at),
            updated_at: new Date(entry.updated_at)
          }
        })
      } catch (error) {
        console.error(`Failed to restore entry ${entry.id}:`, error)
      }
    }
    
    // Verify restoration
    const restoredCount = await prisma.registroHora.count()
    console.log(`\n✅ Restored ${restoredCount} time entries`)
    
    const stats = await prisma.registroHora.aggregate({
      _sum: { duracion: true },
      _min: { fecha: true },
      _max: { fecha: true }
    })
    
    console.log(`\n📊 Restored Data Statistics:`)
    console.log(`   Total hours: ${Math.round((stats._sum.duracion || 0) / 3600)}`)
    console.log(`   Date range: ${stats._min.fecha?.toISOString().split('T')[0]} to ${stats._max.fecha?.toISOString().split('T')[0]}`)
    
  } catch (error) {
    console.error('❌ Restore failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run restore
if (require.main === module) {
  const backupFile = process.argv[2]
  restoreTimeEntries(backupFile)
}

export { restoreTimeEntries }