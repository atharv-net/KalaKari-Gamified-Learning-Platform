const mongoose = require('mongoose')

const missionProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    missionId: { type: Number, required: true },
    contentIdea: { type: String, default: '' },
    hooks: {
      type: [{ style: String, text: String }],
      default: [],
    },
    work: { type: String, default: '' },
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

missionProgressSchema.index({ user: 1, missionId: 1 }, { unique: true })

module.exports = mongoose.model('MissionProgress', missionProgressSchema)
