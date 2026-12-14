
const mongoose = require('mongoose')

const achievementSchema = new mongoose.Schema(
  {
    achievementId: {
      type: Number,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    requiredMissions: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Achievement', achievementSchema)
