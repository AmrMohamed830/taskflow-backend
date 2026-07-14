/**
 * Calculates pagination data based on page and limit.
 * @param {number} page - Current page number
 * @param {number} limit - Number of items per page
 * @param {number} total - Total number of items
 * @returns {object} Pagination object
 */
const getPagination = (page, limit, total) => {
  const currentPage = parseInt(page, 10) || 1;
  const currentLimit = parseInt(limit, 10) || 10;
  
  return {
    page: currentPage,
    limit: currentLimit,
    total: total,
    pages: Math.ceil(total / currentLimit),
  };
};

module.exports = {
  getPagination,
};
