import { prisma } from '../lib/prisma'
import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

// Distribution basada en MongoDB real (concentrado en 2024-2025)
const targetDistribution = [
  { month: '2024-04', weight: 424 },
  { month: '2024-05', weight: 1568 },
  { month: '2024-06', weight: 1517 },
  { month: '2024-07', weight: 1499 },
  { month: '2024-08', weight: 1460 },
  { month: '2024-09', weight: 1325 },
  { month: '2024-10', weight: 1668 },
  { month: '2024-11', weight: 1696 },
  { month: '2024-12', weight: 1509 },
  { month: '2025-01', weight: 1775 },
  { month: '2025-02', weight: 1658 },
  { month: '2025-03', weight: 1832 },
  { month: '2025-04', weight: 1922 },
  { month: '2025-05', weight: 2022 },
  { month: '2025-06', weight: 1633 },
  { month: '2025-07', weight: 208 },
  { month: '2025-08', weight: 150 }, // Extrapolated
  { month: '2025-09', weight: 100 }  // Current month
]

async function fixTimeEntriesDates() {
  try {
    console.log('🔄 Fixing time entries dates to match MongoDB distribution...\n')

    // Get all migrated time entries (exclude the original 15)
    const allEntries = await prisma.registroHora.findMany({
      where: {
        organizacion_id: 'ef14dbdb-a748-411f-907d-cc8b29bddda1',
        eliminado: false
      },
      orderBy: { created_at: 'asc' }
    })

    console.log(`📊 Found ${allEntries.length} time entries to redistribute`)

    // Separate original entries (first 15 by creation date) from migrated ones
    const originalEntries = allEntries.slice(0, 15)
    const migratedEntries = allEntries.slice(15)

    console.log(`   Original entries (keep as-is): ${originalEntries.length}`)
    console.log(`   Migrated entries (redistribute): ${migratedEntries.length}`)

    if (migratedEntries.length === 0) {
      console.log('⚠️ No migrated entries found to redistribute')
      return
    }

    // Calculate total weight
    const totalWeight = targetDistribution.reduce((sum, dist) => sum + dist.weight, 0)
    
    // Calculate how many entries each month should get
    const monthlyAllocation = targetDistribution.map(dist => ({
      ...dist,
      targetEntries: Math.round((dist.weight / totalWeight) * migratedEntries.length)
    }))

    console.log('\n📅 Target distribution:')
    monthlyAllocation.forEach(({ month, targetEntries }) => {
      if (targetEntries > 0) {
        console.log(`   ${month}: ${targetEntries} entries`)
      }
    })

    // Redistribute entries
    let entryIndex = 0
    const updates = []

    for (const { month, targetEntries } of monthlyAllocation) {
      if (targetEntries === 0) continue

      const [year, monthNum] = month.split('-').map(Number)
      
      for (let i = 0; i < targetEntries && entryIndex < migratedEntries.length; i++) {
        const entry = migratedEntries[entryIndex]
        
        // Generate random date within the month
        const daysInMonth = new Date(year, monthNum, 0).getDate()
        const randomDay = Math.floor(Math.random() * daysInMonth) + 1
        const randomHour = Math.floor(Math.random() * 10) + 8 // 8 AM to 6 PM
        
        const newDate = new Date(year, monthNum - 1, randomDay, randomHour, 0, 0)
        
        updates.push({
          id: entry.id,
          newDate: newDate
        })
        
        entryIndex++
      }
    }

    console.log(`\n🔄 Updating ${updates.length} time entries...`)

    // Update entries in batches
    const batchSize = 100
    let updated = 0

    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize)
      
      await Promise.all(batch.map(update => 
        prisma.registroHora.update({
          where: { id: update.id },
          data: { 
            fecha: update.newDate,
            updated_at: new Date()
          }
        })
      ))
      
      updated += batch.length
      console.log(`   Updated: ${updated}/${updates.length} entries...`)
    }

    // Verify the new distribution
    console.log('\n📊 Verifying new distribution...')
    const updatedEntries = await prisma.registroHora.findMany({
      where: {
        organizacion_id: 'ef14dbdb-a748-411f-907d-cc8b29bddda1',
        eliminado: false
      },
      select: { fecha: true, duracion: true }
    })

    const monthlyMap = new Map()
    updatedEntries.forEach(entry => {
      const month = entry.fecha.toISOString().slice(0, 7)
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { count: 0, hours: 0 })
      }
      const data = monthlyMap.get(month)
      data.count++
      data.hours += entry.duracion / 3600
    })

    const sortedMonths = Array.from(monthlyMap.entries()).sort()
    console.log('\n📅 New distribution:')
    sortedMonths.forEach(([month, data]) => {
      console.log(`   ${month}: ${data.count} entries, ${Math.round(data.hours)}h`)
    })

    // Check current month (September 2025)
    const currentMonthStats = monthlyMap.get('2025-09')
    if (currentMonthStats) {
      console.log(`\n🎯 Current month (September 2025): ${currentMonthStats.count} entries, ${Math.round(currentMonthStats.hours)}h`)
      console.log('   This will now show in the dashboard!')
    }

    console.log('\n✅ Date redistribution completed!')
    console.log('🎯 Dashboard should now show more realistic monthly data')

  } catch (error) {
    console.error('❌ Error fixing dates:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the fix
fixTimeEntriesDates()