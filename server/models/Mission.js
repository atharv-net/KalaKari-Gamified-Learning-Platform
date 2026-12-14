
const mongoose = require('mongoose')

const missionSchema = new mongoose.Schema(
  {
    missionId: {
      type: Number,
      required: true,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true,
    },
    xp: {
      type: Number,
      required: true,
      enum: [20, 40, 70],
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Mission', missionSchema)
