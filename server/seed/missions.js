
require('dotenv').config()

const mongoose = require('mongoose')
const Mission = require('../models/Mission')

const missions = [
  {
    missionId: 1,
    title: 'Hook Master',
    description: 'Write five hooks for one content idea.',
    difficulty: 'Easy',
    xp: 20,
  },
  {
    missionId: 2,
    title: 'Frame the Story',
    description: 'Tell a story using five different shots.',
    difficulty: 'Medium',
    xp: 40,
  },
  {
    missionId: 3,
    title: 'Cut to the Beat',
    description: 'Edit a short sequence to match a rhythm.',
    difficulty: 'Hard',
    xp: 70,
  },
]

async function seedMissions() {
  try {
    await mongoose.connect(process.env.MONGODB_URI)

    for (const mission of missions) {
      await Mission.findOneAndUpdate(
        { missionId: mission.missionId },
        mission,
        { upsert: true, new: true, runValidators: true }
      )
    }

    console.log('Missions seeded successfully')
  } catch (error) {
    console.error('Mission seeding failed:', error.message)
  } finally {
    await mongoose.disconnect()
  }
}

seedMissions()
