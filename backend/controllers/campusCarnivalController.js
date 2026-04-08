const axios = require('axios');
const CampusCarnivalEvent = require('../models/CampusCarnivalEvent');

const normalizeEventPayload = (body = {}, { partial = false } = {}) => {
  const payload = {};

  const assignString = (key) => {
    if (body[key] !== undefined) {
      payload[key] = String(body[key] || '').trim();
    } else if (!partial) {
      payload[key] = '';
    }
  };

  assignString('title');
  assignString('category');
  assignString('venue');
  assignString('description');
  assignString('organizer');
  assignString('targetAudience');

  if (body.startTime !== undefined || !partial) {
    payload.startTime = body.startTime;
  }

  if (body.endTime !== undefined || !partial) {
    payload.endTime = body.endTime || undefined;
  }

  if (body.isActive !== undefined) {
    payload.isActive = Boolean(body.isActive);
  } else if (!partial) {
    payload.isActive = true;
  }

  return payload;
};

const validateEventPayload = (payload, { partial = false } = {}) => {
  const requiredFields = ['title', 'category', 'venue', 'description', 'startTime'];

  if (!partial) {
    const missingField = requiredFields.find((field) => !String(payload[field] ?? '').trim());
    if (missingField) {
      return `${missingField} is required`;
    }
  }

  const dateFields = ['startTime', 'endTime'];
  for (const field of dateFields) {
    if (payload[field] !== undefined && payload[field] !== null && payload[field] !== '') {
      const date = new Date(payload[field]);
      if (Number.isNaN(date.getTime())) {
        return `${field} must be a valid date`;
      }
    }
  }

  if (payload.startTime && payload.endTime) {
    const startTime = new Date(payload.startTime).getTime();
    const endTime = new Date(payload.endTime).getTime();
    if (!Number.isNaN(startTime) && !Number.isNaN(endTime) && endTime < startTime) {
      return 'endTime must be after startTime';
    }
  }

  return null;
};

const getDisplayStatus = (event) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfterTomorrow = new Date(tomorrow);
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const eventDate = new Date(event.startTime);

  if (eventDate < tomorrow) return 'Today';
  if (eventDate < dayAfterTomorrow) return 'Tomorrow';
  if (eventDate < nextWeek) return 'This Week';
  return 'Upcoming';
};

const serializeEvent = (event) => ({
  id: event._id,
  title: event.title,
  category: event.category,
  venue: event.venue,
  description: event.description,
  organizer: event.organizer,
  targetAudience: event.targetAudience,
  startTime: event.startTime,
  endTime: event.endTime,
  isActive: event.isActive,
  aiSummary: event.aiSummary,
  displayStatus: getDisplayStatus(event),
  createdAt: event.createdAt,
  updatedAt: event.updatedAt
});

const generateFallbackSummary = (event) => [
  `${event.title} is a ${event.category.toLowerCase()} event scheduled at ${event.venue}.`,
  `Students can expect ${event.description.toLowerCase()}`,
  event.targetAudience ? `Recommended audience: ${event.targetAudience}.` : '',
  event.organizer ? `Organized by ${event.organizer}.` : ''
].filter(Boolean).join(' ');

const generateEventSummary = async (event) => {
  const prompt = [
    'Summarize this campus carnival event for students in 3 concise bullet points.',
    'Focus on why the event matters, who should attend, and the main takeaway.',
    `Title: ${event.title}`,
    `Category: ${event.category}`,
    `Venue: ${event.venue}`,
    `Description: ${event.description}`,
    `Organizer: ${event.organizer || 'Not specified'}`,
    `Target Audience: ${event.targetAudience || 'All students'}`
  ].join('\n');

  if (!process.env.GEMINI_API_KEY) {
    return generateFallbackSummary(event);
  }

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{
          parts: [{ text: prompt }]
        }]
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    const summary = response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return summary || generateFallbackSummary(event);
  } catch (error) {
    console.error('Campus carnival AI summary error:', error.message);
    return generateFallbackSummary(event);
  }
};

const getCampusCarnivalEvents = async (req, res) => {
  try {
    const includeInactive = req.user.role === 'admin' && req.query.includeInactive === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    const events = await CampusCarnivalEvent.find(filter).sort({ startTime: 1, createdAt: -1 });

    res.json({
      success: true,
      count: events.length,
      data: events.map(serializeEvent)
    });
  } catch (error) {
    console.error('Get campus carnival events error:', error);
    res.status(500).json({ message: 'Server error while fetching campus carnival events' });
  }
};

const createCampusCarnivalEvent = async (req, res) => {
  try {
    const payload = normalizeEventPayload(req.body);
    const validationError = validateEventPayload(payload);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const event = await CampusCarnivalEvent.create({
      ...payload,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      data: serializeEvent(event)
    });
  } catch (error) {
    console.error('Create campus carnival event error:', error);
    res.status(400).json({ message: error.message || 'Failed to create event' });
  }
};

const updateCampusCarnivalEvent = async (req, res) => {
  try {
    const payload = normalizeEventPayload(req.body, { partial: true });
    const validationError = validateEventPayload(payload, { partial: true });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const event = await CampusCarnivalEvent.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Campus carnival event not found' });
    }

    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && !(typeof value === 'string' && value === '')) {
        event[key] = value;
      }
      if (key === 'endTime' && req.body.endTime === '') {
        event.endTime = undefined;
      }
    });

    await event.save();

    res.json({
      success: true,
      data: serializeEvent(event)
    });
  } catch (error) {
    console.error('Update campus carnival event error:', error);
    res.status(400).json({ message: error.message || 'Failed to update event' });
  }
};

const deleteCampusCarnivalEvent = async (req, res) => {
  try {
    const event = await CampusCarnivalEvent.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Campus carnival event not found' });
    }

    res.json({
      success: true,
      message: 'Campus carnival event deleted successfully'
    });
  } catch (error) {
    console.error('Delete campus carnival event error:', error);
    res.status(500).json({ message: 'Server error while deleting event' });
  }
};

const summarizeCampusCarnivalEvent = async (req, res) => {
  try {
    const event = await CampusCarnivalEvent.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Campus carnival event not found' });
    }

    const aiSummary = await generateEventSummary(event);
    event.aiSummary = aiSummary;
    await event.save();

    res.json({
      success: true,
      message: 'AI summary generated successfully',
      data: serializeEvent(event)
    });
  } catch (error) {
    console.error('Summarize campus carnival event error:', error);
    res.status(500).json({ message: 'Failed to generate event summary' });
  }
};

module.exports = {
  getCampusCarnivalEvents,
  createCampusCarnivalEvent,
  updateCampusCarnivalEvent,
  deleteCampusCarnivalEvent,
  summarizeCampusCarnivalEvent
};
