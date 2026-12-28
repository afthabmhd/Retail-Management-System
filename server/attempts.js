// Slows down password guessing: 5 wrong passwords for the same name and address lock that pair
// for 15 minutes. Kept in memory, so a restart clears it.
const { RequestError } = require('./http');

const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const attempts = new Map();

setInterval(() => {
  for (const [key, entry] of attempts) if (entry.until <= Date.now()) attempts.delete(key);
}, LOCK_MS).unref();

// Call before checking a password, so parallel guesses can't slip through.
// Returns a function that clears the count once the password turns out to be right.
function countAttempt(req, username) {
  const key = `${req.ip}|${username.toLowerCase()}`;
  let entry = attempts.get(key);
  if (!entry || entry.until <= Date.now()) {
    entry = { count: 0, until: Date.now() + LOCK_MS };
    attempts.set(key, entry);
  }
  if (entry.count >= MAX_ATTEMPTS) {
    const minutes = Math.ceil((entry.until - Date.now()) / 60000);
    throw new RequestError(429, `Too many wrong passwords. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`);
  }
  entry.count += 1;
  return () => attempts.delete(key);
}

module.exports = { countAttempt };
