// Pure Ripple Tree logic for ONE skill.
// sessions: completed classes of that skill, as { teacher, student, startTime, endTime }.
//
// Going through classes from oldest to newest means one pass is enough. A class
// spreads the skill only if its teacher was already reached, and had finished
// learning before the class began. Each person is added once, at their earliest
// class, so A -> B -> A can never loop.
export function buildRipple(rootId, sessions) {
  const root = { id: String(rootId), learnedAt: null, children: [] };
  const reached = new Map([[root.id, root]]);

  for (const session of sessions.toSorted((a, b) => a.startTime - b.startTime)) {
    const teacher = reached.get(String(session.teacher));
    const studentId = String(session.student);
    if (!teacher || reached.has(studentId)) continue;
    if (teacher.learnedAt && session.startTime < teacher.learnedAt) continue;

    const student = { id: studentId, learnedAt: session.endTime, children: [] };
    teacher.children.push(student);
    reached.set(studentId, student);
  }

  reached.delete(root.id);
  return { tree: root, reachedIds: [...reached.keys()] };
}
