import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import dotenv from 'dotenv'
import ContactMessage from './src/models/ContactMessage.js'

dotenv.config()
const app = express()
const PORT = process.env.PORT || 5000

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '10kb' }))
app.use('/api/contact', rateLimit({ windowMs: 15 * 60 * 1000, limit: 8 }))

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'Portfolio API is running' })
})

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject = '', message } = req.body
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Name, email and message are required.' })
    }
    if (name.length > 80 || email.length > 160 || subject.length > 120 || message.length > 2000) {
      return res.status(400).json({ success: false, message: 'One or more fields are too long.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' })
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Contact storage is not configured. Please use the email link.' })
    }
    await ContactMessage.create({
      name: name.trim(), email: email.trim(),
      subject: subject.trim(), message: message.trim()
    })
    return res.status(201).json({ success: true, message: 'Thanks! Your message has been received.' })
  } catch (error) {
    console.error('Contact route error:', error.message)
    return res.status(500).json({ success: false, message: 'Could not send your message. Please try again.' })
  }
})

app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }))

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(error => console.error('MongoDB connection failed:', error.message))
} else {
  console.warn('MONGO_URI is not set. Contact form storage is disabled.')
}

app.listen(PORT, () => console.log(`Portfolio API running on http://localhost:${PORT}`))
