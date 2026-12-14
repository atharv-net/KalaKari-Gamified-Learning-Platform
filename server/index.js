require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('./models/User')
const Mission = require('./models/Mission')
const Achievement = require('./models/Achievement')
const UserAchievement = require('./models/UserAchievement')
const MissionProgress = require('./models/MissionProgress')
const SupportRequest = require('./models/SupportRequest')

const app = express()
const PORT = Number(process.env.PORT) || 5000

app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }))
app.use(express.json({ limit: '1mb' }))

function createToken(user) {
  return jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    xp: user.xp,
    completedMissions: user.completedMissions,
  }
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const [scheme, token] = authHeader.split(' ')
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'A valid Bearer token is required.' })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    return next()
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired. Please log in again.' })
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'KalaKari API is running' })
})

app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body || {}
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' })
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existingUser = await User.findOne({ email: normalizedEmail })
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash })
    return res.status(201).json({
      message: 'Account created successfully.',
      token: createToken(user),
      user: publicUser(user),
    })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' })
    console.error('Signup error:', error)
    return res.status(500).json({ message: 'Could not create your account.' })
  }
})

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' })
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }
    return res.json({ message: 'Login successful.', token: createToken(user), user: publicUser(user) })
  } catch (error) {
    console.error('Login error:', error)
    return res.status(500).json({ message: 'Could not log in.' })
  }
})

app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
    if (!user) return res.status(404).json({ message: 'User not found.' })
    return res.json({ user: publicUser(user) })
  } catch (error) {
    console.error('Profile fetch error:', error)
    return res.status(500).json({ message: 'Could not load your profile.' })
  }
})

app.patch('/api/account', authenticateToken, async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    if (name.length < 2) return res.status(400).json({ message: 'Name must contain at least 2 characters.' })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
    message: 'Enter a valid email address.',
  })
}

    const existing = await User.findOne({ email, _id: { $ne: req.user.userId } })
    if (existing) return res.status(409).json({ message: 'That email address is already in use.' })

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { name, email } },
      { new: true, runValidators: true }
    )
    if (!user) return res.status(404).json({ message: 'User not found.' })
    return res.json({ message: 'Account details updated successfully.', user: publicUser(user) })
  } catch (error) {
    console.error('Account update error:', error)
    return res.status(500).json({ message: 'Could not update account details.' })
  }
})

app.post('/api/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {}

if (
  typeof currentPassword !== 'string' ||
  typeof newPassword !== 'string' ||
  !currentPassword ||
  !newPassword
) {
  return res.status(400).json({
    message: 'Enter your current and new password.',
  })
}

if (newPassword.length < 8) {
  return res.status(400).json({
    message: 'New password must be at least 8 characters.',
  })
}
    if (currentPassword === newPassword) return res.status(400).json({ message: 'Choose a password different from your current password.' })

    const user = await User.findById(req.user.userId)
    if (!user) return res.status(404).json({ message: 'User not found.' })
    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) return res.status(401).json({ message: 'Your current password is incorrect.' })

    user.passwordHash = await bcrypt.hash(newPassword, 12)
    await user.save()
    return res.json({ message: 'Password changed successfully. Please log in again on your other devices.' })
  } catch (error) {
    console.error('Password change error:', error)
    return res.status(500).json({ message: 'Could not change your password.' })
  }
})

app.post('/api/support', authenticateToken, async (req, res) => {
  try {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : ''
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
    if (subject.length < 3 || message.length < 10) {
      return res.status(400).json({ message: 'Enter a subject (at least 3 characters) and a message (at least 10 characters).' })
    }
    const ticket = await SupportRequest.create({ user: req.user.userId, subject, message })
    return res.status(201).json({ message: 'Your support request has been saved.', requestId: ticket._id })
  } catch (error) {
    console.error('Support request error:', error)
    return res.status(500).json({ message: 'Could not submit your support request.' })
  }
})

app.get('/api/missions/progress', authenticateToken, async (req, res) => {
  try {
    const progress = await MissionProgress.find({ user: req.user.userId }).sort({ completedAt: -1 })
    return res.json({ progress })
  } catch (error) {
    console.error('Mission progress fetch error:', error)
    return res.status(500).json({ message: 'Could not load mission progress.' })
  }
})

app.get('/api/achievements', authenticateToken, async (req, res) => {
  try {
    const [achievements, unlockedRecords] = await Promise.all([
      Achievement.find().sort({ achievementId: 1 }),
      UserAchievement.find({ user: req.user.userId }).populate('achievement'),
    ])
    const unlockedIds = new Set(unlockedRecords.map((record) => String(record.achievement?._id)))
    return res.json({
      achievements: achievements.map((achievement) => ({
        id: achievement.achievementId,
        title: achievement.title,
        description: achievement.description,
        unlocked: unlockedIds.has(String(achievement._id)),
      })),
    })
  } catch (error) {
    console.error('Achievement fetch error:', error)
    return res.status(500).json({ message: 'Could not load achievements.' })
  }
})

app.post('/api/missions/:missionId/complete', authenticateToken, async (req, res) => {
  try {
    const missionId = Number(req.params.missionId)
    if (!Number.isInteger(missionId) || missionId <= 0) {
      return res.status(400).json({ message: 'Invalid mission ID.' })
    }

    const mission = await Mission.findOne({ missionId })
    if (!mission) return res.status(404).json({ message: 'Mission not found.' })

    const submission = req.body || {}
    if (missionId === 1) {
      const hooks = Array.isArray(submission.hooks) ? submission.hooks : []
      const validHooks = hooks.filter((hook) => hook && typeof hook.text === 'string' && hook.text.trim() && typeof hook.style === 'string' && hook.style.trim())
      if (!submission.idea?.trim() || validHooks.length < 5) {
        return res.status(400).json({ message: 'Submit a content idea and five completed hooks.' })
      }
    } else if (!submission.idea?.trim() || !submission.work?.trim()) {
      return res.status(400).json({ message: 'Submit your content idea and describe your work.' })
    }

    // Atomic conditional update prevents two simultaneous requests awarding XP twice.
    const user = await User.findOneAndUpdate(
      { _id: req.user.userId, completedMissions: { $ne: missionId } },
      { $addToSet: { completedMissions: missionId }, $inc: { xp: mission.xp } },
      { new: true, runValidators: true }
    )

    if (!user) {
      const existingUser = await User.findById(req.user.userId)
      if (!existingUser) return res.status(404).json({ message: 'User not found.' })
      return res.status(409).json({ message: 'Mission already completed.', xp: existingUser.xp })
    }

    await MissionProgress.create({
      user: user._id,
      missionId,
      contentIdea: String(submission.idea || '').trim(),
      hooks: Array.isArray(submission.hooks) ? submission.hooks : [],
      work: String(submission.work || '').trim(),
    })

    const eligibleAchievements = await Achievement.find({ requiredMissions: { $lte: user.completedMissions.length } })
    const newlyUnlockedAchievements = []

    for (const achievement of eligibleAchievements) {
      const alreadyUnlocked = await UserAchievement.exists({ user: user._id, achievement: achievement._id })
      if (!alreadyUnlocked) {
        try {
          await UserAchievement.create({ user: user._id, achievement: achievement._id })
          newlyUnlockedAchievements.push(achievement.title)
        } catch (error) {
          // A simultaneous completion may have created this record first.
          if (error.code !== 11000) throw error
        }
      }
    }

    return res.json({
      message: 'Mission completed successfully.',
      awardedXP: mission.xp,
      totalXP: user.xp,
      completedMissions: user.completedMissions,
      newlyUnlockedAchievements,
    })
  } catch (error) {
    console.error('Mission completion error:', error)
    return res.status(500).json({ message: 'Could not complete this mission.' })
  }
})

async function startServer() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('Missing MONGODB_URI or JWT_SECRET. Create server/.env using server/.env.example.')
    process.exit(1)
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('MongoDB connected successfully')
    app.listen(PORT, () => console.log(`KalaKari backend running on port ${PORT}`))
  } catch (error) {
    console.error('Database connection failed:', error.message)
    process.exit(1)
  }
}

startServer()
