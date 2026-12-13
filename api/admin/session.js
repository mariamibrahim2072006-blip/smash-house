const { json } = require('../_lib/http');
const { isAuthed } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  return json(res, 200, { authed: isAuthed(req) });
};
