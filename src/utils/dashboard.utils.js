const calculateCompletionRate = (doneCount, totalCount) => {
  if (totalCount === 0) return 0;
  return Math.round((doneCount / totalCount) * 100);
};

module.exports = {
  calculateCompletionRate,
};
