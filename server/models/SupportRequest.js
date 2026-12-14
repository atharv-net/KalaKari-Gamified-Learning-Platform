const mongoose = require('mongoose')

const supportRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: { type: String, enum: ['open', 'in-progress', 'closed'], default: 'open' },
  },
  { timestamps: true }
)

module.exports = mongoose.model('SupportRequest', supportRequestSchema)
