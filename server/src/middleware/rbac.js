/**
 * Role-based access control middleware.
 * Ensures only permitted roles can access an endpoint.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: ${req.user.role} role is not permitted to perform this action`
      });
    }
    next();
  };
}

/**
 * Prevents students from accessing another student's record by studentId param/query.
 */
export function requireOwnStudentRecord(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role === 'student') {
    const targetId = req.params.studentId || req.query.studentId || req.body?.studentId;
    if (targetId !== undefined && Number(targetId) !== req.student.id) {
      return res.status(403).json({
        error: 'Forbidden: Students can only access their own records'
      });
    }
  }
  next();
}
