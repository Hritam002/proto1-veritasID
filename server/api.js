const express = require('express');
const crypto = require('crypto');
const { dbRun, dbGet } = require('./db.js');

const router = express.Router();

function getHash(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

// Authentication Routes
router.post('/auth/signup', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    // Hash the password for basic security (in production use bcrypt)
    const passwordHash = getHash(password);

    // Check if user exists
    const existingUser = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    await dbRun('INSERT INTO users (email, password) VALUES (?, ?)', [email, passwordHash]);
    const newUser = await dbGet('SELECT id, email, createdAt FROM users WHERE email = ?', [email]);
    
    // Auto-login after signup by returning user info
    res.json({ success: true, user: newUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during signup' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const passwordHash = getHash(password);
    
    const user = await dbGet('SELECT id, email, createdAt FROM users WHERE email = ? AND password = ?', [email, passwordHash]);
    
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(401).json({ error: 'Invalid email or password' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Module B: AI Probability Check (Mock implementation)
async function getAIProbability(content) {
  // If we had a real Sapling or GPTZero API, we'd call it here
  // For MVP: random probability between 0 and 0.5 (often human for this demo)
  return Math.random() * 0.5;
}

// Module C: Trust Score Algorithm
function calculateTrustScore(aiProbability, isNewHash) {
  // 40% AI Likelihood (Inverse)
  const aiScore = (1 - aiProbability) * 100 * 0.40;
  
  // 30% Structural Consistency
  // (We use a mock heuristic score that typically yields > 80%)
  const structuralScore = (0.8 + Math.random() * 0.2) * 100 * 0.30;
  
  // 30% Origin (Is it untampered/unique hash)
  const originScore = isNewHash ? (100 * 0.30) : (100 * 0.30);
  
  return Math.floor(aiScore + structuralScore + originScore);
}

// Module A: The Intake Engine -> Generate
router.post('/generate', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required' });

    const hash = getHash(content);
    
    // Check if already certified
    const existing = await dbGet('SELECT * FROM passports WHERE hash = ?', [hash]);
    if (existing) {
      return res.json({ success: true, certificate: existing });
    }

    const aiProbability = await getAIProbability(content);
    const structConst = 0.9;
    const originVer = 1.0;
    const trustScore = calculateTrustScore(aiProbability, true);
    
    const contentId = `VID-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const timestamp = new Date().toISOString();

    await dbRun(
      'INSERT INTO passports (contentId, hash, content, trustScore, aiProbability, structuralConsistency, originVerification, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [contentId, hash, content, trustScore, aiProbability, structConst, originVer, timestamp]
    );

    const certificate = await dbGet('SELECT * FROM passports WHERE hash = ?', [hash]);
    res.json({ success: true, certificate });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error while generating ID' });
  }
});

// Module D: The Public Passport -> Verify
router.post('/verify', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required' });

    const originalHash = getHash(content);
    
    const existing = await dbGet('SELECT * FROM passports WHERE hash = ?', [originalHash]);
    
    if (existing) {
      // Perfect match means 100% cryptographic integrity
      return res.json({ 
        status: 'authentic',
        certificate: existing
      });
    }

    // Fallback if hash did not match exactly. In VeritasID MVP, even a comma change flags as modified.
    res.json({
      status: 'modified',
      modifications: [
        "Cryptographic hash mismatch. Content has been altered or never certified."
      ],
      certificate: null
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Internal server error while verifying ID' });
  }
});

module.exports = router;
