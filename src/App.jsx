import kalakariIcon from './assets/kalakari-icon.png'
import { useState, useEffect } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
import {
  Aperture,
  LayoutDashboard,
  Target,
  Trophy,
  Flame,
  Clock3,
  ChevronRight,
  Camera,
  Clapperboard,
  PenTool,
  ArrowLeft,
  CheckCircle2,
  LockKeyhole,
} from 'lucide-react'
import './App.css'

const missions = [
  {
    id: 1,
    title: 'Hook Master',
    category: 'STORYTELLING',
    description: 'Write five hooks for one content idea.',
    difficulty: 'Easy',
    xp: 20,
    time: '15 min',
    icon: PenTool,
    instructions: [
      'Choose one content idea you actually want to make.',
      'Write five hooks for that same idea, each using a different style.',
      'Keep each hook to one or two spoken lines.',
      'Make every hook specific and attention-grabbing.',
    ],
  },
  {
    id: 2,
    title: 'Frame the Story',
    category: 'CINEMATOGRAPHY',
    description: 'Tell a story using five different shots.',
    difficulty: 'Medium',
    xp: 40,    time: '25 min',
    icon: Camera,
    instructions: [
      'Choose a simple story or moment.',
      'Plan five shots that communicate the story.',
      'Use different shot sizes or camera angles.',
      'Explain how each shot contributes to the story.',
    ],
  },
  {
    id: 3,
    title: 'Cut to the Beat',
    category: 'VIDEO EDITING',
    description: 'Edit a short sequence to match a rhythm.',
    difficulty: 'Hard',
    xp: 70,
    time: '30 min',
    icon: Clapperboard,
    instructions: [
      'Choose a short music or rhythm reference.',
      'Select a few clips that work with its mood.',
      'Plan where each cut should happen.',
      'Describe how the rhythm shapes your edit.',
    ],
  },
]

const navItems = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Missions', icon: Target },
  { name: 'Achievements', icon: Trophy },
]

function App() {
 

  const [activeNav, setActiveNav] = useState('Overview')
  const [authScreen, setAuthScreen] = useState('login')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [completed, setCompleted] = useState([])
  const [xp, setXp] = useState(0)
  const [authToken, setAuthToken] = useState(localStorage.getItem('token') || '')
  const [userEmail, setUserEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [achievementData, setAchievementData] = useState([])
  const [notice, setNotice] = useState('')
  const [selectedMission, setSelectedMission] = useState(null)
  const [missionAnswers, setMissionAnswers] = useState({})
  const [profileName, setProfileName] = useState('Creator')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    const savedToken = localStorage.getItem('token')
    if (!savedToken) return

    let cancelled = false
    fetch(`${API_BASE}/api/me`, { headers: { Authorization: `Bearer ${savedToken}` } })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Session expired')
        if (cancelled) return
        persistUser(data.user, savedToken)
      })
      .catch(() => {
        if (cancelled) return
        localStorage.removeItem('token')
        localStorage.removeItem('kalakariUser')
        setAuthToken('')
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!authToken) {
      setAchievementData([])
      return
    }
    let cancelled = false
    fetch(`${API_BASE}/api/achievements`, { headers: { Authorization: `Bearer ${authToken}` } })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Could not load achievements')
        if (!cancelled) setAchievementData(data.achievements || [])
      })
      .catch((error) => console.error('Achievement loading error:', error))
    return () => { cancelled = true }
  }, [authToken, completed.length])

  function persistUser(user, token) {
    localStorage.setItem('token', token)
    localStorage.setItem('kalakariUser', JSON.stringify(user))
    setAuthToken(token)
    setProfileName(user.name || 'Creator')
    setUserEmail(user.email || '')
    setXp(Number(user.xp) || 0)
    setCompleted(Array.isArray(user.completedMissions) ? user.completedMissions : [])
    setIsLoggedIn(true)
    setPassword('')
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('kalakariUser')
    setAuthToken('')
    setIsLoggedIn(false)
    setAuthScreen('login')
    setSelectedMission(null)
    setMissionAnswers({})
    setNotice('')
    setPassword('')
  }

  const levels = [
  { name: 'Beginner', minXP: 0 },
  { name: 'Explorer', minXP: 100 },
  { name: 'Creator', minXP: 250 },
  { name: 'Skilled Creator', minXP: 450 },
  { name: 'Pro Creator', minXP: 700 },
  { name: 'Advanced Creator', minXP: 1000 },
  { name: 'Expert Creator', minXP: 1350 },
  { name: 'Master Creator', minXP: 1750 },
  { name: 'Elite Creator', minXP: 2200 },
  { name: 'Legendary Creator', minXP: 2700 },
]

const currentLevelIndex = levels.reduce(
  (index, item, i) => xp >= item.minXP ? i : index,
  0
)

const level = currentLevelIndex + 1
const levelName = levels[currentLevelIndex].name
const nextLevel = levels[currentLevelIndex + 1]

const progress = nextLevel
  ? ((xp - levels[currentLevelIndex].minXP) /
      (nextLevel.minXP - levels[currentLevelIndex].minXP)) * 100
  : 100

  function navigate(screen) {
  setActiveNav(screen)
  setSelectedMission(null)
  setNotice('')
}

  
async function completeMission(mission) {
  if (completed.includes(mission.id)) {
    setNotice('You have already completed this mission.')
    return
  }

  const answers = missionAnswers[mission.id] || {}
  if (mission.id === 1) {
    const hooks = answers.hooks || []
    const validHooks = hooks.filter((hook) => hook?.text?.trim())
    if (!answers.idea?.trim() || validHooks.length < 5 || validHooks.some((hook) => !hook.style)) {
      setNotice('Please add your content idea and complete all five hooks with a hook style.')
      return
    }
  } else if (!answers.idea?.trim() || !answers.work?.trim()) {
    setNotice('Please add your content idea and describe your work before completing this mission.')
    return
  }

  try {
    setIsSubmitting(true)
    const response = await fetch(
      `${API_BASE}/api/missions/${mission.id}/complete`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(missionAnswers[mission.id] || {}),
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not complete mission.')
      return
    }

    setCompleted(data.completedMissions)
    setXp(data.totalXP)
    const savedUser = JSON.parse(localStorage.getItem('kalakariUser') || '{}')
    localStorage.setItem('kalakariUser', JSON.stringify({ ...savedUser, xp: data.totalXP, completedMissions: data.completedMissions }))

    const unlocked = data.newlyUnlockedAchievements || []

    if (unlocked.length > 0) {
      setNotice(
        `Mission completed! You earned ${data.awardedXP} XP. Achievement unlocked: ${unlocked.join(', ')}`
      )
    } else {
      setNotice(
        `Mission completed! You earned ${data.awardedXP} XP.`
      )
    }

    localStorage.removeItem(`kalakariDraft-${mission.id}`)
    setSelectedMission(null)
  } catch (error) {
    console.error('Mission completion error:', error)
    setNotice('Could not connect to the server. Please try again.')
  } finally {
    setIsSubmitting(false)
  }
}


  function openMission(mission) {
  if (completed.includes(mission.id)) {
    setNotice('You have already completed this mission.')
    return
  }

  setNotice('')
  const savedDraft = localStorage.getItem(`kalakariDraft-${mission.id}`)
  if (savedDraft) {
    try {
      const parsedDraft = JSON.parse(savedDraft)
      setMissionAnswers((previous) => ({ ...previous, [mission.id]: previous[mission.id] || parsedDraft }))
    } catch {
      localStorage.removeItem(`kalakariDraft-${mission.id}`)
    }
  }
  setSelectedMission(mission)
}

  function StatCards() {
    return (
      <section className="stats-grid">
        <div className="stat-card">
          <small>TOTAL EXPERIENCE</small>
          <h2>{xp} <span>XP</span></h2>
          <p>Keep learning, keep earning</p>
        </div>

        <div className="stat-card">
          <small>CURRENT LEVEL</small>
          <h2>LVL {String(level).padStart(2, '0')} · {levelName}</h2>
          <div className="progress-track">
            <div style={{ width: `${progress}%` }} />
          </div>
          <p>
  {nextLevel
    ? `${nextLevel.minXP - xp} XP to ${nextLevel.name}`
    : 'Maximum level reached'}
</p>
        </div>

        <div className="stat-card">
          <small>MISSIONS COMPLETED</small>
          <h2>{completed.length} <span>/ 03</span></h2>
          <p>Every rep makes you better</p>
        </div>
      </section>
    )
  }

  function MissionCards({ list = missions }) {
    return (
      <div className="missions-grid">
        {list.map((mission) => {
          const Icon = mission.icon
          const done = completed.includes(mission.id)

          return (
            <article className="mission-card" key={mission.id}>
              <div className="mission-top">
                <div className="mission-icon"><Icon size={21} /></div>
                <span className="xp-pill">+{mission.xp} XP</span>
              </div>

              <small className="category">{mission.category}</small>
              <h3>{mission.title}</h3>
              <p>{mission.description}</p>

              <div className="mission-footer">
                <small><Clock3 size={14} /> {mission.time}</small>
                <button
  className={done ? 'mission-completed-button' : ''}
  disabled={done}
  onClick={() => openMission(mission)}
>
  {done ? '✓ Completed' : 'Start mission ›'}
</button>
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  function FAQsScreen({ onBack }) {
  const [search, setSearch] = useState('')
  const [openIndex, setOpenIndex] = useState(null)

  const faqs = [
    {
      question: 'What is KalaKari?',
      answer:
        'KalaKari is a gamified learning platform designed to help beginner content creators improve their creative skills through practical missions.'
    },
    {
      question: 'How do missions work?',
      answer:
        'Missions are practical activities designed to help you practise content creation skills. Complete a mission and submit your work to track your progress.'
    },
    {
      question: 'How do I earn XP?',
      answer:
        'You earn XP by completing missions. Your XP contributes to your overall progress and helps you unlock new levels and achievements.'
    },
    {
      question: 'What are achievements?',
      answer:
        'Achievements are rewards you earn for reaching milestones and maintaining progress on your creative journey.'
    },
    {
      question: 'Can I edit my profile information?',
      answer:
        'You can manage your personal information through the Account Settings section in your Profile.'
    },
    {
      question: 'Is KalaKari suitable for beginners?',
      answer:
        'Yes. KalaKari is specifically designed for beginners who want to learn, practise and improve their content creation skills.'
    },
    {
      question: 'What should I do if I face a problem?',
      answer:
        'Visit the Help & Support section in your Profile to find assistance or submit a support request.'
    }
  ]

  const filteredFaqs = faqs.filter((faq) =>
    faq.question.toLowerCase().includes(search.toLowerCase()) ||
    faq.answer.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="faq-page">
      <button className="back-button" onClick={onBack}>
        ← Back to Settings
      </button>

      <div className="settings-heading">
        <h2>Frequently Asked Questions<span>.</span></h2>
        <p>Find answers to common questions about KalaKari.</p>
      </div>

      <input
        className="faq-search"
        type="text"
        placeholder="Search questions..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setOpenIndex(null)
        }}
      />

      <div className="faq-list">
        {filteredFaqs.length > 0 ? (
          filteredFaqs.map((faq, index) => (
            <div className="faq-item" key={index}>
              <button
                className="faq-question"
                onClick={() =>
                  setOpenIndex(openIndex === index ? null : index)
                }
              >
                <span>{faq.question}</span>
                <span className="faq-arrow">
                  {openIndex === index ? '−' : '+'}
                </span>
              </button>

              {openIndex === index && (
                <div className="faq-answer">
                  {faq.answer}
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="faq-empty">
            No questions found. Try another search.
          </div>
        )}
      </div>
    </div>
  )
}

function HelpSupportScreen({ onBack, authToken }) {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  const issues = [
    { title: 'I cannot log in', description: 'Check your email and password.' },
    { title: 'My mission is not updating', description: 'Refresh the page and check your connection.' },
    { title: 'I did not receive XP', description: 'Check that the mission completion was saved.' },
    { title: 'How do I reset my password?', description: 'Use Change Password in your account settings.' }
  ]

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('')
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ subject, message }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not submit your request.')
      setStatus(`Request submitted successfully. Reference: ${data.requestId}`)
      setSubject('')
      setMessage('')
    } catch (error) {
      setStatus(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="help-page">
      <button className="text-link back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Settings</button>
      <div className="eyebrow">WE ARE HERE TO HELP</div>
      <h1>Help & Support<span>.</span></h1>
      <p className="subtitle">Find help or tell us what is going wrong.</p>
      <div className="help-grid">
        <section className="help-card">
          <h3>Common issues</h3>
          {issues.map((issue) => <div className="help-issue" key={issue.title}><strong>{issue.title}</strong><p>{issue.description}</p></div>)}
        </section>
        <section className="help-card">
          <h3>Can't find your answer?</h3>
          <p className="help-description">Describe your issue and include the page where it happened.</p>
          <form onSubmit={handleSubmit} className="support-form">
            <label htmlFor="support-subject">Subject</label>
            <input id="support-subject" value={subject} onChange={(e) => setSubject(e.target.value)} minLength={3} maxLength={120} required />
            <label htmlFor="support-message">Message</label>
            <textarea id="support-message" value={message} onChange={(e) => setMessage(e.target.value)} minLength={10} maxLength={3000} required rows={5} />
            {status && <p className="account-saved" role="status">{status}</p>}
            <button type="submit" className="support-submit" disabled={loading}>{loading ? 'Submitting…' : 'Submit request'}</button>
            <small>Your request is saved to the KalaKari support database.</small>
          </form>
        </section>
      </div>
    </div>
  )
}

function AccountSettingsScreen({ onBack, profileName, email, authToken, onUserUpdated }) {
  const [name, setName] = useState(profileName)
  const [accountEmail, setAccountEmail] = useState(email)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSave(event) {
    event.preventDefault()
    setStatus('')
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/account`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ name, email: accountEmail }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not update account.')
      onUserUpdated(data.user)
      setStatus(data.message || 'Account details updated.')
    } catch (error) {
      setStatus(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="account-settings-page">
      <button className="text-link back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Settings</button>
      <div className="eyebrow">YOUR ACCOUNT</div>
      <h1>Account Settings<span>.</span></h1>
      <p className="subtitle">Manage your personal information.</p>
      <div className="account-settings-card">
        <h2>Edit profile</h2>
        <form onSubmit={handleSave}>
          <label htmlFor="account-name">Full name</label>
          <input id="account-name" type="text" minLength={2} value={name} onChange={(e) => setName(e.target.value)} required />
          <label htmlFor="account-email">Email address</label>
          <input id="account-email" type="email" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} required />
          {status && <p className="account-saved" role="status">{status}</p>}
          <button type="submit" className="support-submit" disabled={loading}>{loading ? 'Saving…' : 'Save changes'}</button>
        </form>
      </div>
    </div>
  )
}

function ChangePasswordScreen({ onBack, authToken, onPasswordChanged }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('')
    if (newPassword !== confirmPassword) {
      setStatus('New password and confirmation do not match.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not change password.')
      setStatus(data.message)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onPasswordChanged?.()
    } catch (error) {
      setStatus(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="account-settings-page">
      <button className="text-link back-link" onClick={onBack}><ArrowLeft size={16} /> Back to Settings</button>
      <div className="eyebrow">ACCOUNT SECURITY</div>
      <h1>Change Password<span>.</span></h1>
      <p className="subtitle">Choose a strong password you have not used elsewhere.</p>
      <div className="account-settings-card">
        <h2>Update password</h2>
        <form onSubmit={handleSubmit}>
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          <label htmlFor="new-password">New password</label>
          <input id="new-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
          {status && <p className="account-saved" role="status">{status}</p>}
          <button type="submit" className="support-submit" disabled={loading}>{loading ? 'Updating…' : 'Update password'}</button>
        </form>
      </div>
    </div>
  )
}

function OverviewScreen() {
    return (
      <>
        <div className="eyebrow">YOUR CREATIVE JOURNEY STARTS HERE</div>
        <h1>Make something<br /><span>worth creating.</span></h1>
        <p className="subtitle">
          Your ideas deserve more than another saved tutorial.
          Let&apos;s put them to work.
        </p>

        <StatCards />

        <section className="section-block">
          <div className="section-heading">
            <div>
              <div className="eyebrow">THE WORKSHOP</div>
              <h2>Your missions<span>.</span></h2>
            </div>
            <button className="text-link" onClick={() => navigate('Missions')}>
              Explore all <ChevronRight size={16} />
            </button>
          </div>
          <MissionCards />
        </section>
      </>
    )
  }

  function MissionsScreen() {
    return (
      <>
        <div className="eyebrow">PRACTICE MAKES PROGRESS</div>
        <h1>All missions<span>.</span></h1>
        <p className="subtitle">
          Choose a creative challenge and build your skills by doing.
        </p>
        <section className="section-block">
          <div className="section-heading">
            <div>
              <div className="eyebrow">YOUR NEXT CHALLENGE</div>
              <h2>Available missions<span>.</span></h2>
            </div>
          </div>
          <MissionCards list={missions.filter((m) => !completed.includes(m.id))} />
          {completed.length > 0 && (
            <>
              <div className="section-heading completed-heading">
                <h2>Completed missions</h2>
              </div>
              <MissionCards list={missions.filter((m) => completed.includes(m.id))} />
            </>
          )}
        </section>
      </>
    )
  }

  function AchievementsScreen() {
    const badges = achievementData.length ? achievementData : [
      { title: 'First Step', description: 'Complete 1 mission.', unlocked: completed.length >= 1 },
      { title: 'Consistent Creator', description: 'Complete 5 missions.', unlocked: completed.length >= 5 },
      { title: 'Dedicated Learner', description: 'Complete 10 missions.', unlocked: completed.length >= 10 },
    ]

    return (
      <>
        <div className="eyebrow">YOUR PROGRESS</div>
        <h1>Achievements<span>.</span></h1>
        <p className="subtitle">
          Every finished challenge is proof that you put your ideas into practice.
        </p>

        <section className="section-block">
          <div className="section-heading">
            <div>
              <div className="eyebrow">MILESTONES</div>
              <h2>Your achievements<span>.</span></h2>
            </div>
          </div>

          <div className="achievement-grid">
            {badges.map((badge) => (
              <article className="achievement-box" key={badge.title}>
                {badge.unlocked
                  ? <CheckCircle2 size={28} />
                  : <LockKeyhole size={28} />}
                <h3>{badge.title}</h3>
                <p>{badge.description}</p>
                <small>{badge.unlocked ? 'UNLOCKED' : 'LOCKED'}</small>
              </article>
            ))}
          </div>
        </section>
      </>
    )
  }

  
function ProfileScreen({ authToken }) {
  const [activeSetting, setActiveSetting] = useState('')
  const badges = [
    { title: 'First Step', description: 'Complete 1 mission.', icon: '✦', unlocked: completed.length >= 1, color: 'peach' },
    { title: 'Consistent Creator', description: 'Complete 5 missions.', icon: '◉', unlocked: completed.length >= 5, color: 'green' },
    { title: 'Dedicated Learner', description: 'Complete 10 missions.', icon: '✳', unlocked: completed.length >= 10, color: 'orange' },
  ]

  

if (activeSetting === 'FAQs') {
  return <FAQsScreen onBack={() => setActiveSetting('')} />
}



if (activeSetting === 'Account Settings') {
  return (
    <AccountSettingsScreen
      onBack={() => setActiveSetting('')}
      profileName={profileName}
      email={userEmail}
      authToken={authToken}
      onUserUpdated={(user) => persistUser(user, authToken)}
    />
  )
}

if (activeSetting === 'Change Password') {
  return <ChangePasswordScreen onBack={() => setActiveSetting('')} authToken={authToken} />
}

if (activeSetting === 'Help & Support') {
  return <HelpSupportScreen onBack={() => setActiveSetting('')} authToken={authToken} />
}

return (
  <>
    <div className="eyebrow">YOUR CREATIVE JOURNEY</div>
      <h1>Look how far you’ve come.</h1>
      <p className="subtitle">
        Every small practice adds up to a body of work.
      </p>

      <section className="creator-profile-card">
        <div className="creator-avatar">
          {(profileName || 'C').charAt(0).toUpperCase()}
        </div>

        <div className="creator-profile-info">
          <h2>{profileName || 'Creator'}</h2>
          <p>Apprentice creator · Learning in public</p>
          <div className="creator-profile-stats">
            <span>{xp} XP</span>
            <span>Level {String(level).padStart(2, '0')}</span>
            <span>3 day streak</span>
          </div>
        </div>
      </section>

      <section className="section-block profile-achievements">
        <div className="section-heading">
          <div>
            <h2>Your achievements.</h2>
            <p>Celebrate progress, not perfection.</p>
          </div>
        </div>

        <div className="profile-achievement-grid">
          {badges.map((badge) => (
            <article
              className="profile-achievement-card"
              key={badge.title}
            >
              <div className={`profile-badge-icon ${badge.color}`}>
                {badge.icon}
              </div>

              <span className={`achievement-status ${badge.unlocked ? 'unlocked' : ''}`}>
                {badge.unlocked ? 'UNLOCKED' : 'LOCKED'}
              </span>

              <h3>{badge.title}</h3>
              <p>{badge.description}</p>
            </article>
          ))}
        </div>
            </section>

      <section className="section-block profile-settings">
        <div className="settings-heading">
        <h2>Settings<span>.</span></h2>
        <p>Account preferences and support</p>
        </div>

        <div className="settings-list">
          <button
            className="settings-item"
            onClick={() => setActiveSetting('Account Settings')}
          >
            <div>
              <h3>Account Settings</h3>
              <p>Manage your personal account information.</p>
            </div>
            <ChevronRight size={18} />
          </button>

          <button className="settings-item" onClick={() => setActiveSetting('Change Password')}>
            <div>
              <h3>Change Password</h3>
              <p>Update your account password.</p>
            </div>
            <ChevronRight size={18} />
          </button>

          <button
  className="settings-item"
  onClick={() => setActiveSetting('FAQs')}
>
  <div>
    <h3>FAQs</h3>
    <p>Find answers to common questions.</p>
  </div>
  <ChevronRight size={18} />
</button>

          <button
            className="settings-item"
            onClick={() => setActiveSetting('Help & Support')}
            >
            <div>
              <h3>Help & Support</h3>
              <p>Get assistance with using KalaKari.</p>
            </div>
            <ChevronRight size={18} />
          </button>

          <button
            className="settings-item logout-setting"
            onClick={logout}
          >
            <div>
              <h3>Log Out</h3>
              <p>Sign out of your KalaKari account.</p>
            </div>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>
    </>
  )
}
  
  const screenTitles = {
    Overview: 'Overview',
    Missions: 'Missions',
    Achievements: 'Achievements',
    Profile: 'Profile',
  }

  if (!isLoggedIn) {
    return (
      <div className="auth-page">
        <section className="auth-form-panel">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <img src={kalakariIcon} alt="KalaKari logo" />
            </div>
            <div>
              <h2>kala<span>kari.</span></h2>
              <small>THE CREATOR'S PRACTICE</small>
            </div>
          </div>

          <div className="auth-form-content">
            <div className="eyebrow">
              {authScreen === 'login' ? 'WELCOME BACK' : 'YOUR CREATIVE JOURNEY'}
            </div>

            <h1>
              {authScreen === 'login'
                ? <>Make something<br /><span>worth creating.</span></>
                : <>Your next chapter<br /><span>starts here.</span></>}
            </h1>

            <p className="auth-description">
              {authScreen === 'login'
                ? 'Your ideas deserve more than another saved tutorial. Let’s put them to work.'
                : 'Build your skills, find your rhythm, and turn your ideas into real work.'}
            </p>

            <form
              className="auth-form"
              
onSubmit={async (event) => {
                event.preventDefault()
                try {
                  const endpoint = authScreen === 'signup' ? '/api/signup' : '/api/login'
                  const response = await fetch(`${API_BASE}${endpoint}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      ...(authScreen === 'signup' ? { name: profileName } : {}),
                      email,
                      password,
                    }),
                  })
                  const data = await response.json()
                  if (!response.ok) {
                    alert(data.message || 'Authentication failed')
                    return
                  }
                  if (!data.token || !data.user) {
                    alert('The server did not return a login token. Please try logging in.')
                    return
                  }
                  persistUser(data.user, data.token)
                } catch (error) {
                  console.error('Authentication error:', error)
                  alert('Could not connect to the backend. Check that it is running.')
                }
              }}

            >
              {authScreen === 'signup' && (
                <label>
                  YOUR NAME
                  <input
                    type="text"
                    placeholder="What should we call you?"
                    required
                    onChange={(event) => setProfileName(event.target.value)}
                  />
                </label>
              )}

              <label>
                EMAIL ADDRESS
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label>
                PASSWORD
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                />
              </label>

              <button className="auth-submit" type="submit">
                {authScreen === 'login' ? 'Log in to your workspace' : 'Create your account'}
                <span>↗</span>
              </button>
            </form>

            <p className="auth-switch">
              {authScreen === 'login'
                ? "New to KalaKari?"
                : 'Already have an account?'}
              {' '}
              <button
                type="button"
                onClick={() => setAuthScreen(
                  authScreen === 'login' ? 'signup' : 'login'
                )}
              >
                {authScreen === 'login' ? 'Create an account' : 'Log in'}
              </button>
            </p>
          </div>

          <div className="auth-footer">
            <span>© KALAKARI</span>
            <span>MAKE MORE. LEARN BY DOING.</span>
          </div>
        </section>

        <aside className="auth-art-panel">
          <div className="art-label">A SPACE TO MAKE THINGS</div>

          <div className="art-composition">
            <div className="art-circle" />
            <div className="art-square" />
            <div className="art-diamond" />
            <div className="art-ring" />
            <div className="art-cross">✳</div>
            <div className="art-caption">IDEAS INTO PRACTICE.</div>
          </div>

          <div className="art-bottom">
            <h2>Make more.<br /><span>Scroll less.</span></h2>
            <p>
              A little practice every day.<br />
              A creator you’re proud to become.
            </p>
            <div className="art-index">01 — THE BEGINNING</div>
          </div>
        </aside>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <img src={kalakariIcon} alt="KalaKari logo" />
          </div>
          <div>
            <h2>kala<span>kari.</span></h2>
            <small>THE CREATOR&apos;S PRACTICE</small>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.name}
              className={`nav-item ${activeNav === item.name ? 'active' : ''}`}
              onClick={() => navigate(item.name)}
            >
              <Icon size={18} /> {item.name}
            </button>
          )
        })}

        <div className="sidebar-bottom">
          <div className="streak-card">
            <Flame size={18} />
            <span>YOUR MOMENTUM</span>
            <h3>3 day streak</h3>
            <small>Keep showing up. It adds up.</small>
          </div>
          <div className="profile-mini" onClick={() => navigate('Profile')}>
            <div className="avatar">A</div>
            <div>
              <strong>{profileName || 'Creator'}</strong>
              <small>Level {level} · {levelName}</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
  <button
    className="breadcrumb-home"
    onClick={() => navigate('Overview')}
  >
    Workspace
  </button>
  {' / '}
  <strong>{screenTitles[activeNav]}</strong>
</div>
          <div className="topbar-actions">

  <button
    className="logout-button"
    onClick={logout}
  >
    Log out ↗
  </button>
</div>
        </header>

        <div className="page-content">
  {notice && !selectedMission && (
    <div
      className={`notice ${notice.startsWith('Could not') ? 'notice-error' : 'notice-success'}`}
      role="status"
      aria-live="polite"
    >
      <div className="notice-icon">
        {notice.startsWith('Could not') ? '!' : '✓'}
      </div>

      <div className="notice-content">
        <strong>
          {notice.startsWith('Could not')
            ? 'Something went wrong'
            : 'Mission completed!'}
        </strong>
        <span>{notice.replace('Mission completed! ', '')}</span>
      </div>

      <button
        className="notice-close"
        onClick={() => setNotice('')}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  )}

          
        {selectedMission ? (
          <MissionModal
  mission={selectedMission}
  missionAnswers={missionAnswers}
  setMissionAnswers={setMissionAnswers}
  setNotice={setNotice}
  notice={notice}
  completeMission={completeMission}
  setSelectedMission={setSelectedMission}
  setActiveNav={setActiveNav}
  isSubmitting={isSubmitting}
/>
        ) : (
          <>
            {activeNav === 'Overview' && <OverviewScreen />}
            {activeNav === 'Missions' && <MissionsScreen />}
            {activeNav === 'Achievements' && <AchievementsScreen />}
            {activeNav === 'Profile' && <ProfileScreen authToken={authToken} />}
          </>
        )}


          <footer className="footer">
            <Aperture size={16} />
            KALAKARI
            <span>MAKE MORE. LEARN BY DOING.</span>
          </footer>
        </div>
      </main>

    </div>
  )
}

function MissionModal({
  mission,
  missionAnswers,
  setMissionAnswers,
  setNotice,
  notice,
  completeMission,
  setSelectedMission,
  setActiveNav,
  isSubmitting,
}) {

  const isHookMission = mission.id === 1
  const hookStyles = [
    'Curiosity',
    'Bold statement',
    'Question',
    'Unexpected fact',
    'Story opening',
  ]

  const answers = missionAnswers[mission.id] || {}
  const hookEntries = answers.hooks || []

  function updateAnswer(field, value) {
  setMissionAnswers((previous) => ({
    ...previous,
    [mission.id]: {
      ...(previous[mission.id] || {}),
      [field]: value,
    },
  }))
}

  function updateHook(index, field, value) {
  setMissionAnswers((previous) => {
    const currentAnswers = previous[mission.id] || {}
    const currentHooks = currentAnswers.hooks || []

    const nextHooks = [...currentHooks]

    nextHooks[index] = {
      ...(nextHooks[index] || {}),
      [field]: value,
    }

    return {
      ...previous,
      [mission.id]: {
        ...currentAnswers,
        hooks: nextHooks,
      },
    }
  })
}

  function saveDraft() {
    localStorage.setItem(`kalakariDraft-${mission.id}`, JSON.stringify(missionAnswers[mission.id] || {}))
    setNotice('Draft saved on this device.')
  }

  function submitMission() {
    if (isHookMission) {
      const validHooks = hookEntries.filter(
        (hook) => hook?.text?.trim()
      )

      if (validHooks.length < 5) {
        setNotice('Please write all five hooks before completing this mission.')
        return
      }
    } else if (!(answers.work || '').trim()) {
      setNotice('Please describe your work before completing this mission.')
      return
    }

    completeMission(mission)
  }

  return (
    <div className="mission-detail-page">
      <button
        className="mission-back"
        onClick={() => {
          setSelectedMission(null)
          setActiveNav('Missions')
          setNotice('')
          }}
      >
        <ArrowLeft size={14} />
        All missions
      </button>

      <div className="mission-detail-heading">
        <div>
          <div className="eyebrow">{mission.category}</div>
          <h1>{mission.title}</h1>
          <p className="mission-detail-description">
            {mission.id === 1
              ? 'Learn how to capture attention in the first few seconds of a video.'
              : mission.description}
          </p>

          <div className="mission-meta">
            <span>{mission.time}</span>
            <span className="mission-xp">+{mission.xp} XP</span>
            <span>Beginner</span>
          </div>
        </div>

        <div className="mission-art-card">
          <div className="mission-art-symbol">✳</div>
          <small>CREATIVE PRACTICE</small>
        </div>
      </div>

      <div className="mission-info-grid">
        <section className="mission-info-card">
          <small>THE OBJECTIVE</small>
          <p>
            {isHookMission
              ? 'Pick one video idea and write five distinct opening hooks for it. Each hook should grab attention in the first three seconds, and no two may use the same trick.'
              : mission.description}
          </p>
        </section>

        <section className="mission-info-card">
          <small>HOW IT WORKS</small>
          <ol>
            {mission.instructions.map((instruction) => (
              <li key={instruction}>{instruction}</li>
            ))}
          </ol>
        </section>
      </div>

      <section className="mission-submission">
        <div className="eyebrow">YOUR SUBMISSION</div>
        <h2>
          {isHookMission
            ? 'Write five different hooks for the same content idea.'
            : `Complete ${mission.title}.`}
        </h2>

        <label className="mission-content-input">
          Your content idea
          <input
            value={answers.idea || ''}
            onChange={(event) => updateAnswer('idea', event.target.value)}
            placeholder="e.g. A cinematic weekend in the mountains"
          />
        </label>

        {isHookMission ? (
          hookStyles.map((style, index) => (
            <div className="hook-entry" key={style}>
              <div>
                <strong>{String(index + 1).padStart(2, '0')} · Hook</strong>
                <label>
                  Hook style
                  <select
                    value={hookEntries[index]?.style || ''}
                    onChange={(event) =>
                      updateHook(index, 'style', event.target.value)
                    }
                  >
                    <option value="">Choose hook style</option>
                    {[...hookStyles]
                      .filter(
                        (option) =>
                          option === hookEntries[index]?.style ||
                          !hookEntries.some((hook, hookIndex) =>
                            hookIndex !== index && hook?.style === option
                          )
                      )
                      .map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                  </select>
                </label>
              </div>

              <div>
                <label>
                  Write the hook
                  <textarea
                    rows={2}
                    value={hookEntries[index]?.text || ''}
                    onChange={(event) => updateHook(index, 'text', event.target.value)}
                    placeholder="One or two lines. Make the viewer need the next second."
                  />
                </label>
              </div>
            </div>
          ))
        ) : (
          <label>
            Describe your work
            <textarea
              rows={6}
              value={answers.work || ''}
              onChange={(event) => updateAnswer('work', event.target.value)}
              placeholder="Describe what you created and how you approached it..."
            />
          </label>
        )}

        {notice && (
          <p className="mission-validation">{notice}</p>
        )}

        <div className="mission-form-actions">
          <button
            className="mission-save-button"
            onClick={saveDraft}
          >
            Save draft
          </button>

          <button
            className="mission-complete-button"
            onClick={submitMission}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting…' : 'Complete mission ›'}
          </button>

          <small>
            Completing awards {mission.xp} XP and locks this submission.
          </small>
        </div>
      </section>
    </div>
  )
}


export default App
