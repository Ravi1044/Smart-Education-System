const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

const normalizeType = (type) => {
  if (type === 'oncampus') return 'on-campus';
  if (type === 'offcampus') return 'off-campus';
  return type;
};

const parseDepartments = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((department) => String(department).trim()).filter(Boolean);
  }
  return String(value)
    .split(',')
    .map((department) => department.trim())
    .filter(Boolean);
};

const validateJobPayload = (payload, { partial = false } = {}) => {
  const requiredFields = [
    'title',
    'company',
    'description',
    'requirements',
    'location',
    'salary',
    'type',
    'applicationDeadline',
    'driveDate',
    'contactEmail'
  ];

  if (!partial) {
    const missingField = requiredFields.find((field) => !String(payload[field] ?? '').trim());
    if (missingField) {
      return `${missingField} is required`;
    }
  }

  if (payload.type && !['on-campus', 'off-campus'].includes(normalizeType(payload.type))) {
    return 'type must be either on-campus or off-campus';
  }

  if (payload.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(payload.contactEmail).trim())) {
    return 'Please provide a valid contactEmail';
  }

  const dateFields = ['applicationDeadline', 'driveDate', 'driveEndDate', 'interviewDate'];
  for (const field of dateFields) {
    if (payload[field] !== undefined && payload[field] !== null && payload[field] !== '') {
      const date = new Date(payload[field]);
      if (Number.isNaN(date.getTime())) {
        return `${field} must be a valid date`;
      }
    }
  }

  return null;
};

const getLiveStatus = (job) => {
  const now = Date.now();
  const driveStart = new Date(job.driveDate).getTime();
  const driveEnd = job.driveEndDate
    ? new Date(job.driveEndDate).getTime()
    : driveStart + (2 * 60 * 60 * 1000);

  if (Number.isNaN(driveStart)) return 'upcoming';
  if (now < driveStart) return 'upcoming';
  if (now >= driveStart && now <= driveEnd) return 'ongoing';
  return 'completed';
};

const serializeJob = (job) => {
  const liveStatus = getLiveStatus(job);
  const departments = Array.isArray(job.departments) ? job.departments : [];
  const applications = Array.isArray(job.applications) ? job.applications : [];
  return {
    id: job._id,
    title: job.title,
    position: job.title,
    company: job.company,
    company_name: job.company,
    companyDetails: job.companyDetails,
    description: job.description,
    requirements: job.requirements,
    eligibility: job.eligibility || job.requirements,
    departments,
    department: departments[0] || '',
    location: job.location,
    salary: job.salary,
    salary_range: job.salary,
    type: job.type,
    deadline: job.applicationDeadline,
    applicationDeadline: job.applicationDeadline,
    driveDate: job.driveDate,
    driveEndDate: job.driveEndDate,
    interviewDate: job.interviewDate,
    contactEmail: job.contactEmail,
    applicationLink: job.applicationLink,
    application_link: job.applicationLink,
    isActive: job.isActive,
    status: liveStatus,
    applicationsCount: applications.length,
    createdAt: job.createdAt,
    created_at: job.createdAt,
    updatedAt: job.updatedAt
  };
};

router.get('/', auth, async (req, res) => {
  try {
    const { type, status } = req.query;
    const filter = { isActive: true };
    const normalizedType = normalizeType(type);

    if (normalizedType && ['on-campus', 'off-campus'].includes(normalizedType)) {
      filter.type = normalizedType;
    }

    const jobs = await Job.find(filter).sort({ driveDate: 1, createdAt: -1 });
    let serializedJobs = jobs.map(serializeJob);

    if (status && ['upcoming', 'ongoing', 'completed'].includes(status)) {
      serializedJobs = serializedJobs.filter((job) => job.status === status);
    }

    res.json({
      success: true,
      count: serializedJobs.length,
      data: serializedJobs,
      serverTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ message: 'Server error while fetching jobs' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({
      success: true,
      data: serializeJob(job)
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ message: 'Server error while fetching job details' });
  }
});

router.post('/', adminAuth, async (req, res) => {
  try {
    const validationError = validateJobPayload(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const payload = {
      ...req.body,
      type: normalizeType(req.body.type),
      departments: parseDepartments(req.body.departments),
      eligibility: req.body.eligibility || req.body.requirements
    };

    const job = new Job(payload);
    const savedJob = await job.save();

    res.status(201).json({
      success: true,
      data: serializeJob(savedJob)
    });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(400).json({ message: error.message });
  }
});

router.put('/:id', adminAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const validationError = validateJobPayload(req.body, { partial: true });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const payload = {
      ...req.body
    };

    if (payload.type) {
      payload.type = normalizeType(payload.type);
    }

    if (payload.departments !== undefined) {
      payload.departments = parseDepartments(payload.departments);
    }

    if (payload.eligibility === undefined && payload.requirements) {
      payload.eligibility = payload.requirements;
    }

    const job = await Job.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({
      success: true,
      data: serializeJob(job)
    });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', adminAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({ message: 'Server error while deleting job' });
  }
});

router.post('/:id/apply', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const studentEmail = req.body.studentEmail || req.user.email;
    const existingApplication = job.applications.find(
      (application) => application.studentEmail === studentEmail
    );

    if (existingApplication) {
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    job.applications.push({
      ...req.body,
      studentName: req.body.studentName || req.user.fullName,
      studentEmail
    });
    await job.save();

    res.status(201).json({ success: true, message: 'Application submitted successfully' });
  } catch (error) {
    console.error('Apply job error:', error);
    res.status(400).json({ message: error.message });
  }
});

router.get('/:id/applications', adminAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({
      success: true,
      data: job.applications
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ message: 'Server error while fetching applications' });
  }
});

module.exports = router;
