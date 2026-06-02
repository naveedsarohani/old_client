// Format date strings
export const formatDate = (date) => {
  return date; // Dates are already formatted as MM/DD/YYYY
};

// Format impact score
export const formatImpact = (impact) => {
  return impact > 0 ? `+${impact.toFixed(1)}` : impact.toFixed(1);
};