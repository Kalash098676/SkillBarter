// localStorage can be blocked or full. These extras are never worth an error.
export function readStored(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

// Forgets everything SkillCircle kept in this browser.
export function clearStored() {
  try {
    Object.keys(localStorage).filter((key) => key.startsWith('skillcircle:')).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Nothing was kept.
  }
}

export function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not remembered, so a pop-up may show once more.
  }
}
