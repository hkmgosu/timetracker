import { MongoClient } from 'mongodb'

const MONGO_URL = 'mongodb://localhost:27017'
const MONGO_DB = 'timetracker_legacy'

async function exploreMongoTimeEntries() {
  const mongoClient = new MongoClient(MONGO_URL)
  
  try {
    console.log('🔄 Connecting to MongoDB legacy database...\n')
    await mongoClient.connect()
    
    const db = mongoClient.db(MONGO_DB)
    
    // Check times-tasks collection
    const timesTasksCollection = db.collection('times-tasks')
    
    // Get counts
    const totalCount = await timesTasksCollection.countDocuments({})
    const activeCount = await timesTasksCollection.countDocuments({ is_deleted: { $ne: true } })
    const withDurationCount = await timesTasksCollection.countDocuments({ 
      is_deleted: { $ne: true },
      duration: { $gt: 0 }
    })
    
    console.log('📊 Time Entries Statistics:')
    console.log(`   Total documents: ${totalCount}`)
    console.log(`   Active (not deleted): ${activeCount}`)
    console.log(`   With valid duration: ${withDurationCount}`)
    
    // Get date range
    const oldestEntry = await timesTasksCollection.findOne(
      { date: { $exists: true } },
      { sort: { date: 1 } }
    )
    const newestEntry = await timesTasksCollection.findOne(
      { date: { $exists: true } },
      { sort: { date: -1 } }
    )
    
    console.log('\n📅 Date Range:')
    if (oldestEntry?.date) {
      console.log(`   Oldest: ${new Date(oldestEntry.date).toISOString().split('T')[0]}`)
    }
    if (newestEntry?.date) {
      console.log(`   Newest: ${new Date(newestEntry.date).toISOString().split('T')[0]}`)
    }
    
    // Get sample entries with different structures
    const samples = await timesTasksCollection.find({ 
      is_deleted: { $ne: true },
      duration: { $gt: 0 }
    }).limit(5).toArray()
    
    console.log('\n📝 Sample Time Entries:')
    samples.forEach((sample, index) => {
      console.log(`\n--- Sample ${index + 1} ---`)
      console.log(`ID: ${sample._id}`)
      console.log(`Duration: ${sample.duration} seconds (${(sample.duration/3600).toFixed(2)} hours)`)
      console.log(`Date: ${sample.date ? new Date(sample.date).toISOString().split('T')[0] : 'N/A'}`)
      console.log(`Description: ${sample.description || 'No description'}`)
      console.log(`Project: ${sample.project || 'N/A'}`)
      console.log(`Task: ${sample.task || 'N/A'}`)
      console.log(`Owner: ${sample.owner || 'N/A'}`)
    })
    
    // Check unique owners, projects, and tasks
    const uniqueOwners = await timesTasksCollection.distinct('owner', { is_deleted: { $ne: true } })
    const uniqueProjects = await timesTasksCollection.distinct('project', { is_deleted: { $ne: true } })
    const uniqueTasks = await timesTasksCollection.distinct('task', { is_deleted: { $ne: true } })
    
    console.log('\n🔗 Unique References:')
    console.log(`   Unique owners: ${uniqueOwners.length}`)
    console.log(`   Unique projects: ${uniqueProjects.length}`)
    console.log(`   Unique tasks: ${uniqueTasks.length}`)
    
    // Get duration statistics
    const durations = await timesTasksCollection.aggregate([
      { $match: { is_deleted: { $ne: true }, duration: { $gt: 0 } } },
      {
        $group: {
          _id: null,
          totalSeconds: { $sum: '$duration' },
          avgSeconds: { $avg: '$duration' },
          minSeconds: { $min: '$duration' },
          maxSeconds: { $max: '$duration' }
        }
      }
    ]).toArray()
    
    if (durations[0]) {
      const stats = durations[0]
      console.log('\n⏱️ Duration Statistics:')
      console.log(`   Total hours: ${(stats.totalSeconds / 3600).toFixed(2)}`)
      console.log(`   Average hours per entry: ${(stats.avgSeconds / 3600).toFixed(2)}`)
      console.log(`   Min hours: ${(stats.minSeconds / 3600).toFixed(2)}`)
      console.log(`   Max hours: ${(stats.maxSeconds / 3600).toFixed(2)}`)
    }
    
    // Check if we have user, project, and task collections
    const collections = await db.listCollections().toArray()
    const collectionNames = collections.map(c => c.name)
    
    console.log('\n📚 Available Collections for Mapping:')
    if (collectionNames.includes('users')) {
      const userCount = await db.collection('users').countDocuments({})
      console.log(`   users: ${userCount} documents`)
    }
    if (collectionNames.includes('projects')) {
      const projectCount = await db.collection('projects').countDocuments({})
      console.log(`   projects: ${projectCount} documents`)
    }
    if (collectionNames.includes('tasks')) {
      const taskCount = await db.collection('tasks').countDocuments({})
      console.log(`   tasks: ${taskCount} documents`)
    }
    
  } catch (error) {
    console.error('💥 Exploration failed:', error)
  } finally {
    await mongoClient.close()
  }
}

// Run exploration
exploreMongoTimeEntries()