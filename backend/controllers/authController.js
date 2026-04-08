const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const departmentGuidance = {
  'Computer Science': [
    'Prioritize data structures, algorithms, system design, and at least one production-ready project.',
    'Show code quality through GitHub activity, testing, and clean documentation.',
    'Practice explaining architecture decisions, tradeoffs, and debugging steps in interviews.'
  ],
  'Information Technology': [
    'Balance software fundamentals with cloud tooling, networking basics, and support workflows.',
    'Build confidence with deployment, monitoring, and troubleshooting common production issues.',
    'Add certifications or lab projects that demonstrate practical platform knowledge.'
  ],
  'Electronics & Communication': [
    'Highlight embedded systems, communication protocols, IoT, and signal-processing strengths.',
    'Connect hardware knowledge with software automation wherever possible.',
    'Use projects and internships to show hands-on prototyping and testing experience.'
  ],
  'Mechanical Engineering': [
    'Show practical problem solving through CAD, simulation, manufacturing, or automation projects.',
    'Pair core engineering knowledge with digital tools that improve process efficiency.',
    'Prepare examples where you optimized design, cost, quality, or turnaround time.'
  ],
  default: [
    'Build a portfolio that proves practical skills, not just coursework.',
    'Use internships, projects, and certifications to make your profile easier to shortlist.',
    'Prepare concise stories showing teamwork, ownership, and problem solving.'
  ]
};

const interestGuidance = {
  'Software Development': 'Focus on one strong language, backend fundamentals, APIs, databases, and real deployed apps.',
  'Data Science': 'Strengthen statistics, Python, SQL, visualization, and business storytelling with measurable project outcomes.',
  'Machine Learning': 'Combine model-building skills with data cleaning, experimentation, evaluation, and responsible AI awareness.',
  'Web Development': 'Show responsive frontend work, API integration, authentication, and polished deployment workflows.',
  'Mobile App Development': 'Build end-to-end apps with strong UX, offline handling, and solid release-readiness practices.',
  'Cybersecurity': 'Develop foundations in secure systems, threat modeling, vulnerability analysis, and safe tooling usage.',
  'Cloud Computing': 'Learn core cloud services, architecture basics, IAM, storage, and cost-conscious deployments.',
  'DevOps': 'Practice CI/CD, containers, observability, infrastructure basics, and reliability-focused thinking.',
  'UI/UX Design': 'Pair research, wireframes, accessibility, and design decisions with portfolio-ready case studies.',
  'Project Management': 'Demonstrate planning, prioritization, stakeholder updates, and delivery discipline.',
  'Business Analysis': 'Sharpen requirement gathering, process mapping, metrics thinking, and presentation clarity.',
  'Quality Assurance': 'Show test planning, automation basics, defect communication, and release confidence.',
  'Research & Development': 'Strengthen experimentation, documentation, literature review, and insight synthesis.',
  'Consulting': 'Practice structured problem solving, communication, and concise recommendation writing.',
  'Entrepreneurship': 'Validate ideas quickly, talk to users often, and pair product sense with execution discipline.'
};

const buildCareerGuidance = ({ fullName, department, interests = [] }) => {
  const intro = [
    `Career guidance for ${fullName || 'the student'}`,
    `Department: ${department || 'Not specified'}`,
    `Focus areas: ${interests.join(', ')}`
  ].join('\n');

  const baseTips = departmentGuidance[department] || departmentGuidance.default;
  const interestTips = interests
    .map((interest) => `- ${interest}: ${interestGuidance[interest] || 'Keep building practical work and measurable proof of progress in this area.'}`)
    .join('\n');

  const actionPlan = [
    '30-day action plan:',
    '1. Pick one flagship project aligned to your top interest and finish a portfolio-ready version.',
    '2. Update your resume with outcomes, tools used, and measurable impact.',
    '3. Prepare interview stories for teamwork, challenges, and learning moments.',
    '4. Apply consistently to roles that match your department and strongest skills.'
  ].join('\n');

  return [
    intro,
    '',
    'Department strategy:',
    ...baseTips.map((tip) => `- ${tip}`),
    '',
    'Interest-specific guidance:',
    interestTips || '- Explore one area deeply enough to build proof of skill.',
    '',
    actionPlan
  ].join('\n');
};

// Register User
const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, email, password, role, department } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create new user
    const user = new User({
      fullName,
      email,
      password,
      role: role || 'student',
      department: role === 'student' ? department : undefined
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Login User
const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid E-Mail Id' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid Password' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Get Current User
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json({ user });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update Current User
const updateCurrentUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, department } = req.body;
    const updates = {
      fullName
    };

    if (req.user.role === 'student') {
      updates.department = department;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    console.error('Update current user error:', error);
    res.status(500).json({ message: 'Server error while updating profile' });
  }
};

const getCareerGuidance = async (req, res) => {
  try {
    const interests = Array.isArray(req.body.interests)
      ? req.body.interests.filter(Boolean)
      : [];

    if (interests.length === 0) {
      return res.status(400).json({ message: 'Please provide at least one interest area' });
    }

    const guidance = buildCareerGuidance({
      fullName: req.user.fullName,
      department: req.user.department,
      interests
    });

    res.json({
      success: true,
      guidance
    });
  } catch (error) {
    console.error('Career guidance error:', error);
    res.status(500).json({ message: 'Server error while generating career guidance' });
  }
};

module.exports = {
  register,
  login,
  getCurrentUser,
  updateCurrentUser,
  getCareerGuidance
};
