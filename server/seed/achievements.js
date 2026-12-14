
require('dotenv').config()

const mongoose = require('mongoose')
const Achievement = require('../models/Achievement')


const achievements = [
  {
    achievementId: 1,
    title: 'First Step',
    description: 'Complete 1 mission.',
    requiredMissions: 1,
  },
  {
    achievementId: 2,
    title: 'Consistent Creator',
    description: 'Complete 5 missions.',
    requiredMissions: 5,
  },
  {
    achievementId: 3,
    title: 'Dedicated Learner',
    description: 'Complete 10 missions.',
    requiredMissions: 10,
  },
]

async function seedAchievements() {
  try {
    await mongoose.connect(process.env.MONGODB_URI)

    for (const achievement of achievements) {
      await Achievement.updateOne(
        { achievementId: achievement.achievementId },
        { $set: achievement },
        { upsert: true, runValidators: true }
      )
    }

    console.log('Achievements seeded successfully')
  } catch (error) {
    console.error('Achievement seeding failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seedAchievements()
