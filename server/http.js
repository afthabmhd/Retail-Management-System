// Helpers shared by the route files

// An error whose message is safe to show, with the status to send
class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function check(condition, message, status = 400) {
  if (!condition) throw new RequestError(status, message);
}

// Wraps a route: sends what it returns as { success: true, ... }, and any error as JSON.
const handle = (fn, status = 200) => async (req, res) => {
  try {
    const result = await fn(req, res);
    res.status(status).json({ success: true, ...result });
  } catch (e) {
    sendError(res, e);
  }
};

function sendError(res, e) {
  if (e instanceof RequestError) return res.status(e.status).json({ success: false, message: e.message });
  console.error(e);
  return res.status(500).json({ success: false, message: 'Internal server error' });
}

const cents = value => Math.round(value * 100) / 100;
const isCount = value => Number.isInteger(value) && value > 0;
const isAmount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;

module.exports = { RequestError, check, handle, cents, isCount, isAmount };
